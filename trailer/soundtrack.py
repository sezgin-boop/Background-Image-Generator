"""Hueloop trailer soundtrack: synthesized from scratch, cut to the trailer's 120 BPM edit.

    python3 trailer/soundtrack.py [out.wav]     (needs numpy and scipy)

A dark drone and single notes for the opening lines, a riser into the ignition, a 120 BPM groove
under the montage and the four steps (UI clicks in the studio, chimes on the export checkmarks),
then a riser and impact as the spark lands in the logo. Every hit sits on the trailer's cuts.
"""

import sys
import wave

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

SR = 48000
DUR = 48.0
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


# ---- The arrangement (seconds). Beats fall on 13.5 + 0.5 k.

BEAT = 0.5
AM = [m('A2'), m('E3'), m('A3'), m('C4'), m('E4')]
F = [m('F2'), m('C3'), m('A3'), m('C4'), m('E4')]
C = [m('C3'), m('G3'), m('C4'), m('E4'), m('G4')]
G = [m('G2'), m('D3'), m('B3'), m('D4'), m('G4')]
FMAJ9 = [m('F2'), m('C3'), m('A3'), m('E4'), m('G4'), m('A4')]
ROOT = {id(AM): m('A1'), id(F): m('F1'), id(C): m('C2'), id(G): m('G1')}

# 1. The void: a low drone, a chime as the spark appears, a note for each line.
add('music', 0.0, pad([m('A1'), m('E2'), m('A2')], 7.6, cutoff=320, attack=2.5, release=0.3), gain=0.28, verb=0.2)
add('fx', 0.28, bell(hz(m('E7')), 2.0, 0.35), gain=0.2, pan=0.0, verb=0.8)
for at, note in ((1.0, 'A4'), (1.8, 'C5'), (2.6, 'E5')):
    add('music', at, pluck(m(note), 2.4, decay=0.7, bright=0.6), gain=0.22, pan=(-0.3 if note == 'A4' else 0.3 if note == 'E5' else 0), verb=0.7)
for note in ('F3', 'A3', 'C4', 'E4'):
    add('music', 3.4, pluck(m(note), 3.2, decay=1.1, bright=0.5), gain=0.14, verb=0.8)

# 2. Flat: everything muffles; a dull thud.
add('drums', 5.0, lowpass(kick(0.7), 200), gain=0.8)
add('music', 5.35, lowpass(pluck(m('A2'), 1.5, decay=0.5), 400), gain=0.35)
add('fx', 6.95, bell(hz(m('E7')), 2.0, 0.35), gain=0.22, verb=0.9)
add('fx', 6.3, riser(1.2), gain=0.35)

# 3. Ignition and title: impact, a wide bright chord, a shimmer on top.
add('fx', 7.5, boom(3.5), gain=0.9, verb=0.35)
add('fx', 7.5, crash(3.0), gain=0.9, verb=0.4)
add('fx', 7.45, whoosh(0.9, 200, 5000), gain=0.35)
add('music', 7.5, pad(FMAJ9, 6.3, cutoff=2600, attack=0.25, release=1.0, hp=100), gain=1.0, verb=0.5)
add('music', 7.5, bass_note(m('F1'), 6.0) * np.exp(-times(int(6.0 * SR)) / 3.0), gain=0.6)
arp_f = [m(n) for n in ('F5', 'A5', 'C6', 'E6', 'G6', 'E6', 'C6', 'A5')]
k = 0
at = 8.5
while at < 13.2:
    add('music', at, pluck(arp_f[k % 8], 0.6, decay=0.18), gain=0.07, pan=np.sin(k * 0.9) * 0.6, verb=0.6)
    k += 1
    at += BEAT / 4
add('fx', 12.9, riser(0.6, 5000), gain=0.25)
for i in range(8):
    add('drums', 13.0 + i * BEAT / 8, clap(), gain=0.15 + 0.06 * i)

# 4-8. The groove: 13.5–22 (montage), 26–42.25 (the four steps); a breath for the wall.
CHORDS = [(13.5, AM), (15.5, F), (17.5, C), (19.5, G), (21.5, G),
          (22.0, AM), (24.0, F), (25.5, F), (27.5, C), (29.5, G), (31.5, AM),
          (33.5, F), (35.5, C), (37.5, G), (39.5, AM), (41.5, F)]


def chord_at(t):
    cur = CHORDS[0][1]
    for at_, ch in CHORDS:
        if t >= at_:
            cur = ch
    return cur


def groove(t0, t1, hats16_from=None, arp=False, level=1.0):
    kicks = []
    k = 0
    t = t0
    while t < t1 - 1e-6:
        beat_in_bar = int(round((t - 13.5) / BEAT)) % 4
        add('drums', t, kick(), gain=0.95 * level)
        kicks.append(t)
        if beat_in_bar in (1, 3):
            add('drums', t, clap(), gain=0.55 * level, verb=0.15)
        add('drums', t + BEAT / 2, hat(open_=beat_in_bar == 3), gain=0.35 * level, pan=0.25)
        if hats16_from is not None and t >= hats16_from:
            for q in (0.25, 0.75):
                add('drums', t + BEAT * q, hat(), gain=0.2 * level, pan=-0.25)
        ch = chord_at(t)
        root = ROOT.get(id(ch), m('A1'))
        for q in (0.0, 0.5):
            add('music', t + BEAT * q, bass_note(root + (12 if q else 0), 0.3), gain=0.5 * level)
        if arp:
            tones = [n + 24 for n in ch[2:]] + [ch[3] + 36]
            for q in range(4):
                add('music', t + BEAT * q / 4, pluck(tones[(k * 4 + q) % len(tones)], 0.5, decay=0.14), gain=0.06 * level, pan=np.sin((k * 4 + q) * 0.7) * 0.7, verb=0.4)
        k += 1
        t += BEAT
    return kicks


