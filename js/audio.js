// Listens to the microphone or a music file and turns it into four smooth loudness levels
// (bass, mids, highs, volume) for music tracks. Each band adjusts to the music by itself: it is
// measured against its own recent peak, so quiet and loud songs both move the design.

const BANDS = { bass: [25, 160], mid: [160, 2200], high: [2200, 12000], level: [25, 12000] };
const ZERO = { bass: 0, mid: 0, high: 0, level: 0 };

export function createAudio({ onChange } = {}) {
  let ctx = null;
  let analyser = null;
  let source = null;
  let stream = null;
  let media = null;
  let mediaUrl = '';
  let data = null;
  const levels = { ...ZERO };
  const peaks = { bass: 0.2, mid: 0.2, high: 0.2, level: 0.2 };
  const info = { kind: '', name: '', playing: false };

  const notify = () => onChange?.(info);

  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) throw new Error('This browser can’t analyse audio.');
      ctx = new AC();
      analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.55;
      data = new Uint8Array(analyser.frequencyBinCount);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  function disconnect() {
    try {
      source?.disconnect();
    } catch {
      /* already disconnected */
    }
    source = null;
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    if (media) {
      media.pause();
      media.removeAttribute('src');
      media.load();
      media = null;
    }
    if (mediaUrl) URL.revokeObjectURL(mediaUrl);
    mediaUrl = '';
    try {
      analyser?.disconnect();
    } catch {
      /* not connected */
    }
    Object.assign(levels, ZERO);
    Object.assign(peaks, { bass: 0.2, mid: 0.2, high: 0.2, level: 0.2 });
  }

  async function useMic() {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser doesn’t allow microphone access here.');
    ensureContext();
    const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    disconnect();
    stream = s;
    source = ctx.createMediaStreamSource(stream);
    // The microphone only feeds the analyser (never the speakers, so there is no feedback).
    source.connect(analyser);
    Object.assign(info, { kind: 'mic', name: 'Microphone', playing: true });
    notify();
  }

  async function useFile(file) {
    ensureContext();
    disconnect();
    mediaUrl = URL.createObjectURL(file);
    media = new Audio();
    media.loop = true;
    const el = media;
    // Some embedded views block blob: URLs; fall back to reading the file into a data URL.
    el.addEventListener('error', () => {
      if (el !== media || !el.src.startsWith('blob:')) return;
      const r = new FileReader();
      r.onload = () => {
        if (el !== media) return;
        el.src = r.result;
        el.play().catch(() => {});
      };
      r.readAsDataURL(file);
    }, { once: true });
    media.src = mediaUrl;
    source = ctx.createMediaElementSource(media);
    source.connect(analyser);
    analyser.connect(ctx.destination);
    media.addEventListener('play', () => {
      info.playing = true;
      notify();
    });
    media.addEventListener('pause', () => {
      info.playing = false;
      notify();
    });
    Object.assign(info, { kind: 'file', name: file.name.replace(/\.[a-z0-9]+$/i, ''), playing: false });
    notify();
    await media.play().catch((e) => {
      // A blocked blob: URL is retried as a data URL above; anything else is a real failure.
      if (e?.name !== 'NotSupportedError') throw e;
    });
  }

  function togglePlay() {
    if (!media) return;
    if (media.paused) {
      ctx?.resume();
      media.play();
    } else media.pause();
  }

  function stop() {
    disconnect();
    Object.assign(info, { kind: '', name: '', playing: false });
    notify();
  }

  /**
   * Read the analyser and update the levels. `gain` scales the response (sensitivity), `smooth`
   * (0..1) slows the fall after each hit. Call once per rendered frame.
   */
  let last = 0;
  function update(gain = 1, smooth = 0.5) {
    if (!analyser || !source) return levels;
    analyser.getByteFrequencyData(data);
    const hz = ctx.sampleRate / analyser.fftSize;
    // Time-based smoothing, so the response is the same at any frame rate.
    const now = performance.now();
    const dt = Math.min(0.1, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    const rise = 1 - Math.exp(-dt * 45);
    const fall = 1 - Math.exp(-dt * (2.5 + (1 - Math.min(1, Math.max(0, smooth))) * 20));
    const relax = Math.exp(-dt * 0.25);
    for (const [k, [lo, hi]] of Object.entries(BANDS)) {
      const a = Math.max(1, Math.floor(lo / hz));
      const b = Math.min(data.length - 1, Math.ceil(hi / hz));
      let sum = 0;
      for (let i = a; i <= b; i++) sum += data[i];
      const raw = sum / ((b - a + 1) * 255);
      // Auto gain: compare with the recent peak, which slowly relaxes.
      peaks[k] = Math.max(peaks[k] * relax, raw, 0.06);
      const rel = raw / peaks[k];
      const v = Math.min(1, Math.max(0, (rel - 0.3) / 0.7) ** 1.4 * gain);
      levels[k] += (v - levels[k]) * (v > levels[k] ? rise : fall);
    }
    return levels;
  }

  return {
    useMic,
    useFile,
    togglePlay,
    stop,
    update,
    levels,
    info,
    get active() {
      return !!source;
    },
  };
}
