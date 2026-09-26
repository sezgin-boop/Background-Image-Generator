"""Hueloop sneak peek soundtrack: synthesized from scratch for the 13-second vertical edit.

    python3 trailer/sneak-peek/soundtrack.py [out.wav]     (needs numpy and scipy)

128.6 BPM, so a beat is exactly 14 frames at 30 fps and every hit lands on a cut: the spark's
chime, a note for each opening line, a riser and impact at the ignition, a groove under the curve
and the fast cuts, a drop for "Coming soon", and an impact as the spark lands in the logo.
The instruments are the trailer's (../soundtrack.py).
"""

import sys
import wave

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

SR = 48000
DUR = 13.0
N = int(SR * DUR)
rng = np.random.default_rng(7)

buses = {name: np.zeros((2, N)) for name in ('music', 'drums', 'fx')}
send = np.zeros((2, N))  # to the reverb


def hz(note):
    return 440.0 * 2 ** ((note - 69) / 12)


NOTE = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11}


def m(name):
    """'A4' -> MIDI number."""
    return 12 * (int(name[-1]) + 1) + NOTE[name[:-1]]


def lowpass(x, f, order=2):
    return sosfilt(butter(order, f, fs=SR, output='sos'), x, axis=-1)


def highpass(x, f, order=2):
    return sosfilt(butter(order, f, btype='high', fs=SR, output='sos'), x, axis=-1)


def bandpass(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], btype='band', fs=SR, output='sos'), x, axis=-1)


def add(bus, t0, sig, pan=0.0, gain=1.0, verb=0.0):
    """Mix a mono or stereo signal into a bus at t0 seconds, with a reverb send."""
    if sig.ndim == 1:
        a = (pan + 1) * np.pi / 4
        sig = np.stack([sig * np.cos(a), sig * np.sin(a)]) * np.sqrt(2)
    i0 = int(round(t0 * SR))
    if i0 >= N:
        return
    j0 = max(0, -i0)
    n = min(sig.shape[1] - j0, N - max(i0, 0))
    if n <= 0:
        return
    part = sig[:, j0:j0 + n] * gain
    buses[bus][:, max(i0, 0):max(i0, 0) + n] += part
    if verb:
        send[:, max(i0, 0):max(i0, 0) + n] += part * verb


def times(n):
    return np.arange(n) / SR


# ---- Instruments

def pad(notes, dur, cutoff=1600, attack=1.0, release=1.5, detune=0.09, hp=0):
    """Detuned band-limited saws, low-passed, with a slow swell."""
    n = int(dur * SR)
    t = times(n)
    out = np.zeros((2, n))
    for note in notes:
        f0 = hz(note)
        for ch in (0, 1):
            for d in (-detune, 0.0, detune):
                f = f0 * 2 ** ((d + (0.025 if ch else -0.025)) / 12)
                ph = rng.uniform(0, 2 * np.pi)
                k_max = int(min(40, (min(cutoff * 3, 16000)) // f))
                for k in range(1, max(k_max, 1) + 1):
                    out[ch] += np.sin(2 * np.pi * f * k * t + ph * k) / k
    out = lowpass(out, cutoff)
    if hp:
        out = highpass(out, hp)
    env = np.clip(np.minimum(t / attack, (dur - t) / release), 0, 1) ** 1.5
    return out * env / (len(notes) * 3)


def pluck(note, dur=1.2, decay=0.35, bright=1.0):
    n = int(dur * SR)
    t = times(n)
    f = hz(note)
    s = np.sin(2 * np.pi * f * t) + 0.35 * bright * np.sin(4 * np.pi * f * t) * np.exp(-t / (decay * 0.4)) + 0.12 * bright * np.sin(6 * np.pi * f * t) * np.exp(-t / (decay * 0.25))
    env = np.minimum(1, t / 0.004) * np.exp(-t / decay)
    return s * env


def bell(f, dur=3.0, decay=0.9):
    """Inharmonic partials: a glassy chime (the spark)."""
    t = times(int(dur * SR))
    s = np.zeros_like(t)
    for r, a in ((1, 1.0), (2.76, 0.45), (5.4, 0.22), (8.93, 0.1), (13.3, 0.05)):
        s += a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * (0.6 + r * 0.5) / decay)
    return s * np.minimum(1, t / 0.002)


def kick(gain=1.0):
    t = times(int(0.6 * SR))
    f = 44 + 120 * np.exp(-t / 0.035)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.28)
    click = highpass(rng.normal(size=t.size), 1500) * np.exp(-t / 0.004) * 0.25
    return np.tanh((s + click) * 1.6) * gain


def hat(open_=False):
    t = times(int((0.35 if open_ else 0.12) * SR))
    s = highpass(rng.normal(size=t.size), 7500, 4) * np.exp(-t / (0.11 if open_ else 0.022))
    return s * 0.5


def clap():
    t = times(int(0.5 * SR))
    env = sum(np.exp(-np.clip(t - d, 0, None) / 0.007) * (t >= d) for d in (0, 0.011, 0.023)) + 0.5 * np.exp(-t / 0.13)
    return bandpass(rng.normal(size=t.size), 900, 3200) * env * 0.55


