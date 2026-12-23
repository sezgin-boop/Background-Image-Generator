// Objects panel: free-standing scene objects (lens orbs, suns, black holes, bubbles, light lines,
// halos, particles, light beams, chrome blobs, planets, sparks and light streaks), each with its own position, size,
// look and motion.

import { h, icon, newBadge, fillOnChange, setOff } from './dom.js';
import { isNew } from '../new-badges.js';
import { slider, segmented, toggle, color, subhead, note, custom, keyButton, choices } from './controls.js';
import { defaultElement, MAX_ELEMENTS, MAX_LINES } from '../state.js';
import { remapTracks, copyTracks } from '../keyframes.js';

export const OBJECT_TYPES = [
  { value: 'orb', label: 'Lens orb', char: '◉', title: 'A glass sphere that refracts and magnifies what is behind it' },
  { value: 'sun', label: 'Sun', char: '☀', title: 'Sun, eclipse or glowing ring' },
  { value: 'blackhole', label: 'Black hole', char: '◐', title: 'Black hole with a glowing accretion disk' },
  { value: 'bubble', label: 'Bubble', char: '◍', title: 'Apple-style bowl, glossy sphere or soap bubble' },
  { value: 'line', label: 'Light line', char: '∿', title: 'A curve of light with a colored rim and haze. Drag its points on the canvas' },
  { value: 'halo', label: 'Halo', char: '◯', title: 'A ring of light: sharp at its head, spreading into a soft trail' },
  { value: 'particles', label: 'Particles', char: '⁘', title: 'Glowing specks in a ring, a disc, spiral arms, rays or a turning 3D globe' },
  { value: 'beams', label: 'Light beams', char: '⟋', title: 'Shafts of light through drifting fog (god rays)' },
  { value: 'blob', label: 'Chrome blob', char: '◕', title: 'A liquid-metal blob that mirrors a studio sky or your gradient' },
  { value: 'planet', label: 'Planet', char: '◒', title: 'A lit 3D sphere with a flowing marble, dotted, plain, chrome or prism surface' },
  { value: 'sparks', label: 'Sparks', char: '✦', title: 'Sparkles rising from the bottom, like embers or fairy dust' },
  { value: 'streaks', label: 'Light streaks', char: '⫽', title: 'Sharp diagonal streaks of prism light: blue, with white and orange edges' },
  { value: 'shape3d', label: '3D shape', char: '⬢', newKey: 'shape3d', title: 'A 3D glass, chrome, clay or iridescent shape that bends, mirrors or catches the colors of the background' },
  { value: 'rings', label: 'Light rings', char: '◎', newKey: 'lumen', title: 'One ring of light or many nested ones, each a bright line glowing inward, like the lit edge of glass' },
  { value: 'pills', label: 'Glass stack', char: '⬬', newKey: 'lumen', title: 'Glass pills stacked one over another, lit from one side, with bright rims' },
  { value: 'ribbon', label: 'Light ribbon', char: '≋', newKey: 'ribbon', title: 'Fine strands of light twisting around one another: a wave across the canvas or a ring' },
  { value: 'fireworks', label: 'Fireworks', char: '✺', newKey: 'fireworks', title: 'Shells bursting one after another over the loop: round peonies, golden willows and rings, with rockets and falling trails' },
];

const SOLID_CHOICES = [
  { value: 'sphere', label: 'Sphere', char: '●' },
  { value: 'torus', label: 'Torus', char: '◎' },
  { value: 'cube', label: 'Cube', char: '■' },
  { value: 'pill', label: 'Pill', char: '⬮' },
  { value: 'cylinder', label: 'Cylinder', char: '▮' },
  { value: 'gem', label: 'Gem', char: '◆' },
  { value: 'cone', label: 'Cone', char: '▲' },
  { value: 'blob', label: 'Blob', char: '☁' },
  { value: 'plus', label: 'Plus', char: '+' },
  { value: 'asterisk', label: 'Asterisk', char: '*' },
  { value: 'hash', label: 'Hash', char: '#' },
  { value: 'star', label: 'Star', char: '★' },
];
export const TYPE_LABEL = Object.fromEntries(OBJECT_TYPES.map((t) => [t.value, t.label]));
export const TYPE_CHAR = Object.fromEntries(OBJECT_TYPES.map((t) => [t.value, t.char]));

