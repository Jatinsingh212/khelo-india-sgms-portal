
(() => {
  /* Usability layer: errors next to the field, shorter tables, a welcome-back panel, phone action bar, clearer names. */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  /* the words of an element, in the language that is shown (some hold both, one of them hidden) */
  const text = el => { let t = el; if (el.querySelector && el.querySelector('.rv-en, .rv-hi')) { t = el.cloneNode(true); t.querySelectorAll(document.documentElement.lang === 'hi' ? '.rv-en' : '.rv-hi').forEach(x => x.remove()); } return (t.textContent || '').replace(/\s+/g, ' ').trim(); };

  /* ---------- 1. Errors are shown next to the field they belong to ---------- */
  function clearFieldError(el) {
    const m = document.getElementById(el.id + '-err');
    if (m) m.remove();
    el.removeAttribute('aria-invalid');
    const d = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(x => x && x !== el.id + '-err');
    if (d.length) el.setAttribute('aria-describedby', d.join(' ')); else el.removeAttribute('aria-describedby');
  }
  window.cipsFieldError = function (el, msg) {
    if (!el || !el.id) { alert(msg); return; }
    const id = el.id + '-err';
    let m = document.getElementById(id);
    if (!m) {
      m = document.createElement('p');
      m.id = id;
      m.className = 'field-error';
      m.setAttribute('role', 'alert');
      const host = el.closest('.amount-field') || el.closest('label.check') || el.closest('.field') || el;
      host.after(m);
    }
    m.textContent = msg;
    el.setAttribute('aria-invalid', 'true');
    const d = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
    if (!d.includes(id)) el.setAttribute('aria-describedby', d.concat(id).join(' '));
    el.focus();
    const clear = () => { clearFieldError(el); el.removeEventListener('input', clear); el.removeEventListener('change', clear); };
    el.addEventListener('input', clear);
    el.addEventListener('change', clear);
  };
  // Apply: the entity name, before moving on to documents
  const _go = window.goToStep;
  window.goToStep = function (n) {
    const name = document.getElementById('entityName');
    if (n === 3 && name && !name.value.trim()) { cipsFieldError(name, 'Enter the registered entity name, as it appears on the certificate of incorporation.'); return; }
    return _go.apply(this, arguments);
  };
  // Apply: the declaration, before submitting
  const _submit = window.submitFinalForm;
  window.submitFinalForm = function () {
    const box = document.getElementById('termsCheck');
    if (box && !box.checked && session && !session.role) { cipsFieldError(box, 'Tick the declaration to confirm the information is true and complete.'); return; }
    return _submit.apply(this, arguments);
  };

  /* ---------- 2. The full applications table shows ten rows at a time ---------- */
  const PAGE = 10;
  let shown = PAGE;
  function paginate() {
    const body = document.getElementById('dashAllBody');
    const table = document.getElementById('dashAllTable');
    if (!body || !table) return;
    const rows = [...body.querySelectorAll('tr')].filter(r => !r.hidden);
    rows.forEach((r, i) => r.classList.toggle('is-paged-out', i >= shown));
    [...body.querySelectorAll('tr')].filter(r => r.hidden).forEach(r => r.classList.remove('is-paged-out'));
    let bar = document.getElementById('tablePager');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'tablePager';
      bar.className = 'pager';
      (table.closest('.table-wrap') || table).after(bar);
    }
    const visible = Math.min(shown, rows.length);
    const left = rows.length - visible;
    bar.hidden = rows.length <= PAGE;
    bar.innerHTML = `<span role="status">Showing ${visible} of ${rows.length}</span>
      <span class="pager__actions">${left ? `<button type="button" class="btn btn--outline btn--sm" onclick="cipsShowMore(${PAGE})">Show ${Math.min(PAGE, left)} more</button><button type="button" class="btn-link" onclick="cipsShowMore(Infinity)">Show all ${rows.length}</button>` : (rows.length > PAGE ? `<button type="button" class="btn-link" onclick="cipsShowMore(-Infinity)">Show fewer</button>` : '')}</span>`;
    const count = document.getElementById('tblCount');
    if (count) count.textContent = count.textContent.replace(/ shown$/, ' match');
  }
  window.cipsShowMore = n => {
    const before = shown;
    shown = n === -Infinity ? PAGE : shown + n;
    paginate();
    if (n !== -Infinity) {
      const rows = [...document.querySelectorAll('#dashAllBody tr')].filter(r => !r.hidden && !r.classList.contains('is-paged-out'));
      const first = rows[before];
      const btn = first && first.querySelector('button');
      if (btn) btn.focus();
    }
  };
  if (window.applyTableTools) {
    const _tools = window.applyTableTools;
    window.applyTableTools = function () { const r = _tools.apply(this, arguments); shown = PAGE; paginate(); return r; };
  }

  /* ---------- 3. Home: a welcome-back panel for anyone signed in, under the banner's buttons ---------- */
  function renderWelcome() {
    const actions = document.querySelector('.home-top .hero-card__actions');
    if (!actions) return;
    let box = document.getElementById('homeWelcome');
    if (!box) {
      box = document.createElement('div');
      box.id = 'homeWelcome';
      box.className = 'home-welcome';
      actions.after(box);
    }
    if (!session) { box.hidden = true; return; }
    box.hidden = false;
    const apps = loadApps();
    if (!session.role) {
      const mine = apps.filter(a => a.applicantEmail === session.email);
      const action = mine.filter(a => a.deficiency);
      const decided = mine.filter(a => ['sanctioned', 'rejected'].includes(a.stage)).length;
      box.innerHTML = `<p><strong>Welcome back, ${esc(session.name)}.</strong></p>
        <p>${mine.length ? `You have ${mine.length} application${mine.length === 1 ? '' : 's'}: ${mine.length - decided - action.length} under review, ${decided} decided.` : 'You have not applied yet. Start with a scheme page to check your eligibility.'}</p>
        ${action.length ? `<p class="home-welcome__action">${action.length === 1 ? '1 application needs' : action.length + ' applications need'} your response: ${esc(action[0].id)}${action.length > 1 ? ' and others' : ''}.</p>` : ''}
        <button type="button" class="btn btn--solid btn--sm" onclick="navigateTo('${mine.length ? 'myapps' : 'apply'}')">${mine.length ? (action.length ? 'Respond now' : 'Open My Applications') : 'Start an application'}</button>`;
    } else {
      const queue = apps.filter(a => !a.deficiency && !['sanctioned', 'rejected'].includes(a.stage) && routeToRole(a) === session.role);
      box.innerHTML = `<p><strong>Signed in as ${esc(OFFICIAL_ROLES[session.role].label)}.</strong></p>
        <p>${queue.length ? `${queue.length} application${queue.length === 1 ? ' is' : 's are'} waiting for you.` : 'Nothing is waiting for you right now.'}</p>
        <button type="button" class="btn btn--solid btn--sm" onclick="navigateTo('dashboard')">Open my dashboard</button>`;
    }
  }
  const _nav = window.navigateTo;
  window.navigateTo = function (v) {
    if (v === 'track' && !(session && !session.role)) { if (session && session.role) return _nav.call(this, 'dashboard'); askToLogIn(); return; }
    const r = _nav.apply(this, arguments);
    if (v === 'home') renderWelcome();
    if (v === 'track') renderOwnIds();
    syncSchemeBar();
    return r;
  };
  ['startSession', 'logout'].forEach(fn => { const o = window[fn]; window[fn] = function () { const r = o.apply(this, arguments); renderWelcome(); syncSchemeBar(); if (typeof updateDemoStrip === 'function') updateDemoStrip(); return r; }; });

  /* ---------- 3b. Track Application is for signed-in applicants, and shows only their own applications ---------- */
  const isApplicant = () => !!session && !session.role;
  function askToLogIn() {
    openLoginModal();
    if (window.setLoginTab) setLoginTab('applicant');
    const err = document.getElementById('loginError');
    if (err) { err.textContent = 'Choose the Applicant demonstration role to track applications.'; err.classList.add('show'); }
  }
  const findApp = raw => { const id = String(raw || '').trim().toUpperCase(); return loadApps().find(a => a.id.toUpperCase() === id); };
  if (window.goTrack) {
    const _goTrack = window.goTrack;
    window.goTrack = function (raw) {
      if (!session) { askToLogIn(); return; }
      if (session.role) { const app = findApp(raw); if (app) openAppDetail(app.id); else navigateTo('dashboard'); return; }
      return _goTrack.apply(this, arguments);
    };
  }
  if (window.renderTrack) {
    const _render = window.renderTrack;
    window.renderTrack = function (raw) {
      const id = String(raw || '').trim().toUpperCase();
      const app = findApp(id);
      if (id && (!app || !isApplicant() || app.applicantEmail !== session.email)) {
        // the same reply whether the ID does not exist or belongs to someone else
        document.getElementById('trackResult').innerHTML = `<div class="track-card"><div class="track-empty"><strong>No application found with ID ${esc(id)} in your account.</strong><br>Check the ID, or open <a onclick="navigateTo('myapps')">My Applications</a> to see all of yours.</div></div>`;
        return;
      }
      return _render.apply(this, arguments);
    };
  }
  function renderOwnIds() {
    const box = document.getElementById('trackOwnIds');
    if (!box) return;
    const mine = isApplicant() ? loadApps().filter(a => a.applicantEmail === session.email).sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt)) : [];
    box.hidden = !mine.length;
    box.innerHTML = mine.length ? `<span class="track-chips__label">Your applications:</span>${mine.slice(0, 8).map(a => `<button type="button" onclick="goTrack('${esc(a.id)}')" aria-label="Track ${esc(a.id)}, ${esc(a.title)}">${esc(a.id)}</button>`).join('')}` : '';
  }
  function trackButtonInMyApps() {
    const bar = document.querySelector('#myappsSummary .myapps__bar');
    if (!bar || bar.querySelector('[data-track-btn]')) return;
    bar.insertAdjacentHTML('afterbegin', '<button type="button" class="btn btn--outline btn--sm" data-track-btn onclick="navigateTo(\'track\')">Track by application ID</button>');
    bar.style.justifyContent = 'space-between';
  }
  if (window.renderMyApplications) {
    const _rm = window.renderMyApplications;
    window.renderMyApplications = function () { const r = _rm.apply(this, arguments); trackButtonInMyApps(); return r; };
  }

  /* ---------- 4. Scheme pages on phones: Apply and Check eligibility always within reach ---------- */
  let currentScheme = null;
  const bar = document.createElement('div');
  bar.className = 'scheme-bar no-print';
  bar.id = 'schemeBar';
  bar.hidden = true;
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Actions for this Sub-component');
  bar.innerHTML = `<button type="button" class="btn btn--outline btn--sm" onclick="(document.getElementById('sec-check') || document.body).scrollIntoView({ block: 'start' })">Check eligibility</button><button type="button" class="btn btn--accent btn--sm" onclick="currentSchemeApply()">Apply now</button>`;
  document.body.appendChild(bar);
  window.currentSchemeApply = () => { if (currentScheme) startApplication(currentScheme); };
  function syncSchemeBar() {
    const view = document.getElementById('view-scheme');
    const on = !!view && view.classList.contains('active') && !!currentScheme && !(session && session.role);
    bar.hidden = !on;
    document.body.classList.toggle('has-scheme-bar', on);
  }
  if (window.openScheme) {
    const _open = window.openScheme;
    window.openScheme = function (code) { currentScheme = code; const r = _open.apply(this, arguments); syncSchemeBar(); return r; };
  }

  /* ---------- 5. Names that say what each repeated button acts on (GIGW link purpose, label in name) ---------- */
  const REPEATED = /^(apply now|apply|view official sanction order|read guidelines online|view docx|view pdf|details|view|review|scrutinise|appraise|recommend|decide)\b/i;
  function nameRepeated(root) {
    root.querySelectorAll('a, button, [role=button], [role=link]').forEach(el => {
      if (el.getAttribute('aria-label') || el.dataset.uxNamed) return;
      const label = text(el).replace(/\s*[→←]+\s*$/, '');
      if (!REPEATED.test(label)) return;
      // the nearest container that has its own title (a row, a card, a dialog)
      let host = el.closest('tr');
      if (!host) { for (let p = el.parentElement, n = 0; p && n < 7; p = p.parentElement, n++) { if (p.querySelector('h1, h2, h3, h4, .guidelines__card-title, strong, code')) { host = p; break; } } }
      if (!host) return;
      let ctx = '';
      if (host.tagName === 'TR') ctx = host.cells[0] ? text(host.cells[0]).split(' ')[0] : '';
      else {
        const h = host.querySelector('h2, h3, h4, .guidelines__card-title, strong');
        let code = host.querySelector('code, .code, .code-badge, .myapps__card-id');
        if (code && /^[12]\.[1-4]$/.test(text(code))) code = null;   /* the number of a Sub-component is not read out either */
        ctx = [code && !(h && text(h).includes(text(code))) ? text(code) : '', h ? text(h) : ''].join(' ').trim();
      }
      if (ctx && ctx.toLowerCase() !== label.toLowerCase()) { el.setAttribute('aria-label', label + ': ' + ctx.slice(0, 90)); el.dataset.uxNamed = '1'; }
    });
  }
  // the logo link: its spoken name starts with what it shows
  const brand = document.querySelector('a.brand');
  if (brand) brand.setAttribute('aria-label', text(brand) + ', home');
  // group labels on the Guidelines page are headings
  function headings(root) {
    root.querySelectorAll('.guidelines__group-label:not([role])').forEach(el => { el.setAttribute('role', 'heading'); el.setAttribute('aria-level', '2'); });
  }

  // a spoken name always contains the words shown on the control (GIGW: label in name)
  const norm = x => x.toLowerCase().replace(/[^a-z0-9ऀ-ॿ]+/g, '');
  function labelInName(root) {
    root.querySelectorAll('a[aria-label], button[aria-label], [role=button][aria-label], [role=link][aria-label]').forEach(el => {
      const shown = text(el).replace(/\s*[→←]+\s*$/, '');
      const label = el.getAttribute('aria-label');
      if (!shown || norm(shown).length < 2 || norm(label).includes(norm(shown))) return;
      if (document.documentElement.lang === 'hi' && !/[\u0900-\u097f]/.test(label) && window.cipsHiTr && window.cipsHiTr(label) !== label) return;   /* the Hindi layer writes this one, and puts the English back */
      const ctx = label.includes(': ') ? label.slice(label.indexOf(': ') + 2) : label;
      el.setAttribute('aria-label', shown + ': ' + ctx);
    });
  }

  let queued = false;
  const pass = (r = document) => { nameRepeated(r); labelInName(r); headings(r); };
  const dirty = new Set();   /* round 58: only what was added */
  new MutationObserver(recs => { recs.forEach(rc => rc.addedNodes.forEach(n => { const e = n.nodeType === 1 ? (n.parentElement || n) : n.parentElement; if (e) dirty.add(e); })); if (queued || !dirty.size) return; queued = true; requestAnimationFrame(() => { queued = false; let list = [...dirty].filter(n => n.isConnected); dirty.clear(); if (list.length > 150) { pass(document); return; } list = list.filter(n => !list.some(o => o !== n && o.contains(n))); list.forEach(n => pass(n)); }); }).observe(document.body, { childList: true, subtree: true });
  pass();
  renderWelcome();
  // a direct link to the tracker opened before anyone signed in
  const trackView = document.getElementById('view-track');
  if (trackView && trackView.classList.contains('active') && !isApplicant()) { navigateTo('home'); askToLogIn(); }
})();

(() => {
  /* Switch role: a dialog listing every demo role. (The old panel opened and closed on the same click.) */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const ROLES = [
    ['applicant', 'APP', 'Applicant', 'Has applications at every stage'],
    ['applicant_new', 'NEW', 'New applicant', 'No applications yet'],
    ['department', 'DEP', 'Department Officer', 'Scrutiny; issues Sanction Orders and Approval Letters, releases funds, monitors (9.1.1)'],
    ['sec_incentives', 'SEC', 'Sub-Evaluation Committee', 'Examines proposals and incentive claims of all Sub-components, recommends to the AMC (9.1.6)'],
    ['amc', 'AMC', 'Approval & Monitoring Committee', 'Approves projects, assistance, claims and changes; reviews progress (9.1.4)'],
    ['pma', 'PMA', 'Project Management Agency', 'If engaged by the Department: supports processing, verification, releases and monitoring (9.1.5)']
  ];
  const modal = document.createElement('div');
  modal.className = 'modal role-modal';
  modal.id = 'roleSwitchModal';
  modal.addEventListener('click', e => { if (e.target === modal) closeRoleSwitch(); });
  document.body.appendChild(modal);
  let opener = null;
  const demoOn = () => { try { return localStorage.getItem('cipsDemo') === '1'; } catch (e) { return false; } };
  const current = () => !session ? null : session.role ? session.role : (/^new\./.test(session.email) ? 'applicant_new' : 'applicant');

  window.openRoleSwitch = function () {
    opener = document.activeElement;
    const cur = current();
    modal.innerHTML = `<div class="modal__box" role="dialog" aria-modal="true" aria-labelledby="roleSwitchTitle">
      <h2 id="roleSwitchTitle" style="font-size:21px">Sign in as a demo role</h2>
      <p>Choose a role to see the portal as that user. All accounts and applications are sample data.</p>
      <div class="role-list">${ROLES.map(r => `<button type="button" onclick="pickRole('${r[0]}')"${cur === r[0] ? ' aria-current="true"' : ''}><i aria-hidden="true">${r[1]}</i><span><strong>${esc(r[2])}${cur === r[0] ? ' (current)' : ''}</strong><small>${esc(r[3])}</small></span></button>`).join('')}</div>
      <div class="role-modal__foot">${session ? '<button type="button" class="btn btn--outline btn--sm" onclick="closeRoleSwitch(); logout()">Sign out</button>' : ''}${typeof navigateTo === 'function' ? '<button type="button" class="btn btn--outline btn--sm" onclick="closeRoleSwitch(); navigateTo(\'cases\')">All demo cases</button>' : ''}${typeof loadDemoData === 'function' ? '<button type="button" class="btn btn--outline btn--sm" onclick="closeRoleSwitch(); loadDemoData()">Reload sample data</button>' : ''}${typeof resetDemoData === 'function' && demoOn() ? '<button type="button" class="btn btn--outline btn--sm" onclick="closeRoleSwitch(); resetDemoData()">Remove sample data</button>' : ''}<button type="button" class="btn btn--outline btn--sm" onclick="closeRoleSwitch()">Close</button></div></div>`;
    modal.classList.add('open');
    [...document.body.children].forEach(c => { if (c !== modal && !/^(SCRIPT|STYLE|LINK)$/.test(c.tagName) && c.id !== 'toasts' && !c.hasAttribute('inert')) { c.setAttribute('inert', ''); c.dataset.roleInert = '1'; } });
    requestAnimationFrame(() => (modal.querySelector('[aria-current="true"]') || modal.querySelector('.role-list button')).focus());
  };
  window.closeRoleSwitch = function () {
    if (!modal.classList.contains('open')) return;
    modal.classList.remove('open');
    document.querySelectorAll('[data-role-inert]').forEach(c => { c.removeAttribute('inert'); delete c.dataset.roleInert; });
    if (opener && opener.isConnected) opener.focus();
  };
  window.pickRole = function (role) { closeRoleSwitch(); demoLogin(role); };

  modal.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeRoleSwitch(); return; }
    if (e.key !== 'Tab') return;
    const items = [...modal.querySelectorAll('button')];
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  // "Switch role" in the demo strip, and the Demo button, open this dialog
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.demo-strip button, .demo-btn');
    if (!b || !(/switch role/i.test(b.textContent) || b.classList.contains('demo-btn'))) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    openRoleSwitch();
  }, true);
})();

