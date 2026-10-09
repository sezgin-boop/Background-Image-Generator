// The Hueloop engine inside Canva: the same presets, color looks, remix and renderer as the
// site (bundled from the repository's js/ folder), drawn right in the app's panel.
import { Renderer } from "hueloop/renderer.js";
import { renderFrame } from "hueloop/frame.js";
import { SCENE_PRESETS, PRESET_CATEGORIES } from "hueloop/presets.js";
import { hydrate, clone, encodeShare } from "hueloop/state.js";
import { remix as remixState } from "hueloop/remix.js";
import { PALETTES, PALETTE_GROUPS, applyPalette } from "hueloop/palettes.js";
import { staticThumb } from "hueloop/preset-thumbs.js";
import { PRO_PRESETS, proContent } from "hueloop/pro.js";
import { drawWatermark } from "hueloop/export.js";

export type State = HueloopState;
export type Preset = HueloopPreset;
export type Palette = HueloopPalette;
export type Size = { width: number; height: number };

/** Canva takes pictures given as data URLs up to 10 MB. */
const MAX_DATA_URL = 10 * 1024 * 1024 - 1024;
/** Longest side of a picture: Pro as large as the graphics chip allows (up to 4096), free 3840. */
const PRO_SIDE = 4096;
const FREE_SIDE = 3840;
/** Pictures are made at twice the page's size, so they stay sharp when zoomed in and printed. */
const SCALE = 2;

// Presets with a text or picture layer are made for the Studio: Canva has its own text and photos.
export const PRESETS: Preset[] = SCENE_PRESETS.filter((p) => {
  const s = p.state as { text?: { on?: boolean }; image?: { on?: boolean } };
  return !s.text?.on && !s.image?.on;
});
const byId = new Map(PRESETS.map((p) => [p.id, p]));
export const presetById = (id: string | undefined) =>
  id ? byId.get(id) : undefined;

export const CATEGORIES = PRESET_CATEGORIES.filter(
  (c) => c.id === "all" || PRESETS.some((p) => (p.tags || []).includes(c.id)),
);
export { PALETTES, PALETTE_GROUPS };

export const isProPreset = (id: string | undefined) =>
  !!id && PRO_PRESETS.has(id);

/** Whether a free picture of this design carries the small "Made with Hueloop" mark. */
export const needsWatermark = (state: State) => proContent(state).length > 0;

export function presetState(p: Preset): State {
  const s = hydrate(clone(p.state));
  s.name = p.name;
  s.preset = p.id;
  return s;
}

export const remix = (s: State) => remixState(clone(s));

export function withPalette(base: State, p: Palette): State {
  const s = clone(base);
  applyPalette(s, p);
  s.name = `${base.name || "Hueloop"} · ${p.name}`;
  return s;
}

export const copy = <T>(v: T): T => clone(v);

export async function studioUrl(state: State) {
  return `${HUELOOP_HOST}/studio#${await encodeShare(state)}`;
}

/** The preset's ready-made picture on hueloop.app, or "" when it has to be drawn. */
export function thumbUrl(p: Preset) {
  const u = staticThumb(p);
  return u ? `${HUELOOP_HOST}${u}` : "";
}

export function search(query: string, category: string) {
  const q = query.trim().toLowerCase();
  if (q) {
    const words = q.split(/\s+/);
    return PRESETS.filter((p) => {
      const text =
        `${p.name} ${p.id} ${(p.tags || []).join(" ")}`.toLowerCase();
      return words.every((w) => text.includes(w));
    });
  }
  if (category === "all") return PRESETS;
  return PRESETS.filter((p) => (p.tags || []).includes(category));
}

// ---------------------------------------------------------------- drawing

let webgl: boolean | null = null;
/** Can this browser draw Hueloop backgrounds (WebGL 2)? */
export function canDraw() {
  if (webgl == null) {
    try {
      webgl = !!document.createElement("canvas").getContext("webgl2");
    } catch {
      webgl = false;
    }
  }
  return webgl;
}

// One renderer for thumbnails and pictures (its pixels are read back, so they are kept).
let still: Renderer | null = null;
function stillRenderer() {
  if (!still || still.gl.isContextLost()) {
    still = new Renderer(document.createElement("canvas"), {
      preserveDrawingBuffer: true,
    });
  }
  return still;
}

