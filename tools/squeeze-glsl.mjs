// Makes the shaders inside JavaScript smaller, for the bundles: takes the notes (// …), indentation
// and empty lines out of the GLSL in a file's template strings. The browser throws those away before it
// builds a shader, so what is drawn can't change; the sources keep them. Used by tools/build.mjs.

const IS_GLSL = /#version 300 es|\b(?:vec[234]|float|mat[234])\s+\w+\s*(?:[=(;,]|\[)/;

/** GLSL text with its notes and spacing gone. `open`: more follows on the same line (a `${…}`). */
function squeeze(text, open) {
  const lines = text.split('\n');
  return lines.map((line, i) => {
    const last = i === lines.length - 1;
    const at = line.indexOf('//');
    // A note that runs on into a ${…} stays: cutting it there would leave the rest of it as code.
    if (at >= 0 && !(last && open)) line = line.slice(0, at);
    if (i > 0) line = line.replace(/^[ \t]+/, '');
    if (!last) line = line.replace(/[ \t]+$/, '');
    return line;
  }).filter((line, i, all) => line !== '' || i === 0 || i === all.length - 1).join('\n');
}

/** The same JavaScript, with the GLSL in its template strings squeezed. */
export function squeezeGlsl(js) {
  let out = '';
  let i = 0;
  const n = js.length;
  // The last thing that matters before here (is a "/" a division or the start of a pattern?).
  let before = '';
  /** Code, up to the end of the file or the "}" that closes a ${…}. */
  const code = (inTemplate) => {
    let depth = 0;
    while (i < n) {
      const c = js[i];
      const two = js.slice(i, i + 2);
      if (two === '//' || two === '/*') {
        const end = two === '//' ? js.indexOf('\n', i) : js.indexOf('*/', i) + 2;
        const stop = end < i + 2 && two === '//' ? n : end;
        out += js.slice(i, stop);
        i = stop;
      } else if (c === "'" || c === '"') {
        let j = i + 1;
        while (js[j] !== c) j += js[j] === '\\' ? 2 : 1;
        out += js.slice(i, j + 1);
        i = j + 1;
        before = c;
      } else if (c === '/' && !/[\w$)\]'"`]$/.test(before)) {
        let j = i + 1;
        let set = false;
        while (js[j] !== '/' || set) {
          if (js[j] === '\\') j++;
          else if (js[j] === '[') set = true;
          else if (js[j] === ']') set = false;
          j++;
        }
        out += js.slice(i, j + 1);
        i = j + 1;
        before = ')';
      } else if (c === '`') {
        template();
        before = '`';
      } else {
        if (c === '{') depth++;
        if (c === '}' && depth-- === 0 && inTemplate) return;
        out += c;
        i++;
        if (!/\s/.test(c)) before = /[\w$]/.test(c) && /(?:return|typeof|case)$/.test(js.slice(Math.max(0, i - 7), i)) ? '(' : c;
      }
    }
  };
  const template = () => {
    // Find its pieces first: whether it's GLSL is a question for the whole string.
    out += '`';
    i++;
    const start = out.length;
    const parts = []; // [text or code, is it text]
    let text = '';
    while (js[i] !== '`') {
      if (js[i] === '\\') {
        text += js.slice(i, i + 2);
        i += 2;
      } else if (js[i] === '$' && js[i + 1] === '{') {
        parts.push([text, true]);
        text = '';
        i += 2;
        const at = out.length;
        code(true);
        parts.push([`\${${out.slice(at)}}`, false]);
        out = out.slice(0, at);
        i++; // }
      } else text += js[i++];
    }
    parts.push([text, true]);
    i++;
    const glsl = IS_GLSL.test(parts.filter((p) => p[1]).map((p) => p[0]).join(' '));
    out = out.slice(0, start) + parts.map(([t, isText], k) => (isText && glsl ? squeeze(t, k < parts.length - 1) : t)).join('') + '`';
  };
  code(false);
  return out;
}
