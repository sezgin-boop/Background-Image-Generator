// The preset catalog as the AI reads it when it creates a design from a description: one short line
// per preset (its id, name, groups, what it is made of and its main colors). The AI picks the
// preset closest to what was asked for, then redesigns it (functions/api/ai.js).

import { SCENE_PRESETS, PRESET_CATEGORIES } from './presets.js';
import { colorShares } from './color-words.js';

const COLOR_WORDS = ['black', 'white', 'gray', 'red', 'brown', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink', 'pastel'];
const label = Object.fromEntries(PRESET_CATEGORIES.map((c) => [c.id, c.label]));

/** What a preset is made of, in a few words: its gradient kind, objects, glass, patterns, texture. */
function makeup(st) {
  const out = [];
  const style = Object.keys(st.style || {})[0];
  out.push(style && style !== st.shape?.mode ? `${st.shape?.mode} ${style}` : st.shape?.mode || 'gradient');
  for (const e of st.elements || []) out.push(e.type);
  if (st.glass?.style) out.push(`${st.glass.style} glass`);
  for (const p of st.patterns || []) out.push(`${p.type} pattern`);
  if (st.dots) out.push('dots');
  if (st.glitter) out.push('glitter');
  if (st.shadows?.on) out.push(`${[...new Set((st.shadows.items || []).map((i) => i.type))].join(' ')} shadows`.trim());
  if (st.shapes?.length || st.shapes?.items?.length) out.push('drawn shapes');
  if (st.text) out.push('text');
  if (st.texture?.type && st.texture.amount > 0) out.push(`${st.texture.type} texture`);
  if (st.tracks?.length) out.push('keyframed');
  return [...new Set(out)].join(', ');
}

function colorWords(st) {
  return [...colorShares(st)].filter(([w, share]) => share >= 0.2 && COLOR_WORDS.includes(w))
    .sort((a, b) => b[1] - a[1]).slice(0, 4).map(([w]) => w).join(' ');
}

let cached = null;
/** [{ id, line }] for every preset, built once. */
export function presetCatalog() {
  cached ??= SCENE_PRESETS.map((p) => {
    const groups = (p.tags || []).filter((t) => t !== 'new' && label[t]).map((t) => label[t]).join(', ');
    return { id: p.id, line: `${p.id} | ${p.name} | ${groups} | ${makeup(p.state)} | ${colorWords(p.state)}` };
  });
  return cached;
}