(() => {
  /* Document analysis used by the upload check (verify.js) and the Department's scrutiny view:
     Hindi words for each kind of document, figures read from the text, seal and signature marks,
     signs of editing, key points of a DPR, and the optional analysis server (PaddleOCR / docTR,
     LayoutLMv3 / Donut, YOLO, self-hosted language model). Every result here is advice for the
     officer; only the upload checks in verify.js can refuse a file. */

  /* ---------- Hindi ---------- */
  // Hindi forms of the key words each document must show (bilingual and Hindi documents)
  const HI = {
    'permanent account number': ['स्थायी खाता संख्या', 'स्थायी लेखा संख्या'], 'income tax department': ['आयकर विभाग'], 'income tax': ['आयकर'],
    'goods and services tax': ['माल और सेवा कर', 'वस्तु एवं सेवा कर'], 'incorporat': ['निगमन'], 'udyam': ['उद्यम'],
    'balance sheet': ['तुलन पत्र', 'तुलनपत्र'], 'profit and loss': ['लाभ और हानि', 'लाभ एवं हानि'], 'chartered accountant': ['चार्टर्ड अकाउंटेंट', 'सनदी लेखाकार'],
    'net worth': ['निवल मूल्य', 'नेटवर्थ', 'शुद्ध मूल्य'], 'resolution': ['संकल्प', 'प्रस्ताव'], 'board': ['बोर्ड', 'निदेशक मंडल'], 'director': ['निदेशक'],
    'lease': ['पट्टा', 'लीज'], 'land': ['भूमि', 'जमीन'], 'allotment': ['आवंटन'], 'possession': ['कब्जा', 'कब्ज़ा'],
    'declare': ['घोषणा', 'घोषित'], 'undertake': ['वचन'], 'bank': ['बैंक'], 'account': ['खाता'],
    'licence': ['लाइसेंस', 'अनुज्ञप्ति'], 'approval': ['अनुमोदन', 'स्वीकृति'], 'government': ['सरकार', 'शासन'], 'recommend': ['अनुशंसा', 'सिफारिश'],
    'invoice': ['बीजक', 'चालान'], 'amount': ['राशि'], 'map': ['नक्शा', 'मानचित्र'], 'certificate': ['प्रमाण पत्र', 'प्रमाणपत्र'],
    'project report': ['परियोजना रिपोर्ट'], 'cost': ['लागत'], 'fund': ['निधि'], 'contribution': ['अंशदान', 'योगदान'], 'sanction': ['स्वीकृति']
  };
  const withHindi = group => group.concat(group.flatMap(w => HI[w] || []));
  // Devanagari digits become 0-9 so identifiers, dates and amounts are found in Hindi text
  const normalise = text => String(text || '').replace(/[०-९]/g, d => String(d.charCodeAt(0) - 0x966));

  /* ---------- figures read from the text ---------- */
  const NUM = '([\\d,]+(?:\\.\\d+)?)';
  const UNIT = '\\s*(crores?|cr\\b\\.?|lakhs?|lacs?|million|करोड़|करोड|लाख)?';
  const CUR = '(?:₹|rs\\.?|inr|रु\\.?|रुपये)?\\s*';
  function amount(num, unit) {
    const n = parseFloat(String(num).replace(/,/g, ''));
    if (!isFinite(n)) return null;
    const u = (unit || '').toLowerCase();
    return n * (/^(crore|cr|करोड)/.test(u) ? 1e7 : /^(lakh|lac|लाख)/.test(u) ? 1e5 : /^million/.test(u) ? 1e6 : 1);
  }
  // an amount after a label: it must carry a currency sign or a unit, so dates and serial numbers are skipped
  const UNITS = '(crores?|cr\\b\\.?|lakhs?|lacs?|million|करोड़|करोड|लाख)';
  const MONEY = '(?:(?:₹|(?<![a-z])rs\\.?|(?<![a-z])inr|रु\\.?|रुपये)\\s*' + NUM + UNIT + '|' + NUM + '\\s*' + UNITS + ')';
  const near = (text, label, gap) => {
    const m = new RegExp('(?:' + label + ')[\\s\\S]{0,' + (gap || 60) + '}?' + MONEY, 'i').exec(text);
    return m && (m[1] != null ? [m[0], m[1], m[2]] : [m[0], m[3], m[4]]);
  };
  function fields(text) {
    const t = normalise(text);
    const f = {};
    let m;
    if ((m = near(t, 'net\\s*worth|निवल मूल्य|नेटवर्थ', 80))) f.netWorth = amount(m[1], m[2]);
    if (/invoice|receipt|बीजक/i.test(t) && (m = new RegExp('(?:invoice total|invoice amount|grand total|total amount|amount payable|amount paid|total)[^0-9₹$€]{0,40}(₹|rs\\.?|inr|usd|us\\$|\\$|eur|€)?\\s*' + NUM + UNIT, 'i').exec(t))) {
      f.invoiceTotal = amount(m[2], m[3]);
      const c = (m[1] || '').toLowerCase();
      f.currency = /usd|\$/.test(c) ? 'USD' : /eur|€/.test(c) ? 'EUR' : 'INR';
    }
    if ((m = near(t, 'total project cost|project cost|capital cost|total investment|investment of|परियोजना लागत', 40))) f.projectCost = amount(m[1], m[2]);
    if ((m = /(\d[\d,]*)\s*(?:new\s+)?(?:direct\s+)?(?:jobs|employment|persons employed|workers|रोजगार)/i.exec(t))) f.jobs = parseInt(m[1].replace(/,/g, ''), 10);
    if ((m = /(\d[\d,]*(?:\.\d+)?)\s*(?:acres?|एकड़)/i.exec(t))) f.acres = parseFloat(m[1].replace(/,/g, ''));
    const at = t.search(/turnover|टर्नओवर|कारोबार/i);
    if (at >= 0) {
      const seen = new Map();
      const rx = new RegExp('(?:FY\\s?)?(20\\d{2})\\s?[-/]\\s?(\\d{2,4})[^0-9₹]{0,25}' + CUR + NUM + UNIT, 'gi');
      let x;
      const part = t.slice(at, at + 1500);
      while ((x = rx.exec(part))) { const fy = x[1] + '-' + String(x[2]).slice(-2); if (!seen.has(fy)) seen.set(fy, amount(x[3], x[4])); }
      if (seen.size) f.turnover = [...seen.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([fy, v]) => ({ fy, amount: v }));
    }
    Object.keys(f).forEach(k => (f[k] == null || (typeof f[k] === 'number' && !(f[k] > 0))) && delete f[k]);
    return f;
  }
  function inr(v) {
    if (v == null) return '';
    if (v >= 1e7) return '₹' + (v / 1e7).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + ' crore';
    if (v >= 1e5) return '₹' + (v / 1e5).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + ' lakh';
    return '₹' + Math.round(v).toLocaleString('en-IN');
  }
  const money = (v, cur) => cur && cur !== 'INR' ? cur + ' ' + v.toLocaleString('en-IN') : inr(v);
  function describeFields(f) {
    const out = [];
    if (f.netWorth) out.push('Net worth ' + inr(f.netWorth));
    if (f.projectCost) out.push('Project cost ' + inr(f.projectCost));
    if (f.invoiceTotal) out.push('Invoice total ' + money(f.invoiceTotal, f.currency));
    if (f.turnover) out.push('Turnover ' + f.turnover.map(y => 'FY ' + y.fy + ' ' + inr(y.amount)).join(', '));
    if (f.jobs) out.push(f.jobs.toLocaleString('en-IN') + ' jobs');
    if (f.acres) out.push(f.acres.toLocaleString('en-IN') + ' acres');
    return out;
  }
  // what the scheme's rules make of those figures, for the Sub-component applied for
  function derived(code, all) {
    const out = [];
    const pick = k => all.find(f => f[k] != null);
    const inv = pick('invoiceTotal');
    if (code === '2.1' && inv) out.push({ ok: true, text: `Reimbursement limit: ${money(inv.invoiceTotal * 0.7, inv.currency)} (70% of the invoice total ${money(inv.invoiceTotal, inv.currency)}; 50% for a renewal)${inv.currency !== 'INR' ? '. Convert at the RBI reference rate on the invoice date.' : '.'}` });
    const to = pick('turnover');
    if (code === '1.3' && to && to.turnover.length >= 2) {
      const y = to.turnover;
      for (let i = 1; i < y.length; i++) {
        const g = (y[i].amount / y[i - 1].amount - 1) * 100;
        out.push({ ok: true, text: `Turnover growth FY ${y[i].fy}: ${g.toFixed(1)}% over FY ${y[i - 1].fy} (for information: the 12% growth rule applies to Performance Years, para 4.2.17)` });
      }
    }
    const pc = pick('projectCost');
    if (code === '1.2' && pc) out.push({ ok: pc.projectCost >= 50e7, text: `Project cost ${inr(pc.projectCost)}: the minimum is ₹100 crore (₹50 crore for HS Code 9506)${pc.projectCost < 100e7 && pc.projectCost >= 50e7 ? '. Check the HS Code.' : '.'}` });
    const nw = pick('netWorth');
    if (code === '1.2' && nw && pc) out.push({ ok: nw.netWorth >= pc.projectCost * 0.3, text: `Net worth ${inr(nw.netWorth)} against project cost ${inr(pc.projectCost)}` });
    const ac = pick('acres');
    if (code === '1.1' && ac) out.push({ ok: ac.acres >= 300, text: `Land area ${ac.acres.toLocaleString('en-IN')} acres (at least 300 needed)` });
    const jb = pick('jobs');
    if (code === '1.2' && jb) out.push({ ok: jb.jobs >= 100, text: `${jb.jobs.toLocaleString('en-IN')} direct jobs proposed (at least 100 needed)` });
    return out;
  }

  /* ---------- key points of a long report (sentences picked from the document itself) ---------- */
  const KEY = /\b(cost|crore|lakh|investment|funding|loan|equity|employment|jobs?|capacity|production|acres?|land|months?|commission|turnover|exports?|machinery|irr|payback|revenue|break-?even)\b/gi;
  function keyPoints(text, n) {
    // split after a full stop, but not after abbreviations such as "Rs." or "No."; skip form-like headers ("Name: ... Date: ...")
    const sents = normalise(text).replace(/\s+/g, ' ').split(/(?<!\b(?:Rs|No|Ltd|Pvt|Co|Dr|Mr|Ms|Smt|Shri|viz|etc|approx|i\.e|e\.g)\.)(?<=[.;])\s+(?=[A-Z0-9])/)
      .map(s => s.trim()).filter(s => s.length > 30 && s.length < 400 && (s.match(/:/g) || []).length < 3);
    const scored = sents.map((s, i) => ({ s, i, score: (s.match(KEY) || []).length * 2 + (/\d/.test(s) ? 2 : 0) + (/\b(rs\.?|₹|inr)\b/i.test(s) ? 1 : 0) }));
    return scored.filter(x => x.score >= 3).sort((a, b) => b.score - a.score).slice(0, n || 6).sort((a, b) => a.i - b.i).map(x => x.s.length > 220 ? x.s.slice(0, 217) + '...' : x.s);
  }

  /* ---------- seal and signature marks (coloured ink) ---------- */
  // Stamps and signatures are usually in blue, violet or red ink, which printed text is not.
  // Black-ink signatures cannot be told apart from text this way; the server's YOLO model can.
  function marks(canvas) {
    const w0 = canvas.width, h0 = canvas.height;
    if (!w0 || !h0) return null;
    const s = Math.min(1, 1000 / w0);
    const w = Math.round(w0 * s), h = Math.round(h0 * s);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(canvas, 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h).data;
    const CELL = 10, cols = Math.ceil(w / CELL), rows = Math.ceil(h / CELL);
    const ink = new Uint8Array(cols * rows), tot = new Uint16Array(cols * rows), hit = new Uint16Array(cols * rows);
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
      const i = (y * w + x) * 4, r = d[i], g = d[i + 1], b = d[i + 2];
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      const k = ((y / CELL) | 0) * cols + ((x / CELL) | 0);
      tot[k]++;
      if (mx - mn >= 55 && mn < 200 && (b >= r - 10 ? b > g + 15 : r > g + 40)) hit[k]++;
    }
    for (let k = 0; k < ink.length; k++) ink[k] = tot[k] && hit[k] / tot[k] >= 0.08 ? 1 : 0;
    const seen = new Uint8Array(ink.length);
    const found = { seal: false, signature: false, regions: 0 };
    for (let k = 0; k < ink.length; k++) {
      if (!ink[k] || seen[k]) continue;
      const stack = [k];
      seen[k] = 1;
      let n = 0, x0 = cols, x1 = 0, y0 = rows, y1 = 0;
      while (stack.length) {
        const q = stack.pop(), qx = q % cols, qy = (q / cols) | 0;
        n++; x0 = Math.min(x0, qx); x1 = Math.max(x1, qx); y0 = Math.min(y0, qy); y1 = Math.max(y1, qy);
        [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].forEach(([dx, dy]) => {
          const nx = qx + dx, ny = qy + dy, nk = ny * cols + nx;
          if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && ink[nk] && !seen[nk]) { seen[nk] = 1; stack.push(nk); }
        });
      }
      if (n < 5) continue;
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
      found.regions++;
      if (n >= 12 && bw >= 5 && bh >= 5 && bw / bh > 0.6 && bw / bh < 1.7) found.seal = true;
      else if (bw >= 6 && bh <= bw * 0.7) found.signature = true;
    }
    return found;
  }

  /* ---------- signs that a file was edited ---------- */
  const EDITORS = /photoshop|gimp|illustrator|inkscape|canva|pdfescape|sejda|smallpdf|ilovepdf|pdf-xchange editor|pdffiller|dochub|paint\.net|\bpaint\b|pixlr|snapseed|picsart/i;
  function pdfDate(s) {
    const m = /D:(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?/.exec(s || '');
    return m ? new Date(+m[1], (+m[2] || 1) - 1, +m[3] || 1, +m[4] || 0, +m[5] || 0) : null;
  }
  const baseFont = n => String(n || '').replace(/^[A-Z]{6}\+/, '').replace(/[-,]?(BoldItalic|BoldOblique|Bold|Italic|Oblique|Regular|Semibold|SemiBold|Medium|Light|MT|PS)\b/g, '').replace(/[-,]+$/, '').toLowerCase();
  // bytes: the file; meta: pdf.js metadata info; fontNames: real names of the fonts used for each text item
  function pdfFlags(bytes, meta, lines) {
    const flags = [];
    const raw = new TextDecoder('latin1').decode(bytes);
    const signed = /\/ByteRange\s*\[/.test(raw) && /\/Sig\b/.test(raw);
    const linear = /\/Linearized/.test(raw.slice(0, 2048));
    const saves = (raw.match(/%%EOF/g) || []).length - (linear ? 1 : 0);
    if (saves > 1 && !signed) flags.push(`The PDF was changed after it was first saved (${saves} saved versions in one file).`);
    if (meta) {
      const tool = [meta.Creator, meta.Producer].filter(Boolean).join(' / ');
      if (EDITORS.test(tool)) flags.push(`Made or changed with an editing program (${tool.slice(0, 80)}).`);
      const c = pdfDate(meta.CreationDate), m = pdfDate(meta.ModDate);
      if (c && m && m - c > 2 * 86400000) flags.push(`Modified ${Math.round((m - c) / 86400000)} days after it was created (${c.toLocaleDateString('en-IN')} to ${m.toLocaleDateString('en-IN')}).`);
    }
    // the same font embedded twice under different subset tags: text was added in another program
    const subsets = {};
    raw.replace(/\/BaseFont\s*\/([A-Z]{6})\+([^\s/\]>(]+)/g, (_, tag, name) => { (subsets[name] = subsets[name] || new Set()).add(tag); return ''; });
    (lines || []).forEach(l => l.items.forEach(it => { const mm = /^([A-Z]{6})\+(.+)$/.exec(it.font || ''); if (mm) (subsets[mm[2]] = subsets[mm[2]] || new Set()).add(mm[1]); }));
    const twice = Object.keys(subsets).filter(k => subsets[k].size > 1);
    if (twice.length) flags.push(`The font ${twice[0]} is embedded more than once, which happens when text is typed into an existing PDF.`);
    // a figure set in a different typeface from the rest of its line
    (lines || []).some(l => {
      const chars = {};
      l.items.forEach(it => { const b = baseFont(it.font); chars[b] = (chars[b] || 0) + it.s.length; });
      const fams = Object.keys(chars);
      if (fams.length < 2) return false;
      const total = Object.values(chars).reduce((a, b) => a + b, 0);
      const main = fams.sort((a, b) => chars[b] - chars[a])[0];
      if (chars[main] / total < 0.7) return false;
      const odd = l.items.find(it => baseFont(it.font) !== main && /\d/.test(it.s) && it.font);
      if (odd) flags.push(`On page ${l.p}, the figure "${odd.s.trim().slice(0, 30)}" is in a different typeface from the rest of its line.`);
      return !!odd;
    });
    return flags;
  }
  // photos: editing software named in the file, and error level analysis (pasted parts recompress differently)
  async function imageFlags(file) {
    const flags = [];
    const head = new TextDecoder('latin1').decode(new Uint8Array(await file.slice(0, 131072).arrayBuffer()));
    const tool = EDITORS.exec(head);
    if (tool) flags.push(`The photo was saved by an editing program (${tool[0]}).`);
    if (!/jpe?g/i.test(file.type) && !/\.jpe?g$/i.test(file.name)) return flags;
    try {
      const bmp = await createImageBitmap(file);
      const s = Math.min(1, 1200 / bmp.width);
      const w = Math.round(bmp.width * s), h = Math.round(bmp.height * s);
      const a = document.createElement('canvas'); a.width = w; a.height = h;
      const ax = a.getContext('2d', { willReadFrequently: true }); ax.drawImage(bmp, 0, 0, w, h);
      const blob = await new Promise(r => a.toBlob(r, 'image/jpeg', 0.9));
      const bmp2 = await createImageBitmap(blob);
      const b = document.createElement('canvas'); b.width = w; b.height = h;
      const bx = b.getContext('2d', { willReadFrequently: true }); bx.drawImage(bmp2, 0, 0);
      const d1 = ax.getImageData(0, 0, w, h).data, d2 = bx.getImageData(0, 0, w, h).data;
      const B = 16, cols = Math.ceil(w / B), rows = Math.ceil(h / B);
      const err = new Float32Array(cols * rows), cnt = new Uint16Array(cols * rows);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4, k = ((y / B) | 0) * cols + ((x / B) | 0);
        err[k] += (Math.abs(d1[i] - d2[i]) + Math.abs(d1[i + 1] - d2[i + 1]) + Math.abs(d1[i + 2] - d2[i + 2])) / 3; cnt[k]++;
      }
      // a pasted part was saved fewer times, so it changes more on one more save: look for a patch of
      // neighbouring blocks that change well above the photo's typical level
      const v = [...err].map((e, k) => e / (cnt[k] || 1));
      const med = [...v].sort((p, q) => p - q)[v.length >> 1] || 0;
      const thr = Math.max(med * 2.6, med + 1.5);
      const high = v.map(e => e > thr);
      const seen = new Uint8Array(v.length);
      let patch = 0, all = 0;
      high.forEach((on, k) => {
        if (!on || seen[k]) return;
        const stack = [k]; seen[k] = 1; let n = 0;
        while (stack.length) {
          const q = stack.pop(), qx = q % cols, qy = (q / cols) | 0; n++;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            const nx = qx + dx, ny = qy + dy, nk = ny * cols + nx;
            if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && high[nk] && !seen[nk]) { seen[nk] = 1; stack.push(nk); }
          }
        }
        all += n; if (n >= 3) patch = Math.max(patch, n);
      });
      if (patch && all / v.length < 0.15) flags.push('One part of the photo changes differently from the rest when it is saved again, which can mean that part was pasted in or retouched. Compare with the original.');
    } catch (e) { /* the photo could not be decoded here; nothing to add */ }
    return flags;
  }

  /* ---------- the optional analysis server ---------- */
  // Set <meta name="cips-analysis-url" content="https://..."> to a server on the NIC network (see server/README.md).
  // Without it, everything above runs in the browser.
  const serverUrl = () => { const m = document.querySelector('meta[name="cips-analysis-url"]'); return ((m && m.content) || window.CIPS_ANALYSIS_URL || '').replace(/\/+$/, ''); };
  async function call(path, body, ms) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms);
    try {
      const r = await fetch(serverUrl() + path, { method: 'POST', body, signal: ctl.signal, headers: body instanceof FormData ? {} : { 'Content-Type': 'application/json' } });
      if (!r.ok) throw new Error('server ' + r.status);
      return await r.json();
    } finally { clearTimeout(t); }
  }
  const server = {
    on: () => !!serverUrl(),
    // OCR (PaddleOCR or docTR), document type (LayoutLMv3), figures (Donut), seals and signatures (YOLO), edit checks
    analyse(file, docName, kind) { const fd = new FormData(); fd.append('file', file); fd.append('doc_name', docName); fd.append('expected_kind', kind || ''); return call('/analyse', fd, 120000); },
    // summary of a long report by the self-hosted language model
    summarise(text, title) { return call('/summarise', JSON.stringify({ text, title }), 180000); }
  };

  window.cipsAnalysis = { withHindi, normalise, fields, describeFields, derived, inr, keyPoints, marks, pdfFlags, imageFlags, server };
})();