/** Build the Objects section items. ui.element is the selected object index. */
export function objectControls(store, ui) {
  const P = (k) => () => `elements.${ui.element}.${k}`;
  const cur = (s) => s.elements[ui.element];
  const has = (s) => !!cur(s);
  const is = (...types) => (s) => has(s) && types.includes(cur(s).type);
  const style = (type, ...styles) => (s) => is(type)(s) && styles.includes(cur(s).style);
  const motion = (s) => s.output === 'motion';
  const def = (k) => {
    const e = cur(store.state);
    return e ? defaultElement(e.type)[k] : undefined;
  };
  const R = (k, o) => slider(store, { path: P(k), def: () => def(k), ...o });
  const C = (k, label, when) => color(store, { path: P(k), label, when });

  const tabs = h('div', { class: 'layer-tabs', role: 'tablist' });
  const addBtns = OBJECT_TYPES.map((t) =>
    h('button', {
      type: 'button', class: 'choice-btn', title: t.title,
      onclick: () => addObject(t.value),
    }, h('span', { class: 'choice-glyph' }, t.char), h('span', { class: 'choice-label' }, t.label), t.newKey && isNew(t.newKey) ? newBadge('corner') : null));
  const addGrid = h('div', { class: 'add-grid' }, addBtns);

  function addObject(type) {
    const s = store.state;
    if (s.elements.length >= MAX_ELEMENTS) return;
    if (type === 'line' && s.elements.filter((e) => e.type === 'line').length >= MAX_LINES) return;
    const el = defaultElement(type);
    if (type !== 'line') {
      // Stagger new objects so they don't stack exactly on top of each other.
      const n = s.elements.length;
      el.x = 0.5 + (n % 3 === 1 ? 0.18 : n % 3 === 2 ? -0.18 : 0);
      // Light beams keep their source above the canvas; sparks rise from the bottom edge across it;
      // light streaks fill the canvas from its middle.
      if (type === 'sparks' || type === 'streaks' || type === 'fireworks') el.x = 0.5;
      if (type !== 'beams' && type !== 'sparks' && type !== 'fireworks') el.y = 0.5;
    }
    store.update((st) => st.elements.push(el), { path: 'elements' });
    ui.element = store.state.elements.length - 1;
    store.emit({ path: 'elements' });
  }
  ui.addElement = addObject;

  const act = (fn) => () => {
    if (store.state.elements[ui.element]) fn(ui.element);
  };
  const dupBtn = h('button', {
    type: 'button', class: 'icon-btn', title: 'Duplicate object',
    onclick: act((i) => {
      const s = store.state;
      const src = s.elements[i];
      if (s.elements.length >= MAX_ELEMENTS) return;
      if (src.type === 'line' && s.elements.filter((e) => e.type === 'line').length >= MAX_LINES) return;
      store.update((st) => {
        const copy = JSON.parse(JSON.stringify(st.elements[i]));
        if (copy.type === 'line') copy.y += 0.08;
        else copy.x = Math.min(1, copy.x + 0.12);
        st.elements.splice(i + 1, 0, copy);
        remapTracks(st, 'elements', (j) => (j > i ? j + 1 : j));
        copyTracks(st, 'elements', i, i + 1);
      }, { path: 'elements' });
      ui.element = i + 1;
      store.emit({ path: 'elements' });
    }),
  }, icon('copy', 15));
  const upBtn = h('button', {
    type: 'button', class: 'icon-btn', title: 'Bring forward (drawn later)',
    onclick: act((i) => {
      if (i >= store.state.elements.length - 1) return;
      store.update((st) => {
        st.elements.splice(i, 2, st.elements[i + 1], st.elements[i]);
        remapTracks(st, 'elements', (j) => (j === i ? i + 1 : j === i + 1 ? i : j));
      }, { path: 'elements' });
      ui.element = i + 1;
      store.emit({ path: 'elements' });
    }),
  }, icon('arrowUp', 15));
  const delBtn = h('button', {
    type: 'button', class: 'icon-btn', title: 'Delete object',
    onclick: act((i) => {
      store.update((st) => {
        st.elements.splice(i, 1);
        remapTracks(st, 'elements', (j) => (j === i ? -1 : j > i ? j - 1 : j));
      }, { path: 'elements' });
      ui.element = Math.max(0, Math.min(i, store.state.elements.length - 1));
      store.emit({ path: 'elements' });
    }),
  }, icon('trash', 15));
  const tools = h('div', { class: 'layer-tools' }, dupBtn, upBtn, delBtn);
  const header = custom(h('div', { class: 'ctl ctl-layers' }, h('div', { class: 'layer-row' }, tabs), tools), {
    sync(state) {
      const n = state.elements.length;
      if (ui.element >= n) ui.element = Math.max(0, n - 1);
      fillOnChange(tabs, JSON.stringify([ui.element, state.elements.map((el) => [el.type, el.on])]), () => state.elements.map((el, i) =>
        h('button', {
          type: 'button', role: 'tab', class: `layer-tab${i === ui.element ? ' active' : ''}${el.on ? '' : ' muted'}`,
          onclick: () => {
            ui.element = i;
            store.emit({ path: 'elements' });
          },
        }, h('span', { class: 'layer-num' }, TYPE_CHAR[el.type] || '•'), TYPE_LABEL[el.type] || el.type)));
      tools.hidden = n === 0;
      setOff(dupBtn, n >= MAX_ELEMENTS);
      setOff(upBtn, ui.element >= n - 1);
      const lines = state.elements.filter((e) => e.type === 'line').length;
      addBtns.forEach((b, i) => {
        setOff(b, n >= MAX_ELEMENTS || (OBJECT_TYPES[i].value === 'line' && lines >= MAX_LINES));
      });
    },
  });

  // Keyframe the whole line shape (drag points at another time to morph it).
  const keyShape = keyButton(store, P('points'), () => ({ label: 'Line shape' }));
  keyShape.el.classList.add('key-btn-lg');
  const pointTools = custom(h('div', { class: 'ctl palette-tools' },
    h('button', {
      type: 'button', class: 'btn small grow', title: 'Add a point after the middle of the line',
      onclick: () => {
        const el = store.view().elements[ui.element];
        if (!el || el.points.length >= 8) return;
        const pts = el.points.map((p) => [...p]);
        const k = Math.floor((pts.length - 1) / 2);
        const [a, b] = [pts[k], pts[k + 1]];
        pts.splice(k + 1, 0, [(a[0] + b[0]) / 2 + 0.03, (a[1] + b[1]) / 2 - 0.03]);
        store.set(`elements.${ui.element}.points`, pts);
      },
    }, icon('plus', 14), 'Add point'),
    h('button', {
      type: 'button', class: 'btn small grow', title: 'Remove the middle point',
      onclick: () => {
        const el = store.view().elements[ui.element];
        if (!el || el.points.length <= 2) return;
        store.set(`elements.${ui.element}.points`, el.points.filter((_, j) => j !== Math.floor(el.points.length / 2)));
      },
    }, 'Remove point'),
    keyShape.el,
  ), { when: is('line'), sync: () => keyShape.sync() });

  return [
    header,
    note('Add objects that sit on top of any background. Each one has its own position, size and motion. Drag them on the canvas.', { when: (s) => !s.elements.length }),
    custom(addGrid),
    subhead('Selected object', { when: has }),
    toggle(store, { path: P('on'), label: 'Visible', when: has }),
    R('x', { label: 'Position X', min: -0.5, max: 1.5, step: 0.001, when: (s) => has(s) && !is('line')(s), hint: 'For light beams: where the light comes from' }),
    R('y', { label: 'Position Y', min: -0.5, max: 1.5, step: 0.001, when: (s) => has(s) && !is('line')(s) }),
    R('x', { label: 'Move X', min: -1, max: 1, step: 0.001, when: is('line') }),
    R('y', { label: 'Move Y', min: -1, max: 1, step: 0.001, when: is('line') }),
    R('size', { label: 'Size', min: 0.01, max: 2.5, step: 0.001, when: (s) => has(s) && !is('line', 'beams', 'sparks', 'streaks', 'pills')(s), hint: 'Radius, relative to the canvas height (light rings: the outer ring; a ribbon wave: half its length)' }),
    R('size', { label: 'Pill width', min: 0.02, max: 1.6, step: 0.001, when: is('pills'), hint: 'Relative to the canvas height' }),
    R('size', { label: 'Area', min: 0.1, max: 2, step: 0.001, when: is('streaks'), hint: 'How much of the canvas the streaks fill (1 = its full height and width)' }),
    R('size', { label: 'Width', min: 0.02, max: 1.6, step: 0.001, when: is('sparks'), hint: 'How wide the line the sparks rise from is (1 = the canvas width)' }),
    R('opacity', { label: 'Opacity', min: 0, max: 1, step: 0.01, when: has }),

    // ---- Lens orb
    subhead('Lens', { when: is('orb') }),
    R('strength', { label: 'Refraction', min: -1, max: 3, step: 0.01, when: is('orb'), hint: '0–1 magnifies, above 1 flips the image like a crystal ball, below 0 shrinks it' }),
    R('curve', { label: 'Lens curve', min: 0, max: 1.5, step: 0.01, when: is('orb') }),
    R('edge', { label: 'Edge bend', min: 0, max: 2, step: 0.01, when: is('orb'), hint: 'Bends light hardest near the rim, so the edge shows what is behind the middle, like a crystal ball at dusk' }),
    R('squash', { label: 'Squash', min: 0.2, max: 2, step: 0.01, when: is('orb'), hint: 'Stretch into an ellipse' }),
    R('dispersion', { label: 'Dispersion', min: 0, max: 1, step: 0.01, when: is('orb'), hint: 'Rainbow fringes along the refraction' }),
    R('light', { label: 'Highlight', min: -1, max: 1.5, step: 0.01, when: is('orb') }),
    R('shadow', { label: 'Edge shadow', min: 0, max: 1, step: 0.01, when: is('orb') }),
    R('rim', { label: 'Rim light', min: 0, max: 2, step: 0.01, when: is('orb') }),
    C('rimColor', 'Rim color', is('orb')),
    R('tint', { label: 'Tint', min: 0, max: 1, step: 0.01, when: is('orb') }),
    C('color', 'Tint color', (s) => is('orb')(s) && cur(s).tint > 0),

    // ---- Sun / eclipse / ring
    segmented(store, { path: P('style'), label: 'Style', when: is('sun'), options: [
      { value: 'sun', label: 'Sun' }, { value: 'eclipse', label: 'Eclipse' }, { value: 'ring', label: 'Ring' }, { value: 'window', label: 'Window', title: 'The design shows through a round opening in a dark sky' },
      { value: 'prism', label: 'Prism', title: 'A thin ring pressed into the surface, catching the light with rainbow edges' },
    ] }),
    note('Prism: a thin raised ring lit from one side. Rim sets how strongly it catches the light, Prism how far its edges split into color.', { when: style('sun', 'prism') }),
    note('Window: your design shows through the circle. The disc color paints the sky around it.', { when: style('sun', 'window') }),
    C('color', 'Disc color', (s) => is('sun')(s) && !['ring', 'window', 'prism'].includes(cur(s).style)),
    C('color', 'Sky color', style('sun', 'window')),
    C('glowColor', 'Glow color', (s) => is('sun')(s) && cur(s).style !== 'prism'),
    C('glowColor', 'Light & shade', style('sun', 'prism')),
    C('rimColor', 'Rim color', (s) => is('sun')(s) && cur(s).style !== 'prism'),
    C('rimColor', 'Highlight', style('sun', 'prism')),
    R('glow', { label: 'Glow', min: 0, max: 3, step: 0.01, when: is('sun') }),
    R('glowSize', { label: 'Glow size', min: 0.02, max: 2, step: 0.01, when: is('sun') }),
    R('focus', { label: 'Glow follows arc', min: 0, max: 1, step: 0.01, when: (s) => is('sun')(s) && cur(s).style !== 'prism', hint: 'Concentrates the glow around the bright arc' }),
    R('softness', { label: 'Edge softness', min: 0, max: 0.5, step: 0.001, when: is('sun') }),
    subhead('Rim & flare', { when: is('sun') }),
    R('rim', { label: 'Rim', min: 0, max: 3, step: 0.01, when: is('sun') }),
    R('rimWidth', { label: 'Rim width', min: 0.002, max: 0.2, step: 0.001, when: is('sun') }),
    R('prism', { label: 'Prism', min: 0, max: 3, step: 0.01, when: style('sun', 'prism'), hint: 'How far the ring’s edges split into color' }),
    R('arc', { label: 'Bright arc', min: 0.02, max: 1, step: 0.01, when: (s) => is('sun')(s) && cur(s).style !== 'prism', hint: 'How much of the rim is lit (1 = all around)' }),
    R('rimAngle', { label: 'Arc angle', min: -180, max: 180, step: 1, unit: '°', when: (s) => is('sun')(s) && cur(s).style !== 'prism' }),
    R('rimAngle', { label: 'Light from', min: -180, max: 180, step: 1, unit: '°', when: style('sun', 'prism'), hint: 'Which way the light falls on the ring (Spin turns it round)' }),
    R('flare', { label: 'Flare', min: 0, max: 3, step: 0.01, when: (s) => is('sun')(s) && cur(s).style !== 'prism', hint: 'Diamond-ring sparkle on the bright arc' }),
    R('streak', { label: 'Lens streak', min: 0, max: 3, step: 0.01, when: (s) => is('sun')(s) && cur(s).style !== 'prism', hint: 'A thin horizontal line of light through the bright point, like a cinema lens' }),
    R('streakLength', { label: 'Streak length', min: 0.02, max: 1.5, step: 0.005, when: (s) => is('sun')(s) && cur(s).streak > 0 }),
    R('rays', { label: 'Ray count', min: 0, max: 48, step: 1, integer: true, when: is('sun') }),
    R('raysAmount', { label: 'Rays', min: 0, max: 2, step: 0.01, when: (s) => is('sun')(s) && cur(s).rays > 0 }),

    // ---- Black hole
    C('color', 'Hot color', is('blackhole')),
    C('midColor', 'Mid color', is('blackhole')),
    C('coolColor', 'Cool color', is('blackhole')),
    R('brightness', { label: 'Brightness', min: 0, max: 4, step: 0.01, when: is('blackhole') }),
    R('heat', { label: 'Heat', min: 0.2, max: 2, step: 0.01, when: is('blackhole'), hint: 'Pushes the disk toward the hot color' }),
    R('tilt', { label: 'Disk tilt', min: 0.005, max: 0.4, step: 0.001, when: is('blackhole') }),
    R('extent', { label: 'Disk length', min: 1.8, max: 12, step: 0.01, when: is('blackhole') }),
    R('ring', { label: 'Ring size', min: 1.3, max: 4, step: 0.01, when: is('blackhole') }),
    R('arcWidth', { label: 'Thin arcs', min: 0, max: 0.4, step: 0.005, when: is('blackhole'), hint: 'Draws the lensed light as thin loops (a wide one over the disk, a tight one under the hole) instead of solid bands', format: (v) => (v > 0 ? v.toFixed(3) : 'Off') }),
    R('streaks', { label: 'Streaks', min: 0, max: 30, step: 0.1, when: is('blackhole') }),
    R('doppler', { label: 'Doppler', min: -1, max: 1, step: 0.01, when: is('blackhole'), hint: 'One side of the disk brighter than the other' }),
    R('photon', { label: 'Photon ring', min: 0, max: 2, step: 0.01, when: is('blackhole') }),
    R('angle', { label: 'Angle', min: -180, max: 180, step: 0.5, unit: '°', when: is('blackhole') }),
    R('lens', { label: 'Lensing', min: 0, max: 1, step: 0.01, when: is('blackhole'), hint: 'Bends the background around the hole' }),

    // ---- Bubble
    segmented(store, { path: P('style'), label: 'Style', when: is('bubble'), options: [
      { value: 'bowl', label: 'Bowl' }, { value: 'sphere', label: 'Sphere' }, { value: 'soap', label: 'Soap' },
    ] }),
    C('color', 'Light color', (s) => is('bubble')(s) && cur(s).style !== 'soap'),
    C('shadowColor', 'Shadow color', (s) => is('bubble')(s) && cur(s).style !== 'soap'),
    C('accent', 'Accent color', (s) => is('bubble')(s) && cur(s).style !== 'bowl'),
    R('squash', { label: 'Squash', min: 0.3, max: 2, step: 0.01, when: is('bubble') }),
    R('lightAngle', { label: 'Light angle', min: -180, max: 180, step: 1, unit: '°', when: is('bubble') }),
    R('softness', { label: 'Softness', min: 0, max: 1, step: 0.01, when: is('bubble') }),
    R('ball', { label: 'Ball size', min: 0.05, max: 1.2, step: 0.01, when: style('bubble', 'bowl') }),
    R('ballY', { label: 'Ball height', min: -1, max: 1.2, step: 0.01, when: style('bubble', 'bowl') }),
    R('ballShadow', { label: 'Ball shadow', min: 0, max: 1, step: 0.01, when: style('bubble', 'bowl') }),
    R('highlight', { label: 'Crescent light', min: 0, max: 2, step: 0.01, when: style('bubble', 'bowl') }),
    R('surround', { label: 'Surround', min: 0, max: 1, step: 0.01, when: style('bubble', 'bowl'), hint: 'Brightness of the surface around the bowl' }),
    R('wing', { label: 'Side shadow', min: 0, max: 1, step: 0.01, when: style('bubble', 'bowl') }),
    R('wingWidth', { label: 'Lip width', min: 0, max: 2, step: 0.01, when: style('bubble', 'bowl'), hint: 'How far the rim sweeps out to the sides' }),
    R('rimLight', { label: 'Lip light', min: -1, max: 1, step: 0.01, when: style('bubble', 'bowl'), hint: 'Positive = bright lip, negative = dark crease' }),
    R('shade', { label: 'Contrast', min: 0, max: 1.5, step: 0.01, when: style('bubble', 'bowl') }),
    R('shade', { label: 'Shading', min: 0, max: 1, step: 0.01, when: style('bubble', 'sphere') }),
    R('highlight', { label: 'Highlight', min: 0, max: 2, step: 0.01, when: style('bubble', 'sphere', 'soap') }),
    R('rimLight', { label: 'Rim light', min: 0, max: 2, step: 0.01, when: style('bubble', 'sphere') }),
    R('rimLight', { label: 'Iridescence', min: 0, max: 2, step: 0.01, when: style('bubble', 'soap') }),

    // ---- Halo
    C('color', 'Core color', is('halo')),
    C('glowColor', 'Glow color', is('halo')),
    C('tailColor', 'Tail color', is('halo')),
    R('brightness', { label: 'Core brightness', min: 0, max: 5, step: 0.01, when: is('halo') }),
    R('glow', { label: 'Glow', min: 0, max: 3, step: 0.01, when: is('halo') }),
    R('squash', { label: 'Squash', min: 0.1, max: 1.5, step: 0.005, when: is('halo'), hint: 'Below 1 flattens the ring into an ellipse' }),
    R('tilt', { label: 'Tilt', min: -180, max: 180, step: 0.5, unit: '°', when: is('halo') }),
    R('head', { label: 'Light angle', min: -180, max: 180, step: 0.5, unit: '°', when: is('halo'), hint: 'Where the sharp, bright head of the light sits on the ring' }),
    segmented(store, { path: P('direction'), label: 'Trail runs', when: is('halo'), options: [{ value: 1, label: 'Clockwise' }, { value: -1, label: 'Counter-clockwise' }] }),
    R('trail', { label: 'Trail length', min: 0.05, max: 1, step: 0.005, when: is('halo'), hint: 'How far around the ring the light reaches (1 = all the way)' }),
    R('lead', { label: 'Head fade', min: 0.005, max: 0.5, step: 0.005, when: is('halo'), hint: 'How quickly the light fades in front of the head' }),
    R('width', { label: 'Core width', min: 0.0005, max: 0.04, step: 0.0005, when: is('halo') }),
    R('spread', { label: 'Trail spread', min: 0, max: 1.5, step: 0.005, when: is('halo'), hint: 'How wide and soft the light becomes along the trail' }),
    R('outward', { label: 'Spread outward', min: 0, max: 1.5, step: 0.01, when: is('halo'), hint: 'The trail spreads more outside the ring than inside' }),
    R('tailLevel', { label: 'Trail brightness', min: 0, max: 1.5, step: 0.01, when: is('halo') }),
    R('drift', { label: 'Trail drift', min: -0.6, max: 0.6, step: 0.005, when: is('halo'), hint: 'The trail spirals outward (or inward) as it goes' }),

    // ---- Particles
    segmented(store, { path: P('layout'), label: 'Layout', when: is('particles'), options: [
      { value: 'ring', label: 'Ring' }, { value: 'disc', label: 'Disc' }, { value: 'spiral', label: 'Spiral' }, { value: 'rays', label: 'Rays' }, { value: 'sphere', label: 'Sphere' }, { value: 'globe', label: 'Globe 3D' }, { value: 'slab', label: 'Slab 3D' },
    ] }),
    C('color', 'Inner color', is('particles')),
    C('glowColor', 'Outer color', is('particles')),
    C('accent', 'Accent color', is('particles')),
    R('brightness', { label: 'Brightness', min: 0, max: 5, step: 0.01, when: is('particles') }),
    R('density', { label: 'Density', min: 6, max: 160, step: 1, integer: true, when: is('particles'), hint: 'How many specks fit across the object (for a globe: rows of dots from pole to pole; for a slab: how many dots it is made of)' }),
    R('dotSize', { label: 'Speck size', min: 0.05, max: 1, step: 0.01, when: is('particles') }),
    R('spread', { label: 'Spread', min: 0.02, max: 1, step: 0.005, when: (s) => is('particles')(s) && cur(s).layout !== 'slab', hint: 'Ring width, disc edge, how wide the arms and rays are, how filled-in a sphere is, or how scattered a globe’s dots are' }),
    R('boxW', { label: 'Width', min: 0.05, max: 3, step: 0.01, when: (s) => is('particles')(s) && cur(s).layout === 'slab' }),
    R('boxH', { label: 'Height', min: 0.05, max: 3, step: 0.01, when: (s) => is('particles')(s) && cur(s).layout === 'slab' }),
    R('boxD', { label: 'Depth', min: 0.02, max: 3, step: 0.01, when: (s) => is('particles')(s) && cur(s).layout === 'slab' }),
    R('yaw', { label: 'Turn', min: -180, max: 180, step: 0.5, unit: '°', when: (s) => is('particles')(s) && cur(s).layout === 'slab', hint: 'Turns the block to show its side' }),
    R('fold', { label: 'Fold', min: 0, max: 0.6, step: 0.005, when: (s) => is('particles')(s) && cur(s).layout === 'slab', hint: 'Bends the faces into a slow wave' }),
    R('spread', { label: 'Streaming dots', min: 0, max: 1, step: 0.005, when: (s) => is('particles')(s) && cur(s).layout === 'slab', hint: 'How many dots drift off the block and fade' }),
    R('stream', { label: 'Stream distance', min: 0, max: 4, step: 0.01, when: (s) => is('particles')(s) && cur(s).layout === 'slab' && cur(s).spread > 0 }),
    R('thickness', { label: 'Shell depth', min: 0, max: 0.6, step: 0.005, when: (s) => is('particles')(s) && cur(s).layout === 'globe', hint: 'How far the dots scatter in and out of the surface' }),
    R('wave', { label: 'Waves', min: 0, max: 2, step: 0.01, when: (s) => is('particles')(s) && cur(s).layout === 'globe', hint: 'Folds the shell like cloth; the folds move a whole number of times per loop' }),
    R('waveSize', { label: 'Wave size', min: 0.5, max: 6, step: 0.05, when: (s) => is('particles')(s) && cur(s).layout === 'globe' && cur(s).wave > 0, hint: 'Higher: more, smaller folds' }),
    R('edgeTint', { label: 'Fold color', min: 0, max: 1, step: 0.01, when: (s) => is('particles')(s) && cur(s).layout === 'globe', hint: 'Dots turned away from you (the folds and the outline) take the accent color' }),
    R('backFade', { label: 'Back fade', min: 0, max: 1, step: 0.01, when: (s) => is('particles')(s) && ['globe', 'slab'].includes(cur(s).layout), hint: 'Dims the dots on the far side' }),
    R('rim', { label: 'Rim light', min: 0, max: 1, step: 0.01, when: (s) => is('particles')(s) && cur(s).layout === 'globe', hint: 'Thins out the dots facing you and gathers light at the outline' }),
    R('rim', { label: 'Edge light', min: 0, max: 1, step: 0.01, when: (s) => is('particles')(s) && cur(s).layout === 'slab', hint: 'Gathers dots along the edges of the block, so they glow' }),
    R('lean', { label: 'Lean', min: -90, max: 90, step: 0.5, unit: '°', when: (s) => is('particles')(s) && ['globe', 'slab'].includes(cur(s).layout), hint: 'Tips the top toward you' }),
    R('arms', { label: 'Arms', min: 1, max: 12, step: 1, integer: true, when: (s) => is('particles')(s) && ['spiral', 'rays'].includes(cur(s).layout) }),
    R('twist', { label: 'Twist', min: -4, max: 4, step: 0.01, when: (s) => is('particles')(s) && cur(s).layout === 'spiral' }),
    R('haze', { label: 'Haze', min: 0, max: 3, step: 0.01, when: is('particles'), hint: 'A soft glow following the shape' }),
    R('squash', { label: 'Squash', min: 0.2, max: 1, step: 0.005, when: is('particles'), hint: 'Below 1 tips the shape back, like a ring seen at an angle' }),
    R('tilt', { label: 'Tilt', min: -180, max: 180, step: 0.5, unit: '°', when: is('particles') }),
    R('seed', { label: 'Seed', min: 0, max: 99, step: 1, integer: true, when: is('particles') }),

    // ---- Sparks
    C('color', 'Spark color', is('sparks')),
    C('glowColor', 'Fading color', is('sparks')),
    C('accent', 'Accent color', is('sparks')),
    R('brightness', { label: 'Brightness', min: 0, max: 5, step: 0.01, when: is('sparks') }),
    R('count', { label: 'Amount', min: 10, max: 800, step: 1, integer: true, when: is('sparks'), hint: 'About how many sparks fill a widescreen canvas' }),
    R('dotSize', { label: 'Spark size', min: 0.1, max: 4, step: 0.01, when: is('sparks') }),
    R('feather', { label: 'Feather', min: 0, max: 1, step: 0.01, when: is('sparks'), hint: '0: crisp points of light. 1: soft, out-of-focus glows' }),
    R('glow', { label: 'Glow', min: 0, max: 3, step: 0.01, when: is('sparks'), hint: 'A soft halo around each spark' }),
    R('flare', { label: 'Star flare', min: 0, max: 1.5, step: 0.01, when: is('sparks'), hint: 'Four-pointed star rays, like glints of light' }),
    R('rise', { label: 'Rise height', min: 0.1, max: 1.6, step: 0.005, when: is('sparks'), hint: 'How high the sparks travel before fading out (1 = the canvas height)' }),
    R('fade', { label: 'Fade out from', min: 0, max: 0.95, step: 0.01, when: is('sparks'), hint: 'Where along the way sparks start fading. Low: most fade early' }),
    R('shrink', { label: 'Size at the top', min: 0.05, max: 1.5, step: 0.01, when: is('sparks'), hint: 'Below 1 sparks get smaller as they rise' }),
    R('depth', { label: 'Depth', min: 0, max: 1, step: 0.01, when: is('sparks'), hint: 'Near sparks look bigger, softer and faster than far ones' }),
    R('haze', { label: 'Bottom glow', min: 0, max: 3, step: 0.01, when: is('sparks'), hint: 'A warm glow along the line the sparks rise from' }),
    R('wind', { label: 'Wind', min: -1, max: 1, step: 0.005, when: is('sparks'), hint: 'Sparks drift sideways as they rise' }),
    R('seed', { label: 'Seed', min: 0, max: 99, step: 1, integer: true, when: is('sparks') }),

    // ---- Light streaks
    C('glowColor', 'Streak color', is('streaks')),
    C('color', 'Core color', is('streaks')),
    C('accent', 'Edge color', is('streaks')),
    R('brightness', { label: 'Brightness', min: 0, max: 5, step: 0.01, when: is('streaks') }),
    R('count', { label: 'Amount', min: 1, max: 48, step: 1, integer: true, when: is('streaks'), hint: 'About how many streaks fill a widescreen canvas' }),
    R('length', { label: 'Length', min: 0.05, max: 1.2, step: 0.005, when: is('streaks'), hint: 'Relative to the canvas height' }),
    R('width', { label: 'Thickness', min: 0.003, max: 0.12, step: 0.001, when: is('streaks') }),
    R('angle', { label: 'Angle', min: -60, max: 60, step: 0.5, unit: '°', when: is('streaks'), hint: 'Above 0 the streaks slope down to the right' }),
    R('fan', { label: 'Fan', min: -60, max: 60, step: 0.5, unit: '°', when: is('streaks'), hint: 'How much steeper the streaks on the right are than those on the left' }),
    R('jitter', { label: 'Angle variety', min: 0, max: 40, step: 0.5, unit: '°', when: is('streaks') }),
    R('bend', { label: 'Bend', min: -1, max: 1, step: 0.01, when: is('streaks'), hint: 'Curves each streak into a gentle arc' }),
    R('sharpness', { label: 'Sharpness', min: 0, max: 1, step: 0.01, when: is('streaks'), hint: 'How crisp the lit edge is' }),
    R('dispersion', { label: 'Prism split', min: 0, max: 1, step: 0.01, when: is('streaks'), hint: 'How wide the colored edge is, like light split by a prism (0: a white edge)' }),
    R('depth', { label: 'Focus depth', min: 0, max: 1, step: 0.01, when: is('streaks'), hint: 'Some streaks are out of focus: longer, wider, softer and bluer' }),
    R('haze', { label: 'Glow', min: 0, max: 2, step: 0.01, when: is('streaks') }),
    R('gap', { label: 'Center gap', min: 0, max: 0.5, step: 0.005, when: is('streaks'), hint: 'A dark seam down the middle, with the streaks reaching out from it' }),
    R('seed', { label: 'Seed', min: 0, max: 99, step: 1, integer: true, when: is('streaks') }),

    // ---- 3D shape
    choices(store, { path: P('shape'), label: 'Shape', when: is('shape3d'), options: SOLID_CHOICES, columns: 4 }),
    segmented(store, { path: P('material'), label: 'Material', when: is('shape3d'), options: [
      { value: 'glass', label: 'Glass', title: 'Clear glass: bends the background behind it and reflects your gradient' },
      { value: 'chrome', label: 'Chrome', title: 'Polished metal: mirrors the background around it' },
      { value: 'clay', label: 'Clay', title: 'Matte and softly lit, taking on the colors around it' },
      { value: 'iridescent', label: 'Iridescent', title: 'Glass with a rainbow film, like a soap bubble' },
    ] }),
    C('color', 'Tint', is('shape3d')),
    C('rimColor', 'Highlight color', is('shape3d')),
    C('accent', 'Rim light color', is('shape3d')),
    R('refraction', { label: 'Refraction', min: 0, max: 2, step: 0.01, when: (s) => is('shape3d')(s) && ['glass', 'iridescent'].includes(cur(s).material), hint: 'How strongly the glass bends what is behind it' }),
    R('reflection', { label: 'Reflection', min: 0, max: 1.5, step: 0.01, when: (s) => is('shape3d')(s) && cur(s).material !== 'clay', hint: 'Glass: how much of your gradient shows on its surface. Chrome: how far it mirrors the background around it' }),
    R('absorb', { label: 'Tint depth', min: 0, max: 2, step: 0.01, when: (s) => is('shape3d')(s) && ['glass', 'iridescent'].includes(cur(s).material), hint: 'Thicker parts take on more of the tint color' }),
    R('frost', { label: 'Frost', min: 0, max: 1, step: 0.01, when: (s) => is('shape3d')(s) && ['glass', 'iridescent'].includes(cur(s).material), hint: 'Frosted glass: softer highlights and a hazier view through it' }),
    R('frost', { label: 'Roughness', min: 0, max: 1, step: 0.01, when: (s) => is('shape3d')(s) && ['chrome', 'clay'].includes(cur(s).material) }),
    R('iridescence', { label: 'Rainbow film', min: 0, max: 1, step: 0.01, when: (s) => is('shape3d')(s) && ['glass', 'iridescent'].includes(cur(s).material) }),
    R('thickness', { label: 'Thickness', min: 0.05, max: 1, step: 0.01, when: (s) => is('shape3d')(s) && ['torus', 'pill'].includes(cur(s).shape), hint: 'How thick the ring or the pill is' }),
    R('thickness', { label: 'Roundness', min: 0, max: 1, step: 0.01, when: (s) => is('shape3d')(s) && ['cube', 'cylinder', 'gem', 'cone', 'plus', 'asterisk', 'hash', 'star'].includes(cur(s).shape), hint: 'How rounded the edges are (for symbols: how thick they are)' }),
    R('twist', { label: 'Twist', min: -2, max: 2, step: 0.01, when: (s) => is('shape3d')(s) && cur(s).shape !== 'sphere' }),
    R('bumps', { label: 'Bumps', min: 0, max: 1.5, step: 0.01, when: is('shape3d'), hint: 'Ripples the surface into a softer, organic shape' }),
    subhead('Angle & light', { when: is('shape3d') }),
    R('yaw', { label: 'Turn', min: -180, max: 180, step: 0.5, unit: '°', when: is('shape3d') }),
    R('tilt', { label: 'Tilt', min: -90, max: 90, step: 0.5, unit: '°', when: is('shape3d'), hint: 'Tips the top toward you' }),
    R('roll', { label: 'Roll', min: -180, max: 180, step: 0.5, unit: '°', when: is('shape3d') }),
    R('perspective', { label: 'Perspective', min: 0, max: 1, step: 0.01, when: is('shape3d'), hint: '0: flat, like a far-away lens. 1: close to the camera, with strong depth' }),
    R('lightAngle', { label: 'Light direction', min: -180, max: 180, step: 1, unit: '°', when: is('shape3d') }),
    R('specular', { label: 'Highlight', min: 0, max: 3, step: 0.01, when: is('shape3d') }),
    R('rim', { label: 'Rim light', min: 0, max: 3, step: 0.01, when: is('shape3d') }),
    R('shadow', { label: 'Shadow', min: 0, max: 1, step: 0.01, when: is('shape3d'), hint: 'A soft shadow on the background under the shape' }),
    R('seed', { label: 'Seed', min: 0, max: 99, step: 1, integer: true, when: (s) => is('shape3d')(s) && (cur(s).bumps > 0 || cur(s).shape === 'blob' || cur(s).material === 'iridescent') }),

    // ---- Light beams
    C('color', 'Light color', is('beams')),
    C('hazeColor', 'Fog color', is('beams')),
    C('glowColor', 'Source color', is('beams')),
    R('brightness', { label: 'Brightness', min: 0, max: 10, step: 0.01, when: is('beams') }),
    R('angle', { label: 'Direction', min: -180, max: 180, step: 0.5, unit: '°', when: is('beams'), hint: '90° shines straight down' }),
    R('spread', { label: 'Spread', min: 2, max: 120, step: 0.5, unit: '°', when: is('beams'), hint: 'Half the width of the fan of light' }),
    R('soften', { label: 'Soft edges', min: 0, max: 1, step: 0.01, when: is('beams'), hint: 'From a crisp-edged cone to a soft spotlight that fades out at the sides' }),
    R('size', { label: 'Reach', min: 0.05, max: 3, step: 0.005, when: is('beams'), hint: 'How far the light travels' }),
    R('falloff', { label: 'Falloff', min: 0.3, max: 4, step: 0.01, when: is('beams'), hint: 'Low: light stays strong, then stops. High: fades early' }),
    R('count', { label: 'Shafts', min: 1, max: 30, step: 0.1, when: is('beams') }),
    R('sharpness', { label: 'Sharpness', min: 0, max: 1.5, step: 0.01, when: is('beams'), hint: 'Crisp, separate shafts versus a soft cone' }),
    R('fog', { label: 'Fog', min: 0, max: 1, step: 0.01, when: is('beams') }),
    R('fogScale', { label: 'Fog scale', min: 0.2, max: 12, step: 0.05, when: (s) => is('beams')(s) && cur(s).fog > 0 }),
    R('dust', { label: 'Dust', min: 0, max: 2, step: 0.01, when: is('beams'), hint: 'Specks of dust glinting in the light' }),
    R('glow', { label: 'Source glow', min: 0, max: 3, step: 0.01, when: is('beams') }),
    R('seed', { label: 'Seed', min: 0, max: 99, step: 1, integer: true, when: is('beams') }),

    // ---- Chrome blob
    C('color', 'Sky color', is('blob')),
    C('shadowColor', 'Ground color', is('blob')),
    C('rimColor', 'Rim color', is('blob')),
    R('reflect', { label: 'Reflect gradient', min: 0, max: 1, step: 0.01, when: is('blob'), hint: 'Mirrors your gradient instead of the studio sky and ground' }),
    R('blobs', { label: 'Drops', min: 1, max: 5, step: 1, integer: true, when: is('blob'), hint: 'How many drops merge into the blob' }),
    R('orbit', { label: 'Spread', min: 0, max: 1.2, step: 0.01, when: (s) => is('blob')(s) && cur(s).blobs > 1 }),
    R('gooey', { label: 'Gooeyness', min: 0.02, max: 1, step: 0.01, when: (s) => is('blob')(s) && cur(s).blobs > 1, hint: 'How smoothly the drops melt together' }),
    R('wobble', { label: 'Wobble', min: 0, max: 1.5, step: 0.01, when: is('blob') }),
    R('depth', { label: 'Roundness', min: 0.05, max: 1.5, step: 0.01, when: is('blob'), hint: 'Low: a flat puddle with a rounded edge. High: a full sphere' }),
    R('bands', { label: 'Reflections', min: 1, max: 8, step: 0.1, when: is('blob'), hint: 'More horizon lines in the metal' }),
    R('horizon', { label: 'Horizon', min: -0.8, max: 0.8, step: 0.005, when: is('blob') }),
    R('highlight', { label: 'Highlight', min: 0, max: 3, step: 0.01, when: is('blob') }),
    R('rim', { label: 'Rim light', min: 0, max: 3, step: 0.01, when: is('blob') }),
    R('shadow', { label: 'Shadow', min: 0, max: 1, step: 0.01, when: is('blob') }),
    R('angle', { label: 'Rotation', min: -180, max: 180, step: 0.5, unit: '°', when: is('blob') }),
    R('seed', { label: 'Seed', min: 0, max: 99, step: 1, integer: true, when: is('blob') }),

    // ---- Planet
    segmented(store, { path: P('style'), label: 'Surface', when: is('planet'), options: [
      { value: 'swirl', label: 'Marble' }, { value: 'dots', label: 'Dots' }, { value: 'plain', label: 'Plain' }, { value: 'chrome', label: 'Chrome' }, { value: 'prism', label: 'Prism' }, { value: 'voice', label: 'Voice', title: 'A dark glass orb with ribbons of light flowing through it' },
    ] }),
    C('color', 'Light color', (s) => is('planet')(s) && cur(s).style !== 'voice'),
    C('shadowColor', 'Dark color', (s) => is('planet')(s) && cur(s).style !== 'voice'),
    C('color', 'Warm ribbon', style('planet', 'voice')),
    C('shadowColor', 'Cool ribbon', style('planet', 'voice')),
    R('ribbons', { label: 'Ribbon light', min: 0, max: 2, step: 0.01, when: style('planet', 'voice') }),
    C('rimColor', 'Rim color', is('planet')),
    R('reflect', { label: 'Use gradient', min: 0, max: 1, step: 0.01, when: (s) => is('planet')(s) && cur(s).style !== 'voice', hint: 'Colors the surface with your gradient instead of the light and dark colors' }),
    R('scale', { label: 'Pattern size', min: 0.2, max: 4, step: 0.01, when: (s) => is('planet')(s) && cur(s).style !== 'voice', hint: 'How many swirls, bands or dots wrap around the planet' }),
    R('swirl', { label: 'Swirl', min: 0, max: 3, step: 0.01, when: (s) => is('planet')(s) && !['dots', 'voice'].includes(cur(s).style), hint: 'Low: calm bands. High: marbled storms' }),
    R('scale', { label: 'Ribbon width', min: 0.2, max: 2, step: 0.01, when: style('planet', 'voice') }),
    R('swirl', { label: 'Wave height', min: 0, max: 1, step: 0.01, when: style('planet', 'voice') }),
    R('dotSize', { label: 'Dot size', min: 0, max: 1, step: 0.01, when: (s) => is('planet')(s) && cur(s).style === 'dots' }),
    R('fan', { label: 'Lit part', min: 0.05, max: 1, step: 0.01, when: (s) => is('planet')(s) && cur(s).style === 'prism', hint: 'How much of the ball the fan of light fills, on the side facing the light (1: all around)' }),
    R('wobble', { label: 'Wobble', min: 0, max: 2, step: 0.01, when: is('planet'), hint: 'Bends the round outline into a soft, uneven shape' }),
    R('lightAngle', { label: 'Light direction', min: -180, max: 180, step: 1, unit: '°', when: (s) => is('planet')(s) && cur(s).style !== 'voice' }),
    R('lightSide', { label: 'Light from the side', min: 0, max: 1.6, step: 0.01, when: (s) => is('planet')(s) && cur(s).style !== 'voice', hint: '0: lit from the front. 1: half lit. Above 1: lit from behind, a thin crescent' }),
    R('rim', { label: 'Rim light', min: 0, max: 3, step: 0.01, when: is('planet') }),
    R('atmosphere', { label: 'Atmosphere', min: 0, max: 3, step: 0.01, when: is('planet'), hint: 'A soft glow around the edge' }),
    R('gloss', { label: 'Gloss', min: 0, max: 2, step: 0.01, when: (s) => is('planet')(s) && cur(s).style !== 'voice' }),
    R('gap', { label: 'Slice', min: 0, max: 0.5, step: 0.005, when: is('planet'), hint: 'A thin gap across the sphere, like a sliced planet', format: (v) => (v > 0 ? v.toFixed(3) : 'Off') }),
    R('gapPos', { label: 'Slice position', min: -0.95, max: 0.95, step: 0.005, when: (s) => is('planet')(s) && cur(s).gap > 0 }),
    R('tilt', { label: 'Tilt', min: -180, max: 180, step: 0.5, unit: '°', when: is('planet') }),
    R('seed', { label: 'Seed', min: 0, max: 99, step: 1, integer: true, when: is('planet') }),

    // ---- Light line
    note('Drag the orange points on the canvas to shape the line. The ◆ below keyframes the whole shape, so the line can morph over the loop.', { when: is('line') }),
    pointTools,
    C('color', 'Core color', is('line')),
    C('rimColor', 'Rim color', is('line')),
    C('hazeColor', 'Haze color', is('line')),
    R('intensity', { label: 'Intensity', min: 0, max: 4, step: 0.01, when: is('line') }),
    R('core', { label: 'Core', min: 0, max: 3, step: 0.01, when: is('line') }),
    R('size', { label: 'Core width', min: 0.0005, max: 0.05, step: 0.0005, when: is('line') }),
    R('glow', { label: 'Core glow', min: 0.001, max: 0.2, step: 0.001, when: is('line') }),
    R('peak', { label: 'Brightest point', min: -0.2, max: 1.2, step: 0.005, when: is('line'), hint: 'Where along the line the light peaks' }),
    R('fadeIn', { label: 'Fade before', min: 0.01, max: 2, step: 0.01, when: is('line') }),
    R('fadeOut', { label: 'Fade after', min: 0.01, max: 2, step: 0.01, when: is('line') }),
    R('reach', { label: 'Glow reach', min: 0, max: 1, step: 0.01, when: is('line'), hint: 'How far the rim and haze follow the line past its bright part' }),
    R('rimAmount', { label: 'Rim', min: 0, max: 3, step: 0.01, when: is('line') }),
    R('rimWidth', { label: 'Rim width', min: 0.001, max: 0.2, step: 0.001, when: is('line') }),
    R('hazeAmount', { label: 'Haze', min: 0, max: 3, step: 0.01, when: is('line') }),
    R('haze', { label: 'Haze spread', min: 0.01, max: 1, step: 0.005, when: is('line') }),
    R('hazeFalloff', { label: 'Haze falloff', min: 0.3, max: 3, step: 0.01, when: is('line') }),
    segmented(store, { path: P('hazeSide'), label: 'Haze side', when: is('line'), options: [{ value: 1, label: 'Side A' }, { value: -1, label: 'Side B' }] }),
    R('rainbow', { label: 'Rainbow', min: 0, max: 1, step: 0.01, when: is('line'), hint: 'Splits the haze into a spectrum, like light through a prism' }),
    R('fill', { label: 'Fill', min: 0, max: 1, step: 0.01, when: is('line'), hint: 'Lays a color over one side of the line, like the dark side of a planet' }),
    C('fillColor', 'Fill color', (s) => is('line')(s) && cur(s).fill > 0),
    R('fillSoft', { label: 'Fill edge softness', min: 0.001, max: 0.4, step: 0.001, when: (s) => is('line')(s) && cur(s).fill > 0 }),
    R('fillReach', { label: 'Fill reach', min: 0, max: 2, step: 0.01, when: (s) => is('line')(s) && cur(s).fill > 0, hint: 'How far the fill reaches from the line before it fades (0: all the way)', format: (v) => (v > 0 ? v.toFixed(2) : 'All') }),
    segmented(store, { path: P('fillSide'), label: 'Fill side', when: (s) => is('line')(s) && cur(s).fill > 0, options: [{ value: 1, label: 'Side A' }, { value: -1, label: 'Side B' }] }),

    // ---- Light rings
    C('color', 'Line color', is('rings')),
    C('glowColor', 'Glow color', is('rings')),
    C('accent', 'Ends color', is('rings')),
    R('brightness', { label: 'Brightness', min: 0, max: 4, step: 0.01, when: is('rings') }),
    R('count', { label: 'Rings', min: 1, max: 24, step: 1, integer: true, when: is('rings') }),
    R('gap', { label: 'Gap', min: 0.01, max: 0.5, step: 0.001, when: (s) => is('rings')(s) && cur(s).count > 1, hint: 'Space between rings, as a share of the outer one' }),
    R('nest', { label: 'Nest', min: 0, max: 1, step: 0.01, when: (s) => is('rings')(s) && cur(s).count > 1 && !(cur(s).shrink > 0), hint: '0: rings share their middle. 1: smaller rings sit lower, all meeting at the bottom, like arches' }),
    R('shrink', { label: 'Arches', min: 0, max: 0.6, step: 0.005, when: (s) => is('rings')(s) && cur(s).count > 1, hint: 'Above 0: stacked arches, evenly spaced, each smaller than the last by this much', format: (v) => (v > 0 ? v.toFixed(3) : 'Off') }),
    R('squash', { label: 'Squash', min: 0.2, max: 3, step: 0.01, when: is('rings'), hint: 'Below 1 flattens the rings, above 1 makes them taller' }),
    R('rotation', { label: 'Rotation', min: -180, max: 180, step: 0.5, unit: '°', when: is('rings') }),
    R('arc', { label: 'Arc', min: 0.05, max: 1, step: 0.01, when: is('rings'), hint: 'How much of each circle is drawn (1 = all around)' }),
    R('arcAngle', { label: 'Arc middle', min: -180, max: 180, step: 1, unit: '°', when: (s) => is('rings')(s) && cur(s).arc < 1, hint: '-90° is the top' }),
    subhead('Line & glow', { when: is('rings') }),
    R('line', { label: 'Line', min: 0, max: 3, step: 0.01, when: is('rings') }),
    R('width', { label: 'Line width', min: 0.0004, max: 0.02, step: 0.0001, when: is('rings') }),
    R('innerGlow', { label: 'Inner glow', min: 0, max: 3, step: 0.01, when: is('rings'), hint: 'Light falling inward from each line' }),
    R('inner', { label: 'Inner reach', min: 0.002, max: 0.4, step: 0.001, when: is('rings') }),
    R('outerGlow', { label: 'Outer glow', min: 0, max: 3, step: 0.01, when: is('rings') }),
    R('outer', { label: 'Outer reach', min: 0.002, max: 0.4, step: 0.001, when: is('rings') }),
    R('ramp', { label: 'Inner rings brighter', min: 0, max: 1, step: 0.01, when: (s) => is('rings')(s) && cur(s).count > 1, hint: 'Outer rings dim, inner ones bright' }),
    R('ends', { label: 'Bright ends', min: 0, max: 3, step: 0.01, when: is('rings'), hint: 'The lines get brighter away from the middle of the arc (with a full ring: toward the bottom)' }),
    R('warm', { label: 'Ends color', min: 0, max: 1, step: 0.01, when: (s) => is('rings')(s) && cur(s).ends > 0, hint: 'How much the bright ends take the ends color' }),

    // ---- Fireworks
    segmented(store, { path: P('style'), label: 'Shells', when: is('fireworks'), options: [
      { value: 'mixed', label: 'Mixed' }, { value: 'peony', label: 'Peony' }, { value: 'willow', label: 'Willow' }, { value: 'ring', label: 'Ring' },
    ] }),
    C('color', 'Color 1', is('fireworks')),
    C('glowColor', 'Color 2', is('fireworks')),
    C('accent', 'Color 3', is('fireworks')),
    R('brightness', { label: 'Brightness', min: 0, max: 4, step: 0.01, when: is('fireworks') }),
    R('count', { label: 'Shells per loop', min: 1, max: 16, step: 1, integer: true, when: is('fireworks') }),
    R('rays', { label: 'Sparks', min: 16, max: 260, step: 1, integer: true, when: is('fireworks'), hint: 'How many sparks a shell throws out' }),
    R('trail', { label: 'Trail', min: 0.03, max: 1, step: 0.01, when: is('fireworks'), hint: 'How long the line of light behind each spark is' }),
    R('fall', { label: 'Fall', min: 0, max: 2, step: 0.01, when: is('fireworks'), hint: 'How much the sparks droop as they burn out' }),
    R('width', { label: 'Thickness', min: 0.2, max: 4, step: 0.01, when: is('fireworks') }),
    R('glow', { label: 'Glow', min: 0, max: 3, step: 0.01, when: is('fireworks'), hint: 'The light around the sparks, and on the sky as a shell opens' }),
    R('glitter', { label: 'Glitter', min: 0, max: 1, step: 0.01, when: is('fireworks'), hint: 'The trails break into glittering specks' }),
    R('crackle', { label: 'Crackle', min: 0, max: 1, step: 0.01, when: is('fireworks'), hint: 'The sparks flicker as they go out' }),
    R('rockets', { label: 'Rockets', min: 0, max: 1.5, step: 0.01, when: is('fireworks'), hint: 'The streak climbing up before each shell opens' }),
    R('spread', { label: 'Spread across', min: 0, max: 1.4, step: 0.01, when: is('fireworks'), hint: 'How far apart the shells open (1 = the canvas width)' }),
    R('spreadY', { label: 'Spread up & down', min: 0, max: 1, step: 0.01, when: is('fireworks') }),
    R('seed', { label: 'Seed', min: 0, max: 99, step: 1, integer: true, when: is('fireworks'), hint: 'Another show: other places, sizes and order' }),

    // ---- Light ribbon
    segmented(store, { path: P('mode'), label: 'Shape', when: is('ribbon'), options: [
      { value: 'wave', label: 'Wave', title: 'Across the canvas' },
      { value: 'ring', label: 'Ring', title: 'Around a circle' },
    ] }),
    C('color', 'Core color', is('ribbon')),
    C('glowColor', 'Strand color', is('ribbon')),
    C('accent', 'Haze color', is('ribbon')),
    R('brightness', { label: 'Brightness', min: 0, max: 3, step: 0.01, when: is('ribbon'), hint: 'Where many strands meet, the light adds up and takes the core color' }),
    R('strands', { label: 'Strands', min: 1, max: 48, step: 1, integer: true, when: is('ribbon') }),
    R('spread', { label: 'Thickness', min: 0, max: 0.5, step: 0.001, when: is('ribbon'), hint: 'How far apart the strands spread, as a share of the canvas height' }),
    R('twist', { label: 'Twists', min: 0, max: 8, step: 0.05, when: (s) => is('ribbon')(s) && cur(s).mode !== 'ring', hint: 'How many times the ribbon turns over along its length' }),
    R('twist', { label: 'Twists', min: 0, max: 12, step: 1, integer: true, when: (s) => is('ribbon')(s) && cur(s).mode === 'ring', hint: 'How many times the strands cross around the ring' }),
    R('phase', { label: 'Turn', min: -180, max: 180, step: 1, unit: '°', when: is('ribbon'), hint: 'Where along its length the ribbon turns' }),
    R('width', { label: 'Strand width', min: 0.0003, max: 0.01, step: 0.0001, when: is('ribbon') }),
    R('wave', { label: 'Wave height', min: 0, max: 0.4, step: 0.001, when: (s) => is('ribbon')(s) && cur(s).mode !== 'ring' }),
    R('waves', { label: 'Waves', min: 0, max: 6, step: 0.05, when: (s) => is('ribbon')(s) && cur(s).mode !== 'ring' && cur(s).wave > 0 }),
    R('fade', { label: 'End fade', min: 0, max: 1, step: 0.01, when: (s) => is('ribbon')(s) && cur(s).mode !== 'ring', hint: 'The ends fade out and thin' }),
    R('head', { label: 'Light trail', min: 0, max: 1, step: 0.01, when: (s) => is('ribbon')(s) && cur(s).mode !== 'ring', hint: 'Starts the ribbon at a bright head on its left end and fades it, spreading, toward the other, like a light dragged through a long exposure' }),
    R('wobble', { label: 'Wobble', min: 0, max: 0.4, step: 0.001, when: (s) => is('ribbon')(s) && cur(s).mode === 'ring', hint: 'How far the ring bends in and out' }),
    R('wobbleCount', { label: 'Wobbles', min: 1, max: 12, step: 1, integer: true, when: (s) => is('ribbon')(s) && cur(s).mode === 'ring' && cur(s).wobble > 0 }),
    R('offset', { label: 'Offset', min: 0, max: 0.5, step: 0.001, when: (s) => is('ribbon')(s) && cur(s).mode === 'ring', hint: 'Shifts the strands one way, so the ring opens up into a tube on one side' }),
    R('offsetAngle', { label: 'Offset angle', min: -180, max: 180, step: 1, unit: '°', when: (s) => is('ribbon')(s) && cur(s).mode === 'ring' && cur(s).offset > 0 }),
    R('rotation', { label: 'Rotation', min: -180, max: 180, step: 0.5, unit: '°', when: is('ribbon') }),
    R('arc', { label: 'Ring drawn', min: 0.2, max: 1, step: 0.01, when: (s) => is('ribbon')(s) && cur(s).mode === 'ring', hint: 'How much of the circle the ring goes round. Below 1 it stays open, its ends tapering', format: (v) => (v >= 1 ? 'Closed' : `${Math.round(v * 100)}%`) }),
    R('gapAngle', { label: 'Gap angle', min: -180, max: 180, step: 1, unit: '°', when: (s) => is('ribbon')(s) && cur(s).mode === 'ring' && cur(s).arc < 1 }),
    R('spiral', { label: 'Spiral', min: -0.6, max: 0.6, step: 0.01, when: (s) => is('ribbon')(s) && cur(s).mode === 'ring' && cur(s).arc < 1, hint: 'The open ring winds outward (or inward), so its ends pass each other' }),
    R('fray', { label: 'Frayed ends', min: 0, max: 1, step: 0.01, when: (s) => is('ribbon')(s) && cur(s).mode === 'ring' && cur(s).arc < 1, hint: 'The strands end at different places and spread apart, like a ribbon coming loose' }),
    subhead('Strands & haze', { when: is('ribbon') }),
    R('depth', { label: 'Depth', min: 0, max: 1, step: 0.01, when: is('ribbon'), hint: 'Strands turned toward you are brighter than the ones behind' }),
    R('wander', { label: 'Wander', min: 0, max: 1, step: 0.01, when: is('ribbon'), hint: 'Each strand drifts a little on its own path' }),
    R('dots', { label: 'Particles', min: 0, max: 1, step: 0.01, when: is('ribbon'), hint: 'Draws the strands as rows of fine dots' }),
    R('dotCount', { label: 'Particles along', min: 20, max: 2000, step: 1, integer: true, when: (s) => is('ribbon')(s) && cur(s).dots > 0 }),
    R('haze', { label: 'Haze', min: 0, max: 2, step: 0.01, when: is('ribbon') }),
    R('hazeSize', { label: 'Haze size', min: 0, max: 0.4, step: 0.001, when: (s) => is('ribbon')(s) && cur(s).haze > 0 }),
    R('dust', { label: 'Particles in haze', min: 0, max: 1, step: 0.01, when: is('ribbon'), hint: 'The haze and the faint strands break into fine specks of light' }),

    // ---- Glass stack
    C('color', 'Light color', is('pills')),
    C('accent', 'Glass color', is('pills')),
    C('glowColor', 'Glow & rim color', is('pills')),
    R('count', { label: 'Pills', min: 1, max: 12, step: 1, integer: true, when: is('pills') }),
    R('height', { label: 'Pill height', min: 0.08, max: 1, step: 0.005, when: is('pills'), hint: 'As a share of its width (1: a round button)' }),
    R('step', { label: 'Spacing', min: 0.3, max: 2, step: 0.005, when: (s) => is('pills')(s) && cur(s).count > 1, hint: 'Below 1 the pills overlap' }),
    R('depth', { label: 'Thickness', min: 0, max: 0.2, step: 0.001, when: is('pills') }),
    R('shelf', { label: 'Inner shelf', min: 0, max: 0.5, step: 0.005, when: is('pills'), hint: 'The bottom of the slab seen through the glass' }),
    R('taper', { label: 'Taper', min: -0.6, max: 0.6, step: 0.005, when: (s) => is('pills')(s) && cur(s).count > 1, hint: 'Lower pills narrower (or, below 0, wider)' }),
    R('corner', { label: 'Roundness', min: 0, max: 1, step: 0.01, when: is('pills'), hint: '1: pill ends. 0: square corners' }),
    R('rotation', { label: 'Rotation', min: -180, max: 180, step: 0.5, unit: '°', when: is('pills') }),
    subhead('Light', { when: is('pills') }),
    R('lightPos', { label: 'Light reaches', min: -0.3, max: 1.3, step: 0.005, when: is('pills'), hint: 'How far across the pills the light falls' }),
    R('lightSoft', { label: 'Softness', min: 0.01, max: 0.8, step: 0.005, when: is('pills') }),
    R('slant', { label: 'Slant', min: -1, max: 1, step: 0.01, when: is('pills'), hint: 'Tilts the edge of the light' }),
    R('core', { label: 'Light edge', min: 0, max: 1.5, step: 0.01, when: is('pills'), hint: 'How far the light color reaches before the glass color takes over' }),
    R('pale', { label: 'Paler top', min: 0, max: 1, step: 0.01, when: (s) => is('pills')(s) && cur(s).count > 1, hint: 'The top pill takes more of the light color' }),
    R('fall', { label: 'Light falls off', min: -0.5, max: 0.5, step: 0.005, when: (s) => is('pills')(s) && cur(s).count > 1, hint: 'Lower pills catch less of the light, as if it came from above (below 0: from below)' }),
    R('body', { label: 'Glass darkness', min: 0, max: 1, step: 0.01, when: is('pills'), hint: 'How much the glass hides what is behind it' }),
    R('shade', { label: 'Dark tint', min: 0, max: 0.2, step: 0.001, when: is('pills'), hint: 'The dark side takes a little of the glass color' }),
    R('rim', { label: 'Rims', min: 0, max: 3, step: 0.01, when: is('pills') }),
    R('reflections', { label: 'Reflections', min: 0, max: 2, step: 0.01, when: is('pills'), hint: 'Soft curved reflections inside the far end' }),
    R('glow', { label: 'Glow', min: 0, max: 3, step: 0.01, when: is('pills') }),
    R('glowSize', { label: 'Glow size', min: 0.001, max: 0.2, step: 0.001, when: (s) => is('pills')(s) && cur(s).glow > 0 }),

    // ---- Motion (all types)
    subhead('Motion', { when: (s) => has(s) && motion(s) }),
    R('floatX', { label: 'Float X', min: 0, max: 0.5, step: 0.001, when: (s) => has(s) && motion(s), hint: 'Drifts on its own path, independent of the background' }),
    R('floatY', { label: 'Float Y', min: 0, max: 0.5, step: 0.001, when: (s) => has(s) && motion(s) }),
    R('floatSpeed', { label: 'Float cycles', min: 1, max: 8, step: 1, integer: true, when: (s) => has(s) && motion(s) && (cur(s).floatX > 0 || cur(s).floatY > 0) }),
    R('pulse', { label: 'Pulse', min: 0, max: 1, step: 0.01, when: (s) => has(s) && motion(s), hint: 'Size (or brightness for lines) breathes' }),
    R('pulseSpeed', { label: 'Pulse cycles', min: 1, max: 8, step: 1, integer: true, when: (s) => has(s) && motion(s) && cur(s).pulse > 0 }),
    R('spin', { label: 'Spin', min: -6, max: 6, step: 1, integer: true, unit: 'turns', when: (s) => is('sun', 'blackhole', 'bubble', 'halo', 'particles', 'blob', 'planet', 'shape3d', 'rings', 'pills', 'ribbon')(s) && motion(s), hint: 'Rotates rays, flare, disk streaks, specks, light, a planet’s surface or a 3D shape around its own axis (a halo’s head circles the ring; a ribbon ring turns its open side and its gap)' }),
    R('tumble', { label: 'Tumble', min: -4, max: 4, step: 1, integer: true, unit: 'turns', when: (s) => is('shape3d')(s) && motion(s), hint: 'Rolls the shape over, face over face' }),
    R('rock', { label: 'Rock', min: 0, max: 45, step: 0.5, unit: '°', when: (s) => is('shape3d')(s) && motion(s), hint: 'Tips back and forth' }),
    R('rockSpeed', { label: 'Rock cycles', min: 1, max: 8, step: 1, integer: true, when: (s) => is('shape3d')(s) && motion(s) && cur(s).rock > 0 }),
    R('speed', { label: 'Stream passes', min: 0, max: 6, step: 1, integer: true, when: (s) => is('particles')(s) && motion(s) && cur(s).layout === 'slab', hint: 'How many times the dots stream off and the faces fold per loop', format: (v) => (v > 0 ? String(v) : 'Still') }),
    R('twinkle', { label: 'Twinkle', min: 0, max: 8, step: 1, integer: true, when: (s) => is('particles')(s) && motion(s), format: (v) => (v > 0 ? String(v) : 'Off') }),
    R('flicker', { label: 'Twinkle depth', min: 0, max: 1, step: 0.01, when: (s) => is('particles')(s) && motion(s) && cur(s).twinkle > 0 }),
    R('speed', { label: 'Speed', min: 1, max: 8, step: 1, integer: true, when: (s) => is('sparks')(s) && motion(s), hint: 'How many times each spark rises per loop' }),
    R('sway', { label: 'Sway', min: 0, max: 0.12, step: 0.001, when: (s) => is('sparks')(s) && motion(s), hint: 'Sparks weave from side to side as they rise' }),
    R('twinkle', { label: 'Twinkle', min: 0, max: 12, step: 0.5, when: (s) => is('sparks')(s) && motion(s), hint: 'How many times each spark flickers on its way up', format: (v) => (v > 0 ? String(v) : 'Off') }),
    R('flicker', { label: 'Twinkle depth', min: 0, max: 1, step: 0.01, when: (s) => is('sparks')(s) && motion(s) && cur(s).twinkle > 0 }),
    R('speed', { label: 'Passes', min: 0, max: 6, step: 1, integer: true, when: (s) => is('streaks')(s) && motion(s), hint: 'How many times each streak slides out and fades per loop', format: (v) => (v > 0 ? String(v) : 'Still') }),
    R('travel', { label: 'Slide', min: 0, max: 2, step: 0.01, when: (s) => is('streaks')(s) && motion(s) && cur(s).speed > 0, hint: 'How far each streak slides, relative to its length' }),
    R('shimmer', { label: 'Shimmer', min: 0, max: 1, step: 0.01, when: (s) => is('streaks')(s) && motion(s), hint: 'The streaks brighten and dim as they go' }),
    R('speed', { label: 'Shimmer', min: 0, max: 6, step: 1, integer: true, when: (s) => is('beams')(s) && motion(s), hint: 'How many times the shafts and fog shift per loop', format: (v) => (v > 0 ? String(v) : 'Still') }),
    R('flow', { label: 'Flow', min: 0, max: 6, step: 1, integer: true, when: (s) => is('planet')(s) && motion(s), hint: 'How many times the surface swirls and the outline wobbles per loop', format: (v) => (v > 0 ? String(v) : 'Still') }),
    R('morph', { label: 'Morph', min: 0, max: 6, step: 1, integer: true, when: (s) => is('blob')(s) && motion(s), hint: 'How many times the drops circle and the surface wobbles per loop', format: (v) => (v > 0 ? String(v) : 'Still') }),
    R('flow', { label: 'Flow', min: -6, max: 6, step: 1, integer: true, when: (s) => is('rings')(s) && motion(s) && cur(s).count > 1, hint: 'How many gaps the rings move outward per loop (below 0: inward)', format: (v) => (v ? String(v) : 'Still') }),
    R('sweep', { label: 'Light sweep', min: 0, max: 1.5, step: 0.01, when: (s) => is('pills')(s) && motion(s), hint: 'The light slides across the pills and back' }),
    R('flow', { label: 'Flow', min: -6, max: 6, step: 1, integer: true, when: (s) => is('ribbon')(s) && motion(s), hint: 'How many times the twist travels along the ribbon per loop', format: (v) => (v ? String(v) : 'Still') }),
    R('waveSpeed', { label: 'Wave motion', min: -6, max: 6, step: 1, integer: true, when: (s) => is('ribbon')(s) && motion(s) && (cur(s).mode === 'ring' ? cur(s).wobble > 0 : cur(s).wave > 0), hint: 'How many times the wave (or a ring’s wobble) rolls along per loop', format: (v) => (v ? String(v) : 'Still') }),
    R('life', { label: 'Burning time', min: 0.08, max: 0.9, step: 0.01, when: (s) => is('fireworks')(s) && motion(s), hint: 'How long each shell burns, as a share of the loop' }),
    R('orbit', { label: 'Particle orbit', min: -4, max: 4, step: 1, integer: true, when: (s) => is('ribbon')(s) && motion(s) && cur(s).mode === 'ring' && cur(s).dust > 0, hint: 'How many times the particles go round the ring per loop (some rings of them twice as fast)', format: (v) => (v ? String(v) : 'Still') }),
    R('twinkle', { label: 'Twinkle', min: 0, max: 1, step: 0.01, when: (s) => is('ribbon')(s) && motion(s) && cur(s).mode === 'ring' && cur(s).dust > 0, hint: 'The particles glint and fade' }),
    R('sweepSpeed', { label: 'Sweep cycles', min: 1, max: 8, step: 1, integer: true, when: (s) => is('pills')(s) && motion(s) && cur(s).sweep > 0 }),
    R('sway', { label: 'Sway', min: 0, max: 0.2, step: 0.001, when: (s) => is('pills')(s) && motion(s), hint: 'The pills slide side to side in a wave' }),
    R('swaySpeed', { label: 'Sway cycles', min: 1, max: 8, step: 1, integer: true, when: (s) => is('pills')(s) && motion(s) && cur(s).sway > 0 }),
    R('sway', { label: 'Sway', min: 0, max: 0.2, step: 0.001, when: (s) => is('line')(s) && motion(s), hint: 'Points wander gently' }),
    R('peakSwing', { label: 'Light travel', min: 0, max: 0.6, step: 0.005, when: (s) => is('line')(s) && motion(s), hint: 'The bright point slides along the line' }),
    R('swaySpeed', { label: 'Sway cycles', min: 1, max: 6, step: 1, integer: true, when: (s) => is('line')(s) && motion(s) && (cur(s).sway > 0 || cur(s).peakSwing > 0) }),
  ];
}
