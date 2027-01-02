// The plugin panels' Customize tab: the background's own controls (the same as the studio's
// Customize section, from js/design-controls.js: its colors, its choices like a surface or a shape,
// and its sliders), then sections that work on any background, as in the studio: Color (the
// preset's color variations, looks built from one color, then hue, saturation, light), Effects (grain, glow, blur…), Texture
// (paper, film, plaster…) and Motion.
// Every change shows in the preview at once; Ctrl+Z steps back through them.

import { controlsOf } from './agent.js';
import { getPath, setPath, clone, hydrate } from '../state.js';
import { TEXTURES, applyTexture } from '../textures.js';
import { presetVariations } from '../variations.js';
import { presetLooks } from '../looks.js';
import { applyPalette, previewPalette, paletteCss } from '../palettes.js';
import { palettesFromColor } from '../color-match.js';
import { PPRO } from './ae.js';
import { h, icon } from '../ui/dom.js';

const S = (path, label, min, max, step, o = {}) => ({ kind: 'slider', path, label, min, max, step, ...o });
/** The sections for every background: ranges as in the studio, and the value each resets to. */
const SECTIONS = [
  { id: 'color', label: 'Color', icon: 'palette', controls: [
    S('adjust.hue', 'Hue shift', -180, 180, 1, { unit: '°', zero: 0 }),
    S('adjust.saturation', 'Saturation', 0, 2.5, 0.01, { zero: 1 }),
    S('adjust.brightness', 'Brightness', -0.5, 0.5, 0.005, { zero: 0 }),
    S('adjust.contrast', 'Contrast', 0.3, 2, 0.01, { zero: 1 }),
    S('adjust.temperature', 'Warmth', -1, 1, 0.01, { zero: 0 }),
    S('adjust.exposure', 'Exposure', -3, 3, 0.01, { unit: ' EV', zero: 0 }),
  ] },
  { id: 'effects', label: 'Effects', icon: 'sparkles', controls: [
    S('effects.grain', 'Grain', 0, 1, 0.005),
    S('effects.glow', 'Glow', 0, 2, 0.01),
    S('effects.soft', 'Soft focus', 0, 1, 0.01),
    S('effects.vignette', 'Vignette', 0, 1, 0.01),
    S('distort.blur', 'Blur', 0, 1, 0.005),
    S('effects.chroma', 'Prism', 0, 1, 0.005),
    S('distort.warp', 'Warp', 0, 1.5, 0.01),
    S('distort.liquid', 'Liquid', 0, 1.5, 0.01),
  ] },
  { id: 'texture', label: 'Texture', icon: 'grain', texture: true, controls: [
    S('texture.amount', 'Amount', 0, 1, 0.01, { when: (s) => s.texture?.type !== 'none' }),
    S('texture.scale', 'Size', 0.25, 4, 0.01, { when: (s) => s.texture?.type !== 'none' }),
  ] },
  { id: 'motion', label: 'Motion', icon: 'play', hint: 'How it moves in the loop (a still keeps its first frame).', controls: [
    S('anim.duration', 'Loop length', 2, 60, 0.5, { unit: 's' }),
    S('anim.evolve', 'Evolve', 0, 6, 1, { integer: true, hint: 'How many times the pattern flows round per loop' }),
    S('anim.drift', 'Drift', 0, 1.5, 0.01),
    S('anim.hueCycle', 'Hue cycle', -3, 3, 1, { integer: true, unit: ' turns' }),
  ] },
];
/** Sections opened, kept while the panel is open. */
const open = new Set(['own', 'color']);
// Color variation pictures, kept while the panel is open.
const thumbs = new Map();
// The color the looks are built around (Color › From one color), kept between visits.
let oneColor = '#ff6fa8';
try {
  oneColor = localStorage.getItem('hueloop:oneColor') || oneColor;
} catch {
  /* storage unavailable */
}

const pathsOf = (c, s) => (c.paths || [typeof c.path === 'function' ? c.path(s) : c.path]).filter((p) => p && getPath(s, p) !== undefined);
const fmt = (v, c) => `${Math.abs(v) >= 100 || c.step >= 1 ? Math.round(v) : Number(v).toFixed(c.step < 0.1 ? 2 : 1).replace(/\.?0+$/, '')}${c.unit || ''}`;
/** The purple part of a slider runs up to its handle (style.css draws it from --p). */
const fill = (range) => range.style.setProperty('--p', `${((Number(range.value) - Number(range.min)) / (Number(range.max) - Number(range.min) || 1)) * 100}%`);

