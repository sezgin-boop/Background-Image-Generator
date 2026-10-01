// Sound for the landing sketch, made from its timeline: a soft pencil scratch under every stroke and
// word (placed left or right where it's drawn), a warm pad, a gentle swell as the page comes alive
// and a quiet glassy arpeggio when it's real. Kept low and smooth (peaks around -9 dBFS).
//
//   import { makeSound, wav } from './sound.mjs';
//   fs.writeFileSync('sound.wav', wav(makeSound(timeline)));

const SR = 48000;

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) / 4294967296) * 2 - 1;
  };
}

/** RBJ biquad, in place. */
function biquad(x, type, f0, q) {
  const w = (2 * Math.PI * f0) / SR;
  const cos = Math.cos(w);
  const alpha = Math.sin(w) / (2 * q);
  let b0, b1, b2;
  if (type === 'band') [b0, b1, b2] = [alpha, 0, -alpha];
  else if (type === 'high') [b0, b1, b2] = [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2];
  else [b0, b1, b2] = [(1 - cos) / 2, 1 - cos, (1 - cos) / 2];
  const a0 = 1 + alpha;
  const a1 = -2 * cos;
  const a2 = 1 - alpha;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const y = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1;
    x1 = x[i];
    y2 = y1;
    y1 = y;
    x[i] = y;
  }
  return x;
}

/** Smooth random 0..1 at `rate` Hz (for the grain of a pencil on paper). */
function grain(n, rate, rand) {
  const out = new Float32Array(n);
  const step = SR / rate;
  let a = Math.abs(rand());
  let b = Math.abs(rand());
  for (let i = 0; i < n; i++) {
    const k = (i % step) / step;
    if (i % Math.round(step) === 0 && i) {
      a = b;
      b = Math.abs(rand());
    }
    const s = k * k * (3 - 2 * k);
    out[i] = a + (b - a) * s;
  }
  return out;
}

function add(L, R, x, at, gain, pan = 0) {
  const start = Math.round(at * SR);
  const gl = gain * Math.cos(((pan + 1) * Math.PI) / 4);
  const gr = gain * Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < x.length; i++) {
    const j = start + i;
    if (j < 0 || j >= L.length) continue;
    L[j] += x[i] * gl;
    R[j] += x[i] * gr;
  }
}

/** A pencil stroke: band-limited noise with paper grain; strong as the pen lands, easing off. */
function scratch(dur, { seed, writing = false, bright = 1 }) {
  const rand = rng(seed);
  const n = Math.round((dur + 0.08) * SR);
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = rand();
  biquad(x, 'high', 700, 0.7);
  biquad(x, 'band', (writing ? 2300 : 3100) * bright, 0.75);
  biquad(x, 'low', 6500, 0.7);
  const g = grain(n, writing ? 38 : 55, rand);
  const phase = Math.abs(rand()) * 6.28;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const u = Math.min(1, t / dur);
    const attack = Math.min(1, t / 0.012);
    const body = Math.pow(1 - u, 0.9) * 0.75 + 0.25; // the pen slows down, the sound softens
    const release = t > dur ? Math.max(0, 1 - (t - dur) / 0.08) : 1;
    // handwriting: little letter strokes, about 6 a second
    const letters = writing ? 0.45 + 0.55 * Math.pow(Math.abs(Math.sin(t * Math.PI * 6.2 + phase)), 0.6) : 1;
    x[i] *= attack * body * release * (0.35 + 0.65 * g[i]) * letters;
  }
  return x;
}

function bell(freq, { decay = 2.6, seed = 1 } = {}) {
  const n = Math.round((decay * 2.2) * SR);
  const x = new Float32Array(n);
  const parts = [[1, 1], [2.01, 0.35], [3.02, 0.12]];
  const det = 1 + (rng(seed)() * 0.0015);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const env = Math.min(1, t / 0.025) * Math.exp(-t / (decay * 0.45));
    let v = 0;
    for (const [m, a] of parts) v += a * Math.sin(2 * Math.PI * freq * m * det * t) * Math.exp(-t * (m - 1) * 0.9);
    x[i] = v * env;
  }
  return x;
}

