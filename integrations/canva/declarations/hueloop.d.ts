// Types for the parts of the Hueloop engine (the repository's js/ folder) the app uses.

declare const HUELOOP_HOST: string;

type HueloopState = {
  name?: string;
  preset?: string;
  canvas: {
    width: number;
    height: number;
    preset?: string;
    [k: string]: unknown;
  };
  anim: { duration?: number; [k: string]: unknown };
  text?: { on?: boolean };
  image?: { on?: boolean; asset?: string };
  [k: string]: unknown;
};

type HueloopPreset = {
  id: string;
  name: string;
  tags?: string[];
  pro?: boolean;
  state: Record<string, unknown>;
};

type HueloopPalette = {
  id: string;
  name: string;
  group: string;
  colors: string[];
};

declare module "hueloop/presets.js" {
  export const SCENE_PRESETS: HueloopPreset[];
  export const PRESET_CATEGORIES: { id: string; label: string }[];
}

declare module "hueloop/state.js" {
  export function hydrate(partial: unknown): HueloopState;
  export function clone<T>(v: T): T;
  export function encodeShare(state: HueloopState): Promise<string>;
}

declare module "hueloop/remix.js" {
  export function remix(state: HueloopState): HueloopState;
}

declare module "hueloop/palettes.js" {
  export const PALETTES: HueloopPalette[];
  export const PALETTE_GROUPS: { id: string; label: string }[];
  export function applyPalette(
    state: HueloopState,
    palette: HueloopPalette,
  ): void;
}

declare module "hueloop/renderer.js" {
  export class Renderer {
    constructor(
      canvas: HTMLCanvasElement,
      options?: { preserveDrawingBuffer?: boolean },
    );
    canvas: HTMLCanvasElement;
    gl: WebGL2RenderingContext;
    maxSize: number;
  }
}

declare module "hueloop/frame.js" {
  import type { Renderer } from "hueloop/renderer.js";
  export function renderFrame(
    renderer: Renderer,
    state: HueloopState,
    loopT: number,
    size: { width: number; height: number },
  ): void;
}

declare module "hueloop/preset-thumbs.js" {
  export function staticThumb(p: HueloopPreset): string;
}

declare module "hueloop/pro.js" {
  export const PRO_PRESETS: Set<string>;
  export const FREE_EXPORTS_DAY: number;
  export const FREE_EXPORTS_MONTH: number;
  export function proContent(state: HueloopState): string[];
}

declare module "hueloop/export.js" {
  export function drawWatermark(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
  ): void;
}