/**
 * The controls for `state`, built into `body`. `ctx`: { getState, setDesign(s, { record, repaint }),
 * reset, thumb(canvas, cache, key, make) }: `repaint` when the change shows or hides controls (a
 * choice), so the tab is drawn again; `thumb` draws a picture of the design `make()` returns.
 */
export function paintCustomize(body, { getState, setDesign, reset, thumb }) {
  const s0 = getState();
  const { preset, controls } = controlsOf(s0);
  const LOOP = SECTIONS.find((x) => x.id === 'motion').controls[0];
  const own = [...controls.filter((c) => ['color', 'slider', 'segmented'].includes(c.kind || 'slider') && c.path !== LOOP.path && (!c.when || c.when(s0))), LOOP];
  const ownPaths = new Set(own.flatMap((c) => pathsOf(c, s0)));
  // A drag is one Undo step: the first change of it is recorded, the rest replace it.
  let dragging = false;
  const change = (paths, v, repaint = false) => {
    const s = clone(getState());
    for (const p of paths) setPath(s, p, v);
    setDesign(s, { record: !dragging || repaint, repaint });
    dragging = !repaint;
  };
  const end = () => {
    dragging = false;
  };

  function slider(c, paths, value) {
    const out = h('span', { class: 'pl-dim' }, fmt(value, c));
    const step = c.step || (c.integer ? 1 : (c.max - c.min) / 100);
    const range = h('input', { type: 'range', min: c.min, max: c.max, step, value, 'aria-label': c.label });
    fill(range);
    range.addEventListener('input', () => {
      const v = Number(range.value);
      out.textContent = fmt(v, c);
      fill(range);
      change(paths, v);
    });
    range.addEventListener('change', end);
    // Double-click the name to put it back where it was when this tab opened.
    const name = h('span', { title: c.hint || 'Double-click to reset' }, c.label);
    name.addEventListener('dblclick', () => {
      const v = c.zero ?? value;
      range.value = v;
      out.textContent = fmt(v, c);
      fill(range);
      change(paths, v);
      end();
    });
    return h('label', { class: 'pl-cz-slider' }, h('span', { class: 'pl-cz-head' }, name, out), range);
  }
  function choice(label, options, value, pick) {
    return h('div', { class: 'pl-cz-choice' },
      h('span', { class: 'pl-cz-label' }, label),
      h('div', { class: 'pl-cz-opts' }, options.map((o) => h('button', {
        type: 'button', class: `pl-cz-opt${o.value === value ? ' active' : ''}`, onclick: () => o.value !== value && pick(o.value),
      }, o.label))));
  }
  /** Colors, choices and sliders for a list of controls. */
  function build(list, s) {
    const colors = [];
    const rest = [];
    for (const c of list) {
      if (c.when && !c.when(s)) continue;
      const paths = pathsOf(c, s);
      if (!paths.length) continue;
      const value = getPath(s, paths[0]);
      if (c.kind === 'color') {
        if (typeof value !== 'string') continue;
        const inp = h('input', { type: 'color', value, 'aria-label': c.label });
        inp.addEventListener('input', () => change(paths, inp.value));
        inp.addEventListener('change', end);
        colors.push(h('label', { class: 'pl-cz-color', title: c.label }, inp, h('span', null, c.label)));
      } else if (c.kind === 'segmented') {
        rest.push(choice(c.label, c.options, value, (v) => change(paths, v, true)));
      } else if (typeof value === 'number') {
        rest.push(slider(c, paths, value));
      }
    }
    return [colors.length ? h('div', { class: 'pl-cz-colors' }, colors) : null, h('div', { class: 'pl-cz-sliders' }, rest)];
  }
  /**
   * The preset in other color families, one click each (with a thumbnail), as in the studio's
   * Customize. Applied to the design as it is now, so other changes stay.
   */
  function variations() {
    if (!preset) return null;
    const base = hydrate(clone(preset.state));
    const list = presetVariations(base, presetLooks(preset.id));
    const cur = s0.variation || 'original';
    const chips = list.map((v) => {
      // A canvas, not a picture made from data: the Adobe panels' browser may not show those.
      const cv = h('canvas', { width: 144, height: 90 });
      thumb?.(cv, thumbs, `${preset.id}:${v.id}`, () => {
        const s = clone(base);
        v.apply(s);
        return s;
      });
      return h('button', {
        type: 'button', class: `var-chip${v.id === cur ? ' active' : ''}`, title: v.id === 'original' ? 'The preset’s own colors' : `${preset.name} in ${v.name.toLowerCase()} colors`,
        onclick: () => {
          const s = clone(getState());
          v.apply(s);
          s.variation = v.id;
          setDesign(s, { record: true, repaint: true });
        },
      }, h('span', { class: 'var-thumb' }, cv), h('span', { class: 'var-name' }, v.name));
    });
    return h('div', { class: 'pl-cz-vars' }, h('span', { class: 'pl-cz-label' }, 'Color variations'), h('div', { class: 'variations' }, chips));
  }

  /**
   * From one color: a color and cinematic looks built around it, fitted to this background
   * (js/color-match.js), each a thumbnail of the background in those colors; one click applies it.
   */
  function fromOneColor() {
    const key = `${preset?.id || 'design'}:${oneColor}`;
    const pals = palettesFromColor(oneColor, s0);
    const input = h('input', { type: 'color', value: oneColor, 'aria-label': 'Your color' });
    let timer = 0;
    input.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        oneColor = input.value;
        try {
          localStorage.setItem('hueloop:oneColor', oneColor);
        } catch {
          /* storage unavailable */
        }
        setDesign(clone(getState()), { record: false, repaint: true });
      }, 250);
    });
    const chips = pals.map((p) => {
      const cv = h('canvas', { width: 144, height: 90 });
      thumb?.(cv, thumbs, `one:${key}:${p.id}`, () => previewPalette(clone(s0), p));
      return h('button', {
        type: 'button', class: 'var-chip', title: `${p.name}: apply it (keeps the lights and darks)`,
        onclick: () => {
          const s = clone(getState());
          applyPalette(s, p);
          setDesign(s, { record: true, repaint: true });
        },
      }, h('span', { class: 'var-thumb' }, cv), h('span', { class: 'var-name' }, p.look), h('span', { class: 'palette-strip onecolor-strip', style: { background: paletteCss(p) } }));
    });
    return h('div', { class: 'pl-onecolor' },
      h('label', { class: 'onecolor-pick' }, input, h('span', null, h('b', null, 'From one color'), h('span', { class: 'onecolor-hex' }, oneColor.toUpperCase()))),
      h('div', { class: 'variations' }, chips));
  }

  function section(id, label, iconName, content, hint) {
    const d = h('details', { class: 'pl-cz-sec', open: open.has(id) }, h('summary', null, icon(iconName, 14), h('span', { class: 'pl-cz-name' }, label), icon('chevron', 12)), hint ? h('p', { class: 'pl-hint' }, hint) : null, ...content);
    d.addEventListener('toggle', () => (d.open ? open.add(id) : open.delete(id)));
    return d;
  }

  const sections = SECTIONS.map((sec) => {
    const list = sec.controls.filter((c) => !ownPaths.has(c.path));
    const content = build(list, s0);
    if (sec.id === 'color') content.unshift(variations(), fromOneColor());
    if (sec.texture) {
      const type = s0.texture?.type || 'none';
      content.unshift(choice('Texture', [{ value: 'none', label: 'None' }, ...TEXTURES.map((t) => ({ value: t.value, label: t.label }))], type, (v) => {
        const s = clone(getState());
        applyTexture(s, v);
        setDesign(s, { record: true, repaint: true });
      }));
    }
    return section(sec.id, sec.label, sec.icon, content, sec.hint);
  });

  body.replaceChildren(...[
    section('own', preset ? `${preset.name}` : 'This background', 'sliders', build(own, s0), preset ? 'Its own controls. Changes show in the preview.' : null),
    ...sections,
    h('p', { class: 'pl-hint pl-cz-tip' }, `Double-click a slider’s name to put it back. Want everything? Open it in the Studio with the button on the preview, then Send to ${PPRO ? 'Premiere Pro' : 'After Effects'}.`),
    preset ? h('button', { type: 'button', class: 'link-btn pl-cz-reset', onclick: reset }, icon('reset', 13), `Back to ${preset.name} as it was`) : null,
  ].filter(Boolean));
}
