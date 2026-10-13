// AI designs, made by Claude (Anthropic's API): variations of a design, and new designs from a
// description or a reference picture ("Create with AI" in the preset browser: pickPresets chooses the presets closest to
// the description, then createVariation reshapes the first into it). The account function
// (functions/api/account) calls these for signed-in people and keeps the daily limits; this file
// is not an endpoint of its own.
//
// Settings (Cloudflare → your Pages project → Settings → Variables and Secrets):
//   ANTHROPIC_API_KEY  (secret) an API key from platform.claude.com. AI variations switch on once
//                      it is set (accounts must be set up too).
//   AI_FREE_PER_DAY    optional: AI variations a day for a free account (default 2)
//   AI_PRO_PER_DAY     optional: AI variations a day for a Pro account (default 30)
//   AI_MAX_PER_DAY     optional: for everyone together, a cap on the daily API bill (default 300)
//   AI_EFFORT          optional: low, medium or high (default low: quicker, and cheaper)
//
// The design is sent as its settings and colors (never pictures), and Claude answers with the
// settings to change, checked here against each setting's range before they go back.

import { json } from './license.js';

const MODEL = 'claude-sonnet-5-5';
const PATH = /^[A-Za-z0-9_.]{1,80}$/;
const HEX = /^#[0-9a-f]{6}$/i;

const count = (v, d) => (Number.isFinite(Number(v)) && String(v).trim() !== '' ? Math.max(0, Math.floor(Number(v))) : d);
export const aiOn = (env) => !!env.ANTHROPIC_API_KEY;
export const aiLimits = (env) => ({ free: count(env.AI_FREE_PER_DAY, 2), pro: count(env.AI_PRO_PER_DAY, 30), all: count(env.AI_MAX_PER_DAY, 300) });

const SYSTEM = `You design variations of backgrounds for Hueloop, a studio for animated and still backgrounds. You get one design: its name, what kind of design it is, its main settings (numbers with their allowed range) and its colors. Make one new variation of it.

A good variation:
- keeps what makes the design recognizable (its kind of motion, structure and mood) and changes enough that it feels like a new, finished design someone would choose, not a small tweak;
- has colors that work together: pick one clear palette (for example cool silver, warm ember, deep ocean, soft pastel, neon on black, forest dusk) and recolor the listed colors to fit it. Keep dark backgrounds dark and bright details bright unless the direction asks otherwise, so the design keeps its contrast;
- changes several settings with intent (for example more and smaller sparks, sharper flares and no glow), staying inside each setting's range;
- follows the person's direction first, when they give one.

Answer with:
- name: a short, evocative name for the new design (1 to 3 words, not "Variation");
- idea: one short sentence, in plain words, about what changed;
- colors: the colors you change, by path, as #rrggbb;
- numbers: the settings you change, by path, within their min and max (whole numbers where integer is true).
Use only paths from the design you were given, and leave out what you keep as it is.`;

const SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    idea: { type: 'string' },
    colors: {
      type: 'array',
      items: { type: 'object', properties: { path: { type: 'string' }, value: { type: 'string' } }, required: ['path', 'value'], additionalProperties: false },
    },
    numbers: {
      type: 'array',
      items: { type: 'object', properties: { path: { type: 'string' }, value: { type: 'number' } }, required: ['path', 'value'], additionalProperties: false },
    },
  },
  required: ['name', 'idea', 'colors', 'numbers'],
  additionalProperties: false,
};

const text = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n) : '');

// A reference picture for Create with AI, as the app sends it: a small JPEG, PNG or WebP (the app
// shrinks it to 1024 px first), base64. It goes to the AI only; it isn't stored.
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const B64 = /^[A-Za-z0-9+/]+={0,2}$/;
function cleanImage(v) {
  if (!v || typeof v !== 'object' || !IMAGE_TYPES.includes(v.media_type) || typeof v.data !== 'string') return null;
  if (v.data.length < 100 || v.data.length > 1600000 || !B64.test(v.data)) return null;
  return { media_type: v.media_type, data: v.data };
}
/** The picture's main colors, measured in the app (dark to light). */
const cleanSwatches = (v) => (Array.isArray(v) ? v.filter((c) => HEX.test(c)).slice(0, 6).map((c) => c.toLowerCase()) : []);
/** A user message with the picture first, then the words. */
const withImage = (image, words) => (image ? [{ type: 'image', source: { type: 'base64', ...image } }, { type: 'text', text: words }] : words);
const pictureNote = (spec) => `The person's reference picture is attached${spec.swatches.length ? `; its main colors, measured from the picture from dark to light, are ${spec.swatches.join(', ')}` : ''}.`;

