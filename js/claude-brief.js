// "For Claude" (Export): a brief to paste into Claude, so a motion graphic, an After Effects comp or
// an edit Claude helps build uses this exact background. Claude is told to use the exported files
// themselves (the seamless loop and its first frame as a still) instead of drawing something like
// them, and gets what it needs to build around them: the size, frame rate and loop length to time
// animation to, the colors with their codes, and which text color reads on them.

import { colorName, textContrast } from './color-names.js';

export const CLAUDE_TARGETS = [
  { value: 'code', label: 'Code', title: 'HTML, React, Remotion or canvas motion graphics' },
  { value: 'ae', label: 'After Effects', title: 'Compositions, expressions and scripts' },
  { value: 'nle', label: 'Premiere · DaVinci · CapCut', title: 'A timeline edit' },
];

const hex = (c) => String(c || '').toUpperCase();
const isHex = (c) => /^#[0-9a-f]{6}$/i.test(c || '');

/** The colors you see in the design, darkest first, each once (by name), at most six. */
export function designColors(state) {
  const colorsOf = (o) => Object.entries(o || {}).filter(([k, v]) => /color/i.test(k) && isHex(v)).map(([, v]) => v);
  const all = [
    ...(state.gradient?.stops || []).slice().sort((a, b) => a.pos - b.pos).map((s) => s.color),
    ...(state.elements || []).filter((e) => e.on !== false).flatMap(colorsOf),
    ...(state.patterns || []).filter((p) => p.on).flatMap(colorsOf),
  ].filter(isHex);
  const seen = new Map();
  for (const c of all) {
    const name = colorName(c);
    if (!seen.has(name)) seen.set(name, c);
  }
  const lum = (c) => {
    const n = parseInt(c.slice(1), 16);
    return 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
  };
  return [...seen].map(([name, c]) => ({ hex: hex(c), name: name.toLowerCase() })).sort((a, b) => lum(a.hex) - lum(b.hex)).slice(0, 6);
}

/** Which text color to put on it: the one that reads on the most of its colors. */
function textAdvice(colors) {
  if (!colors.length) return '';
  const rows = colors.map((c) => ({ ...c, t: textContrast(c.hex) }));
  const pick = (k) => rows.filter((r) => r.t[k].ratio >= 4.5).length;
  const best = pick('white') >= pick('black') ? 'white' : 'black';
  const ok = rows.filter((r) => r.t[best].ratio >= 4.5);
  const weak = rows.filter((r) => r.t[best].ratio < 4.5);
  const label = best === 'white' ? 'White (#FFFFFF)' : 'Near-black (#111111)';
  if (!weak.length) return `${label} text reads well everywhere on it (WCAG AA or better on all of its colors).`;
  const where = weak.map((r) => `${r.name} ${r.hex} (${r.t[best].ratio.toFixed(1)}:1)`).join(', ');
  return `${label} text reads well on ${ok.length ? ok.map((r) => r.name).join(', ') : 'none of its colors'}; it is weak on ${where}: keep text off those areas, or add a soft shadow or a dark/light panel behind it.`;
}

/** A short description of the look, from the prompt written for AI image tools (aiPrompt), without what only an image generator needs. */
export function lookFromPrompt(prompt) {
  return String(prompt || '').split('\n')[0].replace(/\s*--\S.*$/, '').replace(/^Abstract background:\s*/i, '')
    .split(/(?<=\.)\s+/).filter((x) => !/resolution|watermark|no people|no text|\d+\s*[×x]\s*\d+/i.test(x)).join(' ');
}

const secsText = (s) => `${Number.isInteger(s) ? s : s.toFixed(1)} s`;

/**
 * The brief. `files`: { base, video: { w, h, fps, secs, seamless, sequence }, still: { w, h }, live,
 * names, folder, placed } where live (Pro) means a live-wallpaper .html can be exported too; the
 * After Effects panel adds the names it saved the files under (names: { video, still }), their
 * folder, and where it put the loop (placed: { comp, layer }); sequence: the loop is JPEG frames.
 * `look`: a short description of it.
 */