(() => {
  /* Document verification at upload: every listed document is mandatory and is read (text layer or OCR) and
     checked before the applicant can continue. The Department sees the result during scrutiny. */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const MAX_MB = 10;
  const TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
  const LIBS = {
    pdf: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
    pdfWorker: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
    ocr: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'
  };

  /* ---------- identifiers that can be checked for format ---------- */
  const RX = {
    pan: /\b[A-Z]{3}[ABCFGHLJPT][A-Z]\d{4}[A-Z]\b/g,
    gstin: /\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/g,
    cin: /\b[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}\b/g,
    llpin: /\b[A-Z]{3}-\d{4}\b/g,
    udyam: /\bUDYAM-[A-Z]{2}-\d{2}-\d{7}\b/g,
    dpiit: /\bDIPP\d{3,7}\b/g,
    ifsc: /\b[A-Z]{4}0[A-Z0-9]{6}\b/g,
    udin: /\b\d{8}[A-Z]{6}\d{4}\b/g,
    fy: /\b(?:FY\s?)?(20\d{2})\s?[-\/]\s?(\d{2}|20\d{2})\b/g
  };
  const LABEL = { pan: 'PAN', gstin: 'GSTIN', cin: 'CIN', llpin: 'LLPIN', udyam: 'Udyam number', dpiit: 'DPIIT number', ifsc: 'IFSC', udin: 'UDIN' };

  /* ---------- what each kind of document must show (matched on the document's name in the checklist) ---------- */
  // words: at least one of each group must appear. ids: identifiers expected. entity: issued in the applicant's name.
  // recent: issue date within this many months. udin: a CA certificate must carry an ICAI UDIN. years: number of financial years.
  const RULES = [
    [/incorporation|registration certificate|registration and constitutional|constitutional documents|organisational documents|institutional documents/i, { words: [['incorporat', 'registrar of companies', 'certificate of registration', 'udyam', 'registered under', 'societies registration', 'partnership']], idsAny: ['cin', 'llpin', 'udyam'], entity: true }],
    [/moa|memorandum|llp agreement|partnership deed/i, { words: [['memorandum of association', 'articles of association', 'llp agreement', 'partnership deed', 'deed of partnership']], entity: true }],
    [/\bpan\b(?!.*gst)|pan card|pan of the entity/i, { words: [['permanent account number', 'income tax department', 'pan']], ids: ['pan'], entity: true }],
    [/pan and gst|pan, gst|gst registration/i, { words: [['goods and services tax', 'gstin', 'gst registration', 'form gst reg']], ids: ['gstin'], entity: true }],
    [/dpiit|udyam/i, { words: [['dpiit', 'startup india', 'udyam', 'department for promotion of industry']], idsAny: ['dpiit', 'udyam'], entity: true }],
    [/audited financial|annual report|financial information/i, { words: [['balance sheet'], ['profit and loss', 'statement of profit', 'income and expenditure'], ['auditor', 'chartered accountant', 'udin']], entity: true, years: 3, udin: true }],
    [/income tax return/i, { words: [['income tax', 'itr'], ['acknowledgement', 'assessment year']], ids: ['pan'], entity: true, years: 3 }],
    [/net worth/i, { words: [['net worth'], ['chartered accountant', 'udin']], entity: true, udin: true, recent: 6 }],
    [/board resolution|authoris|authoriz/i, { words: [['resolved', 'resolution'], ['board', 'director', 'partner', 'governing']], entity: true, recent: 12 }],
    [/shareholding/i, { words: [['shareholding', 'shareholder', 'share capital', 'ownership']], entity: true }],
    [/detailed project report|dpr|technical proposal|proposal with/i, { words: [['project report', 'dpr', 'proposal'], ['cost', 'investment', 'budget', 'estimate']], entity: true }],
    [/land|lease|possession|development rights|allotment/i, { words: [['lease', 'allotment', 'possession', 'sale deed', 'title', 'conveyance', 'land']], entity: true }],
    [/statutory approvals|licences|clearances/i, { words: [['licence', 'license', 'approval', 'clearance', 'consent to establish', 'consent to operate', 'noc']] }],
    [/declaration|undertaking|self-declaration/i, { words: [['declare', 'undertake', 'undertaking', 'affirm']], entity: true, recent: 6 }],
    [/bank account|cancelled cheque/i, { words: [['bank'], ['account', 'a/c', 'cheque']], ids: ['ifsc'], entity: true }],
    [/test reports|product certificate/i, { words: [['test report', 'certificate', 'certified', 'approved'], ['fifa', 'fih', 'world athletics', 'iaaf', 'bwf', 'itf', 'icc', 'federation', 'accredited', 'nabl']], entity: true }],
    [/invoice|payment receipt/i, { words: [['invoice', 'receipt', 'payment'], ['amount', 'total', 'paid', 'inr', 'usd', 'eur', '\u20b9']], entity: true }],
    [/trl|technology readiness/i, { words: [['technology readiness', 'trl']], entity: true }],
    [/proof of concept|prototype/i, { words: [['prototype', 'proof of concept', 'poc', 'pilot', 'test']], entity: true }],
    [/sources of finance|commitment of state contribution|state contribution/i, { words: [['sanction', 'loan', 'equity', 'fund', 'contribution', 'budget']], entity: true }],
    [/maps and plans/i, { words: [['map', 'plan', 'layout', 'boundary']] }],
    [/eoi|investor commitments|industry support/i, { words: [['expression of interest', 'eoi', 'letter of intent', 'commitment', 'support']] }],
    [/existing (manufacturing )?facilities|infrastructure|production capacity|plant & machinery|capacity augmentation/i, { words: [['capacity', 'machinery', 'plant', 'facility', 'infrastructure']], entity: true }],
    [/hs classification|eligible products/i, { words: [['hs code', 'itc (hs)', 'hsn', '9506', 'chapter 95']] }],
    [/separate books|investment and expansion plan/i, { words: [['books of account', 'accounts', 'expansion', 'investment']], entity: true }],
    [/completion certificates|similar projects|ongoing assignments|organisational profile|experience/i, { words: [['completed', 'completion', 'experience', 'assignment', 'profile', 'event', 'exhibition', 'project']], entity: true }],
    [/faculty|research and innovation|industry collaboration|promoters and key personnel|operating entity|operation and maintenance|sustainability/i, { words: [['profile', 'research', 'collaboration', 'mou', 'personnel', 'operation', 'maintenance', 'sustainab', 'promoter', 'entity']] }],
    [/application form/i, { words: [['application', 'form']], entity: true }],
    [/state government recommendation|endorsement|sia recommendation/i, { words: [['government', 'recommend', 'endorse']] }]
  ];
  // the kind of each document, as the server's document-type model (LayoutLMv3) names it
  const KINDS = ['incorporation', 'moa', 'pan', 'gst', 'dpiit_udyam', 'audited_accounts', 'itr', 'net_worth', 'board_resolution', 'shareholding', 'dpr', 'land', 'approvals', 'declaration', 'bank_proof', 'test_certificate', 'invoice', 'trl', 'proof_of_concept', 'finance', 'maps', 'eoi', 'facilities', 'hs_classification', 'books_expansion', 'experience', 'profiles', 'application_form', 'state_endorsement'];
  // documents that are signed (and usually sealed) by a CA, a director or an official
  const SIGNED = ['audited_accounts', 'net_worth', 'board_resolution', 'shareholding', 'declaration', 'test_certificate', 'application_form', 'state_endorsement'];
  const A = window.cipsAnalysis;
  RULES.forEach(([, r], i) => { r.kind = KINDS[i]; r.signed = SIGNED.includes(KINDS[i]); if (A) r.words = (r.words || []).map(A.withHindi); });
  const ruleFor = name => (RULES.find(([re]) => re.test(name)) || [null, { words: [], entity: true }])[1];

  /* ---------- loading the readers only when a file is checked ---------- */
  const loaded = {};
  const loadScript = src => loaded[src] || (loaded[src] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => { delete loaded[src]; rej(new Error('could not load ' + src)); }; document.head.appendChild(s); }));
  async function pdfLib() { await loadScript(LIBS.pdf); window.pdfjsLib.GlobalWorkerOptions.workerSrc = LIBS.pdfWorker; return window.pdfjsLib; }
  // English and Hindi together: certificates, State notifications and land records are often bilingual
  async function ocrImage(source) { await loadScript(LIBS.ocr); const r = await window.Tesseract.recognize(source, 'eng+hin'); return r.data.text || ''; }
  async function renderPage(page, scale) {
    const vp = page.getViewport({ scale });
    const cv = document.createElement('canvas');
    cv.width = vp.width; cv.height = vp.height;
    await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
    return cv;
  }
  // text items grouped into lines, with the real name of each item's font (for the edit checks)
  async function textLines(page, p, content) {
    try { await page.getOperatorList(); } catch (e) { return []; }
    const lines = new Map();
    content.items.forEach(it => {
      if (!it.str || !it.str.trim()) return;
      let font = '';
      try { font = (page.commonObjs.get(it.fontName) || {}).name || ''; } catch (e) { /* font not loaded */ }
      const y = Math.round(it.transform[5]);
      if (!lines.has(y)) lines.set(y, { p, items: [] });
      lines.get(y).items.push({ s: it.str, font });
    });
    return [...lines.values()].filter(l => l.items.length > 1);
  }

  // simple uncompressed PDFs (such as the sample files) can be read without any library
  function plainPdfText(bytes) {
    const raw = new TextDecoder('latin1').decode(bytes);
    const out = [];
    raw.replace(/\(((?:\\.|[^\\)])*)\)\s*Tj/g, (_, t) => { out.push(t.replace(/\\([\\()])/g, '$1')); return ''; });
    return out.join('\n');
  }
  async function readText(file, onStage) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (file.type === 'application/pdf') {
      const head = new TextDecoder('latin1').decode(bytes.slice(0, 5));
      if (head !== '%PDF-') throw Object.assign(new Error('not a pdf'), { userMsg: 'This file is not a valid PDF. Save or scan it again as PDF.' });
      let text = '';
      let pages = 0;
      const lines = [];
      try {
        onStage('Reading the PDF');
        const lib = await pdfLib();
        const doc = await lib.getDocument({ data: bytes.slice() }).promise;
        pages = doc.numPages;
        for (let p = 1; p <= Math.min(pages, 12); p++) {
          const page = await doc.getPage(p);
          const c = await page.getTextContent();
          text += c.items.map(i => i.str).join(' ') + '\n';
          if (p <= 6) lines.push(...await textLines(page, p, c));
        }
        let meta = null;
        try { meta = (await doc.getMetadata()).info; } catch (e) { /* no metadata */ }
        // the first and last pages, as pictures, for seals and signatures
        const views = [];
        onStage('Looking for seals and signatures');
        for (const p of [...new Set([1, pages])]) { try { views.push(await renderPage(await doc.getPage(p), 1.5)); } catch (e) { /* page could not be drawn */ } }
        if (text.replace(/\s/g, '').length < 40) {
          // scanned PDF: recognise the first pages
          onStage('Recognising scanned pages (OCR, English and Hindi)');
          text = '';
          for (let p = 1; p <= Math.min(pages, 3); p++) text += await ocrImage(await renderPage(await doc.getPage(p), 2)) + '\n';
          return { text, method: 'OCR', pages, bytes, meta, lines: [], views };
        }
        return { text, method: 'text layer', pages, bytes, meta, lines, views };
      } catch (e) {
        if (e.userMsg) throw e;
        const plain = plainPdfText(bytes);
        if (plain.replace(/\s/g, '').length >= 40) return { text: plain, method: 'text layer', pages: pages || 1, bytes, lines: [], views: [] };
        throw Object.assign(e, { offline: true });
      }
    }
    onStage('Recognising the image (OCR, English and Hindi)');
    let view = null;
    try { const bmp = await createImageBitmap(file); view = document.createElement('canvas'); view.width = bmp.width; view.height = bmp.height; view.getContext('2d').drawImage(bmp, 0, 0); } catch (e) { /* not decodable here */ }
    try { return { text: await ocrImage(file), method: 'OCR', pages: 1, views: view ? [view] : [] }; } catch (e) { throw Object.assign(e, { offline: true }); }
  }
  // the analysis server reads the file instead, when one is set up; if it cannot be reached the browser does it
  async function readWithServer(file, docName, onStage) {
    onStage('Sending to the analysis server');
    const s = await A.server.analyse(file, docName, ruleFor(docName).kind);
    if (String(s.text || '').replace(/\s/g, '').length < 40) throw new Error('the server could not read it');
    return { text: s.text || '', method: s.method || 'server OCR', pages: s.pages || 1, server: s };
  }

  /* ---------- the checks ---------- */
  const words = s => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(w => w.length > 2 && !['pvt', 'private', 'limited', 'ltd', 'llp', 'the', 'and', 'company', 'demo'].includes(w));
  function nameMatches(entity, text) {
    const want = words(entity);
    if (!want.length) return true;
    const have = new Set(words(text));
    return want.filter(w => have.has(w)).length / want.length >= 0.6;
  }
  const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  function latestDate(text) {
    const ds = [];
    text.replace(/\b(\d{1,2})[.\/-](\d{1,2})[.\/-](20\d{2})\b/g, (_, d, m, y) => { ds.push(new Date(+y, +m - 1, +d)); return ''; });
    text.replace(/\b(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?,?\s+(20\d{2})\b/gi, (_, d, m, y) => { ds.push(new Date(+y, MONTHS[m.toLowerCase().slice(0, 3)], +d)); return ''; });
    const ok = ds.filter(d => !isNaN(d) && d <= new Date(Date.now() + 86400000));
    return ok.length ? new Date(Math.max(...ok)) : null;
  }
  function findIds(text) {
    const up = text.toUpperCase();
    const ids = {};
    Object.keys(LABEL).forEach(k => { const m = up.match(RX[k]); if (m) ids[k] = [...new Set(m)]; });
    return ids;
  }
  function checkDoc(docName, file, read, entity) {
    const r = ruleFor(docName);
    if (A) read.text = A.normalise(read.text);
    const t = read.text.toLowerCase();
    const checks = [];
    checks.push({ ok: read.text.replace(/\s/g, '').length >= 40, label: 'Readable text found (' + read.method + ')', fix: 'The file could not be read. Upload a clear, upright scan of at least 200 dpi, or the original PDF.' });
    (r.words || []).forEach(group => {
      const ok = group.some(w => t.includes(w));
      checks.push({ ok, label: 'Looks like the right document (mentions ' + group.slice(0, 3).join(' / ') + ')', fix: 'This does not look like the "' + docName + '". Check you picked the right file.' });
    });
    const ids = findIds(read.text);
    (r.ids || []).forEach(k => checks.push({ ok: !!ids[k], label: LABEL[k] + ' present and in the right format', fix: 'No valid ' + LABEL[k] + ' was found. The document must show it clearly.' }));
    if (r.idsAny) checks.push({ ok: r.idsAny.some(k => ids[k]), label: 'Registration number present (' + r.idsAny.map(k => LABEL[k]).join(', ') + ')', fix: 'No registration number (' + r.idsAny.map(k => LABEL[k]).join(', ') + ') was found.' });
    if (r.entity && entity) checks.push({ ok: nameMatches(entity, read.text), label: 'Issued in the name of ' + entity, fix: 'The registered entity name "' + entity + '" does not appear on this document.' });
    if (r.udin) checks.push({ ok: !!ids.udin, label: 'Certified by a Chartered Accountant with a UDIN', fix: 'CA-certified documents must carry an 18-character UDIN from ICAI.' });
    if (r.years) {
      const fys = new Set();
      read.text.replace(RX.fy, (_, a) => { fys.add(a); return ''; });
      checks.push({ ok: fys.size >= Math.min(r.years, 2), label: 'Covers the last ' + r.years + ' financial years', fix: 'The document should cover the last ' + r.years + ' financial years (for example 2023-24, 2024-25, 2025-26).' });
    }
    if (r.recent) {
      const d = latestDate(read.text);
      const limit = new Date(); limit.setMonth(limit.getMonth() - r.recent);
      checks.push({ ok: !!d && d >= limit, label: 'Dated within the last ' + r.recent + ' months', fix: d ? 'The latest date on this document is ' + d.toLocaleDateString('en-IN') + '. It must be within the last ' + r.recent + ' months.' : 'No date was found. The document must be dated.' });
    }
    // the server's document-type model, when it is sure, must agree with the slot the file was put in
    const sv = read.server;
    if (sv && sv.doc_type && r.kind && sv.doc_type_score >= 0.8) checks.push({ ok: sv.doc_type === r.kind, label: 'Layout matches this kind of document (document-type model)', fix: 'From its layout, this file looks like a different document (' + String(sv.doc_type).replace(/_/g, ' ') + '). Check you picked the right file.' });
    return { checks, ids, status: checks.every(c => c.ok) ? 'verified' : 'failed', method: read.method, pages: read.pages };
  }

  /* ---------- state: one result per document in the current application ---------- */
  const results = new Map(); // docName -> { status, checks, ids, file, hash }
  window.cipsDocChecks = results;
  const rowsNow = () => [...document.querySelectorAll('#compDocs .doc-row')];
  const nameOf = row => (row.querySelector('.doc-row__name') || row).textContent.trim();
  const entityName = () => (document.getElementById('entityName') || {}).value || '';
  async function sha(file) { try { const b = await crypto.subtle.digest('SHA-256', await file.arrayBuffer()); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { return file.name + file.size; } }

  // identifiers must agree across documents: one PAN, and GSTIN built on that PAN
  function crossChecks() {
    const pans = new Set(), gstins = new Set();
    results.forEach(r => { if (r.ids && r.ids.pan) r.ids.pan.forEach(p => pans.add(p)); if (r.ids && r.ids.gstin) r.ids.gstin.forEach(g => gstins.add(g)); });
    const issues = [];
    if (pans.size > 1) issues.push('Different PANs appear across your documents (' + [...pans].join(', ') + '). All documents must belong to the same entity.');
    gstins.forEach(g => { if (pans.size && !pans.has(g.slice(2, 12))) issues.push('GSTIN ' + g + ' is not built on the entity\'s PAN (' + [...pans][0] + ').'); });
    return issues;
  }

  /* ---------- the panel under each document ---------- */
  function panelFor(row, i) {
    let p = row.nextElementSibling;
    if (!p || !p.classList.contains('doc-verify')) { p = document.createElement('div'); p.className = 'doc-verify'; p.setAttribute('role', 'status'); p.setAttribute('aria-live', 'polite'); row.after(p); }
    p.dataset.doc = nameOf(row);
    p.dataset.idx = i;
    return p;
  }
  const demoOn = () => { try { return localStorage.getItem('cipsDemo') === '1'; } catch (e) { return false; } };
  function render(row, i) {
    const name = nameOf(row);
    const r = results.get(name);
    const p = panelFor(row, i);
    const sample = demoOn() ? `<button type="button" class="btn-link" onclick="cipsSampleDoc(${i})">Use a sample file (demo)</button>` : '';
    row.classList.toggle('doc-row--ok', !!r && r.status === 'verified');
    row.classList.toggle('doc-row--bad', !!r && r.status === 'failed');
    if (!r) { p.className = 'doc-verify'; p.innerHTML = `<span class="doc-verify__state">Required. PDF, JPG or PNG, up to ${MAX_MB} MB. It is read and checked as soon as you choose it.</span>${sample}`; return; }
    if (r.status === 'checking') { p.className = 'doc-verify doc-verify--checking'; p.innerHTML = `<span class="doc-verify__state">Checking ${esc(r.fileName)}: ${esc(r.stage || 'starting')}...</span>`; return; }
    if (r.status === 'verified') {
      const found = Object.entries(r.ids || {}).filter(([k]) => LABEL[k]).map(([k, v]) => LABEL[k] + ' ' + v[0]).slice(0, 3);
      p.className = 'doc-verify doc-verify--ok';
      const figs = A && r.fields ? A.describeFields(r.fields) : [];
      const noMark = r.signed && r.marks && !r.marks.seal && !r.marks.signature;
      p.innerHTML = `<span class="doc-verify__state">Verified: ${esc(r.fileName)} (${r.checks.length} checks passed, read by ${esc(r.method)}${found.length ? '; found ' + esc(found.join(', ')) : ''})</span>`
        + (figs.length ? `<span class="doc-verify__note">Read from the document: ${esc(figs.join('; '))}. If a figure is wrong, the file may be unclear.</span>` : '')
        + (noMark ? `<span class="doc-verify__note">No seal or signature in coloured ink was found. If the original is signed and sealed, a colour scan of it helps the Department check it faster.</span>` : '');
      return;
    }
    p.className = 'doc-verify doc-verify--bad';
    const fails = (r.checks || []).filter(c => !c.ok);
    p.innerHTML = `<span class="doc-verify__state">Not accepted: ${esc(r.fileName || 'file')}</span><ul>${(r.problems || fails.map(c => c.fix)).map(f => `<li>${esc(f)}</li>`).join('')}</ul><span class="doc-verify__actions">Upload a corrected file using the button above.${r.offline ? ' <button type="button" class="btn-link" onclick="cipsRecheck(' + i + ')">Try the check again</button>' : ''} ${sample}</span>`;
  }
  function renderAll() {
    const rows = rowsNow();
    rows.forEach((row, i) => {
      const input = row.querySelector('input[type=file]');
      if (input) { input.setAttribute('accept', '.pdf,.jpg,.jpeg,.png'); input.setAttribute('aria-describedby', 'docv-' + i); }
      render(row, i);
      const p = row.nextElementSibling; if (p) p.id = 'docv-' + i;
    });
    summary();
  }
  function summary() {
    const rows = rowsNow();
    if (!rows.length) return;
    const ok = rows.filter(r => (results.get(nameOf(r)) || {}).status === 'verified').length;
    let s = document.getElementById('docSummary');
    if (!s) { s = document.createElement('p'); s.id = 'docSummary'; s.className = 'doc-summary'; s.setAttribute('role', 'status'); document.getElementById('compDocs').before(s); }
    const cross = crossChecks();
    s.innerHTML = `<strong>${ok} of ${rows.length}</strong> documents verified. All are required before you can continue.${cross.length ? `<span class="doc-summary__warn">${cross.map(esc).join(' ')}</span>` : ''}`;
    s.classList.toggle('doc-summary--done', ok === rows.length && !cross.length);
  }

  async function verify(row, file) {
    const name = nameOf(row);
    const i = rowsNow().indexOf(row);
    const fail = (problems, extra) => { results.set(name, Object.assign({ status: 'failed', fileName: file.name, problems }, extra || {})); render(row, i); summary(); };
    if (!TYPES.includes(file.type) && !/\.(pdf|jpe?g|png)$/i.test(file.name)) return fail(['Only PDF, JPG or PNG files are accepted.']);
    if (file.size > MAX_MB * 1048576) return fail([`The file is ${(file.size / 1048576).toFixed(1)} MB. The limit is ${MAX_MB} MB. Compress it or scan at a lower resolution.`]);
    if (file.size < 1024) return fail(['The file is empty or too small to be a real document.']);
    const hash = await sha(file);
    const dup = [...results.entries()].find(([n, r]) => n !== name && r.hash === hash);
    if (dup) return fail([`This is the same file you uploaded for "${dup[0]}". Each document must be its own file.`]);
    results.set(name, { status: 'checking', fileName: file.name, stage: 'opening the file', hash });
    render(row, i);
    try {
      const onStage = stage => { const r = results.get(name); if (r && r.status === 'checking') { r.stage = stage; render(row, i); } };
      let read = null;
      if (A && A.server.on()) { try { read = await readWithServer(file, name, onStage); } catch (e) { read = null; } }
      if (!read) read = await readText(file, onStage);
      const out = checkDoc(name, file, read, entityName());
      if (A) Object.assign(out, await analyse(name, file, read));
      results.set(name, Object.assign(out, { fileName: file.name, hash, size: file.size, at: new Date().toISOString() }));
    } catch (e) {
      results.set(name, { status: 'failed', fileName: file.name, hash, offline: !!e.offline, problems: [e.userMsg || (e.offline ? 'The document reader could not be loaded (check the internet connection). The file has not been checked yet.' : 'The file could not be opened. It may be damaged or password-protected.')] });
    }
    render(row, i);
    summary();
    clearBlock();
    const file2 = row.querySelector('input[type=file]');
    if (file2) file2.removeAttribute('aria-invalid');
  }
  // advice for the officer: figures, seals and signatures, signs of editing, and a DPR's key points
  async function analyse(name, file, read) {
    const r = ruleFor(name);
    const sv = read.server || {};
    const out = { kind: r.kind, signed: r.signed };
    out.fields = Object.assign(A.fields(read.text), sv.fields || {});
    if (sv.marks) out.marks = sv.marks;
    else if (read.views && read.views.length) {
      out.marks = { seal: false, signature: false, by: 'colour check' };
      read.views.forEach(v => { const m = A.marks(v); if (m) { out.marks.seal = out.marks.seal || m.seal; out.marks.signature = out.marks.signature || m.signature; } });
    }
    if (sv.tamper) out.flags = sv.tamper;
    else if (read.bytes) out.flags = A.pdfFlags(read.bytes, read.meta, read.lines);
    else out.flags = await A.imageFlags(file);
    if (r.kind === 'dpr') { out.points = A.keyPoints(read.text, 6); out.excerpt = read.text.slice(0, 20000); }
    return out;
  }
  window.cipsRecheck = i => { const row = rowsNow()[i]; const f = row && row.querySelector('input[type=file]').files[0]; if (f) verify(row, f); };

  document.addEventListener('change', e => {
    const input = e.target;
    if (!input.matches || !input.matches('#compDocs input[type=file]')) return;
    const row = input.closest('.doc-row');
    const f = input.files[0];
    if (!f) { results.delete(nameOf(row)); renderAll(); return; }
    verify(row, f);
  });

  /* ---------- the applicant cannot move on until every document is verified ---------- */
  function allVerified() {
    const rows = rowsNow();
    const bad = rows.filter(r => (results.get(nameOf(r)) || {}).status !== 'verified');
    return { ok: rows.length > 0 && !bad.length && !crossChecks().length, bad };
  }
  function showBlock(msg) {
    let e = document.getElementById('docBlock');
    if (!e) { e = document.createElement('p'); e.id = 'docBlock'; e.className = 'field-error'; e.setAttribute('role', 'alert'); const s = document.getElementById('docSummary'); (s || document.getElementById('compDocs')).after(e); }
    e.textContent = msg;
  }
  function clearBlock() { const e = document.getElementById('docBlock'); if (e && allVerified().ok) e.remove(); }
  function blockMessage() {
    const { bad } = allVerified();
    const cross = crossChecks();
    const box = document.getElementById('docSummary');
    if (bad.length) {
      const first = bad[0];
      const checking = bad.filter(r => (results.get(nameOf(r)) || {}).status === 'checking').length;
      const msg = checking ? 'Wait until the documents being checked are finished.' : `${bad.length} document${bad.length === 1 ? ' is' : 's are'} missing or not accepted. Upload ${bad.length === 1 ? 'it' : 'them'} to continue.`;
      showBlock(msg);
      first.scrollIntoView({ block: 'center' });
      const inp = first.querySelector('input[type=file]');
      if (inp) { inp.setAttribute('aria-invalid', 'true'); inp.focus(); }
    } else if (cross.length) {
      showBlock(cross[0]);
      if (box) box.scrollIntoView({ block: 'center' });
    }
  }
  const _go = window.goToStep;
  window.goToStep = function (n) {
    if (n === 4 && !allVerified().ok) { blockMessage(); return; }
    return _go.apply(this, arguments);
  };
  const _submit = window.submitFinalForm;
  window.submitFinalForm = function () {
    if (!session || session.role) return _submit.apply(this, arguments); // the portal itself refuses visitors and officials
    if (!allVerified().ok) { goToStep(3); blockMessage(); return; }
    const before = loadApps().map(a => a.id);
    const r = _submit.apply(this, arguments);
    // keep each document's check result with the application, for the Department's scrutiny
    const apps = loadApps();
    const app = apps.find(a => !before.includes(a.id));
    if (app) {
      app.docs.forEach(d => { const v = results.get(d.name); if (v) d.verify = { status: v.status, method: v.method, pages: v.pages, at: v.at, checks: (v.checks || []).map(c => ({ label: c.label, ok: c.ok })), ids: v.ids, kind: v.kind, signed: v.signed, fields: v.fields, marks: v.marks, flags: v.flags, points: v.points, excerpt: v.excerpt }; });
      app.autoCheck = { at: new Date().toISOString(), verified: app.docs.filter(d => d.verify && d.verify.status === 'verified').length, total: app.docs.length };
      saveApps(apps);
      results.clear();
    }
    return r;
  };

  /* ---------- keep panels in step with the checklist (it is rebuilt when the Sub-component changes) ---------- */
  const host = document.getElementById('compDocs');
  if (host) new MutationObserver(() => { if (host.querySelector('.doc-row') && !host.dataset.rendering) { host.dataset.rendering = '1'; requestAnimationFrame(() => { renderAll(); delete host.dataset.rendering; }); } }).observe(host, { childList: true });
  if (window.setFormComp) { const _set = window.setFormComp; window.setFormComp = function () { results.clear(); const r = _set.apply(this, arguments); requestAnimationFrame(renderAll); return r; }; }

  /* ---------- the Department sees the automatic check during scrutiny ---------- */
  if (window.openAppDetail) {
    const _open = window.openAppDetail;
    window.openAppDetail = function (id) {
      const r = _open.apply(this, arguments);
      const app = loadApps().find(a => a.id === id);
      const docsEl = document.getElementById('appDetailDocs');
      if (!app || !docsEl || !session) return r;
      let box = document.getElementById('autoCheckBox');
      if (box) box.remove();
      if (!session.role && app.applicantEmail !== session.email) return r;
      box = document.createElement('div');
      box.id = 'autoCheckBox';
      box.className = 'brief';
      const checked = app.docs.filter(d => d.verify);
      if (!checked.length) return r;
      box.innerHTML = checked.length
        ? `<h4>Automatic document check at upload</h4><p><strong>${checked.filter(d => d.verify.status === 'verified').length} of ${app.docs.length}</strong> documents passed (${esc(checked.map(d => d.verify.method).filter((v, i, a) => a.indexOf(v) === i).join(', '))}). Identifiers found: ${esc([...new Set(checked.flatMap(d => Object.entries(d.verify.ids || {}).filter(([k]) => LABEL[k]).map(([k, v]) => LABEL[k] + ' ' + v[0])))].slice(0, 6).join(', ') || 'none')}. The check confirms each file is readable, is the right kind of document, names the applicant and has valid identifiers; it does not replace scrutiny against the original.</p>`
        : `<h4>Automatic document check at upload</h4><p>This application was submitted before automatic checks were in place, so its documents need to be checked by hand.</p>`;
      if (A && checked.length && session.role) box.insertAdjacentHTML('beforeend', officerNotes(app));
      docsEl.parentElement.before(box);
      // a tick or cross on each document line
      [...docsEl.querySelectorAll('.doc-check-row')].forEach((rowEl, i) => {
        const v = app.docs[i] && app.docs[i].verify;
        if (!v || rowEl.querySelector('.doc-auto')) return;
        rowEl.insertAdjacentHTML('beforeend', `<span class="doc-auto ${v.status === 'verified' ? 'doc-auto--ok' : 'doc-auto--bad'}">${v.status === 'verified' ? 'Auto-check passed' : 'Auto-check failed'}</span>`);
      });
      return r;
    };
  }

  // figures checked against the scheme's rules, seals and signatures, signs of editing, the DPR's key points
  function officerNotes(app) {
    const docs = app.docs.filter(d => d.verify);
    const derived = A.derived(app.code, docs.map(d => d.verify.fields || {}));
    const per = docs.map(d => {
      const v = d.verify, bits = [];
      const figs = A.describeFields(v.fields || {});
      if (figs.length) bits.push('Read: ' + esc(figs.join('; ')));
      if (v.signed && v.marks) bits.push(v.marks.seal || v.marks.signature ? (v.marks.seal ? 'Seal' : '') + (v.marks.seal && v.marks.signature ? ' and signature' : v.marks.signature ? 'Signature' : '') + ' found' : '<span class="doc-note--warn">No seal or signature in coloured ink found</span>');
      (v.flags || []).forEach(f => bits.push('<span class="doc-note--warn">Look at: ' + esc(f) + '</span>'));
      return bits.length ? `<li><strong>${esc(d.name)}</strong>: ${bits.join('. ')}</li>` : '';
    }).join('');
    const dpr = docs.find(d => d.verify.points && d.verify.points.length);
    const idx = dpr ? app.docs.indexOf(dpr) : -1;
    return `<div class="officer-notes">
      ${derived.length ? `<h5>Figures against the scheme's rules</h5><ul>${derived.map(x => `<li class="${x.ok ? '' : 'doc-note--warn'}">${x.ok ? '' : 'Check: '}${esc(x.text)}</li>`).join('')}</ul>` : ''}
      ${per ? `<h5>Document by document</h5><ul>${per}</ul>` : ''}
      ${dpr ? `<h5>Key points of the DPR</h5><p class="officer-notes__hint">Sentences picked from the report itself, for reading alongside it.</p><ul>${dpr.verify.points.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
        ${A.server.on() ? `<button type="button" class="btn btn--outline btn--xs" onclick="cipsSummariseDpr('${esc(app.id)}', ${idx}, this)">Write a summary of the DPR</button><div class="officer-notes__summary" role="status" aria-live="polite"></div>` : ''}` : ''}
      <p class="officer-notes__hint">These notes are produced automatically to help scrutiny. They do not decide anything; the officer checks every point against the original.</p>
    </div>`;
  }
  // a summary of the DPR by the self-hosted language model on the analysis server
  window.cipsSummariseDpr = async (id, i, btn) => {
    const app = loadApps().find(a => a.id === id);
    const d = app && app.docs[i];
    const out = btn.nextElementSibling;
    if (!d || !d.verify || !d.verify.excerpt) { out.textContent = 'The text of this DPR was not kept, so it cannot be summarised.'; return; }
    btn.disabled = true;
    out.textContent = 'Writing the summary. This can take a minute.';
    try {
      const r = await A.server.summarise(d.verify.excerpt, app.title + ': ' + d.name);
      out.innerHTML = `<p>${esc(r.summary).replace(/\n+/g, '</p><p>')}</p><p class="officer-notes__hint">Written by ${esc(r.model || 'the language model')} from the DPR's text. Check every figure against the DPR.</p>`;
    } catch (e) { out.textContent = /503/.test(e.message) ? 'No language model is set up on the analysis server yet. Read the key points above instead.' : 'The summary service could not be reached. Read the key points above instead.'; }
    btn.disabled = false;
  };

  /* ---------- demo: a correct sample file for each document ---------- */
  function makePdf(lines) {
    const enc = t => t.replace(/[\\()]/g, '\\$&').replace(/[^\x20-\x7e]/g, '');
    let y = 800;
    // a round seal and a signature in blue ink at the foot of the page
    const k = 0.5523;
    const ring = (cx, cy, r) => `${cx + r} ${cy} m ${cx + r} ${cy + r * k} ${cx + r * k} ${cy + r} ${cx} ${cy + r} c ${cx - r * k} ${cy + r} ${cx - r} ${cy + r * k} ${cx - r} ${cy} c ${cx - r} ${cy - r * k} ${cx - r * k} ${cy - r} ${cx} ${cy - r} c ${cx + r * k} ${cy - r} ${cx + r} ${cy - r * k} ${cx + r} ${cy} c S`;
    const ink = `q 0.13 0.2 0.65 RG 3 w ${ring(470, 140, 46)} ${ring(470, 140, 34)} 2.5 w 300 130 m 320 165 335 105 352 140 c 368 172 380 110 400 135 c S Q`;
    const content = lines.map(l => { const s = `BT /F1 11 Tf 50 ${y} Td (${enc(l)}) Tj ET`; y -= 16; return s; }).join('\n') + '\n' + ink;
    const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', `<< /Length ${content.length} >>\nstream\n${content}\nendstream`];
    let pdf = '%PDF-1.4\n';
    const offs = [];
    objs.forEach((o, i) => { offs.push(pdf.length); pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; });
    const x = pdf.length;
    pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
    return new Blob([pdf], { type: 'application/pdf' });
  }
  function sampleLines(docName, entity) {
    const today = new Date().toLocaleDateString('en-GB').replace(/\//g, '/');
    const r = ruleFor(docName);
    const lines = [docName.toUpperCase(), 'Issued to: ' + entity, 'Date: ' + today];
    (r.words || []).forEach(g => lines.push('Reference: ' + g[0]));
    lines.push('PAN: ABCPD1234E', 'GSTIN: 07ABCPD1234E1Z5', 'CIN: U36990DL2021PTC123456', 'Udyam Registration Number: UDYAM-DL-07-0012345', 'DPIIT Recognition: DIPP123456', 'Bank: State Bank of India, Account No. 30012345678, IFSC SBIN0001234, cancelled cheque attached');
    lines.push('UDIN: 26123456ABCDEF1234 (Chartered Accountant)', 'Financial years covered: FY 2023-24, FY 2024-25, FY 2025-26');
    lines.push('Balance sheet and statement of profit and loss as audited by the auditor.', 'This is a sample document generated for the demonstration only.');
    // figures of the kind the Department reads from each document
    const FIGS = {
      net_worth: ['Net worth as on 31-03-2026: Rs. 145.20 crore.'],
      audited_accounts: ['Turnover of eligible products: FY 2023-24 Rs. 40.00 crore, FY 2024-25 Rs. 45.20 crore, FY 2025-26 Rs. 51.10 crore.'],
      invoice: ['Invoice total: Rs. 12,40,000 (paid in full).'],
      land: ['Total area: 320 acres.'],
      dpr: ['The total project cost is Rs. 120.50 crore, of which plant and machinery is Rs. 72.00 crore.', 'The unit will create 140 direct jobs within two years of commercial production.', 'Annual production capacity is 2,00,000 footballs and 50,000 cricket bats.', 'Funding: equity of Rs. 40 crore and a term loan of Rs. 80.50 crore from State Bank of India.', 'Commissioning is planned within 18 months of approval.']
    };
    lines.push(...(FIGS[r.kind] || []));
    lines.push('Signed and dated ' + today + ' at New Delhi.', '', 'Supporting text so that the document has enough readable content for the checks to run.');
    return lines;
  }
  window.cipsSampleDoc = i => {
    const row = rowsNow()[i];
    if (!row) return;
    const entity = entityName() || 'Demo Sports Industries Ltd';
    const name = nameOf(row);
    const file = new File([makePdf(sampleLines(name, entity))], name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) + '-sample.pdf', { type: 'application/pdf' });
    const input = row.querySelector('input[type=file]');
    const dt = new DataTransfer();
    dt.items.add(file);
    input.files = dt.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };
  window.cipsSampleAll = () => rowsNow().forEach((_, i) => cipsSampleDoc(i));
})();

