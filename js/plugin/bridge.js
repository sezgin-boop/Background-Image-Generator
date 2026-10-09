// The plugin page talks to the app it runs in. In Figma, the plugin turns its panel into this page
// (hueloop.app/plugin?host=figma), and messages go through Figma to the plugin's own code, which
// changes the document (integrations/figma/code.js). Opened on its own, the page is a preview of
// the panel: what it would insert is downloaded instead.

const FIGMA = /^https:\/\/([a-z0-9-]+\.)*figma\.com$/;

/** The app the page is in: { host: 'figma' | 'web', on(type, fn), send(msg), request(msg) }. */
export function createBridge() {
  const q = new URLSearchParams(location.search);
  const framed = window.parent !== window;
  const host = q.get('host') === 'figma' && framed ? 'figma' : 'web';
  // Messages go only to the plugin that opened the panel, and only through Figma.
  const pluginId = /^[0-9]{6,30}$/.test(q.get('pid') || '') ? q.get('pid') : '*';
  const ancestors = location.ancestorOrigins ? [...location.ancestorOrigins] : [];
  const parentOrigin = ancestors.length && FIGMA.test(ancestors[0]) ? ancestors[0] : 'https://www.figma.com';
  const handlers = new Map();
  const waiting = new Map();
  let seq = 0;

  if (host === 'figma') {
    window.addEventListener('message', (e) => {
      if (!FIGMA.test(e.origin)) return;
      const msg = e.data?.pluginMessage;
      if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') return;
      if (msg.re && waiting.has(msg.re)) {
        const w = waiting.get(msg.re);
        waiting.delete(msg.re);
        clearTimeout(w.timer);
        if (msg.type === 'error') w.reject(new Error(msg.error || 'Figma could not do that.'));
        else w.resolve(msg);
        return;
      }
      for (const fn of handlers.get(msg.type) || []) fn(msg);
    });
  }

  function send(msg) {
    if (host !== 'figma') return;
    window.parent.postMessage({ pluginMessage: msg, pluginId }, parentOrigin);
  }

  /** Send and wait for the plugin's answer ({ re: id }); rejects on an error or after `ms`. */
  function request(msg, ms = 120000) {
    const id = `m${++seq}`;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        waiting.delete(id);
        reject(new Error('Figma didn’t answer. Close the plugin and open it again.'));
      }, ms);
      waiting.set(id, { resolve, reject, timer });
      send({ ...msg, id });
    });
  }

  function on(type, fn) {
    if (!handlers.has(type)) handlers.set(type, new Set());
    handlers.get(type).add(fn);
  }

  return { host, on, send, request };
}
