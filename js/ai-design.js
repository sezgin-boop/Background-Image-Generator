// AI designs, the parts every app shares: what the AI is told about a design (its settings, colors
// and how it is built) and how its answer goes back on it (functions/api/ai.js makes the answer).
// The studio's Create with AI and AI variations use these on the open design; the plugin panels
// (Figma, After Effects) and Claude, through the After Effects panel, use aiChange and aiNew.

import { getPath, setPath, hydrate, clone } from './state.js';
import { designControls, numberControls, setControl } from './design-controls.js';
import { colorPaths } from './variations.js';
import { SCENE_PRESETS } from './presets.js';
import { presetCatalog } from './ai-catalog.js';

/** A readable name for a color the Customize controls don't name. */
function colorLabel(state, path) {
  const p = path.split('.');
  if (p[0] === 'gradient') return `Background color ${Number(p[2]) + 1}`;
  if (p[0] === 'elements') return `${state.elements[Number(p[1])]?.type || 'Object'} ${p.slice(2).join(' ')}`;
  return p.join(' ');
}

/** What the AI gets: the design's name and kind, its main settings with their ranges, and its colors. */
export function describeDesign(state) {
  const { preset, controls } = designControls(state);
  const named = new Map();
  for (const c of controls) {
    if (c.kind !== 'color') continue;
    for (const p of c.paths || [typeof c.path === 'function' ? c.path(state) : c.path]) named.set(p, c.label);
  }
  return {
    name: state.name || preset?.name || 'Untitled',
    kind: preset ? `${preset.name} preset (${(preset.tags || []).join(', ')})` : 'custom design',
    numbers: numberControls(state).map(({ label, path, min, max, integer, value }) => ({ label, path, min, max, integer, value })),
    colors: colorPaths(state).slice(0, 48).map((path) => ({ path, label: named.get(path) || colorLabel(state, path), value: getPath(state, path) })),
  };
}

const OBJECT_LAYERS = (s) => [
  ...(s.elements || []).map((e) => e.type),
  ...(s.patterns || []).map((p) => `${p.type} pattern`),
  ...(s.dots?.on ? ['dots'] : []),
  ...(s.glitter?.amount > 0 ? ['glitter'] : []),
  ...(s.shapes?.length ? ['drawn shapes'] : []),
  ...(s.shadows?.on ? ['cast shadows'] : []),
];

/** How a design is built, for the AI: its background, glass, objects and effects. */
export function layoutOf(s) {
  const g = s.glass || {};
  return {
    background: { mode: s.shape?.mode, style: Object.keys(s.style || {})[0] || undefined, angle: s.shape?.angle, points: (s.gradient?.stops || []).map((p) => ({ color: p.color, x: p.x, y: p.y })) },
    glass: !g.style || g.style === 'none' ? { style: 'none' } : { style: g.style, count: g.count, strength: g.strength, curve: g.curve, light: g.light, shadow: g.shadow, angle: g.angle, wave: g.wave, irregular: g.irregular },
    objects: OBJECT_LAYERS(s),
    effects: { grain: s.effects?.grain, glow: s.effects?.glow, vignette: s.effects?.vignette, warp: s.distort?.warp },
  };
}

/** Put the parts the AI rebuilt (see functions/api/ai.js, cleanCompose) on the design. */
export function applyCompose(s, c) {
  const bg = c.background;
  if (bg.mode !== 'keep' && bg.points.length >= 2) {
    s.shape.mode = bg.mode;
    if (bg.mode === 'linear') s.shape.angle = bg.angle;
    s.gradient.stops = bg.points.map((p, i) => ({ id: i + 1, pos: i / (bg.points.length - 1), color: p.color, x: p.x, y: p.y }));
  }
  if (c.glass.style === 'none') s.glass.style = 'none';
  else if (c.glass.style !== 'keep') Object.assign(s.glass, c.glass);
  if (c.objects === 'remove') {
    s.elements = [];
    s.patterns = [];
    s.shapes = [];
    if (s.dots) s.dots.on = false;
    if (s.glitter) s.glitter.amount = 0;
    if (s.shadows) s.shadows.on = false;
  }
  Object.assign(s.effects, { grain: c.effects.grain, glow: c.effects.glow, vignette: c.effects.vignette });
  s.distort.warp = c.effects.warp;
  if (c.effects.warp === 0) s.distort.liquid = 0;
}

/** "blank": an empty canvas for the AI to build on (a soft gradient, nothing else). */
export const BLANK = {
  id: '', name: 'Blank canvas',
  state: {
    gradient: { space: 'oklab', stops: [{ pos: 0, color: '#101018', x: 0.2, y: 0.2 }, { pos: 1, color: '#e8e4dc', x: 0.8, y: 0.8 }] },
    shape: { mode: 'mesh', zoom: 1, wrap: 'clamp', repeat: 1, cx: 0.5, cy: 0.5 },
    distort: { warp: 0, liquid: 0 },
    effects: { grain: 0.04, glow: 0.15, vignette: 0.1 },
    anim: { duration: 12 },
  },
};


/** A design with an AI answer put on it (a new copy): the parts it rebuilt, its settings and colors. */
export function withVariation(state, v) {
  const s = clone(state);
  if (v.compose) applyCompose(s, v.compose);
  // (A setting the AI named moves the others its control links to it.)
  const linked = new Map(numberControls(s).map((c) => [c.path, c]));
  for (const n of v.numbers || []) {
    if (typeof getPath(s, n.path) !== 'number') continue;
    if (linked.has(n.path)) setControl(s, linked.get(n.path), n.value);
    else setPath(s, n.path, n.value);
  }
  for (const c of v.colors || []) if (typeof getPath(s, c.path) === 'string') setPath(s, c.path, c.value);
  s.name = v.name || s.name;
  s.variation = '';
  s.palette = '';
  return s;
}

/** The design changed the way `prompt` says (one AI use). Resolves { state, idea }. */
export async function aiChange(account, state, prompt) {
  const v = await account.aiVariation({ ...describeDesign(state), layout: layoutOf(state), prompt });
  return { state: withVariation(state, v), idea: v.idea || '' };
}

/** A new design from words: the closest preset, reshaped into what `prompt` asks (one AI use). Resolves { state, idea, base }. */
export async function aiNew(account, prompt) {
  const { picks, ticket } = await account.aiPick(prompt, presetCatalog().map((c) => c.line));
  const base = picks[0] === 'blank' ? BLANK : SCENE_PRESETS.find((p) => p.id === picks[0]);
  if (!base) throw new Error('The AI couldn’t find a starting point. Try describing it differently.');
  const start = hydrate(clone(base.state));
  start.name = base.name;
  start.preset = base.id;
  const v = await account.aiVariation({ ...describeDesign(start), layout: layoutOf(start), prompt, ticket });
  return { state: withVariation(start, v), idea: v.idea || '', base: base.name };
}