/** The design as the app sends it, cleaned and size-limited. Returns null when there is nothing to change. */
export function cleanSpec(body) {
  const b = body && typeof body === 'object' ? body : {};
  const numbers = (Array.isArray(b.numbers) ? b.numbers : []).slice(0, 40)
    .filter((c) => c && PATH.test(c.path) && [c.min, c.max, c.value].every(Number.isFinite) && c.max > c.min)
    .map((c) => ({ path: c.path, label: text(c.label, 40), min: c.min, max: c.max, integer: !!c.integer, value: c.value }));
  const colors = (Array.isArray(b.colors) ? b.colors : []).slice(0, 48)
    .filter((c) => c && PATH.test(c.path) && HEX.test(c.value))
    .map((c) => ({ path: c.path, label: text(c.label, 40), value: c.value.toLowerCase() }));
  if (!numbers.length && !colors.length) return null;
  const create = typeof b.ticket === 'string';
  const image = create ? cleanImage(b.image) : null;
  return { name: text(b.name, 60) || 'Untitled', kind: text(b.kind, 80), prompt: text(b.prompt, 300), create, image, swatches: image ? cleanSwatches(b.swatches) : [], numbers, colors };
}

function fail(message, status = 502) {
  const e = new Error(message);
  e.status = status;
  return e;
}

/** One request to Claude with a structured answer. Resolves the parsed JSON; throws with a message people can read. */
async function ask(env, { system, content, schema }) {
  const effort = ['low', 'medium', 'high'].includes(env.AI_EFFORT) ? env.AI_EFFORT : 'low';
  let res;
  try {
    res = await fetch(`${(env.ANTHROPIC_API_URL || 'https://api.anthropic.com').replace(/\/$/, '')}/v1/messages`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
        // If the model's safety checks decline a request, the API retries it on its recommended fallback model.
        'anthropic-beta': 'server-side-fallback-2026-07-01',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 16000,
        fallbacks: 'default',
        thinking: { type: 'adaptive' },
        output_config: { effort, format: { type: 'json_schema', schema } },
        system,
        messages: [{ role: 'user', content }],
      }),
      signal: AbortSignal.timeout(90000),
    });
  } catch {
    throw fail('The AI took too long to answer. Please try again.', 504);
  }
  if (!res.ok) {
    if (res.status === 429 || res.status === 529 || res.status >= 500) throw fail('The AI is busy right now. Please try again in a moment.', 503);
    console.error('AI: API error', res.status, (await res.text().catch(() => '')).slice(0, 300));
    throw fail('AI designs aren’t working right now.', 502);
  }
  const data = await res.json().catch(() => null);
  if (data?.stop_reason === 'refusal') throw fail('The AI couldn’t make this one. Try describing it differently.', 422);
  if (data?.stop_reason === 'max_tokens') throw fail('The AI didn’t finish. Please try again.', 502);
  try {
    return JSON.parse((data?.content || []).filter((b) => b.type === 'text').map((b) => b.text).join(''));
  } catch {
    throw fail('The AI’s answer didn’t come through. Please try again.', 502);
  }
}

/** Ask Claude for a variation of `spec`. Resolves { name, idea, colors: [{path, value}], numbers: [{path, value}] }. */
export async function createVariation(env, spec) {
  const design = {
    name: spec.name,
    kind: spec.kind || undefined,
    settings: spec.numbers.map(({ path, label, min, max, integer, value }) => ({ path, label, min, max, integer, value })),
    colors: spec.colors.map(({ path, label, value }) => ({ path, label, value })),
  };
  // A new design from a description or a picture: the design sent is only the closest starting
  // point, so what they asked for wins over keeping it recognizable.
  let direction;
  if (spec.create && spec.image) {
    direction = `${pictureNote(spec)} This design was picked as the closest starting point. Make it look as much like the picture as its settings allow: take the picture's colors for the matching parts (its darks for the dark background, its mid tones, its brightest light for highlights and glows), and match its light, contrast, mood, softness or grain, and where the light sits. It does not need to stay recognizable.${spec.prompt ? ` The person also wrote: ${JSON.stringify(spec.prompt)}; follow it where it asks for a change.` : ''} Name it after what the picture shows or feels like.`;
  } else if (spec.create) {
    direction = `The person described the design they want: ${JSON.stringify(spec.prompt)}. This design was picked as the closest starting point. Reshape it into what they described as closely as its settings allow (colors, mood, light, density, motion); it does not need to stay recognizable. Name it after what they asked for.`;
  } else {
    direction = spec.prompt ? `The person's direction: ${JSON.stringify(spec.prompt)}` : 'No direction was given: surprise them with a fresh take.';
  }
  const out = await ask(env, { system: SYSTEM, content: withImage(spec.image, `${JSON.stringify(design)}\n\n${direction}`), schema: SCHEMA });

  // Keep only changes to settings and colors this design has, inside their ranges.
  const nums = new Map(spec.numbers.map((c) => [c.path, c]));
  const cols = new Set(spec.colors.map((c) => c.path));
  const numbers = [];
  for (const n of Array.isArray(out?.numbers) ? out.numbers : []) {
    const c = nums.get(n?.path);
    if (!c || !Number.isFinite(n.value)) continue;
    const v = Math.min(c.max, Math.max(c.min, n.value));
    numbers.push({ path: c.path, value: c.integer ? Math.round(v) : v });
  }
  const colors = (Array.isArray(out?.colors) ? out.colors : [])
    .filter((c) => cols.has(c?.path) && HEX.test(c.value))
    .map((c) => ({ path: c.path, value: c.value.toLowerCase() }));
  if (!numbers.length && !colors.length) throw fail('The AI didn’t change anything this time. Please try again.', 502);
  return { name: text(out.name, 40) || 'New variation', idea: text(out.idea, 180), colors, numbers };
}