export function claudeBrief(state, { target = 'code', files, look = '' }) {
  const { base, video, still, placed } = files;
  const mp4 = files.names?.video || `${base}-loop.mp4`;
  const png = files.names?.still || `${base}-still.png`;
  const fps = Number.isInteger(video.fps) ? video.fps : video.fps.toFixed(2);
  const frames = Math.round(video.secs * video.fps);
  const colors = designColors(state);
  const lines = [];
  lines.push(`I'm using a background I made in Hueloop. Use it exactly as it is: it's the two files below. Don't redraw, recreate, recolor, blur, crop differently or restyle it, and don't generate a background of your own; keep it as the bottom layer, full frame, and build everything else on top.`);
  lines.push('');
  lines.push(`BACKGROUND: "${state.name || 'Hueloop background'}"`);
  lines.push(`- Motion: ${mp4} · ${video.w} × ${video.h} px · ${fps} fps · ${secsText(video.secs)} (${frames} frames) · ${video.seamless ? 'a seamless loop: the last frame leads straight back into the first, so it can repeat forever with no jump' : 'plays once (it ends on a different frame than it starts)'} · ${video.sequence ? 'a JPEG image sequence' : 'H.264 MP4'}`);
  lines.push(`- Still: ${png} · ${still.w} × ${still.h} px · exactly the first frame of the loop (use it for still versions, as the video's poster, and when motion is turned off)`);
  if (files.folder) lines.push(`- Both are saved in: ${files.folder}`);
  if (colors.length) lines.push(`- Colors, darkest to lightest: ${colors.map((c) => `${c.hex} ${c.name}`).join(', ')}`);
  const text = textAdvice(colors);
  if (text) lines.push(`- Text on it: ${text}`);
  if (look) lines.push(`- What it looks like (for choosing type and accents only, not to redraw it): ${look}`);
  lines.push('');

  const cycle = `${frames} frames (${secsText(video.secs)})`;
  if (target === 'ae') {
    lines.push('HOW TO USE IT IN AFTER EFFECTS');
    if (placed) {
      lines.push(`- It's already in the project: the layer "${placed.layer}" at the bottom of the comp "${placed.comp}", scaled to fill the frame, looping for the comp's whole length (the footage is set to loop in Interpret Footage). Keep it there as it is: no effects, color correction or motion blur on it, and build the other layers above it.`);
      lines.push(`- Make the comp length a multiple of ${cycle} if the end should join the start.`);
    } else {
      lines.push(`- Make the composition ${video.w} × ${video.h}, square pixels, ${fps} fps, so the footage maps 1:1 and nothing is resampled.`);
      lines.push(`- Import ${mp4} and put it on the bottom layer at 100% scale, centered. Don't add effects, color correction or motion blur to it.`);
      if (video.seamless) lines.push(`- For a longer comp, loop it: select the footage in the Project panel, File > Interpret Footage > Main > Loop, and set enough loops; it repeats with no visible jump. Make the comp length a multiple of ${cycle} if the end should join the start.`);
    }
    lines.push(`- Time the animation on top to the loop when it helps (e.g. land key moments at 0, ${secsText(video.secs / 2)} and ${secsText(video.secs)}). If you write expressions that cycle, use loopOut("cycle") on keys spanning ${cycle}.`);
    lines.push(`- For a still (a thumbnail or poster), use ${png} in a ${video.w} × ${video.h} comp instead of the video.`);
    lines.push(placed
      ? `- If you write a script (ExtendScript/.jsx), find the background by its layer name ("${placed.layer}") and build the layers above it; don't import it again.`
      : '- If you write a script (ExtendScript/.jsx), import the files by these names from the same folder as the project, and build the layers above the background.');
  } else if (target === 'nle') {
    lines.push('HOW TO USE IT IN THE EDIT (Premiere Pro, DaVinci Resolve or CapCut)');
    if (placed) lines.push(`- It's already in the Premiere Pro project: "${placed.layer}", laid on a video track of the sequence "${placed.comp}" copy after copy, end to end. Keep it there as it is and put titles and graphics on the tracks above.`);
    lines.push(`- Sequence/timeline settings: ${video.w} × ${video.h}, ${fps} fps, square pixels, so it isn't scaled or frame-rate converted.`);
    lines.push(`- Put ${mp4} on the lowest video track at 100% (Premiere: don't "Scale to frame size"; it already fits). No color effects on it.`);
    if (video.seamless) lines.push(`- For longer sections, place copies back to back with no gap (or Resolve: Loop on the clip); the loop has no visible seam. Each copy is ${cycle}.`);
    lines.push(`- Titles, lower thirds and graphics go on the tracks above. For a still frame use ${png}.`);
    lines.push(`- If you suggest timings, cut points that fall on multiples of ${secsText(video.secs)} line up with the loop.`);
  } else {
    lines.push('HOW TO USE IT IN CODE');
    lines.push(`- HTML/CSS/React: a full-bleed layer under the content: <video src="${mp4}" poster="${png}" autoplay muted loop playsinline> with position:absolute; inset:0; width:100%; height:100%; object-fit:cover. With prefers-reduced-motion: reduce, show ${png} instead of playing the video.`);
    lines.push(`- Remotion: a composition of ${video.w} × ${video.h} at ${video.fps} fps; the background is <OffthreadVideo src={staticFile("${mp4}")} /> inside <Loop durationInFrames={${frames}}> as the first child of an <AbsoluteFill>. Make scene lengths multiples of ${frames} frames when the end should join the start.`);
    lines.push(`- Canvas/WebGL: draw the video element (or the still) as the first thing each frame, scaled to cover; don't draw your own gradient.`);
    lines.push(`- Keep files referenced by these exact names, next to the code (Remotion: in public/).`);
    if (files.live) lines.push(`- I can also export it as a live, resolution-independent page (${base}-live.html) to use in an <iframe> covering the background, if a video file won't do.`);
  }
  return lines.join('\n');
}