(() => {
  /* Scheme map: selecting a box opens that scheme's details below the map.
     Screen readers hear what opened, and Close returns focus to the map. */
  if (typeof window.flowSelect !== 'function') return;
  const detail = document.getElementById('flowDetail');
  if (!detail) return;
  detail.setAttribute('role', 'region');
  detail.setAttribute('aria-label', 'Details of the selected Sub-component');

  const live = document.createElement('div');
  live.className = 'sr-only';
  live.setAttribute('aria-live', 'polite');
  detail.parentNode.insertBefore(live, detail);

  let lastNode = null;
  document.addEventListener('focusin', e => {
    const g = e.target.closest && e.target.closest('#flowSvg .flow-node');
    if (g) lastNode = g;
  });

  // on phones the map is shown as a list of routes; each entry opens the same details
  const list = document.getElementById('flowList');
  const codeOf = item => ((item.querySelector('.code') || {}).textContent || '').trim();
  const markList = () => list && list.querySelectorAll('.flow-list__item:not([tabindex])').forEach(item => {
    const h = item.querySelector('h4');
    item.setAttribute('tabindex', '0');
    item.setAttribute('role', 'button');
    item.setAttribute('aria-label', `${h ? h.textContent.trim() : codeOf(item)}: show details`);
  });
  if (list) {
    markList();
    new MutationObserver(markList).observe(list, { childList: true });
    list.addEventListener('click', e => {
      const item = e.target.closest('.flow-list__item');
      if (item && codeOf(item)) flowSelect('comp', codeOf(item));
    });
    list.addEventListener('keydown', e => {
      const item = e.target.closest('.flow-list__item');
      if (!item || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      item.click();
    });
  }

  const _select = window.flowSelect;
  window.flowSelect = function (kind, key, quiet) {
    const wasOpen = detail.classList.contains('flow-detail--expanded');
    _select.apply(this, arguments);
    const open = detail.classList.contains('flow-detail--expanded');
    // the multi-scheme summary cards open a scheme on click; as focusable buttons, the page's
    // shared Enter/Space handler for [role=button][onclick] makes them keyboard operable too
    detail.querySelectorAll('.flow-detail__card[onclick]:not([tabindex])').forEach(card => {
      card.setAttribute('tabindex', '0');
      card.setAttribute('role', 'button');
    });
    if (quiet) return;
    if (open) {
      const title = detail.querySelector('.flow-detail__title');
      live.textContent = title ? `Details of ${title.textContent.trim()} are shown below the map.` : '';
    } else if (wasOpen) {
      live.textContent = 'Details closed.';
      if (detail.contains(document.activeElement) || document.activeElement === document.body) {
        const target = lastNode && lastNode.isConnected ? lastNode : document.querySelector('#flowSvg .flow-node');
        if (target) target.focus();
      }
    }
  };
})();

(() => {
  /* Richer presentation: a pictogram for each Sub-component, a sports-goods line drawing in the banners, and content that
     rises gently into view. Everything is decorative (aria-hidden) or adds text in both languages;
     motion is skipped when the visitor prefers reduced motion. */
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const svg = (d, extra) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"${extra || ''}>${d}</svg>`;

  /* ---------- a pictogram for each Sub-component ---------- */
  const PICTO = {
    '1.2': '<path d="M3 21h18M5 21V10l5 3V10l5 3V6h4v15"/><path d="M8 17h2M13 17h2"/>',                                   // factory: anchor investment
    '1.1': '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',                                     // zone map
    '1.3': '<path d="M3 20h18"/><path d="M5 16l4-4 3 3 7-7"/><path d="M15 8h4v4"/>',                                        // growth
    '1.4': '<path d="M3 21V11l4-3 4 3v10M11 21v-7l5-4 5 4v7M3 21h18"/><path d="M6 15h2M15 16h2"/>',                         // cluster
    '2.1': '<circle cx="12" cy="9" r="5"/><path d="M9.5 9l1.8 1.8L14.8 7.3"/><path d="M8.5 13.5L7 21l5-2.5 5 2.5-1.5-7.5"/>', // certificate
    '2.2': '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><path d="M7.5 15h9"/>',              // research
    '2.3': '<path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2"/><path d="M9 15l-3-3c2-6 7-9 13-9 0 6-3 11-9 13z"/><circle cx="14.5" cy="9.5" r="1.6"/>', // start-up
    '2.4': '<path d="M3 10v4h4l6 4V6L7 10z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>'                 // outreach
  };
  window.cipsPicto = { paths: PICTO, svg };   // reused by rich-pages.js
  function picto(card) {
    const code = (card.id || '').replace('card-', '');
    const box = card.querySelector('.scheme-card__icon');
    if (!PICTO[code] || !box || box.dataset.rich) return;
    box.innerHTML = svg(PICTO[code]);
    box.dataset.rich = '1';
    box.setAttribute('aria-hidden', 'true');
  }
  const markCards = () => document.querySelectorAll('.scheme-card').forEach(picto);
  markCards();
  ['incentiveCards', 'interventionCards'].forEach(id => { const el = document.getElementById(id); if (el) new MutationObserver(markCards).observe(el, { childList: true }); });

  /* ---------- a line drawing of sports goods for the banners ---------- */
  const ART = `<svg class="rich-art" viewBox="0 0 520 260" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <g transform="translate(390 120)"><circle r="62"/><path d="M0-24l23 17-9 27h-28l-9-27z"/><path d="M0-24V-62M23-7l36-12M14 20l22 31M-14 20l-22 31M-23-7l-36-12"/></g>
    <g transform="translate(250 40) rotate(28)"><rect x="-13" y="0" width="26" height="120" rx="12"/><path d="M0 120v62"/><rect x="-5" y="180" width="10" height="34" rx="4"/></g>
    <circle cx="300" cy="215" r="15"/><path d="M286 210c9 4 19 4 28 0"/>
    <g transform="translate(110 70) rotate(-24)"><ellipse cx="0" cy="0" rx="42" ry="54"/><path d="M-30-38L30 38M30-38L-30 38M-42 0h84M0-54v108"/><path d="M0 54v76"/></g>
    <g transform="translate(150 200)"><path d="M-14 36h28l-6-30h-16z"/><path d="M-8 6l-12-46M8 6l12-46M0 6v-48M-4 6l-6-47M4 6l6-47"/></g>
    <path d="M20 250c40-6 70-20 98-48"/><path d="M118 202c6-6 16-6 20 2"/>
  </svg>`;
  function addArt(host) { if (host && !host.querySelector(':scope > .rich-art')) host.insertAdjacentHTML('afterbegin', ART); }
  addArt(document.querySelector('.home-top'));
  addArt(document.querySelector('#view-scheme .page-head'));
  const cta = document.querySelector('.home-cta__box');
  if (cta) addArt(cta);

  /* ---------- the scheme page shows the Sub-component's pictogram ---------- */
  if (window.openScheme) {
    const _open = window.openScheme;
    window.openScheme = function (code) {
      const r = _open.apply(this, arguments);
      const h = document.getElementById('schemeTitle');
      if (h && PICTO[code]) {
        let ico = document.getElementById('schemeIcon');
        if (!ico) { ico = document.createElement('span'); ico.id = 'schemeIcon'; ico.className = 'rich-scheme-ico'; ico.setAttribute('aria-hidden', 'true'); h.before(ico); }
        ico.innerHTML = svg(PICTO[code]);
        ico.classList.toggle('rich-scheme-ico--int', String(code).startsWith('2'));
      }
      return r;
    };
  }

  /* ---------- content rises gently into view ---------- */
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('rich-in');
      io.unobserve(e.target);
    }), { rootMargin: '0px 0px -40px 0px' });
    const watch = () => document.querySelectorAll('.scheme-card, .pstep, .flow-card, .home-cta__box, .scard, .dash__card, .myapps__card').forEach(el => {
      if (el.dataset.richSeen) return;
      el.dataset.richSeen = '1';
      // only what starts below the fold waits to rise; what is already on screen is shown at once
      if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('rich-rise'); io.observe(el); }
    });
    watch();
    new MutationObserver(() => requestAnimationFrame(watch)).observe(document.querySelector('main') || document.body, { childList: true, subtree: true });
  }
})();

(() => {
  /* Dashboards: a small icon on each number tile, chosen from what the tile counts. Decorative only. */
  const svg = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
  const ICONS = [
    [/inbox|to appraise|to recommend|for decision/i, '<path d="M4 13l2.5-7h11L20 13v6H4z"/><path d="M4 13h4.5l1 2h5l1-2H20"/>'],
    [/received/i, '<path d="M12 4v10M8 10l4 4 4-4"/><path d="M4 16v3h16v-3"/>'],
    [/back after|returned/i, '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>'],
    [/waiting|awaiting|with the amc/i, '<path d="M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9"/>'],
    [/forwarded/i, '<path d="M4 12h14M13 6l6 6-6 6"/>'],
    [/sanctioned/i, '<path d="M12 3l8 4v5c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V7z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>'],
    [/rate/i, '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>']
  ];
  function decorate(root) {
    root.querySelectorAll('.dash__kpi').forEach(k => {
      if (k.querySelector('.rich-kpi-ico')) return;
      const label = (k.querySelector('.dash__kpi-label') || k).textContent;
      const hit = ICONS.find(([re]) => re.test(label));
      k.insertAdjacentHTML('afterbegin', `<span class="rich-kpi-ico">${svg(hit ? hit[1] : '<circle cx="12" cy="12" r="8"/>')}</span>`);
    });
  }
  const host = document.getElementById('view-dashboard');
  if (host) { decorate(host); new MutationObserver(() => decorate(host)).observe(host, { childList: true, subtree: true }); }
})();

(() => {
  /* Remaining pages: pictograms on the About page's Sub-component cards, icons on the Contact
     tiles, and pictograms on the Operational Guidelines cards. Decorative only (aria-hidden). */
  const P = window.cipsPicto;
  if (!P) return;
  const CONTACT = {
    office: '<path d="M3 21h18M5 21V8l7-5 7 5v13"/><path d="M9 21v-6h6v6M9 10h.01M15 10h.01"/>',
    helpdesk: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
    telephone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'
  };
  const icon = (d, cls) => `<span class="${cls}" aria-hidden="true">${P.svg(d)}</span>`;

  function decorate() {
    // About: each Sub-component card shows its pictogram and pillar colour
    document.querySelectorAll('#view-about .case').forEach(c => {
      if (c.querySelector('.rich-case-ico')) return;
      const code = ((c.querySelector('.case__role') || {}).textContent || '').trim();
      if (!P.paths[code]) return;
      c.classList.add(code.startsWith('2') ? 'rich-case--int' : 'rich-case--inc');
      c.insertAdjacentHTML('afterbegin', icon(P.paths[code], 'rich-case-ico'));
    });
    // Contact: an icon on each tile, from its heading
    document.querySelectorAll('.contact-tile').forEach(t => {
      if (t.querySelector('.rich-tile-ico')) return;
      const key = ((t.querySelector('h2') || {}).textContent || '').trim().toLowerCase();
      const d = CONTACT[key] || Object.entries(CONTACT).find(([k]) => key.includes(k)) && Object.entries(CONTACT).find(([k]) => key.includes(k))[1];
      if (d) t.insertAdjacentHTML('afterbegin', icon(d, 'rich-tile-ico'));
    });
    // Guidelines: the Sub-component's pictogram beside each document
    document.querySelectorAll('.guidelines__card').forEach(g => {
      if (g.querySelector('.rich-case-ico')) return;
      const m = /\b([12]\.[1-4])\b/.exec(g.textContent || '');
      if (!m || !P.paths[m[1]]) return;
      g.classList.add(m[1].startsWith('2') ? 'rich-case--int' : 'rich-case--inc');
      g.insertAdjacentHTML('afterbegin', icon(P.paths[m[1]], 'rich-case-ico'));
    });
  }
  decorate();
  const main = document.querySelector('main');
  if (main) new MutationObserver(() => requestAnimationFrame(decorate)).observe(main, { childList: true, subtree: true });
})();

