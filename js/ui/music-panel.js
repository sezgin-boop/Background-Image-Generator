// Motion → Music: pick a sound source, watch the levels, and link settings to the music.

import { h, icon, toast } from './dom.js';
import { slider, note, custom } from './controls.js';
import { AUDIO_BANDS } from '../keyframes.js';

export function musicControls(store, ui) {
  const audio = ui.audio;
  const input = h('input', { type: 'file', accept: 'audio/*', hidden: true });
  const micBtn = h('button', { type: 'button', class: 'btn small grow', title: 'Listen through the microphone (music playing in the room or on this device)' }, icon('mic', 14), 'Microphone');
  const fileBtn = h('button', { type: 'button', class: 'btn small grow', title: 'Play a music file and react to it' }, icon('music', 14), 'Music file…');
  const playBtn = h('button', { type: 'button', class: 'icon-btn small', title: 'Play / pause the music', 'aria-label': 'Play or pause the music' }, icon('pause', 14));
  const stopBtn = h('button', { type: 'button', class: 'icon-btn small', title: 'Stop listening', 'aria-label': 'Stop listening' }, icon('stop', 12));
  const name = h('span', { class: 'music-name' });
  const status = h('div', { class: 'music-status' }, icon('music', 13), name, playBtn, stopBtn);

  const bars = AUDIO_BANDS.map((b) => h('span', { class: 'music-bar', title: b.title }, h('i'), h('small', null, b.label)));
  const meter = h('div', { class: 'music-meter', 'aria-hidden': 'true' }, bars);
  ui.audioMeter = (levels) => {
    AUDIO_BANDS.forEach((b, i) => bars[i].style.setProperty('--lvl', (levels[b.id] || 0).toFixed(3)));
  };

  const fail = (e) => {
    const msg = e?.name === 'NotAllowedError' ? 'Microphone access was blocked. Allow it in the browser’s address bar and try again.' : e?.message || 'That didn’t work.';
    toast(msg, { error: true, ms: 4200 });
  };
  // Music mode is part of Pro.
  const gate = (fn) => () => {
    if (ui.pro && !ui.pro.isPro()) {
      ui.pro.upgrade('Music mode is part of Pro: make your design react to the microphone or your songs.');
      return;
    }
    fn();
  };
  micBtn.addEventListener('click', gate(() => audio.useMic().then(() => toast('Listening to the microphone')).catch(fail)));
  fileBtn.addEventListener('click', gate(() => input.click()));
  input.addEventListener('change', () => {
    const f = input.files?.[0];
    input.value = '';
    if (f) audio.useFile(f).catch(fail);
  });
  playBtn.addEventListener('click', () => audio.togglePlay());
  stopBtn.addEventListener('click', () => audio.stop());

  // One click to get something moving: brighten on the beat, and pulse the first object.
  const quickBtn = h('button', {
    type: 'button', class: 'btn small wide-btn', title: 'Link a few settings to the music (you can change or remove them in the keyframe editor)',
    onclick: gate(() => {
      const k = store.keys;
      if (!k) return;
      const s = store.state;
      const r = (v) => Math.round(v * 1e4) / 1e4;
      const link = (path, meta, range) => {
        if (k.find(path)) return;
        const tr = k.newTrack(path, meta);
        if (!tr) return;
        tr.mode = 'audio';
        tr.audio = { band: range.band, from: r(range.from), to: r(range.to) };
      };
      link('adjust.exposure', { label: 'Exposure', min: -3, max: 3, step: 0.01 }, { band: 'bass', from: s.adjust.exposure, to: Math.min(3, s.adjust.exposure + 0.3) });
      const i = s.elements.findIndex((e) => e.on && e.type !== 'line');
      if (i >= 0) link(`elements.${i}.size`, { label: 'Size', min: 0.01, max: 1.2 }, { band: 'bass', from: s.elements[i].size, to: Math.min(1.2, s.elements[i].size * 1.3) });
      else link('distort.warp', { label: 'Warp', min: 0, max: 1.5 }, { band: 'mid', from: s.distort.warp, to: Math.min(1.5, s.distort.warp + 0.35) });
      link('effects.glow', { label: 'Glow', min: 0, max: 2 }, { band: 'high', from: s.effects.glow, to: Math.min(2, s.effects.glow + 0.6) });
      k.changed();
      ui.openKeyEditor?.();
      ui.onAudioTrack?.();
    }),
  }, icon('sparkles', 14), 'Pulse to the beat');

  const el = h('div', { class: 'ctl music' }, h('div', { class: 'palette-tools' }, micBtn, fileBtn, input), status, meter);
  const on = () => audio.active;
  return [
    custom(el, {
      sync() {
        const a = audio.active;
        status.hidden = !a;
        meter.hidden = !a;
        name.textContent = audio.info.name || '';
        playBtn.hidden = audio.info.kind !== 'file';
        playBtn.replaceChildren(icon(audio.info.playing ? 'pause' : 'play', 14));
        micBtn.classList.toggle('active', audio.info.kind === 'mic');
      },
    }),
    slider(store, { path: 'anim.audioGain', label: 'Sensitivity', min: 0.2, max: 3, step: 0.01, when: on, hint: 'How strongly the design reacts' }),
    slider(store, { path: 'anim.audioSmooth', label: 'Smoothing', min: 0, max: 1, step: 0.01, when: on, hint: 'Low: snappy, flickers with every hit. High: glides' }),
    custom(h('div', { class: 'ctl' }, quickBtn)),
    note('Right-click any ◆ and choose “React to music” to link a setting to the bass, mids, highs or volume. Exports and live wallpapers use each setting’s quiet value.'),
  ];
}