/** Soft room: a few feedback combs and allpasses (Schroeder), mixed in quietly. */
function reverb(L, R, wet) {
  const combs = [1557, 1617, 1491, 1422];
  const aps = [225, 556];
  const run = (input, spread) => {
    const out = new Float32Array(input.length);
    for (const c of combs) {
      const d = c + spread;
      const buf = new Float32Array(d);
      let lp = 0;
      for (let i = 0; i < input.length; i++) {
        const y = buf[i % d];
        lp = y * 0.7 + lp * 0.3; // damping
        buf[i % d] = input[i] + lp * 0.8;
        out[i] += y * 0.25;
      }
    }
    for (const a of aps) {
      const buf = new Float32Array(a);
      for (let i = 0; i < out.length; i++) {
        const b = buf[i % a];
        const y = -out[i] + b;
        buf[i % a] = out[i] + b * 0.5;
        out[i] = y;
      }
    }
    return out;
  };
  const rl = run(L, 0);
  const rr = run(R, 23);
  for (let i = 0; i < L.length; i++) {
    L[i] += rl[i] * wet;
    R[i] += rr[i] * wet;
  }
}

export function makeSound(tl) {
  const n = Math.round((tl.duration + 0.5) * SR);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  let seed = 7;

  // Pencil: every stroke and word, quieter for small marks, placed where it's drawn.
  for (const s of tl.strokes) {
    const size = Math.min(1.2, Math.max(0.35, s.len / 500));
    const gain = (s.group === 'notes' ? 0.05 : 0.065) * size;
    add(L, R, scratch(s.dur, { seed: seed++, bright: 0.9 + (seed % 5) * 0.05 }), s.start, gain, (s.x - 0.5) * 0.8);
  }
  for (const w of tl.words) {
    const gain = Math.min(0.07, 0.03 + w.w / 9000);
    add(L, R, scratch(w.dur, { seed: seed++, writing: true }), w.start, gain, (w.x - 0.5) * 0.8);
  }
  reverb(L, R, 0.22);

  // Warm pad (A major, open voicing), fading in, lifting as the page comes alive, fading out.
  const reveal = tl.reveal.bg;
  const chord = [110, 164.81, 220, 277.18, 329.63];
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const fadeIn = Math.min(1, t / 2.5);
    const lift = 0.55 + 0.45 * Math.min(1, Math.max(0, (t - (reveal - 0.3)) / 1.6));
    const fadeOut = Math.min(1, Math.max(0, (tl.duration - t) / 2.6));
    const env = fadeIn * lift * fadeOut;
    let v = 0;
    chord.forEach((f, k) => {
      const wob = 1 + 0.0018 * Math.sin(t * (0.21 + k * 0.07) * 6.28);
      v += Math.sin(2 * Math.PI * f * wob * t + k) * (k === 0 ? 0.7 : 1) + 0.18 * Math.sin(2 * Math.PI * f * 2 * t + k * 2);
    });
    const s = v * env * 0.012;
    L[i] += s;
    R[i] += s;
  }

  // The swell as the colour blooms in: noise brightening from low to high, then fading.
  {
    const dur = 1.6;
    const m = Math.round(dur * SR);
    const rand = rng(99);
    const x = new Float32Array(m);
    for (let i = 0; i < m; i++) x[i] = rand();
    const parts = 8; // sweep the band upwards in steps, crossfaded
    const out = new Float32Array(m);
    for (let p = 0; p < parts; p++) {
      const seg = biquad(Float32Array.from(x), 'band', 350 * Math.pow(9, p / (parts - 1)), 0.9);
      for (let i = 0; i < m; i++) {
        const u = i / m;
        const w = Math.max(0, 1 - Math.abs(u * (parts - 1) - p));
        out[i] += seg[i] * w;
      }
    }
    for (let i = 0; i < m; i++) out[i] *= Math.pow(Math.sin((Math.PI * i) / m), 2);
    add(L, R, out, reveal - 0.7, 0.05, 0);
  }

  // A quiet glassy arpeggio as it turns real (E5 A5 C#6 E6), left to right.
  [[659.25, 0], [880, 0.28], [1108.73, 0.56], [1318.51, 0.84]].forEach(([f, dt], k) => {
    add(L, R, bell(f, { seed: 40 + k }), reveal + 0.75 + dt, 0.022, -0.35 + k * 0.23);
  });
  reverb(L, R, 0.12);

  // Master: gentle fade at the very end, soft limiting, peaks around -9 dBFS.
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const tail = Math.min(1, Math.max(0, (tl.duration + 0.4 - t) / 0.6));
    L[i] = Math.tanh(L[i] * tail * 1.2);
    R[i] = Math.tanh(R[i] * tail * 1.2);
    peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  }
  const g = peak > 0 ? 0.355 / peak : 1;
  for (let i = 0; i < n; i++) {
    L[i] *= g;
    R[i] *= g;
  }
  return { L, R, sampleRate: SR };
}

/** 16-bit stereo WAV. */
export function wav({ L, R, sampleRate }) {
  const n = L.length;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 4, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i])) * 32767), 46 + i * 4);
  }
  return buf;
}