def crash(dur=2.2):
    t = times(int(dur * SR))
    s = highpass(rng.normal(size=(2, t.size)), 3500, 2) * np.exp(-t / 0.7)
    return s * 0.35


def boom(dur=3.0, gain=1.0):
    """Impact: a sub drop, a noise burst and a click."""
    t = times(int(dur * SR))
    f = 30 + 70 * np.exp(-t / 0.25)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.9)
    burst = lowpass(rng.normal(size=t.size), 1800) * np.exp(-t / 0.18) * 0.7
    return np.tanh((sub + burst) * 1.4) * gain


def riser(dur, top=7000):
    """Filtered noise sweeping up, with a rising tone underneath; ends at full level."""
    n = int(dur * SR)
    t = times(n)
    noise = rng.normal(size=n)
    out = np.zeros(n)
    hop = 1024
    for i in range(0, n, hop):
        p = i / n
        c = 250 * (top / 250) ** p
        seg = noise[max(0, i - 256):i + hop]
        y = bandpass(seg, c * 0.7, min(c * 1.4, SR / 2 - 100))
        out[i:i + hop] = y[-min(hop, n - i):]
    f = 110 * 2 ** (3 * t / dur)
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.25
    env = (t / dur) ** 2.2
    return (out * 1.4 + tone) * env


def whoosh(dur=0.7, lo=300, hi=4000, down=True):
    n = int(dur * SR)
    t = times(n)
    noise = rng.normal(size=n)
    out = np.zeros(n)
    hop = 512
    for i in range(0, n, hop):
        p = i / n
        c = hi * (lo / hi) ** p if down else lo * (hi / lo) ** p
        seg = noise[max(0, i - 256):i + hop]
        y = bandpass(seg, c * 0.6, min(c * 1.6, SR / 2 - 100))
        out[i:i + hop] = y[-min(hop, n - i):]
    env = np.sin(np.pi * t / dur) ** 2
    return out * env * 0.9


def blip(f=2200):
    t = times(int(0.05 * SR))
    return (np.sin(2 * np.pi * f * t) * np.exp(-t / 0.008) + highpass(rng.normal(size=t.size), 3000) * np.exp(-t / 0.002) * 0.3) * 0.5


def bass_note(note, dur):
    t = times(int(dur * SR))
    f = hz(note)
    s = sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, 9))
    s = lowpass(s, 380)
    env = np.minimum(1, t / 0.005) * np.exp(-t / 0.3)
    return s * env


# ---- The arrangement, in comp frames (30 fps). A beat is 14 frames.

FPS = 30
BEAT = 14 / FPS


def f(frame):
    return frame / FPS


AM = [m('A2'), m('E3'), m('A3'), m('C4'), m('E4')]
F = [m('F2'), m('C3'), m('A3'), m('C4'), m('E4')]
C = [m('C3'), m('G3'), m('C4'), m('E4'), m('G4')]
G = [m('G2'), m('D3'), m('B3'), m('D4'), m('G4')]
FMAJ9 = [m('F2'), m('C3'), m('A3'), m('E4'), m('G4'), m('A4')]
ROOTS = [(112, m('A1'), AM), (154, m('F1'), F), (182, m('C2'), C), (224, m('G1'), G)]

# 1. The void: a low drone, the spark's chime, a note for each line.
add('music', 0, pad([m('A1'), m('E2'), m('A2')], f(95), cutoff=320, attack=1.2, release=0.2), gain=0.3, verb=0.2)
add('fx', f(3), bell(hz(m('E7')), 2.0, 0.35), gain=0.2, verb=0.8)
for frame, note in ((7, 'A4'), (21, 'C5'), (35, 'E5')):
    add('music', f(frame), pluck(m(note), 1.6, decay=0.5, bright=0.7), gain=0.24, verb=0.6)
for note in ('F3', 'A3', 'C4', 'E4'):
    add('music', f(49), pluck(m(note), 2.4, decay=0.9, bright=0.5), gain=0.15, verb=0.8)

# 2. Ignition: a riser into an impact.
add('fx', f(56), riser(f(35), 8000), gain=0.4)
add('fx', f(91), boom(2.5), gain=0.9, verb=0.35)
add('fx', f(91), crash(2.2), gain=0.8, verb=0.4)
add('fx', f(88), whoosh(0.6, 250, 6000), gain=0.35)
add('music', f(91), pad(FMAJ9, f(21) + 0.6, cutoff=2600, attack=0.05, release=0.5, hp=100), gain=0.8, verb=0.5)

