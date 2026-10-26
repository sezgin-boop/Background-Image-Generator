// What Claude can do with a background through the After Effects panel (the Hueloop connector,
// integrations/claude, sends the requests; js/plugin/ae.js carries them out): find backgrounds by
// words, see a design's own controls, and make a design from a preset, words, colors, a loop
// length and settings by name. Everything here is checked: unknown presets, settings and colors
// are reported back by name instead of being guessed.

import { SCENE_PRESETS } from '../presets.js';
import { PRO_PRESETS } from '../pro.js';
import { PALETTES, applyPalette } from '../palettes.js';
import { designControls, GENERIC_CONTROLS } from '../design-controls.js';
import { hydrate, clone, getPath, setPath, decodeShare } from '../state.js';
import { designColors } from '../claude-brief.js';
import { aiChange, aiNew } from '../ai-design.js';

const HEX = /^#?[0-9a-f]{6}$/i;
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const words = (p) => norm(`${p.name} ${p.id} ${(p.tags || []).join(' ')}`);

export function presetState(p) {
  const s = hydrate(clone(p.state));
  s.name = p.name;
  s.preset = p.id;
  return s;
}

/** A preset by its id or name (exactly, then the closest), or null. */
export function findPreset(q) {
  const n = norm(q);
  if (!n) return null;
  return SCENE_PRESETS.find((p) => p.id === q || norm(p.id) === n || norm(p.name) === n)
    || SCENE_PRESETS.find((p) => words(p).includes(n)) || null;
}

/** Presets matching every word of `query` (name, id, tags), best first. */
export function findPresets(query, limit = 12) {
  const qs = norm(query).split(' ').filter(Boolean);
  const scored = SCENE_PRESETS.map((p) => {
    const w = words(p);
    const hits = qs.filter((q) => w.includes(q)).length;
    return { p, hits, name: qs.some((q) => norm(p.name).includes(q)) };
  }).filter((x) => !qs.length || x.hits === qs.length || (qs.length > 2 && x.hits >= qs.length - 1));
  scored.sort((a, b) => b.hits - a.hits || Number(b.name) - Number(a.name));
  return scored.slice(0, Math.max(1, Math.min(40, limit))).map(({ p }) => ({
    preset: p.id, name: p.name, tags: (p.tags || []).filter((t) => t !== 'new'), pro: PRO_PRESETS.has(p.id),
    colors: designColors(presetState(p)).map((c) => `${c.hex} ${c.name}`),
  }));
}

/** A short description of a design: its name, preset, colors and loop. */
export function summary(state) {
  return {
    name: state.name || 'Untitled', preset: state.preset || '', loopSeconds: state.anim?.duration,
    colors: designColors(state).map((c) => `${c.hex} ${c.name}`),
  };
}

/** A design's own controls, then the general ones every design has (grain, scale, warp…) it lacks. */
export function controlsOf(s) {
  const { preset, controls } = designControls(s);
  const labels = new Set(controls.map((c) => norm(c.label)));
  // A general control the preset already has under its own name (the same color or setting) isn't added twice.
  const paths = new Set(controls.flatMap((c) => c.paths || (typeof c.path === 'string' ? [c.path] : [])));
  const has = (g) => labels.has(norm(g.label)) || (typeof g.path === 'function' ? paths.has(g.path(s)) : paths.has(g.path));
  return { preset, controls: [...controls, ...GENERIC_CONTROLS.filter((g) => !has(g) && controls !== GENERIC_CONTROLS)] };
}

const resolvedPaths = (c, s) => (c.paths || [typeof c.path === 'function' ? c.path(s) : c.path]).filter((p) => p && getPath(s, p) !== undefined);

/** The design's own controls (what `settings` can change), with their ranges and values now. */
export function designOptions(state) {
  const { preset, controls } = controlsOf(state);
  const out = [];
  for (const c of controls) {
    if (c.kind && c.kind !== 'slider' && c.kind !== 'color') continue;
    if (c.when && !c.when(state)) continue;
    const paths = resolvedPaths(c, state);
    if (!paths.length) continue;
    const value = getPath(state, paths[0]);
    out.push(c.kind === 'color' ? { setting: c.label, type: 'color', value } : { setting: c.label, type: 'number', min: c.min, max: c.max, value });
  }
  out.push({ setting: 'Loop length', type: 'number', min: 2, max: 60, value: state.anim.duration, unit: 's' });
  return {
    design: summary(state), preset: preset?.name || '', settings: out,
    colorLooks: PALETTES.map((p) => p.name),
  };
}