(() => {
  /* Phones: the dashboards' applications table shows as one card per application. Each cell
     carries its column name (shown before the value), and explicit table roles keep the
     table's meaning for screen readers when the cells are laid out as blocks. */
  function stack(table) {
    const heads = [...table.querySelectorAll('thead th')].map(th => th.textContent.trim().replace(/[↑↓↕]/g, '').trim());
    table.classList.add('rich-stack');
    table.setAttribute('role', 'table');
    table.querySelectorAll('thead, tbody').forEach(g => g.setAttribute('role', 'rowgroup'));
    table.querySelectorAll('tr').forEach(tr => tr.setAttribute('role', 'row'));
    table.querySelectorAll('th').forEach(th => { if (!th.getAttribute('role')) th.setAttribute('role', 'columnheader'); });
    table.querySelectorAll('tbody tr').forEach(tr => [...tr.children].forEach((td, i) => {
      if (!td.hasAttribute('data-label')) td.setAttribute('data-label', heads[i] || '');
      if (!td.getAttribute('role')) td.setAttribute('role', 'cell');
    }));
  }
  const run = () => document.querySelectorAll('.dash__table').forEach(stack);
  run();
  const host = document.getElementById('view-dashboard');
  if (host) new MutationObserver(() => requestAnimationFrame(run)).observe(host, { childList: true, subtree: true });
})();

(() => {
  /* Illustrations and icons: a sports-goods factory scene in the home banner, a picture for each of the 8 Sub-components
     (cards and the Sub-component page), a picture beside every page title, a strip of portal features under the banner
     and a picture in the call to action. All are drawn here as SVG (no image files from other sites), all are decorative
     (aria-hidden, the same information is in the text), and the feature strip carries English and Hindi text. */
  const C = { navy: '#132a63', blue: '#1d3f8f', mid: '#5b7fc7', sky: '#c9d7f2', pale: '#e8eef9', saffron: '#f08a24', saffronD: '#b35a12', green: '#2f8f46', greenL: '#bfe3c7', gold: '#f2b632', wood: '#e4b46a', woodD: '#b07d34', red: '#c8402f', white: '#fff' };
  const svg = (cls, vb, body) => `<svg class="${cls}" viewBox="${vb}" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

  /* ---------- sports goods and other parts, drawn at (x, y) with scale s ---------- */
  const at = (x, y, s, r, body) => `<g transform="translate(${x} ${y})${r ? ` rotate(${r})` : ''}${s && s !== 1 ? ` scale(${s})` : ''}">${body}</g>`;
  const football = (x, y, s) => at(x, y, s, 0, `<circle r="20" fill="#fff" stroke="${C.navy}" stroke-width="2"/><path d="M0-7l6.7 4.9-2.6 7.9h-8.2l-2.6-7.9z" fill="${C.navy}"/><path d="M0-7V-19M6.7-2.1l11.6-3.8M4.1 5.8l7 9.6M-4.1 5.8l-7 9.6M-6.7-2.1l-11.6-3.8" stroke="${C.navy}" stroke-width="1.6" fill="none"/>`);
  const ball = (x, y, s) => at(x, y, s, 0, `<circle r="12" fill="${C.red}"/><path d="M-4-11.3C2-4 2 4-4 11.3" stroke="#fff" stroke-width="1.4" stroke-dasharray="2 2" fill="none"/><circle r="12" fill="none" stroke="#8f2a1e" stroke-width="1.2"/>`);
  const bat = (x, y, s, r) => at(x, y, s, r, `<rect x="-4" y="-46" width="8" height="38" rx="3" fill="#fff" stroke="${C.navy}" stroke-width="1.5"/><path d="M-4-40h8M-4-33h8M-4-26h8M-4-19h8" stroke="${C.saffron}" stroke-width="2"/><path d="M-12-8h24v82a8 8 0 0 1-8 8h-8a8 8 0 0 1-8-8z" fill="${C.wood}" stroke="${C.woodD}" stroke-width="2"/><path d="M0 0v70" stroke="${C.woodD}" stroke-width="1.4" opacity=".6"/>`);
  const shuttle = (x, y, s, r) => at(x, y, s, r, `<path d="M-6 0l-12-34h36L6 0z" fill="#fff" stroke="${C.navy}" stroke-width="1.8" stroke-linejoin="round"/><path d="M-12-34L-3 0M0-34V0M12-34L3 0M-15-22h30" stroke="${C.mid}" stroke-width="1.2" fill="none"/><path d="M-7 0h14v4a7 7 0 0 1-14 0z" fill="${C.saffron}"/>`);
  const hockey = (x, y, s, r) => at(x, y, s, r, `<path d="M0-80V30c0 12 8 18 20 14" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M0-80V30c0 12 8 18 20 14" stroke="${C.navy}" stroke-width="2" stroke-linecap="round" fill="none" opacity=".35"/><path d="M0-80v26" stroke="${C.saffron}" stroke-width="10" stroke-linecap="round"/>`);
  const racket = (x, y, s, r) => at(x, y, s, r, `<ellipse cx="0" cy="-30" rx="18" ry="24" fill="none" stroke="${C.green}" stroke-width="4"/><path d="M-12-46v32M-6-52v44M0-54v48M6-52v44M12-46v32M-17-38h34M-18-30h36M-17-22h34M-13-14h26" stroke="${C.green}" stroke-width=".9" opacity=".6"/><path d="M0-6v40" stroke="${C.navy}" stroke-width="5" stroke-linecap="round"/>`);
  const medal = (x, y, s) => at(x, y, s, 0, `<path d="M-12-30l8 20h8l-8-20zM12-30l-8 20h-8l8-20z" fill="${C.saffron}"/><path d="M4-30l-8 20" stroke="${C.green}" stroke-width="5"/><circle cy="4" r="16" fill="${C.gold}" stroke="#c98e12" stroke-width="2"/><path d="M0-5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L0 8.4l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z" fill="#fff"/>`);
  const gear = (x, y, s, fill) => { let t = ''; for (let i = 0; i < 8; i++) t += `<rect x="-5" y="-27" width="10" height="12" rx="2" transform="rotate(${i * 45})"/>`; return at(x, y, s, 0, `<g fill="${fill}">${t}<circle r="19"/></g><circle r="7" fill="${C.navy}" opacity=".9"/>`); };
  const coin = (x, y, s) => at(x, y, s, 0, `<circle r="13" fill="${C.gold}" stroke="#c98e12" stroke-width="2"/><path d="M-5-6h10M-5-2h10M-5-6c7 0 7 8 0 8l7 8" stroke="#7a5200" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
  const coins = (x, y, n) => { let g = ''; for (let i = 0; i < n; i++) g += `<ellipse cx="0" cy="${-i * 7}" rx="16" ry="5.5" fill="${C.gold}" stroke="#c98e12" stroke-width="1.6"/>`; return at(x, y, 1, 0, g); };
  const check = (x, y, r, fill) => at(x, y, 1, 0, `<circle r="${r}" fill="${fill || C.green}"/><path d="M${-r * .45} 0l${r * .3} ${r * .32} ${r * .55}-${r * .62}" stroke="#fff" stroke-width="${Math.max(2, r / 4.5)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
  const factory = (x, y, w, h, wall, roof, win) => {
    const n = 3, tw = w / n; let roofP = `M0 0`; for (let i = 0; i < n; i++) roofP += `L${i * tw} ${-h * .32}L${(i + 1) * tw} 0`;
    let wins = ''; for (let i = 0; i < 4; i++) wins += `<rect x="${w * .08 + i * w * .22}" y="${h * .18}" width="${w * .14}" height="${h * .2}" rx="2" fill="${win}"/>`;
    return at(x, y, 1, 0, `<path d="${roofP}V0z" fill="${roof}"/>${(() => { let s = ''; for (let i = 0; i < n; i++) s += `<path d="M${(i + 1) * tw} 0L${(i + 1) * tw} ${-h * .32}" stroke="${C.mid}" stroke-width="1.5" opacity=".5"/>`; return s; })()}<rect width="${w}" height="${h}" fill="${wall}"/>${wins}<rect x="${w * .42}" y="${h * .55}" width="${w * .16}" height="${h * .45}" rx="2" fill="${C.sky}"/>`);
  };

  /* ---------- the home banner: a sports-goods factory ---------- */
  const HERO = svg('rv-hero', '0 0 560 420', `
    <circle cx="300" cy="215" r="196" fill="#fff" opacity=".06"/><circle cx="300" cy="215" r="140" fill="#fff" opacity=".05"/>
    <g fill="#fff" opacity=".22">${Array.from({ length: 30 }, (_, i) => `<circle cx="${40 + (i % 6) * 18}" cy="${300 + Math.floor(i / 6) * 18}" r="1.6"/>`).join('')}</g>
    <rect x="404" y="88" width="18" height="70" rx="3" fill="${C.sky}"/><circle cx="418" cy="72" r="10" fill="#fff" opacity=".25"/><circle cx="434" cy="54" r="14" fill="#fff" opacity=".18"/><circle cx="456" cy="34" r="18" fill="#fff" opacity=".12"/>
    ${gear(468, 190, 1.05, C.saffron)}
    ${factory(150, 205, 300, 130, '#fff', C.pale, C.blue)}
    <rect x="180" y="208" width="240" height="6" fill="${C.saffron}" opacity=".85"/>
    <rect x="96" y="338" width="378" height="16" rx="8" fill="${C.sky}"/>${Array.from({ length: 12 }, (_, i) => `<circle cx="${112 + i * 31}" cy="346" r="4.5" fill="${C.navy}"/>`).join('')}
    <path d="M120 354v26M450 354v26" stroke="${C.sky}" stroke-width="6" stroke-linecap="round"/>
    ${football(160, 316, 1)}${ball(214, 326, 1)}
    <rect x="240" y="292" width="58" height="46" rx="4" fill="${C.wood}" stroke="${C.woodD}" stroke-width="2"/><path d="M240 306h58M262 292v14M276 292v14" stroke="${C.woodD}" stroke-width="2"/>
    ${shuttle(338, 338, 1, 0)}${football(404, 318, .9)}
    ${bat(70, 250, 1.15, -16)}
    ${hockey(514, 300, 1, 10)}
    ${racket(116, 214, .95, -22)}
    <g transform="translate(20 40)"><rect width="128" height="86" rx="10" fill="#fff"/><rect x="16" y="52" width="14" height="20" rx="2" fill="${C.sky}"/><rect x="38" y="42" width="14" height="30" rx="2" fill="${C.mid}"/><rect x="60" y="30" width="14" height="42" rx="2" fill="${C.blue}"/><rect x="82" y="18" width="14" height="54" rx="2" fill="${C.green}"/><path d="M16 40l26-12 20 4 40-22" stroke="${C.saffron}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M96 8h10v10" stroke="${C.saffron}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
    ${medal(500, 70, 1.1)}
    ${check(240, 150, 15)}
    `);

  /* ---------- a picture for each Sub-component (320 x 130) ---------- */
  const SC = {
    '1.2': `${factory(108, 64, 128, 54, '#fff', C.sky, C.blue)}
      <path d="M62 118V22h70" stroke="${C.navy}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M62 40l18-18M62 58l18-18" stroke="${C.navy}" stroke-width="2"/><path d="M120 22v16" stroke="${C.navy}" stroke-width="1.6"/>
      <rect x="110" y="38" width="22" height="16" rx="2" fill="${C.wood}" stroke="${C.woodD}" stroke-width="1.6"/>
      ${coins(268, 112, 5)}<path d="M246 80V44m-8 8l8-8 8 8" stroke="${C.green}" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    '1.1': `<rect x="56" y="18" width="208" height="98" rx="12" fill="#fff" stroke="${C.sky}" stroke-width="2"/>
      <rect x="68" y="28" width="82" height="34" rx="5" fill="${C.pale}"/><rect x="170" y="28" width="82" height="34" rx="5" fill="${C.greenL}"/><rect x="68" y="72" width="82" height="34" rx="5" fill="#fde3c6"/><rect x="170" y="72" width="82" height="34" rx="5" fill="${C.sky}"/>
      <path d="M160 22v90M60 67h200" stroke="${C.mid}" stroke-width="3" stroke-dasharray="7 5" opacity=".6"/>
      ${factory(84, 52, 46, 14, C.blue, C.mid, '#fff')}${factory(186, 96, 46, 14, C.navy, C.mid, '#fff')}
      <g transform="translate(212 56)"><path d="M0 0c-10-12-14-18-14-24a14 14 0 0 1 28 0c0 6-4 12-14 24z" fill="${C.saffron}"/><circle cy="-24" r="5" fill="#fff"/></g>
      ${football(108, 92, .55)}`,
    '1.3': `<path d="M60 116h210" stroke="${C.sky}" stroke-width="3" stroke-linecap="round"/>
      <rect x="76" y="86" width="26" height="30" rx="4" fill="${C.sky}"/><rect x="114" y="70" width="26" height="46" rx="4" fill="${C.mid}"/><rect x="152" y="54" width="26" height="62" rx="4" fill="${C.blue}"/><rect x="190" y="34" width="26" height="82" rx="4" fill="${C.navy}"/>
      <path d="M72 72l40-20 38 8 58-38" stroke="${C.green}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M196 20h14v14" stroke="${C.green}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      ${coin(254, 52, 1.25)}${coin(268, 92, .9)}`,
    '1.4': `${factory(56, 70, 70, 42, '#fff', C.sky, C.blue)}${factory(132, 58, 82, 54, C.pale, C.mid, C.navy)}${factory(220, 74, 62, 38, '#fff', C.sky, C.blue)}
      <path d="M40 112h250" stroke="${C.mid}" stroke-width="3" stroke-linecap="round" opacity=".6"/>
      ${bat(252, 62, .48, 22)}${football(44, 100, .5)}<rect x="100" y="96" width="24" height="16" rx="2" fill="${C.wood}" stroke="${C.woodD}" stroke-width="1.5"/><rect x="200" y="98" width="20" height="14" rx="2" fill="${C.wood}" stroke="${C.woodD}" stroke-width="1.5"/>`,
    '2.1': `<g transform="translate(56 18)"><rect width="120" height="96" rx="8" fill="#fff" stroke="#f3cfa6" stroke-width="2"/><rect x="14" y="14" width="64" height="7" rx="3.5" fill="${C.saffronD}" opacity=".75"/><rect x="14" y="30" width="92" height="5" rx="2.5" fill="#ecd9c4"/><rect x="14" y="42" width="80" height="5" rx="2.5" fill="#ecd9c4"/><rect x="14" y="54" width="86" height="5" rx="2.5" fill="#ecd9c4"/><path d="M14 80c8-8 14 4 22-4s10 2 16-2" stroke="${C.navy}" stroke-width="1.8" fill="none" stroke-linecap="round"/></g>
      ${medal(160, 98, .95)}
      ${football(232, 62, 1.15)}<circle cx="232" cy="62" r="34" fill="#fff" fill-opacity=".25" stroke="${C.navy}" stroke-width="5"/><path d="M256 86l20 20" stroke="${C.navy}" stroke-width="8" stroke-linecap="round"/>${check(272, 34, 11)}`,
    '2.2': `<g transform="translate(110 22)"><path d="M-8 0h16M-5 0v26L-26 70a8 8 0 0 0 7 11h38a8 8 0 0 0 7-11L5 26V0" fill="#fff" stroke="${C.navy}" stroke-width="3" stroke-linejoin="round"/><path d="M-17 52h34L23 70a6 6 0 0 1-5 8h-36a6 6 0 0 1-5-8z" fill="${C.green}"/><circle cx="-4" cy="62" r="3" fill="#fff" opacity=".8"/><circle cx="6" cy="68" r="2" fill="#fff" opacity=".8"/></g>
      <g transform="translate(176 66)" fill="none" stroke="${C.saffronD}" stroke-width="2.4"><ellipse rx="32" ry="12"/><ellipse rx="32" ry="12" transform="rotate(60)"/><ellipse rx="32" ry="12" transform="rotate(-60)"/><circle r="5" fill="${C.saffron}" stroke="none"/></g>
      <g transform="translate(250 56)"><path d="M-30 0l30-14 30 14-30 14z" fill="${C.navy}"/><path d="M-18 6v14c10 8 26 8 36 0V6l-18 8z" fill="${C.blue}"/><path d="M26 2v22" stroke="${C.gold}" stroke-width="3"/><circle cx="26" cy="26" r="4" fill="${C.gold}"/></g>`,
    '2.3': `<g fill="${C.saffron}" opacity=".9"><circle cx="70" cy="30" r="2.5"/><circle cx="100" cy="100" r="2"/><circle cx="260" cy="30" r="2.5"/><circle cx="290" cy="80" r="2"/></g>
      <path d="M86 118c30-6 52-22 70-46" stroke="${C.sky}" stroke-width="10" stroke-linecap="round" fill="none" opacity=".7"/>
      <g transform="translate(176 58) rotate(45)"><path d="M0-46c16 14 20 34 14 58H-14c-6-24-2-44 14-58z" fill="#fff" stroke="${C.navy}" stroke-width="3"/><circle cy="-14" r="8" fill="${C.blue}" stroke="${C.navy}" stroke-width="2.5"/><path d="M-14 4l-12 16 10-2M14 4l12 16-10-2" fill="${C.saffron}" stroke="${C.navy}" stroke-width="2" stroke-linejoin="round"/><path d="M-9 14c0 12 9 22 9 22s9-10 9-22z" fill="${C.saffron}"/><path d="M-4 14c0 7 4 13 4 13s4-6 4-13z" fill="${C.gold}"/></g>
      <g transform="translate(252 78)"><path d="M-14 0a14 14 0 1 1 28 0c0 7-6 10-6 16h-16c0-6-6-9-6-16z" fill="${C.gold}" stroke="#c98e12" stroke-width="2"/><rect x="-7" y="18" width="14" height="6" rx="2" fill="${C.navy}"/><path d="M-22-14l-6-4M22-14l6-4M0-22v-8" stroke="${C.saffronD}" stroke-width="2.4" stroke-linecap="round"/></g>`,
    '2.4': `<g transform="translate(60 30)"><rect width="96" height="80" rx="4" fill="#fff" stroke="#f3cfa6" stroke-width="2"/><path d="M0 0h96v16H0z" fill="${C.saffron}"/><path d="M0 16a8 8 0 0 0 16 0 8 8 0 0 0 16 0 8 8 0 0 0 16 0 8 8 0 0 0 16 0 8 8 0 0 0 16 0 8 8 0 0 0 16 0" fill="#fff" stroke="${C.saffron}" stroke-width="2"/><path d="M48-14V0" stroke="${C.navy}" stroke-width="2"/><path d="M48-14h16l-4 5 4 5H48" fill="${C.green}"/></g>
      ${football(84, 88, .55)}${bat(132, 76, .3, 30)}
      <g transform="translate(196 70)"><path d="M-22-8v16h12l26 16V-24L-10-8z" fill="${C.navy}"/><rect x="-14" y="8" width="8" height="18" rx="3" fill="${C.blue}"/><path d="M24-12a16 16 0 0 1 0 24M32-20a28 28 0 0 1 0 40" stroke="${C.saffron}" stroke-width="3.5" fill="none" stroke-linecap="round"/></g>
      <g transform="translate(268 46)"><circle r="22" fill="${C.pale}" stroke="${C.blue}" stroke-width="2.5"/><path d="M-22 0h44M0-22c-12 12-12 32 0 44M0-22c12 12 12 32 0 44M-18-12h36M-18 12h36" stroke="${C.blue}" stroke-width="1.6" fill="none"/></g>`
  };
  /* depth for the drawings: a soft shadow under every object and a wash of daylight from the top left (ids made unique per picture) */
  let depthN = 0;
  const depth = (body, w, h, dark) => {
    const n = 'rvd' + (++depthN);
    return `<defs><filter id="${n}s" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="${dark ? 4 : 3}" stdDeviation="${dark ? 4 : 2.6}" flood-color="${dark ? '#000814' : '#132a63'}" flood-opacity="${dark ? .35 : .2}"/></filter>` +
      `<linearGradient id="${n}l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${dark ? .1 : .38}"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#0b1a3d" stop-opacity="${dark ? 0 : .06}"/></linearGradient></defs>` +
      `<g filter="url(#${n}s)">${body}</g>` + (dark ? '' : `<rect width="${w}" height="${h}" fill="url(#${n}l)" pointer-events="none"/>`);
  };
  const scArt = (code, cls) => {
    const inc = String(code).startsWith('1');
    const bg = inc ? `<rect width="320" height="130" fill="#eef3fb"/><circle cx="292" cy="10" r="64" fill="#dfe8f8"/><circle cx="20" cy="128" r="46" fill="#e5ecf9"/>` : `<rect width="320" height="130" fill="#fdf4ea"/><circle cx="292" cy="10" r="64" fill="#fbe6cf"/><circle cx="20" cy="128" r="46" fill="#fcecdb"/>`;
    return svg(cls, '0 0 320 130', bg + depth(SC[code], 320, 130));
  };

  /* ---------- a picture beside each page title (300 x 200, on the navy band) ---------- */
  const bubble = (x, y, w, h, fill, glyph, gcol) => at(x, y, 1, 0, `<rect width="${w}" height="${h}" rx="18" fill="${fill}"/><path d="M24 ${h - 2}l-6 20 24-20z" fill="${fill}"/><g transform="translate(${w / 2} ${h / 2})">${glyph === '?' ? `<path d="M-10-8a10 10 0 1 1 14 9c-3 1.5-4 3-4 6v2" stroke="${gcol}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cy="19" r="4.5" fill="${gcol}"/>` : `<circle cy="-15" r="4.5" fill="${gcol}"/><path d="M0-3v20" stroke="${gcol}" stroke-width="7" stroke-linecap="round"/>`}</g>`);
  const doc = (x, y, r, fill) => at(x, y, 1, r, `<rect width="96" height="124" rx="8" fill="${fill}"/><rect x="14" y="16" width="52" height="8" rx="4" fill="${C.blue}"/><rect x="14" y="36" width="68" height="5" rx="2.5" fill="${C.sky}"/><rect x="14" y="48" width="60" height="5" rx="2.5" fill="${C.sky}"/><rect x="14" y="60" width="66" height="5" rx="2.5" fill="${C.sky}"/><rect x="14" y="72" width="44" height="5" rx="2.5" fill="${C.sky}"/>`);
  const PAGE = {
    help: `${bubble(40, 30, 120, 86, '#fff', '?', C.blue)}${bubble(150, 84, 104, 74, C.saffron, 'i', '#fff')}<circle cx="252" cy="40" r="6" fill="#fff" opacity=".4"/><circle cx="30" cy="160" r="9" fill="#fff" opacity=".2"/>`,
    contact: `<g transform="translate(46 50)"><rect width="150" height="100" rx="10" fill="#fff"/><path d="M0 10l75 52 75-52" stroke="${C.saffron}" stroke-width="7" fill="none" stroke-linejoin="round"/></g>
      <g transform="translate(204 34)"><rect width="56" height="100" rx="12" fill="${C.navy}" stroke="#fff" stroke-width="4"/><rect x="8" y="14" width="40" height="64" rx="4" fill="${C.sky}"/><circle cx="28" cy="88" r="4" fill="#fff"/></g>
      ${check(198, 152, 16)}`,
    docs: `${doc(70, 40, -8, C.pale)}${doc(118, 30, 6, '#fff')}<g transform="translate(232 128)"><path d="M0-34l28 10v18c0 20-12 32-28 40C-16 26-28 14-28-6v-18z" fill="${C.green}" stroke="#fff" stroke-width="3"/><path d="M-11 0l7 7 14-15" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`,
    apply: `<g transform="translate(80 22)"><rect width="128" height="160" rx="10" fill="#fff"/><rect x="40" y="-8" width="48" height="20" rx="6" fill="${C.saffron}"/>${[0, 1, 2, 3].map(i => `<rect x="16" y="${34 + i * 30}" width="16" height="16" rx="4" fill="${i < 3 ? C.green : C.pale}"/>${i < 3 ? `<path d="M19.5 ${42 + i * 30}l3.5 3.5 6-7" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` : ''}<rect x="42" y="${38 + i * 30}" width="${[64, 52, 70, 46][i]}" height="7" rx="3.5" fill="${C.sky}"/>`).join('')}</g>
      <g transform="translate(234 110) rotate(35)"><rect x="-6" y="-60" width="12" height="80" rx="3" fill="${C.gold}"/><path d="M-6 20l6 14 6-14z" fill="${C.navy}"/><rect x="-6" y="-60" width="12" height="12" rx="3" fill="${C.red}"/></g>`,
    track: `<path d="M40 160c40 0 40-60 90-60s50-60 110-60" stroke="#fff" stroke-width="5" stroke-dasharray="2 12" stroke-linecap="round" fill="none" opacity=".75"/>
      ${check(40, 160, 15)}${check(130, 100, 15)}<circle cx="190" cy="54" r="12" fill="#fff"/><circle cx="190" cy="54" r="5" fill="${C.saffron}"/>
      <g transform="translate(250 50)"><path d="M0 0c-14-16-20-24-20-33a20 20 0 0 1 40 0c0 9-6 17-20 33z" fill="${C.saffron}"/><circle cy="-33" r="7" fill="#fff"/></g>`,
    dash: `<g transform="translate(40 30)"><rect width="220" height="140" rx="12" fill="#fff"/><rect width="220" height="24" rx="12" fill="${C.pale}"/><circle cx="14" cy="12" r="4" fill="${C.saffron}"/><circle cx="28" cy="12" r="4" fill="${C.gold}"/><circle cx="42" cy="12" r="4" fill="${C.green}"/>
      <rect x="20" y="92" width="20" height="32" rx="3" fill="${C.sky}"/><rect x="48" y="72" width="20" height="52" rx="3" fill="${C.mid}"/><rect x="76" y="56" width="20" height="68" rx="3" fill="${C.blue}"/>
      <circle cx="160" cy="84" r="32" fill="${C.pale}"/><path d="M160 84V52a32 32 0 0 1 30 42z" fill="${C.green}"/><path d="M160 84l30 10a32 32 0 0 1-24 21z" fill="${C.saffron}"/></g>`
  };
  const VIEW_ART = { about: 'hero', faqs: 'help', help: 'help', grievance: 'help', grievances: 'help', contact: 'contact', feedback: 'contact', guidelines: 'docs', terms: 'docs', privacy: 'docs', copyright: 'docs', hyperlinking: 'docs', policies: 'docs', sitemap: 'docs', accessibility: 'docs', apply: 'apply', track: 'track', myapps: 'track', dashboard: 'dash' };
  const pageArt = kind => kind === 'hero' ? HERO.replace('class="rv-hero"', 'class="rv-page-art rv-page-art--hero"') : svg('rv-page-art', '0 0 300 200', `<circle cx="150" cy="100" r="96" fill="#fff" opacity=".07"/>` + depth(PAGE[kind], 300, 200, true));

  /* ---------- the feature strip under the home banner ---------- */
  const ICO = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
  const FEATURES = [
    [ICO('<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4M8 10l3 3 5-5"/>'), 'Apply Online', 'ऑनलाइन आवेदन', 'rv-f--blue', 'apply'],
    [ICO('<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5"/>'), 'Track Application', 'आवेदन ट्रैक करें', 'rv-f--green', 'track'],
    [ICO('<path d="M4 5h8M8 3v2M6 5c0 4 3 7 6 8M10 5c0 4-3 8-6 9"/><path d="M13 21l4-9 4 9M14.5 18h5"/>'), 'In English and Hindi, with Hindi audio', 'हिन्दी और अंग्रेज़ी में, हिन्दी ऑडियो सहित', 'rv-f--saffron', ''],
    [ICO('<circle cx="12" cy="4.5" r="2"/><path d="M5 8l7 1.5L19 8M12 9.5V14l-3.5 7M12 14l3.5 7"/>'), 'Works with screen readers and keyboards', 'स्क्रीन रीडर और कीबोर्ड से उपयोग योग्य', 'rv-f--navy', '']
  ];
  const strip = `<div class="rv-features" data-rv="features"><div class="container"><ul class="rv-features__list">${FEATURES.map(([i, en, hi, c, go]) => go ? `<li class="rv-f rv-f--has-link ${c}"><a class="rv-f__link" href="#/${go}" data-v3go="${go}"><span class="rv-f__ico">${i}</span><span class="rv-f__txt"><span class="rv-en" lang="en">${en}</span><span class="rv-hi" lang="hi">${hi}</span></span></a></li>` : `<li class="rv-f ${c}"><span class="rv-f__ico">${i}</span><span class="rv-f__txt"><span class="rv-en" lang="en">${en}</span><span class="rv-hi" lang="hi">${hi}</span></span></li>`).join('')}</ul></div></div>`;

  /* ---------- the call to action ---------- */
  const CTA = svg('rv-cta-art', '0 0 260 170', `<circle cx="140" cy="90" r="80" fill="#fff" opacity=".07"/>
    <rect x="44" y="22" width="172" height="112" rx="10" fill="#fff"/><rect x="56" y="34" width="148" height="88" rx="4" fill="${C.pale}"/>
    <path d="M24 134h212l-12 16H36z" fill="${C.sky}"/>
    <rect x="68" y="46" width="70" height="8" rx="4" fill="${C.blue}"/><rect x="68" y="64" width="112" height="10" rx="3" fill="#fff"/><rect x="68" y="82" width="112" height="10" rx="3" fill="#fff"/><rect x="68" y="100" width="50" height="12" rx="4" fill="${C.saffron}"/>
    ${check(196, 40, 18)}`);

  /* ---------- put them in place ---------- */
  function decorateHome() {
    const top = document.querySelector('.home-top');
    if (!top) return;
    const hero = top.querySelector('.home-hero');
    if (hero && !hero.querySelector('.rv-hero')) { hero.insertAdjacentHTML('beforeend', `<div class="rv-hero-wrap">${HERO}</div>`); top.classList.add('rv-has-hero'); }
    if (!document.querySelector('[data-rv="features"]')) top.insertAdjacentHTML('afterend', strip);
    const cta = document.querySelector('.home-cta__box');
    if (cta && !cta.querySelector('.rv-cta-art')) { cta.insertAdjacentHTML('beforeend', CTA); cta.classList.add('rv-has-art'); }
  }
  function decorateCards() {
    document.querySelectorAll('.scheme-card').forEach(card => {
      const code = (card.id || '').replace('card-', '');
      if (!SC[code] || card.querySelector(':scope > .rv-card-art')) return;
      card.insertAdjacentHTML('afterbegin', `<div class="rv-card-art">${scArt(code, 'rv-sc')}</div>`);
      card.classList.add('rv-has-art');
    });
    document.querySelectorAll('#view-about .case').forEach(c => {
      const k = ((c.querySelector('.case__role') || {}).textContent || '').trim().match(/^[12]\.[1-4]$/);
      if (!k || !SC[k[0]] || c.querySelector(':scope > .rv-card-art')) return;
      c.insertAdjacentHTML('afterbegin', `<div class="rv-card-art">${scArt(k[0], 'rv-sc')}</div>`);
      c.classList.add('rv-has-art');
    });
  }
  function decoratePages() {
    document.querySelectorAll('.view').forEach(view => {
      const id = view.id.replace('view-', '');
      const head = view.querySelector('.page-head');
      if (!head || head.querySelector(':scope > .rv-page-art') || id === 'scheme') return;
      const kind = VIEW_ART[id] || (/griev/.test(id) ? 'help' : null);
      if (!kind) return;
      head.insertAdjacentHTML('beforeend', pageArt(kind));
      head.classList.add('rv-has-art');
    });
  }
  function decorateScheme(code) {
    const head = document.querySelector('#view-scheme .page-head');
    if (!head || !SC[code]) return;
    head.querySelectorAll(':scope > .rv-page-art').forEach(n => n.remove());
    head.insertAdjacentHTML('beforeend', `<div class="rv-page-art rv-page-art--sc">${scArt(code, 'rv-sc')}</div>`);
    head.classList.add('rv-has-art');
  }
  const all = () => { decorateHome(); decorateCards(); decoratePages(); };
  all();
  if (window.openScheme) {
    const _open = window.openScheme;
    window.openScheme = function (code) { const r = _open.apply(this, arguments); decorateScheme(code); return r; };
  }
  let queued = false;
  new MutationObserver(() => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; all(); }); })
    .observe(document.getElementById('main') || document.querySelector('main') || document.body, { childList: true, subtree: true });
  window.cipsVisuals = { scArt, pageArt, hero: HERO };
})();