# 3–4. The groove: under the curve, then the fast cuts (16th hats).
kicks = []
for k in range(10):
    frame = 112 + 14 * k
    t = f(frame)
    kicks.append(t)
    add('drums', t, kick(), gain=0.95)
    if k % 2 == 1:
        add('drums', t, clap(), gain=0.55, verb=0.15)
    add('drums', t + BEAT / 2, hat(open_=k % 4 == 3), gain=0.35, pan=0.25)
    if frame >= 182:
        for q in (0.25, 0.75):
            add('drums', t + BEAT * q, hat(), gain=0.22, pan=-0.25)
    root, chord = [(r, c) for (s, r, c) in ROOTS if s <= frame][-1]
    for q in (0.0, 0.5):
        add('music', t + BEAT * q, bass_note(root + (12 if q else 0), 0.25), gain=0.5)
    tones = [n + 24 for n in chord[2:]] + [chord[3] + 36]
    for q in range(4):
        add('music', t + BEAT * q / 4, pluck(tones[(k * 4 + q) % len(tones)], 0.4, decay=0.12), gain=0.055, pan=np.sin((k * 4 + q) * 0.7) * 0.7, verb=0.4)
for start, root, chord in ROOTS:
    end = min([s for (s, _, _) in ROOTS if s > start] + [252])
    add('music', f(start), pad(chord, f(end - start) + 0.3, cutoff=1500, attack=0.05, release=0.3, hp=150), gain=0.35, verb=0.35)
add('fx', f(112), crash(1.5), gain=0.5, verb=0.3)
add('fx', f(126), blip(2400), gain=0.7, pan=0.3)  # the cursor grabs the curve
add('fx', f(126), whoosh(f(49), 500, 2500, down=False), gain=0.08, pan=0.3)
for frame in (182, 196, 210, 224, 238):  # the fast cuts
    add('fx', f(frame), whoosh(0.3, 500, 7000), gain=0.22)
add('fx', f(182), crash(1.2), gain=0.6, verb=0.3)
for i in range(8):  # roll into the drop
    add('drums', f(238) + i * BEAT / 8 * 2, clap(), gain=0.1 + 0.04 * i)

# 5. "Coming soon": the drums drop out; a deep hit and a wide chord.
add('fx', f(252), boom(3.0, 1.0), verb=0.5)
add('fx', f(252), bell(hz(m('A5')), 2.5, 1.2), gain=0.18, verb=0.9)
add('music', f(252), pad(AM + [m('B4'), m('E5')], f(56) + 0.8, cutoff=2200, attack=0.4, release=0.8, hp=90), gain=0.8, verb=0.7)
add('music', f(252), bass_note(m('A1'), 2.5) * np.exp(-times(int(2.5 * SR)) / 1.4), gain=0.55)

# 6. Finale: a riser, the spark lands in the logo, a bright chord to the end.
add('fx', f(298), riser(f(31), 9000), gain=0.45)
add('fx', f(308), whoosh(f(21), 400, 7000, down=False), gain=0.3, pan=-0.4)
add('fx', f(329), boom(3.0, 1.0), verb=0.45)
add('fx', f(329), crash(3.0), gain=0.85, verb=0.5)
add('fx', f(329), bell(hz(m('E7')), 2.5, 1.0), gain=0.28, verb=0.9)
add('music', f(329), pad(FMAJ9 + [m('C5'), m('E5')], DUR - f(329), cutoff=3200, attack=0.03, release=1.0, hp=90), gain=1.1, verb=0.6)
add('music', f(329), bass_note(m('F1'), 2.0) * np.exp(-times(int(2.0 * SR)) / 1.5), gain=0.7)
arp_f = [m(n) for n in ('F5', 'A5', 'C6', 'E6', 'G6', 'E6', 'C6', 'A5')]
for k in range(12):
    add('music', f(343) + k * BEAT / 2, pluck(arp_f[k % 8], 0.6, decay=0.2), gain=0.06, pan=np.sin(k * 0.9) * 0.6, verb=0.7)
add('fx', f(343), blip(3200), gain=0.4)  # "Follow for launch" pops

# ---- Mix

# The kick ducks the music (sidechain).
t_all = times(N)
duck = np.ones(N)
for kt in kicks:
    i = int(kt * SR)
    seg = t_all[: min(N - i, int(0.3 * SR))]
    duck[i:i + seg.size] = np.minimum(duck[i:i + seg.size], 1 - 0.55 * np.exp(-seg / 0.09))
buses['music'] *= duck

# Reverb: a decaying stereo noise tail.
ir_t = times(int(2.8 * SR))
ir = rng.normal(size=(2, ir_t.size)) * np.exp(-ir_t * 6.9 / 2.8)
ir = lowpass(ir, 6000)
ir /= np.sqrt((ir ** 2).sum(axis=1, keepdims=True))
wet = np.stack([fftconvolve(send[c], ir[c])[:N] for c in (0, 1)])

master = buses['music'] * 0.9 + buses['drums'] * 0.8 + buses['fx'] * 0.9 + wet * 0.5
master = highpass(master, 28)
fade = np.clip((DUR - 0.02 - t_all) / 0.35, 0, 1)
master *= fade
# Gentle peak limiting: level the loudest hits, keep the quiet opening quiet.
peak = np.percentile(np.abs(master), 99.95)
master = np.tanh(master / peak * 0.8) / np.tanh(0.8)
master *= 0.89 / np.max(np.abs(master))  # -1 dBFS

out = sys.argv[1] if len(sys.argv) > 1 else 'hueloop-sneak-peek.wav'
pcm = (np.clip(master.T, -1, 1) * 32767).astype('<i2')
with wave.open(out, 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print('wrote', out)