/** Put colors on a design: a color look by name, or 2 to 8 hex colors (darkest to lightest is best). */
function recolor(s, colors) {
  if (typeof colors === 'string') {
    const n = norm(colors);
    const look = PALETTES.find((p) => norm(p.name) === n || p.id === colors) || PALETTES.find((p) => norm(p.name).includes(n));
    if (!look) throw new Error(`There's no color look called "${colors}". Use one of designOptions' colorLooks, or a list of hex colors.`);
    applyPalette(s, look);
    s.name = `${s.name} · ${look.name}`;
    return;
  }
  const list = (colors || []).map((c) => String(c).trim()).filter((c) => HEX.test(c)).map((c) => (c.startsWith('#') ? c : `#${c}`).toLowerCase());
  if (list.length < 2) throw new Error('Give at least 2 colors as hex codes, like ["#0b1d3a", "#f2a65a"].');
  const lum = (x) => 0.2126 * parseInt(x.slice(1, 3), 16) + 0.7152 * parseInt(x.slice(3, 5), 16) + 0.0722 * parseInt(x.slice(5, 7), 16);
  // Exactly these colors (brand colors): each held across its share of the design, darkest first,
  // with only a narrow blend between neighbors, and its own lightness kept.
  const exact = list.slice(0, 8).sort((a, b) => lum(a) - lum(b)).flatMap((c) => Array(8).fill(c));
  applyPalette(s, { id: 'custom', name: 'Custom', colors: exact, keep: 0 });
}

/** Settings by their names (as designOptions lists them), within their ranges. */
function applySettings(s, settings) {
  const { controls } = controlsOf(s);
  const unknown = [];
  for (const [key, raw] of Object.entries(settings || {})) {
    const k = norm(key);
    if (k === 'loop length' || k === 'loop' || k === 'loop seconds') {
      s.anim.duration = Math.min(60, Math.max(2, Number(raw) || s.anim.duration));
      continue;
    }
    const c = controls.find((x) => norm(x.label) === k) || controls.find((x) => norm(x.label).includes(k));
    const paths = c ? resolvedPaths(c, s) : [];
    if (!c || !paths.length) {
      unknown.push(key);
      continue;
    }
    if (c.kind === 'color') {
      const v = String(raw).trim();
      if (!HEX.test(v)) throw new Error(`"${key}" takes a hex color, like "#1e3a8a".`);
      for (const p of paths) setPath(s, p, (v.startsWith('#') ? v : `#${v}`).toLowerCase());
    } else {
      let v = Math.min(c.max, Math.max(c.min, Number(raw)));
      if (!Number.isFinite(v)) throw new Error(`"${key}" takes a number from ${c.min} to ${c.max}.`);
      if (c.integer) v = Math.round(v);
      for (const p of paths) setPath(s, p, v);
    }
  }
  if (unknown.length) throw new Error(`This design has no setting called ${unknown.map((u) => `"${u}"`).join(', ')}. Its settings: ${designOptions(s).settings.map((x) => x.setting).join(', ')}.`);
}

/**
 * The design Claude asked for. `args`: { share, preset, describe, change, colors, loopSeconds,
 * settings } (all optional), applied in that order on `current` (the panel's design).
 * `account` makes AI designs (describe, change). Resolves { state, notes }.
 */
export async function designFrom(args, current, account) {
  let s;
  const notes = [];
  if (args.share) {
    const raw = await decodeShare(args.share);
    if (!raw) throw new Error('That layer’s design can’t be read.');
    s = hydrate(raw);
  } else s = clone(current);
  if (args.preset) {
    const p = findPreset(args.preset);
    if (!p) throw new Error(`There's no background called "${args.preset}". Search with hueloop_find_backgrounds.`);
    s = presetState(p);
  }
  const ai = async (fn) => {
    if (!account.signedIn) throw new Error('Describing a background in words needs a Hueloop sign-in: sign in in the Hueloop panel (top right), then try again.');
    if (!account.ai.on) throw new Error('AI designs aren’t switched on for Hueloop right now. Pick a preset and set colors and settings instead.');
    try {
      return await fn();
    } catch (e) {
      if (e.reason === 'free-limit') throw new Error(`${e.message} Hueloop Pro gives many more a day; presets, colors and settings are always free.`);
      throw e;
    }
  };
  if (args.describe) {
    const r = await ai(() => aiNew(account, args.describe));
    s = r.state;
    notes.push(`Started from ${r.base}. ${r.idea}`.trim());
  }
  if (args.change) {
    const r = await ai(() => aiChange(account, s, args.change));
    s = r.state;
    if (r.idea) notes.push(r.idea);
  }
  if (args.colors) recolor(s, args.colors);
  if (args.loopSeconds) s.anim.duration = Math.min(60, Math.max(2, Number(args.loopSeconds) || s.anim.duration));
  if (args.settings) applySettings(s, args.settings);
  if (args.name) s.name = String(args.name).slice(0, 60);
  return { state: s, notes };
}
