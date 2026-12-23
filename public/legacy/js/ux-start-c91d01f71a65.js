
if (location.hash) { try { var nav = performance.getEntriesByType('navigation')[0]; if (nav && nav.type !== 'reload') window.__v3Link = location.hash; history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {}
