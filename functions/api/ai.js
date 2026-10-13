// AI variations of a design, made by Claude (Anthropic's API). The account function
// (functions/api/account) calls createVariation for signed-in people and keeps the daily limits;
// this file is not an endpoint of its own.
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
  return { name: text(b.name, 60) || 'Untitled', kind: text(b.kind, 80), prompt: text(b.prompt, 240), numbers, colors };
}

function fail(message, status = 502) {
  const e = new Error(message);
  e.status = status;
  return e;
}

/** Ask Claude for a variation of `spec`. Resolves { name, idea, colors: [{path, value}], numbers: [{path, value}] }. */
export async function createVariation(env, spec) {
  const design = {
    name: spec.name,
    kind: spec.kind || undefined,
    settings: spec.numbers.map(({ path, label, min, max, integer, value }) => ({ path, label, min, max, integer, value })),
    colors: spec.colors.map(({ path, label, value }) => ({ path, label, value })),
  };
  const direction = spec.prompt
    ? `The person's direction: ${JSON.stringify(spec.prompt)}`
    : 'No direction was given: surprise them with a fresh take.';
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
        output_config: { effort, format: { type: 'json_schema', schema: SCHEMA } },
        system: SYSTEM,
        messages: [{ role: 'user', content: `${JSON.stringify(design)}\n\n${direction}` }],
      }),
      signal: AbortSignal.timeout(90000),
    });
  } catch {
    throw fail('The AI took too long to answer. Please try again.', 504);
  }
  if (!res.ok) {
    if (res.status === 429 || res.status === 529 || res.status >= 500) throw fail('The AI is busy right now. Please try again in a moment.', 503);
    console.error('AI variation: API error', res.status, (await res.text().catch(() => '')).slice(0, 300));
    throw fail('AI variations aren’t working right now.', 502);
  }
  const data = await res.json().catch(() => null);
  if (data?.stop_reason === 'refusal') throw fail('The AI couldn’t make this one. Try describing it differently.', 422);
  if (data?.stop_reason === 'max_tokens') throw fail('The AI didn’t finish. Please try again.', 502);
  let out;
  try {
    out = JSON.parse((data?.content || []).filter((b) => b.type === 'text').map((b) => b.text).join(''));
  } catch {
    throw fail('The AI’s answer didn’t come through. Please try again.', 502);
  }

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

export function onRequest() {
  return json({ ok: false, error: 'Not found.' }, 404);
}