(() => {
  /* Spin: a 3D football in the home banner (drag or arrow keys to turn it, with a pause button); under the feature strip,
     a scroll story where the ball turns to bring one patch at a time to the front and the patch takes a Sub-component's
     colour, icon and number, until all 8 are on the ball; then "Pick a panel", 8 hexagon buttons that replace the old
     cards. Drawn on a canvas with no library. The ball is decorative (its words are in the text); motion stops for visitors
     who prefer reduced motion, and the banner ball also stops when it is off screen. English and Hindi text. */
  const home = document.querySelector('#view-home .home-top .home-hero');
  if (!home || !window.HTMLCanvasElement) return;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T = (en, hi) => `<span class="rv-en" lang="en">${en}</span><span class="rv-hi" lang="hi">${hi}</span>`;
  const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const COMP = typeof COMPONENTS !== 'undefined' ? COMPONENTS : null;
  const CODES = ['1.1', '1.2', '1.3', '1.4', '2.1', '2.2', '2.3', '2.4'].filter(k => !COMP || COMP[k]);
  const HEAD = {   // general headline support (no amounts or percentages)
    '1.2': 'Investment-linked capital support', '1.1': 'Support for common infrastructure in SGMZs', '1.3': 'Performance-linked turnover incentive',
    '1.4': 'Capital support for existing clusters', '2.1': 'Testing and certification reimbursement', '2.2': 'CoEs, research, labs and skilling support',
    '2.3': 'Grant support through recognised Incubators', '2.4': 'Fairs, outreach and Brand India'
  };
  const hiTitle = k => { const h = window.cipsHindiAudio && window.cipsHindiAudio.schemes && window.cipsHindiAudio.schemes[k]; return h && h.t ? h.t.split(',')[0] : ''; };
  const title = k => (COMP && COMP[k] ? COMP[k].title : k);
  const name = k => { const hi = hiTitle(k); return hi ? T(esc(title(k)), esc(hi)) : esc(title(k)); };
  const PICTO = (window.cipsPicto && window.cipsPicto.paths) || {};
  const ico = (k, n) => PICTO[k] ? `<svg viewBox="0 0 24 24" width="${n || 28}" height="${n || 28}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${PICTO[k]}</svg>` : '';

  /* ---------- a truncated icosahedron: 12 pentagons and 20 hexagons ---------- */
  const t = (1 + Math.sqrt(5)) / 2;
  const norm = v => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
  const IV = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm);
  const IF = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const third = (a, b) => [0, 1, 2].map(k => IV[a][k] + (IV[b][k] - IV[a][k]) / 3);
  const faces = [];
  IF.forEach(([a, b, c]) => faces.push({ hex: true, pts: [third(a, b), third(b, a), third(b, c), third(c, b), third(c, a), third(a, c)] }));
  IV.forEach((v, i) => {
    const nb = [];
    IF.forEach(f => { if (f.indexOf(i) > -1) f.forEach(j => { if (j !== i && nb.indexOf(j) < 0) nb.push(j); }); });
    const pts = nb.map(j => third(i, j));
    const ref = norm(pts[0].map((x, k) => x - v[k])), cr = [v[1] * ref[2] - v[2] * ref[1], v[2] * ref[0] - v[0] * ref[2], v[0] * ref[1] - v[1] * ref[0]];
    const ang = r => { const d = r.map((x, k) => x - v[k]); return Math.atan2(d[0] * cr[0] + d[1] * cr[1] + d[2] * cr[2], d[0] * ref[0] + d[1] * ref[1] + d[2] * ref[2]); };
    pts.sort((p, q) => ang(p) - ang(q));
    faces.push({ hex: false, pts });
  });
  faces.forEach(f => {
    const s = f.pts.reduce((a, p) => [a[0] + p[0], a[1] + p[1], a[2] + p[2]], [0, 0, 0]);
    f.c = norm(s);
    const corners = f.pts.map(norm);
    /* curved outlines on the sphere: the panel edge (a little in from the seam) and the stitching line */
    const ring = gap => { const out = []; corners.forEach((p, i) => { const q = corners[(i + 1) % corners.length]; for (let n = 0; n < 6; n++) { const t = n / 6, v = [0, 1, 2].map(k => p[k] + (q[k] - p[k]) * t); out.push(norm(v.map((x, k) => x * (1 - gap) + f.c[k] * gap))); } }); return out; };
    f.pts = ring(.045);
    f.stitch = ring(.13);
  });
  const rot = (p, ax, ay) => {
    let x = p[0], y = p[1], z = p[2], c = Math.cos(ay), s = Math.sin(ay);
    [x, z] = [x * c + z * s, -x * s + z * c]; c = Math.cos(ax); s = Math.sin(ax);
    return [x, y * c - z * s, y * s + z * c];
  };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const LIGHT = norm([-.5, -.7, .9]);

  /* 8 hexagon patches spread over the ball, visited in a short path: one per Sub-component */
  const PATCH = (() => {
    const hexes = faces.map((f, i) => i).filter(i => faces[i].hex);
    const pick = [hexes.reduce((b, i) => (faces[i].c[2] - faces[i].c[1] > faces[b].c[2] - faces[b].c[1] ? i : b), hexes[0])];
    while (pick.length < 8) {
      let best = -1, bd = -1;
      hexes.forEach(i => { if (pick.indexOf(i) > -1) return; const d = Math.min(...pick.map(j => 1 - dot(faces[i].c, faces[j].c))); if (d > bd) { bd = d; best = i; } });
      pick.push(best);
    }
    const path = [pick[0]], left = pick.slice(1);
    while (left.length) { const last = faces[path[path.length - 1]].c; left.sort((a, b) => dot(faces[b].c, last) - dot(faces[a].c, last)); path.push(left.shift()); }
    return path;
  })();
  const FACE_OF = {}; CODES.forEach((k, i) => { FACE_OF[PATCH[i]] = k; });
  /* the turn that brings a patch to the front (a little off-centre, so it still looks round) */
  const aim = i => { const c = faces[PATCH[i]].c, ay = Math.atan2(-c[0], c[2]), zp = Math.hypot(c[0], c[2]); return [Math.atan2(c[1], zp) - .22, ay + .32]; };
  const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));

  /* the Sub-component icons as canvas paths */
  const ICON = {};
  Object.keys(PICTO).forEach(k => {
    const list = [];
    (PICTO[k].match(/d="[^"]+"/g) || []).forEach(d => { try { list.push(new Path2D(d.slice(3, -1))); } catch (e) {} });
    (PICTO[k].match(/<circle[^>]+>/g) || []).forEach(c => { const n = a => +((c.match(new RegExp(a + '="([^"]+)"')) || [0, 0])[1]); const p = new Path2D(); p.arc(n('cx'), n('cy'), n('r'), 0, Math.PI * 2); list.push(p); });
    ICON[k] = list;
  });

  /* a fine grain for the leather, made once */
  let grain = null;
  function grainPattern(g) {
    if (grain) return grain;
    const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'), d = x.createImageData(96, 96);
    for (let i = 0; i < d.data.length; i += 4) { const v = 120 + Math.random() * 135; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 26; }
    x.putImageData(d, 0, 0); grain = g.createPattern(c, 'repeat'); return grain;
  }
  const mix = (a, b, k) => a.map((x, i) => Math.round(x + (b[i] - x) * k));
  const rgb = a => `rgb(${a[0]},${a[1]},${a[2]})`;
  const BASE = { hex: [246, 248, 252], pent: [22, 38, 86], inc: [27, 61, 150], int: [226, 118, 22] };

  /* draw the ball; marks = { faceIndex: { code, a (0..1 how far coloured), on (the patch in focus) } } */
  function draw(cv, ax, ay, opt) {
    opt = opt || {};
    const r = cv.getBoundingClientRect(); if (!r.width) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d'), R = Math.min(W, H) * (opt.size || .36), cx = W / 2, cy = H / 2, marks = opt.marks || {}, RS = R * 1.05;
    g.clearRect(0, 0, W, H);
    if (opt.halo) { const hg = g.createRadialGradient(cx, cy, R * .8, cx, cy, Math.min(R * 1.5, Math.min(W, H) / 2)); hg.addColorStop(0, opt.halo); hg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = hg; g.fillRect(0, 0, W, H); }
    if (opt.ground) {   // a soft shadow on the floor
      g.save(); g.translate(cx, cy + RS * 1.12); g.scale(1, .16);
      const sg = g.createRadialGradient(0, 0, 0, 0, 0, RS * .95); sg.addColorStop(0, 'rgba(19,32,70,.32)'); sg.addColorStop(1, 'rgba(19,32,70,0)');
      g.fillStyle = sg; g.beginPath(); g.arc(0, 0, RS * .95, 0, 7); g.fill(); g.restore();
    }
    if (opt.ring) {   // an orbit with 8 beads, coloured as patches are revealed
      g.save(); g.translate(cx, cy + R * .05); g.scale(1, .28);
      g.beginPath(); g.arc(0, 0, R * 1.42, 0, Math.PI * 2); g.lineWidth = 2 * dpr; g.strokeStyle = 'rgba(29,63,143,.16)'; g.stroke(); g.restore();
      CODES.forEach((k, i) => {
        const m = marks[PATCH[i]], a = (opt.spin || 0) + i * Math.PI / 4, x = cx + Math.cos(a) * R * 1.42, y = cy + R * .05 + Math.sin(a) * R * 1.42 * .28;
        if (Math.sin(a) < 0) { g.beginPath(); g.arc(x, y, 5 * dpr, 0, 7); g.fillStyle = m && m.a > .5 ? (k[0] === '1' ? '#1d3f8f' : '#e07a1a') : '#d6dfee'; g.fill(); }
      });
    }
    /* the seams: the ball's body shows through the gaps between panels */
    g.beginPath(); g.arc(cx, cy, RS, 0, 7); g.fillStyle = '#8f9bb3'; g.fill();
    const pr = p => { const k = 3.2 / (3.2 - p[2]); return [cx + p[0] * R * k, cy + p[1] * R * k]; };
    const path = pts => { g.beginPath(); pts.forEach((p, k) => { const q = pr(p); if (k) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); };
    const H3 = norm([LIGHT[0], LIGHT[1], LIGHT[2] + 1]);
    const list = faces.map((f, i) => { const c = rot(f.c, ax, ay); return { f, i, c }; }).filter(o => o.c[2] > -.12).sort((a, b) => a.c[2] - b.c[2]);
    list.forEach(({ f, i, c }) => {
      const pts = f.pts.map(p => rot(p, ax, ay)), m = marks[i];
      const lam = Math.max(0, dot(c, LIGHT)), spec = Math.pow(Math.max(0, dot(c, H3)), 24);
      let base = f.hex ? BASE.hex : BASE.pent;
      if (m && m.a > 0) base = mix(base, m.code[0] === '1' ? BASE.inc : BASE.int, m.a);
      const lit = mix(mix(base, [0, 0, 0], .32), base, .5 + .5 * lam);
      path(pts); g.fillStyle = rgb(lit); g.fill();
      /* a soft puff on each panel, lit from the light's side */
      const q = pr(c), lq = pr(norm([c[0] + LIGHT[0] * .12, c[1] + LIGHT[1] * .12, c[2] + LIGHT[2] * .12]));
      const pg = g.createRadialGradient(lq[0], lq[1], 0, q[0], q[1], R * .3);
      pg.addColorStop(0, `rgba(255,255,255,${(.16 + spec * .5) * Math.max(0, c[2])})`); pg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = pg; g.fill();
      g.lineWidth = Math.max(1, R / 150); g.strokeStyle = 'rgba(30,40,70,.45)'; g.stroke();
      if (c[2] > .3) {   // stitching
        path(f.stitch.map(p => rot(p, ax, ay)));
        g.setLineDash([R / 55, R / 75]); g.lineWidth = Math.max(1, R / 200);
        g.strokeStyle = `rgba(${f.hex && !(m && m.a > .5) ? '60,70,100' : '255,255,255'},${.28 * Math.min(1, (c[2] - .3) / .3)})`; g.stroke(); g.setLineDash([]);
      }
      if (m && m.on && m.a > .3) { path(pts); g.lineWidth = R / 34; g.strokeStyle = `rgba(242,182,50,${.55 + .45 * Math.sin((opt.time || 0) / 260)})`; g.stroke(); }
      if (m && m.a > .35 && c[2] > (m.on ? .25 : .5)) {   // icon and number on the patch
        const q2 = pr(c.map(x => x * .985)), s = R * .0105 * (3.2 / (3.2 - c[2])) * (.55 + .45 * c[2]);
        path(pts); g.save(); g.clip(); g.globalAlpha = Math.min(1, (m.a - .35) / .4) * Math.min(1, (c[2] - (m.on ? .25 : .5)) / .25);
        g.translate(q2[0], q2[1]); g.scale(s, s);
        g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 2 * dpr; g.shadowOffsetY = .6;
        if (ICON[m.code]) { g.save(); g.translate(-12, -19); g.lineWidth = 2; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round'; ICON[m.code].forEach(p => g.stroke(p)); g.restore(); }
        g.fillStyle = '#fff'; g.font = '800 11px "Noto Sans", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(m.code, 0, 14);
        g.restore();
      }
    });
    /* light over the whole sphere: shading toward the far side, a highlight, a rim of bounced light, and a fine grain */
    g.save(); g.beginPath(); g.arc(cx, cy, RS, 0, 7); g.clip();
    const sh = g.createRadialGradient(cx - RS * .35, cy - RS * .42, RS * .1, cx - RS * .1, cy - RS * .1, RS * 1.25);
    sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(.6, 'rgba(10,20,50,0)'); sh.addColorStop(1, 'rgba(10,20,50,.34)');
    g.fillStyle = sh; g.fillRect(cx - RS, cy - RS, RS * 2, RS * 2);
    const hl = g.createRadialGradient(cx - RS * .4, cy - RS * .45, 0, cx - RS * .4, cy - RS * .45, RS * .6);
    hl.addColorStop(0, 'rgba(255,255,255,.5)'); hl.addColorStop(.35, 'rgba(255,255,255,.14)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = hl; g.fillRect(cx - RS, cy - RS, RS * 2, RS * 2);
    const rim = g.createRadialGradient(cx + RS * .3, cy + RS * .55, RS * .7, cx, cy, RS * 1.02);
    rim.addColorStop(0, 'rgba(180,200,240,0)'); rim.addColorStop(1, 'rgba(180,200,240,.28)');
    g.fillStyle = rim; g.fillRect(cx - RS, cy - RS, RS * 2, RS * 2);
    g.fillStyle = grainPattern(g); g.globalCompositeOperation = 'overlay'; g.fillRect(cx - RS, cy - RS, RS * 2, RS * 2);
    g.restore();
  }

  /* ---------- the banner ball ---------- */
  const wrap = document.createElement('div');
  wrap.className = 'spin-hero';
  wrap.innerHTML = `<img class="expo-logo" src="assets/india-sports-expo-2027-art.webp" alt="Global Sports Goods Expo: India Gate with sports equipment" width="1433" height="779">
    <div class="spin-ball" hidden aria-hidden="true"><canvas aria-hidden="true"></canvas><span class="spin-shadow" aria-hidden="true"></span></div>
    <div class="spin-ctl" hidden aria-hidden="true"><span class="spin-hint">${T('Drag to spin', 'घुमाने के लिए खींचें')}</span><button type="button" class="spin-pause" aria-pressed="false">${T('Pause', 'रोकें')}</button></div>`;
  home.appendChild(wrap);
  document.querySelector('#view-home .home-top').classList.add('spin-on');
  const ballBox = wrap.querySelector('.spin-ball'), c1 = ballBox.querySelector('canvas'), pauseBtn = wrap.querySelector('.spin-pause');
  let ax = -.35, ay = 0, vx = 0, vy = 0, drag = null, paused = reduce, onScreen = true, raf = 0;
  /* round 39: it stops for 2 seconds on each Sub-component's patch, then turns to the next (drag to turn it yourself) */
  const HOLD = 2000, MOVE = 1100, easeB = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  let ci = 0, holding = false, phaseT = 0, fromA = 0, fromB = 0, freeUntil = 0;
  { const a0 = aim(0); ax = a0[0]; ay = a0[1]; holding = true; }
  function frame(now) {
    raf = 0; now = now || performance.now();
    if (drag || now < freeUntil) {
      ay += vy; ax += vx; if (!drag) { vy *= .94; vx *= .94; }
    } else if (!paused) {
      if (!phaseT) { phaseT = now; if (!holding) { fromA = ax; fromB = ay; } }
      const el = now - phaseT;
      if (holding) { if (el >= HOLD) { holding = false; phaseT = now; fromA = ax; fromB = ay; ci = (ci + 1) % CODES.length; } }
      else { const [a, b] = aim(ci), q = Math.min(1, el / MOVE), e = easeB(q); ax = fromA + wrapA(a - fromA) * e; ay = fromB + wrapA(b - fromB) * e; if (q >= 1) { holding = true; phaseT = now; } }
    }
    const marks = {}; marks[PATCH[ci]] = { code: CODES[ci], a: holding || paused || drag || now < freeUntil ? 1 : Math.max(0, ((now - phaseT) / MOVE - .45) * 2), on: holding };
    draw(c1, ax, ay, { halo: 'rgba(255,255,255,.22)', size: .4, marks, time: now });
    if (window.cipsBannerSay) window.cipsBannerSay(CODES[ci], holding && !drag && now >= freeUntil);
    if (onScreen && !document.hidden && (drag || now < freeUntil + 50 || Math.abs(vy) > .0004 || Math.abs(vx) > .0004 || !paused)) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  ballBox.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; try { ballBox.setPointerCapture(e.pointerId); } catch (x) {} kick(); });
  ballBox.addEventListener('pointermove', e => { if (!drag) return; vy = (e.clientX - drag[0]) * .004; vx = (e.clientY - drag[1]) * .004; drag = [e.clientX, e.clientY]; });
  ballBox.addEventListener('pointerup', () => { drag = null; freeUntil = performance.now() + 2500; phaseT = 0; holding = false; kick(); });
  ballBox.addEventListener('pointercancel', () => { drag = null; });
  ballBox.addEventListener('keydown', e => {
    const k = { ArrowLeft: [0, -.06], ArrowRight: [0, .06], ArrowUp: [-.06, 0], ArrowDown: [.06, 0] }[e.key];
    if (k) { e.preventDefault(); vx += k[0]; vy += k[1]; kick(); }
  });
  function setPaused(p) {
    paused = p; pauseBtn.setAttribute('aria-pressed', String(p));
    pauseBtn.innerHTML = p ? T('Play', 'चलाएँ') : T('Pause', 'रोकें');
    pauseBtn.setAttribute('aria-label', p ? 'Play the turning football' : 'Pause the turning football');
    kick();
  }
  pauseBtn.addEventListener('click', () => setPaused(!paused));
  setPaused(paused);
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { onScreen = es[0].isIntersecting; kick(); }).observe(ballBox);
  document.addEventListener('visibilitychange', kick);
  window.addEventListener('resize', kick);
  if (window.navigateTo) {   // the home view is hidden on other pages; draw again on return
    const nav = window.navigateTo;
    window.navigateTo = function () { const r = nav.apply(this, arguments); setTimeout(() => { kick(); story(); }, 60); return r; };
  }
  if (window.goHome) { const gh = window.goHome; window.goHome = function () { const r = gh.apply(this, arguments); setTimeout(() => { kick(); story(); }, 60); return r; }; }
  kick();

  /* ---------- go to the panels (and open one) ---------- */
  function toPanels(code) {
    const onHome = document.getElementById('view-home') && document.getElementById('view-home').classList.contains('active');
    if (!onHome && window.navigateTo) navigateTo('home');
    setTimeout(() => {
      const target = document.getElementById('spinHexes'); if (!target) return;
      target.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
      const b = code && target.querySelector(`.spin-hx[data-code="${code}"]`);
      if (b) { if (b.getAttribute('aria-expanded') !== 'true') b.click(); b.focus({ preventScroll: true }); }
    }, onHome ? 0 : 80);
  }

  /* ---------- the scroll story: the scheme comes together on the ball ---------- */
  const strip = document.querySelector('[data-rv="features"]') || document.querySelector('#view-home .home-top');
  const sec = document.createElement('section');
  sec.className = 'spin-story'; sec.setAttribute('aria-labelledby', 'spinStoryH');
  sec.innerHTML = `<div class="spin-pin"><div class="spin-stage"><canvas aria-hidden="true"></canvas></div>
    <div class="spin-side">
      <h2 id="spinStoryH" class="spin-sr">${T('The 8 Sub-components of the Scheme', 'योजना के 8 उप-घटक')}</h2>
      <ul class="spin-sr">${CODES.map(k => `<li>${k} ${name(k)}</li>`).join('')}</ul>
      <div class="spin-card" aria-live="off"></div>
      <div class="spin-rail" role="group" aria-label="Sub-components on the ball">${CODES.map((k, i) => `<button type="button" class="spin-dot${k[0] === '2' ? ' is-int' : ''}" data-i="${i}" aria-label="${k} ${esc(title(k))}">${k}</button>`).join('')}</div>
    </div><span class="spin-bar" aria-hidden="true"><i></i></span></div>`;
  strip.after(sec);
  const c2 = sec.querySelector('canvas'), card = sec.querySelector('.spin-card'), bar = sec.querySelector('.spin-bar i'), dots = [...sec.querySelectorAll('.spin-dot')];
  let shown = null;
  function setCard(state) {
    if (state === shown) return; shown = state;
    let html;
    if (state === 'intro') html = `<span class="spin-eyebrow">${T('One scheme', 'एक योजना')}</span><h2>${T('Every patch, a kind of support', 'हर पैच, एक प्रकार की सहायता')}</h2><p>${T('Scroll on: the ball turns, and each patch takes one of the 8 kinds of support.', 'आगे स्क्रॉल करें: गेंद घूमती है और हर पैच 8 प्रकार की सहायता में से एक बन जाता है।')}</p>`;
    else if (state === 'end') html = `<span class="spin-eyebrow">${T('All together', 'सब एक साथ')}</span><h2>${T('8 patches. One scheme.', '8 पैच। एक योजना।')}</h2><p>${T('Incentives to invest and grow, and interventions to test, research, start up and sell abroad.', 'निवेश और विकास के लिए प्रोत्साहन, और परीक्षण, अनुसंधान, स्टार्ट-अप तथा विदेश में बिक्री के लिए हस्तक्षेप।')}</p><button type="button" class="spin-go" data-go="">${T('Pick a panel', 'एक पैनल चुनें')}</button>`;
    else {
      const k = CODES[state], inc = k[0] === '1';
      html = `<span class="spin-num${inc ? '' : ' is-int'}">${k}</span><span class="spin-tag${inc ? '' : ' is-int'}">${inc ? T('Incentive', 'प्रोत्साहन') : T('Intervention', 'हस्तक्षेप')}</span>
        <h2>${name(k)}</h2><p>${esc(COMP && COMP[k] ? COMP[k].overview : '')}</p>
        <button type="button" class="spin-go" data-go="${k}">${T('Open this panel', 'यह पैनल खोलें')}</button>`;
    }
    card.innerHTML = html; card.classList.remove('swap'); void card.offsetWidth; card.classList.add('swap');
    const go = card.querySelector('.spin-go'); if (go) go.addEventListener('click', () => toPanels(go.dataset.go));
  }
  /* round 39: no scroll story. The ball shows every Sub-component on its patch; choosing a number turns the ball to it. */
  const ease = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  let cur = 0, rxNow = null, ryNow = null, anim = 0, glowT = 0;
  function paintAt(rx, ry, i, time) {
    const marks = {}; CODES.forEach((k, j) => { marks[PATCH[j]] = { code: k, a: 1, on: j === i }; });
    draw(c2, rx, ry, { marks, ring: true, time, size: .35, halo: 'rgba(214,227,250,.55)', ground: true });
  }
  function goTo(i, instant) {
    cur = i; setCard(i);
    dots.forEach((d, j) => { d.classList.toggle('on', j === i); d.classList.add('done'); if (j === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    const [ta, tb] = aim(i);
    cancelAnimationFrame(anim);
    if (rxNow === null || instant || reduce) { rxNow = ta; ryNow = tb; paintAt(ta, tb, i, performance.now()); return; }
    const fa = rxNow, fb = ryNow, da = wrapA(ta - fa), db = wrapA(tb - fb), t0 = performance.now(), D = 1000;
    const step = t => { const q = Math.min(1, (t - t0) / D), e = ease(q); rxNow = fa + da * e; ryNow = fb + db * e; paintAt(rxNow, ryNow, i, t); if (q < 1) anim = requestAnimationFrame(step); };
    anim = requestAnimationFrame(step);
  }
  dots.forEach(d => d.addEventListener('click', () => goTo(+d.dataset.i)));
  function story() {
    ticking = false;
    if (!sec.offsetParent) return;
    if (rxNow === null) goTo(cur, true); else paintAt(rxNow, ryNow, cur, performance.now());
  }
  let ticking = false;
  window.cipsSpinGoTo = goTo;
  window.addEventListener('resize', story);
  setTimeout(() => { shown = null; rxNow = null; story(); }, 0);   // after hindi-audio.js, which supplies the Hindi names

  /* ---------- the 8 panels: one hexagon per Sub-component, opening a detail card ---------- */
  if (COMP) {
    const hx = document.createElement('section');
    hx.className = 'spin-hexes'; hx.id = 'spinHexes'; hx.setAttribute('aria-labelledby', 'spinHexH');
    sec.after(hx);
    function renderHexes() {
      sec.querySelector('ul.spin-sr').innerHTML = CODES.map(k => `<li>${k} ${name(k)}</li>`).join('');
      hx.innerHTML = `<div class="container"><span class="spin-eyebrow">${T('The 8 panels', '8 पैनल')}</span><h2 id="spinHexH">${T('Pick a panel', 'एक पैनल चुनें')}</h2>
        <p class="spin-lead">${T('Each panel is one kind of support. Select one to see who can apply and how much it gives.', 'हर पैनल एक प्रकार की सहायता है। कौन आवेदन कर सकता है और कितनी सहायता मिलती है, यह देखने के लिए एक चुनें।')}</p>
        <div class="spin-hexgrid">${CODES.map(k => `<button type="button" class="spin-hx${k[0] === '2' ? ' is-int' : ''}" data-code="${k}" aria-expanded="false" aria-controls="spinHexDetail">
          <span class="spin-hx__shape"><svg class="spin-hx__svg" viewBox="0 0 100 105" preserveAspectRatio="none" aria-hidden="true" focusable="false"><polygon class="o" points="25,3 75,3 100,52.5 75,102 25,102 0,52.5"/><polygon class="s" points="28.6,9.5 71.4,9.5 92.6,52.5 71.4,95.5 28.6,95.5 7.4,52.5"/></svg><span class="spin-hx__sheen" aria-hidden="true"></span><span class="spin-hx__ic">${ico(k)}</span><span class="spin-hx__cd">${k}</span><span class="spin-hx__t">${name(k)}</span><span class="spin-hx__s">${esc(HEAD[k] || '')}</span></span></button>`).join('')}</div>
        <div class="spin-detail" id="spinHexDetail" role="region" aria-label="Selected support" hidden></div></div>`;
      const grid = hx.querySelector('.spin-hexgrid'), det = hx.querySelector('.spin-detail');
      if (!reduce) grid.querySelectorAll('.spin-hx').forEach(b => {   // tilt toward the pointer, with a moving sheen
        const sh = b.querySelector('.spin-hx__shape');
        b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
          sh.style.setProperty('--ry', ((x - .5) * 16).toFixed(1) + 'deg'); sh.style.setProperty('--rx', ((.5 - y) * 16).toFixed(1) + 'deg'); sh.style.setProperty('--mx', (x * 100).toFixed(0) + '%'); sh.style.setProperty('--my', (y * 100).toFixed(0) + '%'); });
        b.addEventListener('pointerleave', () => { ['--rx', '--ry', '--mx', '--my'].forEach(v => sh.style.removeProperty(v)); });
      });
      grid.querySelectorAll('.spin-hx').forEach(b => b.addEventListener('click', () => {
        const k = b.dataset.code, c = COMP[k], open = b.getAttribute('aria-expanded') === 'true';
        grid.querySelectorAll('.spin-hx').forEach(x => x.setAttribute('aria-expanded', 'false'));
        if (open) { det.hidden = true; return; }
        b.setAttribute('aria-expanded', 'true');
        const art = window.cipsVisuals ? window.cipsVisuals.scArt(k, 'sc') : '';
        det.innerHTML = `<div class="spin-detail__art" aria-hidden="true">${art}</div><div class="spin-detail__in">
          <span class="spin-eyebrow">${T('Sub-component', 'उप-घटक')} ${k}</span><h3>${name(k)}</h3><p>${esc(c.overview)}</p>
          
          <h4>${T('Who can apply', 'कौन आवेदन कर सकता है')}</h4><ul>${(c.eligibility || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
          <h4>${T('How to apply', 'आवेदन कैसे करें')}</h4><ol>${(c.process || []).map(x => `<li>${esc(x)}</li>`).join('')}</ol>
          <div class="spin-detail__act"><button type="button" class="spin-btn spin-btn--o" data-act="details">${T('See details', 'विवरण देखें')}</button><button type="button" class="spin-btn" data-act="apply">${T('Apply', 'आवेदन करें')}</button><button type="button" class="spin-btn spin-btn--x" data-act="close">${T('Close', 'बंद करें')}</button></div></div>`;
        det.hidden = false;
        det.classList.remove('pop'); void det.offsetWidth; det.classList.add('pop');
        det.querySelector('[data-act="details"]').onclick = () => { if (window.openScheme) openScheme(k); };
        det.querySelector('[data-act="apply"]').onclick = () => { if (window.startApplication) startApplication(k); };
        det.querySelector('[data-act="close"]').onclick = () => { det.hidden = true; b.setAttribute('aria-expanded', 'false'); b.focus(); };
        det.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
      }));
      hx.addEventListener('keydown', e => { if (e.key === 'Escape' && !det.hidden) { const b = grid.querySelector('[aria-expanded="true"]'); det.hidden = true; if (b) { b.setAttribute('aria-expanded', 'false'); b.focus(); } } });
      if (!reduce && 'IntersectionObserver' in window) {
        grid.classList.add('spin-hexgrid--wait');
        const io = new IntersectionObserver(es => { if (!es[0].isIntersecting) return; io.disconnect(); [...grid.children].forEach((h, i) => setTimeout(() => h.classList.add('in'), i * 90)); }, { threshold: .15 });
        io.observe(grid);
      }
    }
    setTimeout(renderHexes, 0);   // after hindi-audio.js, which supplies the Hindi names

    /* the panels replace the old Sub-component cards: hide the cards and send their links to the panels */
    const old = document.getElementById('schemes');
    if (old) { old.classList.add('spin-replaced'); old.setAttribute('aria-hidden', 'true'); }
    if (window.goToSchemes) window.goToSchemes = function () { toPanels(); };
    if (window.scrollToCard) window.scrollToCard = function (code) { toPanels(code); };
  }
  /* used by pages-rich.js: draw the ball with one Sub-component's patch facing the viewer (turn adds a spin in radians) */
  function ballFor(cv, code, turn, tilt, opts) {
    const i = CODES.indexOf(code); if (i < 0) return;
    const [a, b] = aim(i), marks = {};
    marks[PATCH[i]] = { code, a: 1, on: false };
    draw(cv, a + (tilt || 0), b + (turn || 0), Object.assign({ marks, size: .38 }, opts || {}));
  }
  window.cipsSpin = { pause: () => setPaused(true), play: () => setPaused(false), patches: PATCH, ballFor, head: HEAD };
})();

(() => {
  /* Richer inner pages:
     - Sub-component pages: the 3D ball in the title band, landing with that Sub-component's patch facing you (drag to turn);
     - About: who runs the scheme as a three-step chain (Department, Sub-Evaluation Committees, AMC);
     - FAQs: live search, Expand all, numbered questions and a "Still have a question?" card;
     - Operational Guidelines: a document cover for each PDF, with filter buttons and search;
     - Help: four step tiles that jump to each section;
     - text pages (Help, Accessibility and the policies): "On this page" contents with the current section marked, a reading
       progress bar and the reading time;
     - Track: a "Sanctioned" seal on sanctioned applications;
     - cards and sections rise gently into view (movement only, no fading).
     English and Hindi. Motion is skipped for visitors who prefer reduced motion. */
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T = (en, hi) => `<span class="rv-en" lang="en">${en}</span><span class="rv-hi" lang="hi">${hi}</span>`;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const ICO = d => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
  const I = {
    office: '<path d="M3 21h18M5 21V8l7-5 7 5v13"/><path d="M9 21v-6h6v6M9 10h.01M15 10h.01"/>',
    team: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M14 20c0-2.4 1.4-4.5 3-5"/>',
    gavel: '<path d="M14 4l6 6M12 6l6 6M9 9l6 6M4 20l7-7"/><path d="M13 5l-5 5 6 6 5-5z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v4h16v-4"/>',
    route: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5"/>',
    chat: '<path d="M4 5h16v11H8l-4 4z"/><path d="M8 9h8M8 12h5"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01"/>',
    book: '<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z"/>'
  };

  /* ---------- Sub-component pages: the ball lands on its patch ---------- */
  function schemeBall(code) {
    const head = $('#view-scheme .page-head'); if (!head || !window.cipsSpin || !window.cipsSpin.ballFor) return;
    let box = head.querySelector('.pr-ball');
    if (!box) {
      box = document.createElement('div'); box.className = 'pr-ball'; box.setAttribute('aria-hidden', 'true');
      box.innerHTML = '<img class="pr-ball__expo" src="assets/india-sports-expo-2027-art.webp" alt=""><canvas aria-hidden="true"></canvas><span class="pr-ball__hint">' + T('Drag to turn', 'घुमाने के लिए खींचें') + '</span>';
      head.appendChild(box); head.classList.add('pr-has-ball');
      let drag = null, extra = [0, 0];
      box.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; try { box.setPointerCapture(e.pointerId); } catch (x) {} });
      box.addEventListener('pointermove', e => { if (!drag) return; extra[0] += (e.clientX - drag[0]) * .01; extra[1] += (e.clientY - drag[1]) * .01; drag = [e.clientX, e.clientY]; paint(extra[0], extra[1]); });
      box.addEventListener('pointerup', () => { drag = null; });
      box._reset = () => { extra = [0, 0]; };
    }
    const cv = box.querySelector('canvas');
    const paint = (turn, tilt) => window.cipsSpin.ballFor(cv, box.dataset.code, turn, tilt, { halo: 'rgba(255,255,255,.18)' });
    box.dataset.code = code; box._reset();
    if (reduce) { paint(0, 0); return; }
    const t0 = performance.now(), D = 1500;   // spins in and settles, then stays still
    (function step(t) { const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3); paint((1 - e) * -5.5, (1 - e) * .5); if (k < 1 && box.dataset.code === code) requestAnimationFrame(step); })(t0);
  }
  if (window.openScheme) {
    const open = window.openScheme;
    window.openScheme = function (code) { const r = open.apply(this, arguments); setTimeout(() => schemeBall(code), 30); return r; };
  }

  /* ---------- About: who runs the scheme ---------- */
  function aboutChain() {
    const about = $('#view-about'); if (!about || about.querySelector('.pr-chain')) return;
    const h = $$('h2', about).find(x => /Who runs the scheme/.test(x.textContent)); if (!h) return;
    const p = h.nextElementSibling;
    const steps = [
      [I.office, T('Department of Sports', 'खेल विभाग'), T('Scrutinises and processes every application', 'हर आवेदन की जाँच और प्रक्रिया करता है')],
      [I.team, T('Sub-Evaluation Committees', 'उप-मूल्यांकन समितियाँ'), T('Examine and recommend the proposals', 'प्रस्तावों की जांच और अनुशंसा करती हैं')],
      [I.gavel, T('Approval and Monitoring Committee', 'अनुमोदन और निगरानी समिति'), T('Chaired by the Secretary: final decision, Sanction Order and monitoring', 'सचिव की अध्यक्षता में: अंतिम निर्णय, स्वीकृति आदेश और निगरानी')]
    ];
    const ol = document.createElement('ol'); ol.className = 'pr-chain';
    ol.innerHTML = steps.map((s, i) => `<li class="pr-chain__step"><span class="pr-chain__ico">${ICO(s[0])}<b aria-hidden="true">${i + 1}</b></span><span class="pr-chain__t">${s[1]}</span><span class="pr-chain__d">${s[2]}</span></li>`).join('');
    (p || h).after(ol);
  }

  /* ---------- FAQs ---------- */
  function faqs() {
    const view = $('#view-faqs'), list = view && $('.faq-list', view); if (!list || view.querySelector('.pr-faqbar')) return;
    const items = () => $$('.faq-item', list);   /* read each time: version 3 builds the list again with more questions */
    const bar = document.createElement('div'); bar.className = 'pr-faqbar';
    bar.innerHTML = `<label class="pr-search">${ICO(I.search)}<input type="search" placeholder="Search the questions" aria-label="Search the questions"></label>
      <button type="button" class="pr-pill" aria-pressed="false">${T('Expand all', 'सभी खोलें')}</button><span class="pr-count" aria-live="polite"></span>`;
    list.before(bar);
    const input = $('input', bar), btn = $('button', bar), count = $('.pr-count', bar);
    const show = () => { const q = input.value.trim().toLowerCase(); let n = 0;
      items().forEach(it => { const hit = !q || it.textContent.toLowerCase().indexOf(q) > -1; it.hidden = !hit; if (hit) n++; if (q && hit) it.open = true; });
      $$('.v3-faq__h', list).forEach(h => { let x = h.nextElementSibling, any = false; while (x && !x.classList.contains('v3-faq__h')) { if (!x.hidden) any = true; x = x.nextElementSibling; } h.hidden = !any; });
      count.textContent = q ? (n + (n === 1 ? ' question found' : ' questions found')) : ''; };
    input.addEventListener('input', show);
    btn.addEventListener('click', () => { const all = btn.getAttribute('aria-pressed') !== 'true'; items().forEach(it => { it.open = all; }); btn.setAttribute('aria-pressed', String(all)); btn.innerHTML = all ? T('Collapse all', 'सभी बंद करें') : T('Expand all', 'सभी खोलें'); });
    list.addEventListener('toggle', e => { const it = e.target; if (it.open && !reduce && it.classList.contains('faq-item')) { it.classList.remove('pr-open'); void it.offsetWidth; it.classList.add('pr-open'); } }, true);
    const more = document.createElement('div'); more.className = 'pr-more';
    more.innerHTML = `<span class="pr-more__ico">${ICO(I.chat)}</span><div><h2>${T('Still have a question?', 'अभी भी कोई प्रश्न है?')}</h2><p>${T('Queries can be lodged with the Department of Sports; the Help page explains how the portal works.', 'प्रश्न खेल विभाग के पास दर्ज किए जा सकते हैं; सहायता पृष्ठ पर पोर्टल के उपयोग की जानकारी है।')}</p></div>
      <div class="pr-more__act"><button type="button" class="pr-btn" data-a="g">${T('Lodge a query', 'प्रश्न दर्ज करें')}</button><button type="button" class="pr-btn pr-btn--o" data-a="h">${T('Help', 'सहायता')}</button></div>`;
    list.after(more);
    $('[data-a="g"]', more).onclick = () => { if (window.openGrievanceModal) openGrievanceModal(); };
    $('[data-a="h"]', more).onclick = () => { if (window.navigateTo) navigateTo('help'); };
  }

  /* ---------- Operational Guidelines: a cover for each document ---------- */
  function cover(code, title) {
    const inc = code[0] === '1';
    return `<span class="pr-cover${inc ? '' : ' is-int'}" aria-hidden="true"><img src="assets/state-emblem.svg" alt=""><span class="pr-cover__gov">Government of India<br>Department of Sports</span>
      <span class="pr-cover__code">${code}</span><span class="pr-cover__t">${title}</span><span class="pr-cover__l"></span><span class="pr-cover__l"></span><span class="pr-cover__l s"></span><span class="pr-cover__pdf">PDF</span></span>`;
  }
  function guidelines() {
    const view = $('#view-guidelines'); if (!view) return;
    $$('.guidelines__card', view).forEach(card => {
      if (card.querySelector('.pr-cover')) return;
      const code = (card.querySelector('.code') || {}).textContent || '';
      const t = (card.querySelector('.guidelines__card-title') || {}).textContent || '';
      if (!/^[12]\.[1-4]$/.test(code.trim())) return;
      card.classList.add('pr-gcard'); card.dataset.code = code.trim();
      card.insertAdjacentHTML('afterbegin', cover(code.trim(), t));
    });
    const first = $('#guidelinesIncentives', view);
    if (first && !view.querySelector('.pr-gbar')) {
      const bar = document.createElement('div'); bar.className = 'pr-faqbar pr-gbar';
      bar.innerHTML = `<div class="pr-seg" role="group" aria-label="Show"><button type="button" class="pr-pill" aria-pressed="true" data-f="all">${T('All 8', 'सभी 8')}</button><button type="button" class="pr-pill" aria-pressed="false" data-f="1">${T('Incentives', 'प्रोत्साहन')}</button><button type="button" class="pr-pill" aria-pressed="false" data-f="2">${T('Interventions', 'हस्तक्षेप')}</button></div>
        <label class="pr-search">${ICO(I.search)}<input type="search" placeholder="Search the Guidelines" aria-label="Search the Guidelines"></label><span class="pr-count" aria-live="polite"></span>`;
      const anchor = first.closest('.guidelines__group') || first;
      anchor.parentNode.insertBefore(bar, anchor);
      let f = 'all';
      const apply = () => { const q = $('input', bar).value.trim().toLowerCase(); let n = 0;
        $$('.pr-gcard', view).forEach(c => { const hit = (f === 'all' || c.dataset.code[0] === f) && (!q || c.textContent.toLowerCase().indexOf(q) > -1); c.hidden = !hit; if (hit) n++; });
        $$('.guidelines__group', view).forEach(g => { g.hidden = !g.querySelector('.pr-gcard:not([hidden])'); });
        $('.pr-count', bar).textContent = n + (n === 1 ? ' document' : ' documents'); };
      $$('.pr-pill', bar).forEach(b => b.addEventListener('click', () => { f = b.dataset.f; $$('.pr-pill', bar).forEach(x => x.setAttribute('aria-pressed', String(x === b))); apply(); }));
      $('input', bar).addEventListener('input', apply);
    }
  }

  /* ---------- Help: step tiles ---------- */
  function helpTiles() {
    const view = $('#view-help'), doc = view && $('.doc', view); if (!doc || view.querySelector('.pr-steps')) return;
    const hs = $$('h2', doc).slice(0, 4); if (hs.length < 4) return;
    const icons = [I.search, I.user, I.upload, I.route];
    hs.forEach((h, i) => { if (!h.id) h.id = 'help-step-' + (i + 1); });
    const nav = document.createElement('nav'); nav.className = 'pr-steps'; nav.setAttribute('aria-label', 'Steps');
    nav.innerHTML = hs.map((h, i) => `<a href="#${h.id}" class="pr-steps__tile"><span class="pr-steps__ico">${ICO(icons[i])}</span><span class="pr-steps__n" aria-hidden="true">${i + 1}</span><span class="pr-steps__t">${h.textContent.replace(/^\d+\.\s*/, '')}</span></a>`).join('');
    doc.before(nav);
    $$('a', nav).forEach(a => a.addEventListener('click', e => { const t = document.getElementById(a.getAttribute('href').slice(1)); if (t) { e.preventDefault(); t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } }));
  }

  /* ---------- text pages: contents, reading progress, reading time ---------- */
  const TEXT_VIEWS = ['help', 'accessibility', 'terms', 'privacy', 'copyright', 'hyperlinking', 'policies'];
  function toc(view) {
    const doc = $('.doc', view); if (!doc || view.querySelector('.pr-toc')) return;
    const hs = $$('h2', doc); if (hs.length < 3) return;
    hs.forEach((h, i) => { if (!h.id) h.id = view.id.replace('view-', '') + '-s' + (i + 1); });
    const box = doc.parentNode; box.classList.add('pr-has-toc');
    const aside = document.createElement('nav'); aside.className = 'pr-toc'; aside.setAttribute('aria-label', 'On this page');
    aside.innerHTML = `<p class="pr-toc__h">${T('On this page', 'इस पृष्ठ पर')}</p><ol>${hs.map(h => `<li><a href="#${h.id}">${h.textContent.replace(/^\d+\.\s*/, '')}</a></li>`).join('')}</ol>`;
    box.appendChild(aside);
    $$('a', aside).forEach(a => a.addEventListener('click', e => { const t = document.getElementById(a.getAttribute('href').slice(1)); if (t) { e.preventDefault(); t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } }));
    const words = doc.textContent.trim().split(/\s+/).length, min = Math.max(1, Math.round(words / 200));
    const head = $('.page-head .container', view);
    if (head && !head.querySelector('.pr-read')) head.insertAdjacentHTML('beforeend', `<span class="pr-read">${ICO(I.book)}${T(min + ' min read', min + ' मिनट में पढ़ें')}</span>`);
  }
  const bar = document.createElement('div'); bar.className = 'pr-progress'; bar.setAttribute('aria-hidden', 'true'); bar.innerHTML = '<i></i>';
  document.body.appendChild(bar);
  let tick = false;
  function onScroll() {
    tick = false;
    const view = $('.view.active'), doc = view && TEXT_VIEWS.indexOf(view.id.replace('view-', '')) > -1 ? $('.doc', view) : null;
    bar.classList.toggle('on', !!doc);
    if (!doc) return;
    const r = doc.getBoundingClientRect(), k = Math.min(1, Math.max(0, (innerHeight * .35 - r.top) / Math.max(1, r.height - innerHeight * .4)));
    bar.firstChild.style.width = (k * 100).toFixed(1) + '%';
    const links = $$('.pr-toc a', view); let cur = 0;
    links.forEach((a, i) => { const t = document.getElementById(a.getAttribute('href').slice(1)); if (t && t.getBoundingClientRect().top < innerHeight * .3) cur = i; });
    links.forEach((a, i) => { if (i === cur) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
  }
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });

  /* ---------- everything rises gently into view ---------- */
  let io = null;
  if (!reduce && 'IntersectionObserver' in window) io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('pr-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -30px 0px' });
  function rise() {
    if (!io) return;
    $$('.view.active .dash__card, .view.active .faq-item, .view.active .pr-gcard, .view.active .pr-chain__step, .view.active .pr-steps__tile, .view.active .doc > h2, .view.active .track-card, .view.active .myapps__card').forEach(el => {
      if (el.dataset.prSeen) return; el.dataset.prSeen = '1';
      if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('pr-rise'); io.observe(el); }
    });
  }

  /* ---------- run on every page change ---------- */
  function all() {
    aboutChain(); faqs(); guidelines(); helpTiles();
    TEXT_VIEWS.forEach(v => { const el = document.getElementById('view-' + v); if (el) toc(el); });
    onScroll(); rise();
  }
  if (window.navigateTo) { const nav = window.navigateTo; window.navigateTo = function () { const r = nav.apply(this, arguments); setTimeout(all, 40); return r; }; }
  let q = false;
  new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; all(); }); })
    .observe(document.getElementById('main') || document.body, { childList: true, subtree: true });
  setTimeout(all, 0);
})();

