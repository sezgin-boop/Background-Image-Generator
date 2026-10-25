// The plugin page talks to the app it runs in. In Figma, the plugin turns its panel into this page
// (hueloop.app/plugin?host=figma), and messages go through Figma to the plugin's own code, which
// changes the document (integrations/figma/code.js). In After Effects, the Hueloop panel shows this
// page in a frame (hueloop.app/ae?host=ae), and messages go to the panel's own page, which reads the
// comp, saves files and imports them (integrations/after-effects). Opened on its own, the page is a
// preview of the panel: what it would insert is downloaded instead.

const FIGMA = /^https:\/\/([a-z0-9-]+\.)*figma\.com$/;

/**
 * The app the page is in: { host: 'figma' | 'ae' | 'web', trusted, on(type, fn), send(msg), request(msg) }.
 * `trusted`: the page around this one is the app's own (Figma, or the After Effects panel's local
 * file, never a website), so a sign-in may be handed to it.
 */
export function createBridge() {
  const q = new URLSearchParams(location.search);
  const framed = window.parent !== window;
  const host = framed && ['figma', 'ae'].includes(q.get('host')) ? q.get('host') : 'web';
  const appName = host === 'ae' ? 'After Effects' : 'Figma';
  // Messages go only to the plugin that opened the panel, and only through Figma.
  const pluginId = /^[0-9]{6,30}$/.test(q.get('pid') || '') ? q.get('pid') : '*';
  const ancestors = location.ancestorOrigins ? [...location.ancestorOrigins] : [];
  const parentOrigin = ancestors.length && FIGMA.test(ancestors[0]) ? ancestors[0] : 'https://www.figma.com';
  // The After Effects panel is a file on the computer: a website framing this page isn't it.
  const trusted = host === 'figma' || (host === 'ae' && (!ancestors.length || ['file://', 'null'].includes(ancestors[0])));
  const handlers = new Map();
  const waiting = new Map();
  let seq = 0;

  if (host !== 'web') {
    window.addEventListener('message', (e) => {
      // Figma: only from Figma. After Effects: only from the panel's own page around this one.
      if (host === 'figma' ? !FIGMA.test(e.origin) : e.source !== window.parent) return;
      const msg = host === 'figma' ? e.data?.pluginMessage : (e.data?.hueloop ? e.data : null);
      if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') return;
      if (msg.re && waiting.has(msg.re)) {
        const w = waiting.get(msg.re);
        waiting.delete(msg.re);
        clearTimeout(w.timer);
        if (msg.type === 'error') w.reject(new Error(msg.error || `${appName} could not do that.`));
        else w.resolve(msg);
        return;
      }
      for (const fn of handlers.get(msg.type) || []) fn(msg);
    });
  }

  /** `transfer`: ArrayBuffers handed over instead of copied (big files). */
  function send(msg, transfer = []) {
    if (host === 'figma') window.parent.postMessage({ pluginMessage: msg, pluginId }, parentOrigin);
    // The panel's page is a local file, whose origin can't be named: it is the only parent there is.
    else if (host === 'ae') window.parent.postMessage({ ...msg, hueloop: 1 }, '*', transfer);
  }

  /** Send and wait for the plugin's answer ({ re: id }); rejects on an error or after `ms`. */
  function request(msg, ms = 120000, transfer = []) {
    const id = `m${++seq}`;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        waiting.delete(id);
        reject(new Error(`${appName} didn’t answer. Close the ${host === 'ae' ? 'panel' : 'plugin'} and open it again.`));
      }, ms);
      waiting.set(id, { resolve, reject, timer });
      send({ ...msg, id }, transfer);
    });
  }

  function on(type, fn) {
    if (!handlers.has(type)) handlers.set(type, new Set());
    handlers.get(type).add(fn);
  }

  return { host, trusted, on, send, request };
}
