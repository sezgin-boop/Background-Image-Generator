// Plain color words for a design ("blue", "pink", "pastel"…), used to search presets by color and
// to describe presets to the AI.

/** Color words for a preset ("blue", "pink", "pastel"…) with the share of its colors that have them. */
export function colorShares(state) {
  const counts = new Map();
  let n = 0;
  const add = (words) => words.split(' ').forEach((w) => counts.set(w, (counts.get(w) || 0) + 1));
  for (const hex of JSON.stringify(state).match(/#[0-9a-f]{6}\b/gi) || []) {
    n++;
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    const d = max - min;
    const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    if (l < 0.1) {
      add('black dark');
      continue;
    }
    if (sat < 0.16 || d < 0.06) {
      add(l > 0.85 ? 'white light' : 'gray grey neutral mono');
      continue;
    }
    let hue = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    hue = (hue * 60 + 360) % 360;
    add(hue < 14 || hue >= 338 ? 'red' : hue < 42 ? (l < 0.42 ? 'brown orange warm' : 'orange warm') : hue < 66 ? 'yellow gold warm'
      : hue < 160 ? 'green' : hue < 196 ? 'teal cyan aqua' : hue < 252 ? 'blue cool' : hue < 290 ? 'purple violet' : 'pink magenta');
    if (l > 0.78) add('pastel light');
  }
  return new Map([...counts].map(([w, c]) => [w, c / Math.max(1, n)]));
}
