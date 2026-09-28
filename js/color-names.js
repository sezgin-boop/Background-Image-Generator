// Color names and text contrast: a plain name for any color (the nearest of about 200 named colors,
// compared in OKLab so "nearest" matches what the eye sees) and how readable white or black text is
// on it, graded like the WCAG 2 contrast rules (AAA, AA, AA for large text only, or not readable).

import { hexToRgb, srgbToLinearRgb, linearToOklab } from './color.js';

const NAMES = `
White #ffffff|Snow #fffafa|Ivory #fffff0|Porcelain #f4f5f0|Linen #faf0e6|Cream #fff8e1|Vanilla #f3e5ab|Butter #fff1a8
Champagne #f7e7ce|Bone #e3dac9|Sand #e2ca9e|Oat #d8c7a8|Beige #e8dcc4|Almond #efdecd|Parchment #f1e9d2|Eggshell #f0ead6
Pearl #eae6e1|Mist #e3e8ec|Cloud #eef1f5|Silver #c0c0c0|Dove #b8b4ae|Ash #a7a39c|Stone #928e85|Pewter #8e9091
Steel #71797e|Slate #5a6470|Graphite #3f4145|Charcoal #333639|Onyx #1f1f22|Ink #16181d|Jet #0e0e10|Black #000000
Light gray #d4d4d4|Gray #808080|Mid gray #a0a0a0|Dim gray #636363|Dark gray #474747|Smoke #f0f0f0
Blush #f7d6d9|Petal #f9c9d4|Rose quartz #f2c4ce|Pink #ffc0cb|Bubblegum #ff9ccd|Flamingo #f59aa8|Rose #e8718d|Hot pink #ff4fa3
Fuchsia #e0359a|Magenta #d6007e|Raspberry #c21e56|Cherry #d2143a|Crimson #c01830|Scarlet #e0301e|Red #e32227|Ruby #9b111e
Wine #722f37|Burgundy #6d1a2e|Oxblood #4a0f16|Maroon #5c1a1b|Mauve #b784a7|Dusty rose #c9a0a0|Old rose #b87a82|Plum #7d3c6f
Salmon #f7907a|Coral #f58070|Peach #ffc4a3|Apricot #fbc58a|Melon #fdbc9b|Tangerine #ff8c1a|Orange #ff7a00|Pumpkin #e8701a
Rust #b7472a|Terracotta #c8674a|Clay #b66a50|Copper #b87333|Cinnamon #9a5a2e|Caramel #c68e52|Toffee #8f5a34|Brick #a33d2e
Amber #ffb000|Marigold #f6a91b|Honey #e8a93a|Saffron #f4c430|Mustard #d9a820|Gold #d4af37|Ochre #c7892a|Brass #b5a042
Lemon #fff44f|Canary #ffef6e|Yellow #ffe135|Sunflower #ffc512|Chartreuse #c2e03a|Lime #a3d900|Pistachio #b8d99a|Celery #d4e6a5
Olive #7d7d3a|Moss #7a8450|Sage #9caf88|Fern #6d9a5b|Leaf #5aa14a|Grass #4a9a3a|Green #2e8b3a|Emerald #1f9e6e
Jade #2aa281|Forest #245a3a|Pine #1f3f33|Bottle green #0f3d2e|Hunter #2b4a36|Mint #a8e6c9|Seafoam #8fd8c0|Pastel mint #cff5e3
Aquamarine #6ee6c9|Turquoise #36c9c1|Teal #1a8a8a|Deep teal #0e4d52|Lagoon #12a7b8|Aqua #5fd7e6|Cyan #1ec8e6|Ice #dff4fb
Powder blue #b7dcef|Baby blue #a9d3f5|Sky #87c3f0|Cornflower #6f95e6|Azure #2f8ae0|Cerulean #1f7ab8|Cobalt #1f4fbf|Blue #2350d8
Royal blue #2a45b8|Sapphire #1d3b8f|Denim #3d5f8f|Steel blue #4a7aa8|Navy #1b2552|Midnight #141b3a|Deep navy #0b1230|Storm #56697d
Periwinkle #9aa6ec|Lavender #c3b1e8|Lilac #c9a8e0|Wisteria #a98bd6|Orchid #b36bd6|Amethyst #9064c9|Violet #7a4fd6|Purple #6a2c91
Grape #5d2e8c|Indigo #3a2c7a|Eggplant #3b1f3f|Aubergine #2e1a33|Heather #a795b0|Thistle #d8bfd8|Iris #6c5ec9|Ultraviolet #4b2ca6
Mocha #7a5a48|Coffee #5a3d2b|Espresso #3a261b|Chocolate #4e2a1a|Walnut #5d4330|Chestnut #7b3f2a|Tan #c9a57a|Taupe #8b7e74
Khaki #bdb07a|Camel #b68b5a|Fawn #d1a77c|Cocoa #6b4a3a|Umber #5b4130|Sepia #704214|Hazel #8e7618|Bronze #9c7a3c
Peach fuzz #ffbe98|Nude #e3bc9a|Shell #f5ddd0|Powder pink #f6dbe0|Cotton candy #ffc8e6|Candy #ff7ab8|Neon pink #ff3fb0|Electric blue #2f6bff
Neon green #39ff6a|Acid #d7ff3a|Electric violet #8f2cff|Hot orange #ff5a1f|Sunset #ff9b54|Dusk #7a5a98|Twilight #3d3a6e|Night #0b1026
`.trim().split(/\s*\|\s*|\n/).map((s) => {
  const m = s.trim().match(/^(.*) (#[0-9a-f]{6})$/i);
  return m ? { name: m[1], hex: m[2] } : null;
}).filter(Boolean);

const toLab = (hex) => linearToOklab(srgbToLinearRgb(hexToRgb(hex)));
let labs = null;

/** The nearest named color, e.g. "Dusty rose". */
export function colorName(hex) {
  labs ||= NAMES.map((n) => ({ ...n, lab: toLab(n.hex) }));
  const [L, a, b] = toLab(hex);
  let best = labs[0];
  let bestD = Infinity;
  for (const n of labs) {
    // Lightness counts a little less than hue and chroma, so a pale blue is still "blue".
    const d = 0.7 * (L - n.lab[0]) ** 2 + (a - n.lab[1]) ** 2 + (b - n.lab[2]) ** 2;
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best.name;
}

/** Relative luminance (WCAG 2) of sRGB values in 0-1. */
export function luminance([r, g, b]) {
  const [R, G, B] = srgbToLinearRgb([r, g, b]);
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

export function contrastRatio(l1, l2) {
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

/** 'AAA' (7:1), 'AA' (4.5:1), 'AA Large' (3:1, big or bold text only) or 'Fail'. */
export function grade(ratio) {
  if (ratio >= 7) return 'AAA';
  if (ratio >= 4.5) return 'AA';
  if (ratio >= 3) return 'AA Large';
  return 'Fail';
}

/** How white and black text read on a color, and which is better. */
export function textContrast(hex) {
  const l = luminance(hexToRgb(hex));
  const white = contrastRatio(l, 1);
  const black = contrastRatio(l, 0);
  return {
    white: { ratio: white, grade: grade(white) },
    black: { ratio: black, grade: grade(black) },
    best: white >= black ? 'white' : 'black',
  };
}