(() => {
  /* Richer Apply form and dashboards.
     Apply: a pictogram on each Sub-component choice and a "not sure?" link; the sidebar shows the 3D ball turned to the chosen
     Sub-component with its headline support; a progress bar under the steps; a plain hint when Continue is blocked on step 2;
     a documents meter on step 3; and a short celebration with a "Submitted" seal on the acknowledgement.
     Dashboards: today's date, a ring chart of where every application stands (from the stage counts on the page) in the title
     band, an initials badge and a waiting-time chip on each inbox card.
     English and Hindi. No motion for visitors who prefer reduced motion. */
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T = (en, hi) => `<span class="rv-en" lang="en">${en}</span><span class="rv-hi" lang="hi">${hi}</span>`;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const PICTO = (window.cipsPicto && window.cipsPicto.paths) || {};
  const ico = (k, n) => PICTO[k] ? `<svg viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${PICTO[k]}</svg>` : '';
  const comp = () => (typeof currentSelectedComp !== 'undefined' ? currentSelectedComp : null);

  /* ================= Apply ================= */
  const view = $('#view-apply');
  if (view) {
    /* step 1: pictograms on the choices, and a way out for the unsure */
    $$('.radio-card', view).forEach(card => {
      const m = (card.getAttribute('onclick') || '').match(/'([12]\.[1-4])'/); if (!m || card.querySelector('.ar-pic')) return;
      card.dataset.code = m[1]; card.classList.add(m[1][0] === '1' ? 'ar-inc' : 'ar-int');
      card.insertAdjacentHTML('beforeend', `<span class="ar-pic" aria-hidden="true">${ico(m[1], 22)}</span><span class="ar-tick" aria-hidden="true"></span>`);
    });
    /* comparison component removed per user request */

    /* the sidebar: the ball and the headline support */
    const sum = $('.summary', view);
    if (sum && !sum.querySelector('.ar-ball')) {
      sum.insertAdjacentHTML('afterbegin', '<div class="ar-ball" aria-hidden="true"><canvas></canvas></div>');
      const h = $('#summaryOverview', sum); if (h) h.insertAdjacentHTML('afterend', '<p class="ar-sup" id="arSup"></p>');
    }
    let shownBall = null;
    function sideBall(force) {
      const k = comp(), cv = $('.ar-ball canvas', view); if (!k || !cv || !window.cipsSpin || !window.cipsSpin.ballFor) return;
      const sup = $('#arSup'); if (sup && window.cipsSpin.head) sup.textContent = window.cipsSpin.head[k] || '';
      if (!view.classList.contains('active') || (k === shownBall && !force)) return;
      shownBall = k;
      if (reduce) { window.cipsSpin.ballFor(cv, k, 0, 0, { size: .4 }); return; }
      const t0 = performance.now();
      (function step(t) { const q = Math.min(1, (t - t0) / 1100), e = 1 - Math.pow(1 - q, 3); window.cipsSpin.ballFor(cv, k, (1 - e) * -4, 0, { size: .4 }); if (q < 1 && shownBall === k) requestAnimationFrame(step); })(t0);
    }

    /* progress under the steps */
    const stepper = $('.stepper', view);
    if (stepper && !view.querySelector('.ar-prog')) stepper.insertAdjacentHTML('afterend', `<div class="ar-prog" aria-hidden="true"><span class="ar-prog__bar"><i></i></span><span class="ar-prog__t"></span></div>`);
    const MIN = [6, 5, 3, 1];   // rough minutes left from each step
    function progress() {
      const panels = $$('.step-panel', view), n = Math.max(1, panels.findIndex(p => !p.hidden) + 1), bar = $('.ar-prog__bar i', view), t = $('.ar-prog__t', view);
      if (!bar) return;
      bar.style.width = ((n - 1) / 3 * 100) + '%';
      t.innerHTML = T(`Step ${n} of 4 · about ${MIN[n - 1]} minute${MIN[n - 1] === 1 ? '' : 's'} left`, `चरण ${n} / 4 · लगभग ${MIN[n - 1]} मिनट बाकी`);
      documentsMeter();
    }

    /* step 2: say why Continue is blocked */
    const next2 = $('#btnStep2Next');
    if (next2 && !view.querySelector('.ar-why')) {
      next2.closest('.actions').insertAdjacentHTML('afterend', `<p class="ar-why" id="arWhy" hidden>${T('Continue opens when every field marked * is filled in and the eligibility check above passes.', 'जब * वाले सभी फ़ील्ड भर जाएँ और ऊपर की पात्रता जाँच सफल हो, तब आगे बढ़ें बटन खुलेगा।')}</p>`);
      const why = $('#arWhy');
      const sync = () => { why.hidden = !next2.disabled; if (next2.disabled) next2.setAttribute('aria-describedby', 'arWhy'); else next2.removeAttribute('aria-describedby'); };
      new MutationObserver(sync).observe(next2, { attributes: true, attributeFilter: ['disabled'] }); sync();
    }

    /* step 3: documents meter */
    const docs = $('#compDocs');
    if (docs && !view.querySelector('.ar-docs')) docs.insertAdjacentHTML('beforebegin', `<div class="ar-docs" role="status" aria-live="polite"><span class="ar-docs__ring" aria-hidden="true"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18"/><circle class="v" cx="22" cy="22" r="18"/></svg><b></b></span><span class="ar-docs__t"></span></div>`);
    function documentsMeter() {
      const box = $('.ar-docs', view); if (!box || !docs) return;
      const rows = $$('.doc-row', docs), done = rows.filter(r => r.classList.contains('done')).length, n = rows.length;
      const C = 2 * Math.PI * 18, f = n ? done / n : 0;
      $('.v', box).setAttribute('stroke-dasharray', `${(C * f).toFixed(1)} ${C.toFixed(1)}`);
      $('b', box).textContent = n ? Math.round(f * 100) + '%' : '';
      $('.ar-docs__t', box).innerHTML = n ? T(`${done} of ${n} documents uploaded and checked`, `${n} में से ${done} दस्तावेज़ अपलोड और जाँचे गए`) : '';
      box.classList.toggle('is-done', n > 0 && done === n);
    }
    if (docs) new MutationObserver(() => documentsMeter()).observe(docs, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });

    ['setFormComp', 'goToStep', 'startApplication'].forEach(name => {
      const f = window[name]; if (typeof f !== 'function') return;
      window[name] = function () { const r = f.apply(this, arguments); setTimeout(() => { sideBall(); progress(); }, 30); return r; };
    });
    if (window.navigateTo) { const nav = window.navigateTo; window.navigateTo = function (v) { const r = nav.apply(this, arguments); if (v === 'apply') setTimeout(() => { sideBall(true); progress(); }, 40); return r; }; }

    /* the acknowledgement: a seal and a short burst of colour */
    if (window.submitFinalForm) {
      const sub = window.submitFinalForm;
      window.submitFinalForm = function () {
        const r = sub.apply(this, arguments);
        setTimeout(() => {
          const body = $('#receiptBody'), modal = $('#receiptModal'); if (!body || !modal || modal.hidden || !body.textContent.trim()) return;
          if (!body.querySelector('.ar-seal')) body.insertAdjacentHTML('afterbegin', `<span class="ar-seal" aria-hidden="true"></span>`);
          if (reduce) return;
          const box = modal.querySelector('.modal__box') || modal, colors = ['#f08a24', '#1d3f8f', '#2f8f46', '#f2b632', '#ffffff'];
          for (let i = 0; i < 46; i++) {
            const c = document.createElement('i'); c.className = 'ar-confetti';
            c.style.left = (10 + Math.random() * 80) + '%'; c.style.background = colors[i % colors.length];
            c.style.setProperty('--dx', (Math.random() * 240 - 120) + 'px'); c.style.setProperty('--dy', (180 + Math.random() * 260) + 'px'); c.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
            c.style.animationDelay = (Math.random() * 200) + 'ms';
            box.appendChild(c); setTimeout(() => c.remove(), 1700);
          }
        }, 60);
        return r;
      };
    }
    setTimeout(() => { progress(); sideBall(true); }, 0);
  }

  /* ================= Dashboards ================= */
  const STAGE_COL = ['#1d3f8f', '#3a7fc0', '#7a5bb5', '#f08a24', '#2f8f46', '#9aa3b2', '#c8402f'];
  function dashboards() {
    const dv = $('#view-dashboard'); if (!dv || !dv.classList.contains('active')) return;
    /* today's date under the title */
    const head = $('.page-head .container', dv);
    if (head && !head.querySelector('.ar-date')) {
      const d = new Date(), en = d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      let hi = en; try { hi = d.toLocaleDateString('hi-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) {}
      const h1 = $('h1', head); if (h1) h1.insertAdjacentHTML('beforebegin', `<span class="ar-date">${T(esc(en), esc(hi))}</span>`);
    }
    /* a ring of where every application stands, from the stage buttons on the page */
    const stages = $$('#dashPipeline .pipe__stage', dv).map(s => ({ n: parseInt(($('.pipe__n', s) || {}).textContent, 10) || 0, l: (($('.pipe__label', s) || {}).textContent || '').trim() })).filter(s => s.l);
    const ph = $('.page-head', dv);
    if (ph && stages.length) {
      const total = stages.reduce((a, s) => a + s.n, 0), key = stages.map(s => s.n).join(',');
      let ring = ph.querySelector('.ar-ring');
      if (!ring) { ring = document.createElement('div'); ring.className = 'ar-ring'; ph.appendChild(ring); ph.classList.add('ar-has-ring'); }
      if (ring.dataset.key !== key) {
        ring.dataset.key = key;
        const C = 2 * Math.PI * 40; let off = 0;
        const segs = stages.map((s, i) => { const len = total ? C * s.n / total : 0, seg = `<circle cx="50" cy="50" r="40" stroke="${STAGE_COL[i % STAGE_COL.length]}" stroke-dasharray="${Math.max(0, len - 1.2).toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-off).toFixed(1)}"/>`; off += len; return seg; }).join('');
        ring.innerHTML = `<svg viewBox="0 0 100 100" role="img" aria-label="Where every application stands: ${stages.map(s => s.l + ' ' + s.n).join(', ')}"><circle cx="50" cy="50" r="40" class="bg"/>${segs}<text x="50" y="49" text-anchor="middle" class="n">${total}</text><text x="50" y="62" text-anchor="middle" class="l">applications</text></svg>
          <ul class="ar-ring__key">${stages.map((s, i) => `<li><i style="background:${STAGE_COL[i % STAGE_COL.length]}"></i>${esc(s.l)} <b>${s.n}</b></li>`).join('')}</ul>`;
        if (!reduce) { ring.classList.remove('draw'); void ring.offsetWidth; ring.classList.add('draw'); }
      }
    }
    /* inbox cards: initials and a waiting-time chip */
    $$('.icard', dv).forEach(c => {
      if (c.dataset.ar) return; c.dataset.ar = '1';
      const name = (($('h4', c) || {}).textContent || '').replace(/\(.*?\)/g, '').trim(), id = (($('code', c) || {}).textContent || '');
      const ini = name.split(/\s+/).filter(w => /^[A-Za-z]/.test(w) && !/^(of|and|the|pvt|ltd|llp)$/i.test(w)).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';
      c.classList.add(/-2\./.test(id) ? 'ar-int' : 'ar-inc');
      c.insertAdjacentHTML('afterbegin', `<span class="ar-ini" aria-hidden="true">${ini}</span>`);
      const w = $('.icard__top span', c), d = w ? parseInt(w.textContent, 10) : NaN;
      if (w && !isNaN(d)) w.classList.add('ar-wait', d >= 21 ? 'is-late' : d >= 7 ? 'is-mid' : 'is-ok');
    });
  }
  ['renderDashboard', 'navigateTo'].forEach(name => {
    const f = window[name]; if (typeof f !== 'function') return;
    window[name] = function () { const r = f.apply(this, arguments); setTimeout(dashboards, 40); return r; };
  });
  let q = false;
  new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; dashboards(); }); })
    .observe($('#view-dashboard') || document.body, { childList: true, subtree: true });
  setTimeout(dashboards, 0);
})();

/* Hindi voice over component and modules removed per user request */
window.cipsHindiAudio = { start: () => {}, stop: () => {}, script: () => [], schemes: {}, pages: {} };

