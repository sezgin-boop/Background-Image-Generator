// Encoding and saving for the reel pages (tools/reels/reel.js and tools/reels/native.js): every frame
// drawn into a canvas, into an H.264 MP4 (30 fps), handed to tools/make-reels.mjs as a download.

/** Draw `total` seconds with draw(t) into `canvas` and encode them as an MP4 Blob. */
export async function encodeReel(canvas, draw, total, fps = 30) {
  const { Muxer, ArrayBufferTarget } = await import('/vendor/mp4-muxer.mjs');
  const { width, height } = canvas;
  const target = new ArrayBufferTarget();
  const muxer = new Muxer({ target, video: { codec: 'avc', width, height, frameRate: fps }, fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
  let err = null;
  const enc = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: (e) => { err = e; } });
  const config = { codec: 'avc1.640033', width, height, bitrate: 16e6, framerate: fps, bitrateMode: 'constant' };
  const ok = await VideoEncoder.isConfigSupported(config);
  enc.configure(ok.supported ? config : { ...config, codec: 'avc1.4d0033' });
  const frames = Math.round(total * fps);
  for (let i = 0; i < frames; i++) {
    if (err) throw err;
    draw(i / fps);
    const f = new VideoFrame(canvas, { timestamp: Math.round((i * 1e6) / fps), duration: Math.round(1e6 / fps) });
    enc.encode(f, { keyFrame: i % 60 === 0 });
    f.close();
    while (enc.encodeQueueSize > 4) await new Promise((r) => setTimeout(r, 2));
    window.__progress = (i + 1) / frames;
  }
  await enc.flush();
  muxer.finalize();
  return new Blob([target.buffer], { type: 'video/mp4' });
}

/** Hand a file to tools/make-reels.mjs (it saves downloads into the output folder). */
export function save(blob, file) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = file;
  document.body.append(a);
  a.click();
}

/** The canvas as a picture. */
export const picture = (canvas, type = 'image/png', quality) => new Promise((r) => canvas.toBlob(r, type, quality));
