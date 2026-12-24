
(() => {
  /* GIGW conformity: keyboard access, dialogs, names for repeated controls, required-field cues, About page, language choice, login security check. */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const getStore = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  /* the words of an element, in the language that is shown (some hold both, one of them hidden) */
  const text = el => { let t = el; if (el.querySelector && el.querySelector('.rv-en, .rv-hi')) { t = el.cloneNode(true); t.querySelectorAll(document.documentElement.lang === 'hi' ? '.rv-en' : '.rv-hi').forEach(x => x.remove()); } return (t.textContent || '').replace(/\s+/g, ' ').trim(); };

  /* ---------- 1. Links and buttons made from non-interactive elements become keyboard operable ---------- */
  const NAVIGATES = /navigateTo|goHome|goToSchemes|openScheme|goTrack|flowSelect|pickFinderResult/;
  const NATIVE = 'a[href], button, input, select, textarea, summary, [tabindex]';
  function makeOperable(root) {
    root.querySelectorAll('[onclick]').forEach(el => {
      if (el.matches(NATIVE) || el.classList.contains('modal') || el.classList.contains('radio-card') || el.getAttribute('role') === 'option') return;
      el.setAttribute('tabindex', '0');
      el.setAttribute('role', NAVIGATES.test(el.getAttribute('onclick')) ? 'link' : 'button');
    });
  }
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const el = e.target.closest && e.target.closest('[role=link], [role=button]');
    if (!el || el.matches('a[href], button, input, select, textarea, summary') || !el.hasAttribute('onclick')) return;
    if (e.key === ' ' && el.getAttribute('role') === 'link') return;
    e.preventDefault();
    el.click();
  });

  /* ---------- 2. Repeated controls say what they act on ---------- */
  const GENERIC = /^(apply|details|view|review|open|show them|see them|re-examine|appraise|recommend|decide|scrutinise|view & respond|select|download|view full history|see the list|review now|open the oldest|more)\b/i;
  function nameContexts(root) {
    root.querySelectorAll('a, button, [role=button], [role=link]').forEach(el => {
      if (el.dataset.ctxDone) return;
      if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')) { el.dataset.ctxDone = '1'; return; }
      const label = text(el).replace(/\s*[→←]+\s*$/, '');
      if (!label || !GENERIC.test(label)) return;
      let ctx = '';
      const th = el.closest('th');
      const host = el.closest('tr, .icard, .kcard, .ditem, .scheme-card, .myapps__card, .case, .att, article, li');
      if (th) { const h = th.querySelector('h2, h3, strong'); ctx = h ? text(h) : ''; }
      else if (host && host.tagName === 'TR') ctx = (host.cells[0] ? text(host.cells[0]).split(' ')[0] : '');
      else if (host) {
        const h = host.querySelector('h2, h3, h4, h5, strong');
        let code = host.querySelector('code, .myapps__card-id, .code');
        if (code && /^[12]\.[1-4]$/.test(text(code))) code = null;   /* the number of a Sub-component is not read out either */
        ctx = [code && !(h && text(h).includes(text(code))) ? text(code) : '', h ? text(h) : ''].join(' ').trim();
      }
      if (ctx) { el.setAttribute('aria-label', label + ': ' + ctx.slice(0, 90)); el.dataset.ctxDone = '1'; }
    });
  }

  /* ---------- 3. Required fields are marked in text ---------- */
  function markRequired(root) {
    root.querySelectorAll('input[required], select[required], textarea[required], #entityName, [id^="f_"]').forEach(el => {
      el.setAttribute('aria-required', 'true');
      const lab = el.id && document.querySelector('label[for="' + el.id + '"]');
      if (lab && !lab.querySelector('.req') && !/\*\s*$/.test(lab.textContent)) lab.insertAdjacentHTML('beforeend', '<span class="req" aria-hidden="true"> *</span>');
      const host = el.closest('form') || el.closest('.step-panel');
      if (host && !host.querySelector('.req-note')) {
        const p = document.createElement('p');
        p.className = 'req-note';
        p.textContent = 'Fields marked * are required.';
        const anchor = host.matches('.step-panel') ? (host.querySelector('.hint') || host.querySelector('h2')) : null;
        if (anchor) anchor.after(p); else host.prepend(p);
      }
    });
  }

  /* ---------- 4. Pages and dialogs: hidden attribute (so the page still reads in order with styles off) ---------- */
  const syncView = v => { v.hidden = !v.classList.contains('active'); };
  const watchView = v => { syncView(v); new MutationObserver(() => syncView(v)).observe(v, { attributes: true, attributeFilter: ['class'] }); };

  /* ---------- 5. Dialogs: focus moves in, stays in, Escape closes, focus returns ---------- */
  const CLOSERS = {
    loginModal: () => closeLoginModal(), registerModal: () => closeRegisterModal(), grievanceModal: () => closeGrievanceModal(), appDetailModal: () => closeAppDetail(),
    receiptModal: () => closeReceipt(), paletteModal: () => closePalette(), agendaModal: () => document.getElementById('agendaModal').classList.remove('open'), langGate: () => chooseLang('en'), ogReaderModal: () => closeOgReader()
  };
  const openers = new Map();
  const isOpen = m => m.classList.contains('open');
  const openModals = () => [...document.querySelectorAll('.modal.open')];
  const focusable = root => [...root.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]')].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
  function applyInert() {
    const open = openModals();
    const top = open[open.length - 1];
    [...document.body.children].forEach(c => {
      if (/^(SCRIPT|STYLE|LINK)$/.test(c.tagName) || c.id === 'toasts') return;
      if (top && c !== top) { if (!c.hasAttribute('inert')) { c.setAttribute('inert', ''); c.dataset.gigwInert = '1'; } }
      else if (c.dataset.gigwInert) { c.removeAttribute('inert'); delete c.dataset.gigwInert; }
    });
  }
  function watchModal(m) {
    m.hidden = !isOpen(m);
    let was = isOpen(m);
    new MutationObserver(() => {
      const now = isOpen(m);
      m.hidden = !now;
      if (now === was) return;
      was = now;
      if (now) {
        const active = document.activeElement;
        openers.set(m, active && active !== document.body && !m.contains(active) ? active : null);
        applyInert();
        requestAnimationFrame(() => {
          if (m.contains(document.activeElement)) return;
          const box = m.querySelector('[role=dialog]') || m;
          const field = focusable(box).find(e => /^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName));
          const target = field || box;
          if (target === box) box.setAttribute('tabindex', '-1');
          target.focus({ preventScroll: false });
        });
      } else {
        applyInert();
        const back = openers.get(m);
        openers.delete(m);
        requestAnimationFrame(() => {
          if (openModals().length) return;
          const t = back && back.isConnected && back.getClientRects().length ? back : document.getElementById('main');
          if (t) t.focus();
        });
      }
    }).observe(m, { attributes: true, attributeFilter: ['class'] });
  }
  document.addEventListener('keydown', e => {
    const open = openModals();
    if (!open.length) return;
    const top = open[open.length - 1];
    if (e.key === 'Escape') {
      const close = CLOSERS[top.id];
      if (close) { e.preventDefault(); close(); }
      return;
    }
    if (e.key !== 'Tab') return;
    const items = focusable(top);
    if (!items.length) { e.preventDefault(); return; }
    const first = items[0], last = items[items.length - 1];
    if (!top.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && (document.activeElement === first || document.activeElement === top.querySelector('[role=dialog]'))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* ---------- 6. The Scheme Components menu can be dismissed with Escape and stays open while the pointer is over it ---------- */
  document.querySelectorAll('.nav-dropdown').forEach(dd => {
    const t = dd.querySelector('.nav-dropdown__trigger');
    if (t) t.setAttribute('aria-haspopup', 'true');
    dd.addEventListener('mouseleave', () => dd.classList.remove('is-dismissed'));
    dd.addEventListener('focusout', e => { if (!dd.contains(e.relatedTarget)) dd.classList.remove('is-dismissed'); });
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || openModals().length) return;
    const dd = document.querySelector('.nav-dropdown:focus-within, .nav-dropdown:hover');
    if (!dd) return;
    dd.classList.add('is-dismissed');
    const t = dd.querySelector('.nav-dropdown__trigger');
    if (t && dd.contains(document.activeElement)) t.focus();
  });

  /* ---------- 7. Small roles and hints ---------- */
  function tabsAndHints() {
    document.querySelectorAll('.modal-tab').forEach(b => { b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(b.classList.contains('active'))); });
    const sel = document.getElementById('langSelect');
    if (sel && !document.getElementById('langHint')) {
      const h = document.createElement('span');
      h.id = 'langHint'; h.className = 'sr-only'; h.textContent = 'Choosing a language changes the language of this page straight away.';
      sel.after(h);
      sel.setAttribute('aria-describedby', 'langHint');
    }
  }
  new MutationObserver(ms => { if (ms.some(m => m.target.classList && m.target.classList.contains('modal-tab'))) tabsAndHints(); }).observe(document.body, { attributes: true, attributeFilter: ['class'], subtree: true });

  /* ---------- 8. Login has a security check with an audio alternative ---------- */
  const _openLogin = window.openLoginModal;
  window.openLoginModal = function () { _openLogin.apply(this, arguments); initCaptcha('login'); };
  const _submitLogin = window.submitLogin;
  window.submitLogin = function (evt) {
    if (!cipsCaptchaOk('login')) {
      evt.preventDefault();
      const err = document.getElementById('loginError');
      err.textContent = 'The answer to the security check is not correct. Please try the new question.';
      err.classList.add('show');
      initCaptcha('login');
      return false;
    }
    const r = _submitLogin.apply(this, arguments);
    initCaptcha('login');
    return r;
  };

  /* ---------- 9. About the scheme ---------- */
  const about = document.createElement('section');
  about.id = 'view-about'; about.className = 'view'; about.setAttribute('aria-label', 'About the scheme');
  const codes = Object.keys(COMPONENTS);
  const pillar = g => codes.filter(c => (c.startsWith('1') ? 'incentives' : 'interventions') === g);
  about.innerHTML = `
    <div class="page-head"><div class="container">
      <nav class="crumbs" aria-label="Breadcrumb"><a onclick="goHome()">Home</a><i>/</i><span aria-current="page">About the scheme</span></nav>
      <span class="eyebrow">About</span><h1>About the Khelo India Sports Goods Manufacturing Scheme</h1>
    </div></div>
    <div class="page-body"><div class="container">
      ${['incentives', 'interventions'].map(g => `<div class="dash__card"><h2 class="dash__queue-title">${g === 'incentives' ? 'Incentives' : 'Interventions'}</h2>
        <p>${g === 'incentives' ? 'Support for investment, production and infrastructure.' : 'Support for testing, research, start-ups and market development.'}</p>
        <div class="case-grid" style="margin-top:14px">${pillar(g).map(c => `<article class="case"><span class="case__role">${c}</span><h3 style="font-size:16px;font-weight:800">${esc(COMPONENTS[c].title)}</h3><p>${esc(COMPONENTS[c].overview)}</p><button class="btn btn--outline btn--sm" type="button" onclick="openScheme('${c}')">See how it works</button></article>`).join('')}</div></div>`).join('')}
      <div class="dash__card"><h2 class="dash__queue-title">About this portal</h2>
        <p>This portal is the official digital front door for the scheme. Use it to find the support that fits you, check your eligibility, apply online and track your application.</p>
        <p style="margin-top:10px">Questions? See <a class="switch-link" onclick="navigateTo('help')">Help</a>, <a class="switch-link" onclick="navigateTo('contact')">Contact Us</a> or <a class="switch-link" onclick="navigateTo('feedback')">Feedback</a>. How the portal meets accessibility guidelines is in the <a class="switch-link" onclick="navigateTo('accessibility')">Accessibility Statement</a>.</p></div>
    </div></div>`;
  document.getElementById('main').appendChild(about);
  /* The review flow belongs on the About page: move its rendered section there. */
  const homeFlow = document.getElementById('flowSection');
  if (homeFlow) about.querySelector('.page-body').after(homeFlow);

  /* ---------- 10. Language choice before entering the site ---------- */
  const gate = document.createElement('div');
  gate.className = 'modal lang-gate'; gate.id = 'langGate';
  gate.innerHTML = `<div class="modal__box" role="dialog" aria-modal="true" aria-labelledby="langGateTitle">
    <h2 id="langGateTitle" style="font-size:22px">Choose your language <span lang="hi">/ भाषा चुनें</span></h2>
    <p>You can change it at any time from the top of the page.</p>
    <div class="lang-gate__choices"><button type="button" class="btn btn--solid" lang="en" onclick="chooseLang('en')">English</button><button type="button" class="btn btn--accent" lang="hi" onclick="chooseLang('hi')">हिन्दी</button></div></div>`;
  document.body.appendChild(gate);
  window.chooseLang = lang => {
    setLang(lang);
    const sel = document.getElementById('langSelect');
    if (sel) sel.value = lang;
    gate.classList.remove('open');
  };

  /* ---------- 11. Downloadable files say what they are ---------- */
  function downloadInfo(root) {
    root.querySelectorAll('#view-guidelines a[href]').forEach(a => {
      if (a.dataset.dl || !/\b(DOCX|PDF|DOC|XLSX)\b/.test(text(a))) return;
      a.dataset.dl = '1';
      const fmt = (text(a).match(/\b(DOCX|PDF|DOC|XLSX)\b/) || [])[1];
      const how = 'Opens in a PDF reader.';
      const meta = document.createElement('small');
      meta.className = 'dl-meta';
      meta.innerHTML = `Language: English · Format: ${fmt} · <span class="dl-size"></span>${how} The same information is on the Sub-component's page in the portal.`;
      a.parentNode.appendChild(meta);
      fetch(a.href, { method: 'HEAD' }).then(r => { const n = +r.headers.get('content-length'); if (r.ok && n) meta.querySelector('.dl-size').textContent = 'Size: ' + (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB') + ' · '; }).catch(() => {});
    });
  }

  /* ---------- 12. Flow-map nodes: the accessible name starts with what is shown ---------- */
  const norm = x => x.replace(/[^a-z0-9\u0900-\u097f]+/gi, '').toLowerCase();
  function flowNames(root) {
    root.querySelectorAll('.flow-node[aria-label]').forEach(g => {
      const shown = [...g.querySelectorAll('text')].map(t => text(t)).filter(Boolean).join(' ');
      const label = g.getAttribute('aria-label');
      if (!shown || norm(label).includes(norm(shown)) || g.dataset.named === label) return;
      const hint = label.includes(': ') ? label.slice(label.indexOf(': ') + 2) : '';
      const next = hint ? shown + '. ' + hint : shown;
      g.setAttribute('aria-label', next);
      g.dataset.named = next;
    });
  }

  /* Keep toast messages clear of the utility bar, masthead and demo banner. */
  let toastFrame = 0;
  let toastTop = '';
  function placeToasts() {
    const bar = document.getElementById('topbar');
    const strip = document.querySelector('.demo-strip');
    let bottom = bar ? bar.getBoundingClientRect().bottom : 0;
    if (strip && strip.offsetParent !== null) {
      const stripBox = strip.getBoundingClientRect();
      if (stripBox.bottom > 0) bottom = Math.max(bottom, stripBox.bottom);
    }
    const next = Math.max(12, Math.round(bottom + 12)) + 'px';
    if (next === toastTop) return;
    toastTop = next;
    document.documentElement.style.setProperty('--toasts-top', next);
  }
  function queueToastPlacement() {
    cancelAnimationFrame(toastFrame);
    toastFrame = requestAnimationFrame(placeToasts);
  }
  window.addEventListener('scroll', queueToastPlacement, { passive: true });
  window.addEventListener('resize', queueToastPlacement);

  /* Keep the required-field cue when a language change rewrites label text. */
  const _langSwitch = window.setLang;
  window.setLang = function (lang) {
    _langSwitch(lang);
    markRequired(document);
    queueToastPlacement();
  };

  /* ---------- run now, and again whenever the page changes ---------- */
  document.querySelectorAll('.view').forEach(watchView);
  document.querySelectorAll('.modal').forEach(watchModal);
  const pass = (r = document) => { makeOperable(r); nameContexts(r); markRequired(r); tabsAndHints(); downloadInfo(r); flowNames(r); };
  let queued = false;
  const dirty = new Set();   /* round 58: only what was added */
  new MutationObserver(recs => { recs.forEach(rc => rc.addedNodes.forEach(n => { const e = n.nodeType === 1 ? (n.parentElement || n) : n.parentElement; if (e) dirty.add(e); })); if (queued || !dirty.size) return; queued = true; requestAnimationFrame(() => { queued = false; let list = [...dirty].filter(n => n.isConnected); dirty.clear(); if (list.length > 150) { pass(document); return; } list = list.filter(n => !list.some(o => o !== n && o.contains(n))); list.forEach(n => pass(n)); }); }).observe(document.body, { childList: true, subtree: true });
  pass();
  placeToasts();

  // first visit: ask for a language before the site is used
  if (window.__cipsFirstVisit) gate.classList.add('open');
})();

