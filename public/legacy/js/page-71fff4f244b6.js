
/* Some viewers (embedded previews, data: URLs, strict privacy modes) block localStorage.
   Fall back to in-memory storage so sign-in and the sample data still work for the visit. */
(() => {
  // recorded before the portal starts, because starting it saves a default language
  window.__cipsFirstVisit = false;   /* round 37: no language pop-up */
  try { const k = '__cipsProbe'; window.localStorage.setItem(k, '1'); window.localStorage.removeItem(k); return; } catch (e) {}
  const m = new Map();
  const mem = {
    getItem: k => { const v = m.has(String(k)) ? m.get(String(k)) : null; return window.v3CleanStored ? window.v3CleanStored(k, v) : v; },
    setItem: (k, v) => { m.set(String(k), String(v)); },
    removeItem: k => { m.delete(String(k)); },
    clear: () => m.clear(),
    key: i => [...m.keys()][i] ?? null,
    get length() { return m.size; }
  };
  try { Object.defineProperty(window, 'localStorage', { value: mem, configurable: true }); window.__cipsMemoryStorage = true; } catch (e) {}
})();