kicks = []
kicks += groove(13.5, 22.0, hats16_from=18.5, arp=True)
for at_, ch in [c for c in CHORDS if 13.5 <= c[0] < 22.0]:
    nxt = min([c[0] for c in CHORDS if c[0] > at_] + [22.0])
    add('music', at_, pad(ch, nxt - at_ + 0.6, cutoff=1500, attack=0.08, release=0.5, hp=150), gain=0.4, verb=0.35)
for at_ in (13.5, 17.5):
    add('fx', at_, crash(), gain=0.8, verb=0.3)
add('fx', 13.5, boom(2.0, 0.7), verb=0.3)
for at_ in (14.5, 15.5, 16.5):  # the word cuts
    add('fx', at_, whoosh(0.35, 400, 6000), gain=0.25)
for i in range(16):  # snare roll into the wall
    add('drums', 21.0 + i * BEAT / 8, clap(), gain=0.12 + 0.03 * i)
add('fx', 21.2, riser(0.8, 6000), gain=0.3)

# The wall: a breath, the camera pulling back, then pushing in.
add('fx', 22.0, boom(2.5, 0.8), verb=0.4)
add('fx', 22.0, crash(3.0), gain=0.7, verb=0.4)
add('fx', 22.0, whoosh(1.2, 250, 3000), gain=0.4, pan=-0.3)
add('music', 22.0, pad(AM + [m('B4')], 3.9, cutoff=1900, attack=0.3, release=0.8, hp=90), gain=0.5, verb=0.6)
add('fx', 24.9, riser(0.8, 6000), gain=0.3)
add('fx', 25.0, whoosh(0.7, 300, 6000, down=False), gain=0.4, pan=0.3)

# The studio: the groove returns, with clicks for every click on screen.
add('fx', 25.65, crash(2.0), gain=0.5, verb=0.3)
kicks += groove(26.0, 32.0, arp=False, level=0.85)
for at_ in (26.4, 27.0, 27.6, 28.15, 29.25, 29.75):
    add('fx', at_, blip(2600 if at_ < 28 else 1900), gain=0.7, pan=0.35)
add('fx', 28.15, whoosh(0.6, 800, 3000, down=False), gain=0.12, pan=0.35)
add('fx', 29.75, whoosh(2.2, 500, 2500, down=False), gain=0.08, pan=0.35)

# Life: full groove with the arpeggio.
add('fx', 32.0, crash(), gain=0.8, verb=0.3)
add('fx', 32.0, boom(1.6, 0.5))
kicks += groove(32.0, 37.0, hats16_from=34.0, arp=True)
add('fx', 32.2 + 4.5, bell(hz(m('A6')), 1.5, 0.5), gain=0.15, verb=0.5)  # the loop counter ticks

# Export: chimes as each export finishes.
add('fx', 37.0, crash(), gain=0.7, verb=0.3)
add('fx', 37.0, whoosh(0.5, 400, 5000), gain=0.3)
kicks += groove(37.0, 42.25, hats16_from=39.5, arp=True)
for i, note in enumerate(('C6', 'E6', 'G6', 'C7')):
    add('fx', 39.5 + i * 0.7, bell(hz(m(note)), 1.8, 0.6), gain=0.16, pan=0.4, verb=0.5)
for at_, ch in [c for c in CHORDS if 25.5 <= c[0] < 42.25]:
    nxt = min([c[0] for c in CHORDS if c[0] > at_] + [42.25])
    add('music', at_, pad(ch, nxt - at_ + 0.5, cutoff=1400, attack=0.1, release=0.45, hp=150), gain=0.35, verb=0.35)

# Finale: the drums drop out, a riser, and the spark lands in the logo.
add('music', 42.25, pad(F[1:], 1.6, cutoff=900, attack=0.1, release=1.2, hp=100), gain=0.3, verb=0.6)
add('fx', 42.75, riser(1.0, 8000), gain=0.45)
add('fx', 42.9, whoosh(0.85, 400, 7000, down=False), gain=0.3, pan=-0.4)
add('fx', 43.75, boom(4.0, 1.0), verb=0.45)
add('fx', 43.75, crash(4.0), gain=0.9, verb=0.5)
add('fx', 43.75, bell(hz(m('E7')), 3.5, 1.4), gain=0.3, verb=0.9)
add('music', 43.75, pad(FMAJ9 + [m('C5'), m('E5')], 4.25, cutoff=3200, attack=0.05, release=1.6, hp=90), gain=1.15, verb=0.6)
add('music', 43.75, bass_note(m('F1'), 4.0) * np.exp(-times(int(4.0 * SR)) / 2.0), gain=0.7)
k = 0
at = 44.3
while at < 47.2:
    add('music', at, pluck(arp_f[k % 8], 0.8, decay=0.25), gain=0.06, pan=np.sin(k * 0.9) * 0.6, verb=0.7)
    k += 1
    at += BEAT / 2
add('fx', 47.5, bell(hz(m('A7')), 0.5 + 0.0, 0.8), gain=0.2, verb=0.9)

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
fade = np.clip((DUR - 0.05 - t_all) / 0.8, 0, 1)
master *= fade
# Gentle peak limiting: level the loudest hits, keep the quiet opening quiet.
peak = np.percentile(np.abs(master), 99.95)
master = np.tanh(master / peak * 0.8) / np.tanh(0.8)
master *= 0.89 / np.max(np.abs(master))  # -1 dBFS

out = sys.argv[1] if len(sys.argv) > 1 else 'trailer/out/hueloop-trailer.wav'
pcm = (np.clip(master.T, -1, 1) * 32767).astype('<i2')
with wave.open(out, 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print('wrote', out)