const sized = (s: State, size: Size): State => ({
  ...s,
  canvas: {
    ...s.canvas,
    preset: "custom",
    width: size.width,
    height: size.height,
  },
});

// Thumbnails for presets without a ready-made picture, drawn one at a time between frames.
const thumbs = new Map<string, Promise<string>>();
let thumbChain: Promise<unknown> = Promise.resolve();
export function drawnThumb(p: Preset): Promise<string> {
  let t = thumbs.get(p.id);
  if (!t) {
    t = new Promise<string>((resolve) => {
      thumbChain = thumbChain.then(
        () =>
          new Promise<void>((done) => {
            setTimeout(() => {
              try {
                const r = stillRenderer();
                const size = { width: 300, height: 200 };
                renderFrame(r, sized(presetState(p), size), 0.12, size);
                resolve(r.canvas.toDataURL("image/jpeg", 0.88));
              } catch {
                resolve("");
              }
              done();
            }, 16);
          }),
      );
    });
    thumbs.set(p.id, t);
  }
  return t;
}

/** The pixel size of a picture for a page of this size. */
export function pictureSize(page: Size, pro: boolean, max = Infinity): Size {
  const cap = Math.min(pro ? PRO_SIDE : FREE_SIDE, max);
  let w = Math.max(1, Math.round(page.width * SCALE));
  let h = Math.max(1, Math.round(page.height * SCALE));
  const k = Math.min(1, cap / Math.max(w, h));
  if (k < 1) {
    w = Math.max(1, Math.floor(w * k));
    h = Math.max(1, Math.floor(h * k));
  }
  return { width: w, height: h };
}

export type Picture = {
  url: string;
  thumbnailUrl: string;
  mimeType: "image/png" | "image/jpeg";
  width: number;
  height: number;
};

/** The design as a picture for a page of this size, ready to upload to Canva. */
export function picture(
  state: State,
  page: Size,
  { pro, watermark }: { pro: boolean; watermark: boolean },
): Picture {
  const r = stillRenderer();
  const size = pictureSize(page, pro, r.maxSize);
  renderFrame(r, sized(state, size), 0, size);
  let out: HTMLCanvasElement = r.canvas;
  if (watermark) {
    out = document.createElement("canvas");
    out.width = size.width;
    out.height = size.height;
    const ctx = out.getContext("2d");
    if (!ctx) throw new Error("canvas");
    ctx.drawImage(r.canvas, 0, 0);
    drawWatermark(ctx, size.width, size.height);
  }
  // PNG when it fits in what Canva takes, otherwise a fine JPEG (film grain makes PNGs large).
  let url = out.toDataURL("image/png");
  let mimeType: Picture["mimeType"] = "image/png";
  for (const q of [0.95, 0.9, 0.85, 0.75]) {
    if (url.length <= MAX_DATA_URL) break;
    url = out.toDataURL("image/jpeg", q);
    mimeType = "image/jpeg";
  }
  // A small copy Canva shows while the picture uploads.
  const t = document.createElement("canvas");
  const k = Math.min(1, 480 / Math.max(size.width, size.height));
  t.width = Math.max(1, Math.round(size.width * k));
  t.height = Math.max(1, Math.round(size.height * k));
  t.getContext("2d")?.drawImage(out, 0, 0, t.width, t.height);
  return {
    url,
    thumbnailUrl: t.toDataURL("image/jpeg", 0.85),
    mimeType,
    ...size,
  };
}

/** The live preview: the design moving in a canvas, about 30 frames a second while it is seen. */
export function startPreview(canvas: HTMLCanvasElement) {
  const r = new Renderer(canvas);
  let state: State | null = null;
  let raf = 0;
  let last = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (!state || document.hidden || now - last < 33) return;
    last = now;
    const size = { width: canvas.width, height: canvas.height };
    try {
      renderFrame(
        r,
        sized(state, size),
        (now / 1000 / (state.anim.duration || 12)) % 1,
        size,
      );
    } catch {
      /* the next frame tries again */
    }
  };
  raf = requestAnimationFrame(frame);
  return {
    set(s: State) {
      state = s;
      last = 0;
    },
    stop() {
      cancelAnimationFrame(raf);
      const lose = r.gl.getExtension("WEBGL_lose_context");
      lose?.loseContext();
    },
  };
}