// ---------------------------------------------------------------- Create with AI: the starting point

const PICK_SYSTEM = `You help people create backgrounds in Hueloop, a studio for animated and still backgrounds. Every design starts from one of the presets below; after you choose, another step reshapes the chosen preset's colors and settings to match the description, so colors matter less than the kind of design.

Read the person's description, or look at their reference picture when there is one, and choose the 3 presets that are the best starting points, best first. Judge mostly by structure and kind: what the design is made of (gradient kind, objects such as a sun, planet, orb, rings, sparks, particles, glass, patterns, shadows, textures) and its mood and groups. Colors only break ties, since they will be changed. For a picture, match what it looks like as a background: a soft blurred gradient, a horizon or landscape band, a sky, water or waves, one glowing light or orb, rings, streaks or beams of light, sparks, glass, folds or silk, paper or film grain, a pattern. When the description is vague, choose presets that would make a beautiful, finished background in that spirit.

Answer with picks: the 3 preset ids, exactly as written in the list, best first.

Presets (id | name | groups | made of | main colors):
`;

const PICK_SCHEMA = {
  type: 'object',
  properties: { picks: { type: 'array', items: { type: 'string' } } },
  required: ['picks'],
  additionalProperties: false,
};
const PRESET_ID = /^[a-z0-9][a-z0-9-]{0,59}$/;

/** A description and/or a reference picture, and the preset catalog as the app sends them (js/ai-catalog.js), cleaned and size-limited. */
export function cleanBrief(body) {
  const b = body && typeof body === 'object' ? body : {};
  const prompt = text(b.prompt, 300);
  const image = cleanImage(b.image);
  if ((!prompt && !image) || !Array.isArray(b.catalog)) return null;
  const lines = [];
  const ids = new Set();
  let size = 0;
  for (const raw of b.catalog.slice(0, 800)) {
    const line = text(raw, 220);
    const id = line.split(' | ')[0];
    if (!PRESET_ID.test(id) || ids.has(id) || (size += line.length) > 90000) continue;
    ids.add(id);
    lines.push(line);
  }
  return lines.length ? { prompt, image, swatches: image ? cleanSwatches(b.swatches) : [], lines, ids } : null;
}

/** Ask Claude for the presets closest to the description. Resolves up to 3 preset ids, best first. */
export async function pickPresets(env, brief) {
  // The catalog is the same for everyone, so it is cached and later requests read it at a tenth of the price.
  const system = [{ type: 'text', text: PICK_SYSTEM + brief.lines.join('\n'), cache_control: { type: 'ephemeral' } }];
  const words = brief.image
    ? `${pictureNote(brief)}${brief.prompt ? ` Their words: ${JSON.stringify(brief.prompt)}` : ''}`
    : `The person's description: ${JSON.stringify(brief.prompt)}`;
  const out = await ask(env, { system, content: withImage(brief.image, words), schema: PICK_SCHEMA });
  const picks = [...new Set((Array.isArray(out?.picks) ? out.picks : []).filter((id) => brief.ids.has(id)))].slice(0, 3);
  if (!picks.length) throw fail('The AI couldn’t find a starting point. Try describing it differently.', 502);
  return picks;
}

export function onRequest() {
  return json({ ok: false, error: 'Not found.' }, 404);
}
