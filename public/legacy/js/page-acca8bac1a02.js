
(() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const CODES = Object.keys(COMPONENTS).sort();
  const DAY = 86400000;
  const wrapAfter = (name, after) => { const orig = window[name]; window[name] = function () { const r = orig.apply(this, arguments); after.apply(this, arguments); return r; }; };
  const lastActionAt = a => a.history.length ? a.history[a.history.length - 1].at : a.submittedAt;
  const daysSince = iso => Math.max(0, Math.floor((Date.now() - new Date(iso)) / DAY));
  const timeAgo = iso => {
    const m = Math.floor((Date.now() - new Date(iso)) / 60000);
    if (m < 60) return m <= 1 ? 'just now' : `${m} min ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h} hour${h === 1 ? '' : 's'} ago`;
    const d = Math.floor(h / 24);
    return d === 1 ? 'yesterday' : `${d} days ago`;
  };
  const stageKey = a => a.deficiency ? 'deficiency' : ['sanctioned', 'rejected'].includes(a.stage) ? 'closed' : a.stage;
  const roleLabel = role => role === 'department' ? 'Department' : role === 'sec_incentives' ? 'Sub-Evaluation Committee' : role === 'amc' ? 'AMC' : 'Applicant';

  /* Indicative support from each Sub-component's own rule (only where the Guidelines give a formula) */
  const fmtAmt = (n, unit) => n == null ? '-' : `₹${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${unit}`;
  function indicativeRaw(app) {
    const v = app.values || {};
    if (app.code === '1.2') return { amount: app.cuttingEdge ? Math.min((+v.invest || 0) * 0.25, 150) : Math.min((+v.invest || 0) * 0.2, 100), max: Math.min((+v.invest || 0) * 0.25, 150), unit: 'Cr', basis: '20% of investment at the standard rate, ceiling ₹100 Cr (25% and ₹150 Cr for cutting-edge projects). Released against production of 3 times the investment.' };
    if (app.code === '1.3') return { amount: (+v.invest || 0) * 0.15, unit: 'Cr', basis: 'Cumulative cap of 15% of investment. Paid year by year against turnover growth, with an annual cap of 5% of investment.' };
    if (app.code === '2.1') { const rate = /^First-time/i.test(v.cert || '') ? 70 : 50; return { amount: (+v.fee || 0) * rate / 100, unit: 'lakh', basis: `${rate}% of the ₹${v.fee} lakh certification charges paid (${rate === 70 ? 'first-time' : 'renewal'}).` }; }
    if (app.code === '2.2' && window.v3Support22) return window.v3Support22(app);
    if (app.code === '2.2') { const cost = +v.cost || 0; const r = { 'Centre of Excellence': [Math.min(cost, 35), 'Up to ₹35 Cr per Centre of Excellence.'], 'ANRF Research Co-funding': [Math.min(cost / 2, 15), 'Up to 50% of project cost, maximum ₹15 Cr.'], 'VGF for Testing Laboratory': [Math.min(cost / 2, 10), 'Up to 50% of project cost, maximum ₹10 Cr.'] }[v.support]; return r ? { amount: r[0], unit: 'Cr', basis: r[1] } : null; }
    if (app.code === '2.3') return { amount: Math.min(+v.ask || 0, 20), unit: 'lakh', basis: 'Grant requested, up to the ₹20 lakh maximum per start-up, released in three instalments (40%, 40%, 20%).' };
    return null;
  }
  // `max` is the most the Guidelines allow on these figures; for most Sub-components it equals the indicative figure.
  function indicative(app) { const r = indicativeRaw(app); if (r && r.max == null) r.max = r.amount; return r; }
  window.cipsIndicative = indicative;
  window.cipsFmtAmt = fmtAmt;
  const roleScope = apps => { const g = session && session.role && OFFICIAL_ROLES[session.role].group; return g ? apps.filter(a => (!g || a.group === g)) : apps; };
  window.cipsRoleScope = roleScope;

  /* ================= Styles for this module ================= */
  const css = document.createElement('style');
  css.textContent = `
    .demo-btn { background: var(--saffron) !important; color: var(--navy-950) !important; border-radius: 2px; padding: 3px 12px !important; font-weight: 800; border: 0; font-size: 12px; }
    .demo-panel { position: fixed; top: 46px; right: max(16px, calc((100vw - 1280px) / 2 + 28px)); width: 360px; max-width: calc(100vw - 32px); background: var(--card); color: var(--text); border: 1px solid var(--line); border-top: 3px solid var(--navy-800); border-radius: 2px; box-shadow: 0 18px 40px rgba(8,19,38,.18); padding: 18px; z-index: 95; overflow-y: auto; overscroll-behavior: contain; }
    .demo-panel h3 { font-size: 17px; font-weight: 800; }
    .demo-panel p { font-size: 13px; margin-top: 4px; }
    .demo-panel__roles { display: grid; gap: 8px; margin-top: 14px; }
    .demo-role { display: flex; align-items: center; gap: 12px; width: 100%; text-align: left; border: 1px solid var(--line); background: var(--card); border-radius: 2px; padding: 10px 12px; font: inherit; color: var(--ink); }
    .demo-role:hover, .demo-role:focus-visible { border-color: var(--navy-700); background: var(--blue-50); }
    .demo-role i { width: 34px; height: 34px; border-radius: 1px; display: grid; place-items: center; font-style: normal; font-weight: 800; font-size: 12px; background: var(--blue-50); color: var(--navy-700); flex-shrink: 0; }
    .demo-role strong { display: block; font-size: 14px; }
    .demo-role small { display: block; font-size: 12px; color: var(--muted); }
    .demo-panel__data { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--line); }
    .demo-strip { background: var(--saffron-50); border-bottom: 1px solid var(--line-strong); color: var(--ink); font-size: 12.5px; }
    .demo-strip .container { display: flex; align-items: center; gap: 8px 16px; flex-wrap: wrap; min-height: 36px; padding-top: 5px; padding-bottom: 5px; }
    .demo-strip b { color: var(--saffron-text); }
    .demo-strip__note { color: var(--text); }
    .demo-strip button { border: 0; background: none; font: inherit; font-weight: 700; color: var(--navy-700); text-decoration: underline; padding: 0; }
    .login-demo { margin-top: 18px; border-top: 1px solid var(--line); padding-top: 14px; }
    .login-demo__title { font-size: 12px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
    .login-demo__list { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    .login-demo__list button { border: 1px solid var(--line-strong); background: var(--card); border-radius: 2px; padding: 6px 12px; font: inherit; font-size: 12.5px; font-weight: 700; color: var(--navy-700); }
    .login-demo__list button:hover { border-color: var(--navy-700); background: var(--blue-50); }
    .dash-insights { display: grid; grid-template-columns: 1.25fr 1fr 1fr; gap: 16px; margin-bottom: 22px; }
    .dash-insights .dash__card + .dash__card { margin-top: 0; }
    .vbars { display: flex; align-items: flex-end; gap: 12px; height: 170px; margin-top: 18px; padding-bottom: 4px; border-bottom: 1.5px solid var(--line-strong); }
    .vbar { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 100%; gap: 4px; }
    .vbar__n { font-size: 12.5px; font-weight: 800; color: var(--ink); }
    .vbar__stack { width: 100%; max-width: 44px; display: flex; flex-direction: column-reverse; border-radius: 1px 1px 0 0; overflow: hidden; min-height: 2px; background: var(--bg); }
    .vbar__stack i { display: block; width: 100%; }
    .vbar-labels { display: flex; gap: 12px; margin-top: 6px; }
    .vbar-labels span { flex: 1; text-align: center; font-size: 12px; font-weight: 700; color: var(--muted); }
    .stagetime { display: grid; gap: 14px; margin-top: 18px; }
    .stagetime__row { display: grid; gap: 6px; }
    .stagetime__top { display: flex; justify-content: space-between; font-size: 13.5px; font-weight: 700; color: var(--ink); }
    .stagetime__top span:last-child { color: var(--muted); font-weight: 600; }
    .stagetime__track { height: 10px; border-radius: 1px; background: var(--bg); overflow: hidden; }
    .stagetime__track i { display: block; height: 100%; border-radius: 0; }
    .rate { display: flex; align-items: baseline; gap: 8px; margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--line); }
    .rate b { font-family: "Source Serif 4", Georgia, serif; font-size: 30px; font-weight: 600; color: var(--green); letter-spacing: -.02em; }
    .rate span { font-size: 13px; }
    .feed { margin-top: 12px; display: grid; }
    .feed button { display: grid; grid-template-columns: 34px 1fr; gap: 10px; text-align: left; border: 0; background: none; font: inherit; color: var(--text); padding: 9px 6px; border-radius: 2px; }
    .feed button:hover, .feed button:focus-visible { background: var(--bg); }
    .feed i { width: 34px; height: 34px; border-radius: 1px; display: grid; place-items: center; font-style: normal; font-size: 10.5px; font-weight: 800; background: var(--blue-50); color: var(--navy-700); }
    .feed i.ok { background: var(--green-50); color: var(--green); }
    .feed i.no { background: var(--red-50); color: var(--red); }
    .feed i.ap { background: var(--saffron-50); color: var(--saffron-text); }
    .feed strong { display: block; font-size: 13.5px; color: var(--ink); font-weight: 700; line-height: 1.35; }
    .feed small { display: block; font-size: 12px; color: var(--muted); margin-top: 2px; }
    .tabletools { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; margin-top: 16px; }
    .tabletools input, .tabletools select { border: 1px solid var(--field-border); border-radius: 2px; padding: 9px 12px; font: inherit; font-size: 14px; color: var(--ink); background: var(--card); }
    .tabletools input { flex: 1; min-width: 200px; }
    .tabletools select { max-width: 100%; min-width: 0; }
    .tabletools__count { font-size: 13px; font-weight: 600; color: var(--muted); }
    .tabletools__mine { display: inline-flex; align-items: center; gap: 6px; font-size: 13.5px; font-weight: 700; color: var(--ink); }
    .tabletools__mine input { width: 18px; height: 18px; accent-color: var(--navy-700); }
    .dash__table th.sortable { cursor: pointer; user-select: none; }
    .dash__table th.sortable button { all: unset; cursor: pointer; display: inline-flex; gap: 4px; align-items: center; }
    .dash__table th.sortable button:focus-visible { outline: 3px solid var(--focus); border-radius: 1px; }
    .dash__table th[aria-sort="ascending"] button::after { content: "\\2191"; }
    .dash__table th[aria-sort="descending"] button::after { content: "\\2193"; }
    .sla { display: inline-block; margin-top: 4px; font-size: 11px; font-weight: 800; letter-spacing: .03em; text-transform: uppercase; padding: 2px 7px; border-radius: 2px; }
    .sla--ok { background: var(--green-50); color: var(--green); }
    .sla--late { background: var(--red-50); color: var(--red); }
    .dash-head-actions { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 18px; }
    .agenda h3 { font-size: 22px; }
    .agenda table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 13.5px; }
    .agenda th, .agenda td { text-align: left; padding: 10px 8px; border-bottom: 1px solid var(--line); vertical-align: top; }
    .agenda th { font-size: 11.5px; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); }
    .agenda td:first-child { font-weight: 800; color: var(--ink); }
    .mytiles { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 18px; max-width: 940px; }
    .mytile { background: var(--card); border: 1px solid var(--line); border-radius: 2px; padding: 16px 18px; text-align: left; font: inherit; color: inherit; box-shadow: none; }
    .mytile[aria-pressed="true"] { border-color: var(--navy-700); box-shadow: inset 0 -2px 0 var(--navy-700); }
    .mytile b { display: block; font-size: 28px; font-weight: 800; color: var(--ink); line-height: 1.1; }
    .mytile span { font-size: 13px; font-weight: 700; color: var(--muted); }
    .mytile.warn b { color: var(--red); }
    .mytile.ok b { color: var(--green); }
    .myapps__bar { display: flex; justify-content: flex-end; align-items: center; gap: 12px; flex-wrap: wrap; max-width: 940px; margin-bottom: 14px; }
    @media (max-width: 1100px) { .dash-insights { grid-template-columns: 1fr; } }
    @media (max-width: 640px) { .mytiles { grid-template-columns: 1fr 1fr; } .tabletools input, .tabletools select { min-width: 0; width: 100%; } }
    @media print {
      .demo-strip, .demo-panel { display: none !important; }
      body.print-agenda > *:not(#agendaModal) { display: none !important; }
      body.print-agenda #agendaModal { position: static; display: block !important; background: none; backdrop-filter: none; padding: 0; }
      body.print-agenda #agendaModal .modal__box { box-shadow: none; max-width: none; max-height: none; animation: none; }
      body.print-agenda .agenda__actions { display: none !important; }
    }
  `;
  document.head.appendChild(css);

  /* ================= Demonstration accounts and data ================= */
  const DEMO_PASSWORD = 'CipsDemo#2026';
  const DEMO_OFFICIALS = [
    { role: 'department', name: 'Demo Department Officer', email: 'department.demo@cips.test', short: 'DEP' },
    { role: 'sec_incentives', name: 'Demo Sub-Evaluation Committee Member', email: 'sec.incentives.demo@cips.test', short: 'SEC' },
    { role: 'amc', name: 'Demo AMC Member', email: 'amc.demo@cips.test', short: 'AMC' },
    { role: 'pma', name: 'Demo PMA Officer', email: 'pma.demo@cips.test', short: 'PMA' }
  ];
  const DEMO_APPLICANT = { name: 'Demo Applicant', email: 'applicant.demo@cips.test' };
  const DEMO_APPLICANT_NEW = { name: 'Demo New Applicant', email: 'new.applicant.demo@cips.test' };
  const others = {
    vardhan: ['Vardhan Sportsworks', 'ops@vardhan.demo'], himalaya: ['Himalaya Bats', 'cfo@himalaya.demo'], kashmir: ['Kashmir Willow Co.', 'info@kwc.demo'],
    upsida: ['State SIA (Demo)', 'sgmz@sia.demo'], odisha: ['Odisha IDC (Demo)', 'zones@oidc.demo'], punjab: ['Punjab Industries (Demo)', 'cluster@pb.demo'],
    meerut: ['UP MSME Dept (Demo)', 'cluster@up.demo'], gripx: ['GripX Sports', 'hello@gripx.demo'], stridelab: ['StrideLab LLP', 'team@stridelab.demo'],
    netcraft: ['Netcraft Industries', 'qa@netcraft.demo'], polymer: ['Polymer Turf Ltd', 'qa@polyturf.demo'], iitm: ['Institute of Sports Tech (Demo)', 'cfp@ist.demo'],
    labs: ['National Sports Testing Lab (Demo)', 'vgf@nstl.demo'], skillco: ['Sports Skills Council (Demo)', 'cfp@ssc.demo'], fairs: ['Sports Goods EPC (Demo)', 'fairs@epc.demo'],
    expo: ['Global Expo Partners', 'rfp@gep.demo'],
    frontier: ['Frontier Sports Retail', 'vendors@frontier.demo'], sprintco: ['SprintCo Equipment LLP', 'ops@sprintco.demo'], apex: ['Apex Bats and Balls', 'cfo@apex.demo'],
    zenith: ['Zenith Athletics', 'legal@zenith.demo'], orbit: ['Orbit Sports Goods', 'md@orbit.demo'], gujarat: ['Gujarat Industrial Corp (Demo)', 'zones@gidc.demo'],
    haryana: ['Haryana Industries Dept (Demo)', 'zones@hry.demo'], tamil: ['Tamil Nadu SIPCOT (Demo)', 'zones@sipcot.demo'], maha: ['Maharashtra MIDC (Demo)', 'zones@midc.demo'],
    karnataka: ['Karnataka Industries Dept (Demo)', 'cluster@ka.demo'], kerala: ['Kerala KINFRA (Demo)', 'cluster@kinfra.demo'], bihar: ['Bihar Industries Dept (Demo)', 'cluster@bih.demo'],
    turbo: ['Turbo Sportswear', 'finance@turbo.demo'], labs2: ['Eastern Testing Laboratory (Demo)', 'vgf@etl.demo'], epc2: ['National Sports Goods Federation (Demo)', 'fairs@nsgf.demo'], kinetic: ['Kinetic Grip Technologies LLP', 'founders@kinetic.demo'], aerofit: ['AeroFit Labs', 'ceo@aerofit.demo']
  };
  const V = {
    '1.1a': { type: 'Company', nature: 'Greenfield project', invest: 240, product: 'Sportswear and athleisure footwear', ecosys: 'No', pli: 'No' },
    '1.1b': { type: 'Company', nature: 'Expansion project', invest: 120, product: 'Cricket and hockey protective gear', ecosys: 'No', pli: 'No' },
    '1.1c': { type: 'Company', nature: 'Greenfield project', invest: 60, product: 'Cricket bats, HS 9506 99 20', ecosys: 'Yes', pli: 'No' },
    '1.1': { type: 'State Industrial Development Corporation or Authority', zone: 'Zone with financial assistance', land: 420, mfg: 65, possess: 'Yes' },
    '1.2b': { type: 'Existing industrial park developer', zone: 'Zone with financial assistance', land: 310, mfg: 70, possess: 'Yes' },
    '1.3g': { type: 'Company', project: 'Greenfield', invest: 25 },
    '1.3b': { type: 'MSME Unit', project: 'Brownfield', invest: 14 },
    '1.4': { type: 'State Government corporation, agency, authority or SPV', units: 120, years: 40, state: 50, land: 'Owned by the applicant or the Operating Entity' },
    '1.4b': { type: 'State Government corporation, agency, authority or SPV', units: 60, years: 25, state: 60, land: 'Leased for the useful life of the assets' },
    '2.1': { type: 'Private Limited Company', owned: 100, cert: 'First-time', granted: 'Yes', months: 1, fee: 12 },
    '2.1r': { type: 'Proprietorship', owned: 100, cert: 'Renewal', granted: 'Yes', months: 2, fee: 6 },
    '2.2c': { type: 'Premier Educational Institution', support: 'Centre of Excellence', cost: 30 },
    '2.2v': { type: 'Testing Laboratory Entity', support: 'VGF for Testing Laboratory', cost: 16 },
    '2.2a': { type: 'Research Organisation', support: 'ANRF Research Co-funding', cost: 22 },
    '2.3': { type: 'Approved Incubator, on behalf of the start-up', dpiit: 'Yes', owned: 100, ask: 18 },
    '2.3b': { type: 'Approved Incubator, on behalf of the start-up', dpiit: 'Yes', owned: 76, ask: 20 },
    '2.4': { type: 'Industry Association / EPC', exp: 'Yes', debarred: 'No' },
    '2.4b': { type: 'Event / Exhibition Agency', exp: 'Yes', debarred: 'No' },
    '1.1r': { type: 'Renowned retail chain', nature: 'Greenfield project', invest: 180, product: 'Sportswear, sports gear and accessories', ecosys: 'Yes', pli: 'No' },
    '1.1d': { type: 'LLP', nature: 'Greenfield project', invest: 60, product: 'Footballs and volleyballs, HS 9506 62', ecosys: 'No', pli: 'No' },
    '1.2c': { type: 'State Industrial Development Corporation or Authority', zone: 'Zone notified without financial assistance', land: 310, mfg: 62, possess: 'Yes' },
    '1.3p': { type: 'MSME with Udyam Registration', project: 'Brownfield', invest: 11 },
    '1.3l': { type: 'LLP', project: 'Greenfield', invest: 32 },
    '1.4c': { type: 'State Government corporation, agency, authority or SPV', units: 45, years: 15, state: 55, land: 'Owned by the applicant or the Operating Entity' },
    '2.1p': { type: 'Registered Partnership Firm', owned: 100, cert: 'First-time', granted: 'Yes', months: 1, fee: 5.5 },
    '2.2l': { type: 'Testing Laboratory Entity', support: 'VGF for Testing Laboratory', cost: 12 },
    '2.2r': { type: 'Research Organisation', support: 'ANRF Research Co-funding', cost: 28 },
    '2.3p': { dpiit: 'Yes', type: 'Registered Partnership Firm', age: 3, trl: 6, ask: 15 },
    '2.3c': { dpiit: 'Yes', type: 'Private Limited Company', age: 4, trl: 3, ask: 20 },
    '2.4c': { type: 'Other Organisation', exp: 'Yes', debarred: 'No' }
  };
  // [code, valuesKey, applicantKey, entity, path, submitted days ago, gaps between steps (days), case tag]
  // Every Sub-component appears at every stage (new, with the committee, with the AMC, sanctioned, not approved), plus the special cases tagged below.
  const DEMO_APPS = [
    // 1.2 Anchor Investment Support: the only Sub-component with turnaround times in its Guidelines
    ['1.2', '1.1a', 'vardhan', 'Vardhan Sportsworks Ltd', 'new', 1, [], 'new-1.1'],
    ['1.2', '1.1b', 'himalaya', 'Himalaya Bat Company Pvt Ltd', 'sec', 48, [7], 'sla-sec-overdue'],
    ['1.2', '1.1c', 'kashmir', 'Kashmir Willow Co. Pvt Ltd', 'amc', 52, [6, 25], 'sla-amc-overdue'],
    ['1.2', '1.1a', 'demo', 'Demo Sports Industries Ltd', 'sanctioned', 171, [9, 26, 12], 'mine-sanctioned-formula'],
    ['1.2', '1.1r', 'frontier', 'Frontier Sports Retail Ltd', 'sec', 24, [4], 'sla-sec-ok'],
    ['1.2', '1.1d', 'sprintco', 'SprintCo Equipment LLP', 'sec', 35, [6], 'sla-sec-near'],
    ['1.2', '1.1b', 'apex', 'Apex Bats and Balls Ltd', 'amc', 30, [5, 15], 'sla-amc-ok'],
    ['1.2', '1.1c', 'zenith', 'Zenith Athletics Pvt Ltd', 'dept_def', 55, [4], 'sla-applicant-overdue'],
    ['1.2', '1.1a', 'orbit', 'Orbit Sports Goods Ltd', 'rejected', 140, [8, 22, 12], 'rejected-1.1'],
    // 1.1 Support for Setting up Sports Goods Manufacturing Zones (support fixed on the approved DPR)
    ['1.1', '1.1', 'upsida', 'State Industrial Development Authority (Demo)', 'new', 3, [], 'new-1.2'],
    ['1.1', '1.2b', 'odisha', 'Coastal Sports Park Developers (Demo)', 'dept_def', 15, [5], 'dept-def'],
    ['1.1', '1.1', 'gujarat', 'Gujarat Sports Zone Authority (Demo)', 'sec', 26, [6], 'sec-dpr'],
    ['1.1', '1.2b', 'haryana', 'Sonipat Sports Park Developers (Demo)', 'amc', 34, [5, 16], 'amc-dpr'],
    ['1.1', '1.2c', 'tamil', 'Tamil Nadu Sports Zone Corporation (Demo)', 'sanctioned', 150, [7, 28, 14], 'sanctioned-dpr'],
    ['1.1', '1.1', 'maha', 'Maharashtra Sports Industrial Zone (Demo)', 'rejected', 110, [6, 22, 12], 'rejected-1.2'],
    // 1.3 Turnover Linked Support
    ['1.3', '1.3g', 'demo', 'Demo Sports Industries Ltd', 'new', 2, [], 'mine-submitted'],
    ['1.3', '1.3b', 'gripx', 'GripX Sports Pvt Ltd', 'resubmitted', 40, [6, 9, 4], 'resubmitted-forwarded'],
    ['1.3', '1.3g', 'stridelab', 'StrideLab Manufacturing LLP', 'amc', 33, [5, 14], 'amc-formula'],
    ['1.3', '1.3b', 'netcraft', 'Netcraft Industries', 'returned', 61, [6, 18, 10], 'amc-returned'],
    ['1.3', '1.3g', 'aerofit', 'AeroFit Labs Pvt Ltd', 'rejected', 95, [8, 21, 13], 'rejected-1.3'],
    ['1.3', '1.3l', 'polymer', 'Polymer Turf Ltd', 'sanctioned', 140, [5, 17, 11], 'sanctioned-1.3'],
    ['1.3', '1.3l', 'turbo', 'Turbo Sportswear Pvt Ltd', 'rej_after_return', 100, [5, 12, 9, 10, 7], 'rejected-after-return'],
    ['1.3', '1.3p', 'demo', 'Demo Sports Industries Ltd', 'limit', 50, [4, 2, 5, 3, 4], 'mine-limit'],
    // 1.4 Support for Existing Clusters (support fixed on the approved DPR)
    ['1.4', '1.4', 'punjab', 'Government of Punjab (Jalandhar Cluster)', 'amc', 30, [5, 13], 'amc-dpr-cluster'],
    ['1.4', '1.4b', 'meerut', 'UP State Industries Agency (Meerut Cluster)', 'sanctioned', 158, [7, 30, 15], 'sanctioned-1.4'],
    ['1.4', '1.4c', 'karnataka', 'Government of Karnataka (Hubballi Cluster)', 'new', 2, [], 'new-1.4'],
    ['1.4', '1.4b', 'kerala', 'Kerala Industrial Development Corp (Kannur Cluster)', 'sec', 21, [5], 'sec-dpr-cluster'],
    ['1.4', '1.4c', 'karnataka', 'Government of Karnataka (Mysuru Cluster)', 'dept_def', 9, [4], 'dept-def-1.4'],
    ['1.4', '1.4', 'bihar', 'Government of Bihar (Patna Cluster)', 'rejected', 125, [6, 24, 14], 'rejected-1.4'],
    // 2.1 Certification and Testing Support
    ['2.1', '2.1', 'demo', 'Demo Sports Industries Ltd', 'sanctioned', 72, [4, 12, 9], 'mine-sanctioned-2.1'],
    ['2.1', '2.1r', 'netcraft', 'Netcraft Industries', 'sec', 12, [3], 'sec-2.1'],
    ['2.1', '2.1', 'polymer', 'Polymer Turf Ltd', 'new', 1, [], 'new-2.1'],
    ['2.1', '2.1', 'gripx', 'GripX Sports Pvt Ltd', 'sanctioned', 56, [3, 10, 8], 'sanctioned-2.1'],
    ['2.1', '2.1r', 'polymer', 'Polymer Turf Ltd', 'resub_back', 7, [2, 4], 'resub-back'],
    ['2.1', '2.1p', 'turbo', 'Turbo Sportswear Pvt Ltd', 'amc', 22, [3, 10], 'amc-2.1'],
    ['2.1', '2.1r', 'sprintco', 'SprintCo Equipment LLP', 'rejected', 60, [3, 11, 9], 'rejected-2.1'],
    ['2.1', '2.1', 'demo', 'Demo Sports Industries Ltd', 'dept_def', 6, [3], 'mine-dept-def'],
    // 2.2 Support for Research and Skill Development
    ['2.2', '2.2c', 'iitm', 'Institute of Sports Technology (Demo)', 'sec', 20, [6], 'sec-2.2'],
    ['2.2', '2.2v', 'labs', 'National Sports Testing Laboratory (Demo)', 'amc', 41, [5, 19], 'amc-2.2'],
    ['2.2', '2.2a', 'skillco', 'Sports Research Foundation (Demo)', 'rejected', 128, [7, 24, 15], 'rejected-2.2'],
    ['2.2', '2.2l', 'labs2', 'Eastern Region Testing Laboratory (Demo)', 'new', 3, [], 'new-2.2'],
    ['2.2', '2.2c', 'iitm', 'Institute of Sports Technology (Demo)', 'journey', 95, [3, 4, 6, 5, 7, 9, 4], 'journey'],
    ['2.2', '2.2r', 'skillco', 'Sports Research Foundation (Demo)', 'sec_def', 16, [3, 6], 'sec-def'],
    ['2.2', '2.2l', 'demo', 'Demo Testing Laboratory (Demo)', 'amc', 38, [4, 11], 'mine-amc'],
    // 2.3 Start-up Support
    ['2.3', '2.3', 'demo', 'Kinetic Grip Technologies LLP', 'sec_docflag', 9, [2, 5], 'doc-flag'],
    ['2.3', '2.3b', 'aerofit', 'AeroFit Labs Pvt Ltd', 'sanctioned', 80, [5, 14, 11], 'sanctioned-2.3'],
    ['2.3', '2.3', 'kinetic', 'ReboundTech LLP', 'new', 4, [], 'new-2.3'],
    ['2.3', '2.3p', 'stridelab', 'StrideLab Technologies LLP', 'sec', 14, [4], 'sec-2.3'],
    ['2.3', '2.3p', 'gripx', 'GripX Labs LLP', 'amc', 27, [4, 12], 'amc-2.3'],
    ['2.3', '2.3c', 'kinetic', 'ReboundTech LLP', 'rejected', 92, [5, 19, 14], 'rejected-2.3'],
    ['2.3', '2.3b', 'netcraft', 'Netcraft Smart Gear Pvt Ltd', 'multi_flag', 11, [3, 4, 5], 'multi-flag'],
    ['2.3', '2.3p', 'demo', 'Demo Kinetic Labs LLP', 'resubmitted', 30, [5, 8, 4], 'mine-resubmitted'],
    // 2.4 Branding and Outreach Support (support fixed on the approved proposal)
    ['2.4', '2.4', 'fairs', 'Sports Goods Export Promotion Council (Demo)', 'sanctioned', 139, [6, 20, 14], 'sanctioned-proposal'],
    ['2.4', '2.4b', 'expo', 'Global Expo Partners Pvt Ltd', 'dept_def', 18, [4], 'dept-def-2.4'],
    ['2.1', '2.1', 'demo', 'Demo Sports Industries Ltd', 'rejected', 66, [4, 16, 10], 'mine-rejected'],
    ['2.4', '2.4c', 'fairs', 'Sports Goods Export Promotion Council (Demo)', 'new', 2, [], 'new-2.4'],
    ['2.4', '2.4b', 'expo', 'Global Expo Partners Pvt Ltd', 'sec', 19, [5], 'sec-2.4'],
    ['2.4', '2.4', 'epc2', 'National Sports Goods Federation (Demo)', 'amc', 28, [6, 13], 'amc-proposal']
  ];
  const DEPT = DEMO_OFFICIALS[0];
  const secFor = () => DEMO_OFFICIALS.find(o => o.role === 'sec_incentives');
  const AMC = DEMO_OFFICIALS.find(o => o.role === 'amc');
  function buildDemoApps() {
    const now = Date.now();
    const counters = {};
    let rejections = 0;
    const REJECT_REASONS = ['Proposal does not demonstrate the required commercial viability.', 'Projected output falls short of the minimum set in the Guidelines.', 'Sources of finance are not tied up.', 'Evidence of technology readiness is insufficient.'];
    return DEMO_APPS.map(([code, vk, who, entity, path, age, gaps, tag]) => {
      const c = COMPONENTS[code];
      const values = Object.assign({}, V[vk]);
      const applicant = who === 'demo' ? [DEMO_APPLICANT.name, DEMO_APPLICANT.email] : others[who];
      counters[code] = (counters[code] || 0) + 1;
      const id = `KISM-${code}-${String(counters[code]).padStart(4, '0')}`;
      const docs = c.docs(values).map(n => ({ name: n, uploaded: true, fileName: n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) + '.pdf', flagged: false, comment: '', versions: [] }));
      let t = now - age * DAY + 3.5 * 3600000;
      const step = i => { t += (gaps[i] || 1) * DAY + (i + 1) * 2700000; return new Date(Math.min(t, now - 1800000)).toISOString(); };
      const sec = secFor(code);
      const history = [{ actor: applicant[0], role: 'applicant', action: 'Application submitted', remarks: '', at: new Date(t).toISOString() }];
      const ev = (actor, role, action, remarks, i) => history.push({ actor, role, action, remarks: remarks || '', at: step(i) });
      const app = { id, code, title: c.title, group: code.startsWith('1') ? 'incentives' : 'interventions', applicantEmail: applicant[1], applicantName: applicant[0], entityName: entity,
        values, eligibility: c.check(values), docs, amount: null, amountUnit: null, stage: 'department_scrutiny', deficiency: false, deficiencyRemarks: '', resubmitCount: 0,
        submittedAt: new Date(t).toISOString(), history, demo: true, demoCase: tag || null };
      const forward = i => { ev(DEPT.name, 'department', `Scrutiny complete · forwarded to ${COMMITTEE_LABEL[code]}`, 'All mandatory documents verified.', i); app.stage = 'sec_appraisal'; };
      const ind = indicative(app);
      const recommend = (i, factor) => {
        if (ind) { app.assist = Math.round(ind.amount * (factor || 1) * 100) / 100; app.assistUnit = ind.unit; }
        ev(sec.name, sec.role, 'Appraisal complete · recommended to AMC', 'Meets the eligibility and appraisal criteria in the Operational Guidelines.' + (ind ? ` Recommended assistance: ${fmtAmt(app.assist, app.assistUnit)}.` : ''), i);
        app.stage = 'amc_review';
      };
      if (path === 'dept_def') {
        ev(DEPT.name, 'department', 'Returned for deficiency (Department scrutiny)', 'Board resolution is unsigned. Please upload a signed copy.', 0);
        app.deficiency = true; app.deficiencyRemarks = 'Board resolution is unsigned. Please upload a signed copy.';
      }
      if (path === 'resub_back') {
        ev(DEPT.name, 'department', 'Returned for deficiency (Department scrutiny)', 'The certification invoice is not in the applicant name.', 0);
        ev(applicant[0], 'applicant', 'Applicant resubmitted (1/2)', 'Responding to: The certification invoice is not in the applicant name.', 1);
        app.resubmitCount = 1;
      }
      if (path === 'resubmitted') {
        ev(DEPT.name, 'department', 'Returned for deficiency (Department scrutiny)', 'Audited statements for the latest year are missing.', 0);
        ev(applicant[0], 'applicant', 'Applicant resubmitted (1/2)', 'Responding to: Audited statements for the latest year are missing.', 1);
        app.resubmitCount = 1;
        forward(2);
      }
      if (['sec', 'sec_docflag', 'amc', 'sanctioned', 'rejected', 'returned'].includes(path)) forward(0);
      if (path === 'sec_docflag') {
        const d = docs.findIndex(x => /TRL|Proof of Concept/i.test(x.name));
        const k = d >= 0 ? d : 0;
        docs[k].flagged = true; docs[k].comment = 'Test report is not signed by the testing agency.';
        ev(sec.name, sec.role, `Document marked for resubmission: ${docs[k].name}`, docs[k].comment, 1);
        app.deficiency = true;
      }
      if (['amc', 'sanctioned', 'rejected', 'returned'].includes(path)) recommend(1);
      if (path === 'sanctioned') { ev(AMC.name, 'amc', 'AMC approved · the Department to issue the letter', ind ? `Sanctioned assistance: ${fmtAmt(app.assist, app.assistUnit)}.` : 'Approved as recommended.', 2); app.stage = 'sanctioned'; }
      if (path === 'rejected') { ev(AMC.name, 'amc', 'AMC rejected the application', REJECT_REASONS[rejections++ % REJECT_REASONS.length], 2); app.stage = 'rejected'; }
      if (path === 'returned') { ev(AMC.name, 'amc', `Returned to ${COMMITTEE_LABEL[code]} by AMC`, 'Please re-examine the turnover projections before recommending.', 2); app.stage = 'sec_appraisal'; }
      if (path === 'limit') {
        // Two resubmissions already used, and the Department has found a further problem: the applicant cannot respond again.
        ev(DEPT.name, 'department', 'Returned for deficiency (Department scrutiny)', 'Net-worth certificate is older than 6 months.', 0);
        ev(applicant[0], 'applicant', 'Applicant resubmitted (1/2)', 'Responding to: Net-worth certificate is older than 6 months.', 1);
        ev(DEPT.name, 'department', 'Returned for deficiency (Department scrutiny)', 'The new certificate does not carry the CA registration number.', 2);
        ev(applicant[0], 'applicant', 'Applicant resubmitted (2/2)', 'Responding to: The new certificate does not carry the CA registration number.', 3);
        ev(DEPT.name, 'department', 'Returned for deficiency (Department scrutiny)', 'The CA registration number on the certificate does not match the ICAI record.', 4);
        app.resubmitCount = 2; app.deficiency = true; app.deficiencyRemarks = 'The CA registration number on the certificate does not match the ICAI record.';
      }
      if (path === 'sec_def') {
        forward(0);
        const rem = 'The DPR does not show the separate books of accounts required for the project.';
        ev(sec.name, sec.role, `Returned for deficiency (${OFFICIAL_ROLES[sec.role].label})`, rem, 1);
        app.deficiency = true; app.deficiencyRemarks = rem;
      }
      if (path === 'multi_flag') {
        forward(0);
        [1, 3].forEach((k, n) => {
          docs[k].flagged = true; docs[k].comment = k === 1 ? 'The registration certificate is not legible.' : 'The CA certificate is unsigned.';
          ev(sec.name, sec.role, `Document marked for resubmission: ${docs[k].name}`, docs[k].comment, 1 + n);
        });
        app.deficiency = true;
      }
      if (path === 'rej_after_return') {
        forward(0); recommend(1);
        ev(AMC.name, 'amc', `Returned to ${COMMITTEE_LABEL[code]} by AMC`, 'Please re-examine the turnover projections before recommending.', 2);
        recommend(3, 0.85);
        ev(AMC.name, 'amc', 'AMC rejected the application', 'The revised projections still do not meet the growth rule in the Guidelines.', 4);
        app.stage = 'rejected';
      }
      if (path === 'journey') {
        ev(DEPT.name, 'department', 'Returned for deficiency (Department scrutiny)', 'Board resolution is unsigned. Please upload a signed copy.', 0);
        ev(applicant[0], 'applicant', 'Applicant resubmitted (1/2)', 'Responding to: Board resolution is unsigned. Please upload a signed copy.', 1);
        app.resubmitCount = 1;
        forward(2); recommend(3);
        ev(AMC.name, 'amc', `Returned to ${COMMITTEE_LABEL[code]} by AMC`, 'The CoE cost estimate includes recurring costs. Please revise.', 4);
        recommend(5, 0.9);
        ev(AMC.name, 'amc', 'AMC approved · the Department to issue the letter', ind ? `Sanctioned assistance: ${fmtAmt(app.assist, app.assistUnit)}.` : 'Approved as recommended.', 6);
        app.stage = 'sanctioned';
      }
      return app;
    });
  }
  function ensureDemoAccounts() {
    const list = loadOfficials();
    DEMO_OFFICIALS.forEach(o => { if (!list.some(x => x.email.toLowerCase() === o.email)) list.push({ name: o.name, email: o.email, password: DEMO_PASSWORD, role: o.role }); });
    saveOfficials(list);
  }
  const isDemo = () => store.get('cipsDemo') === '1';
  const DEMO_VERSION = '5'; // bump when the sample data changes, so a browser holding older sample data refreshes it
  function refreshCurrentView() {
    const active = document.querySelector('.view.active');
    const v = active ? active.id.replace('view-', '') : 'home';
    if (v === 'dashboard') renderDashboard();
    else if (v === 'myapps') renderMyApplications();
    updateDemoStrip();
  }
  window.loadDemoData = function (quiet) {
    ensureDemoAccounts();
    saveApps(buildDemoApps());
    store.set('cipsDemo', '1');
    store.set('cipsDemoVer', DEMO_VERSION);
    refreshCurrentView();
    if (!quiet) toast(`Sample data loaded: ${DEMO_APPS.length} applications across all 8 Sub-components, and 4 demo official accounts.`);
  };
  window.resetDemoData = function () {
    saveApps(loadApps().filter(a => !a.demo));
    saveOfficials(loadOfficials().filter(o => !DEMO_OFFICIALS.some(d => d.email === o.email)));
    store.set('cipsDemo', '0');
    if (session && (DEMO_OFFICIALS.some(d => d.email === session.email) || session.email === DEMO_APPLICANT.email || session.email === DEMO_APPLICANT_NEW.email)) logout();
    refreshCurrentView();
    toggleDemoPanel(false);
    toast('Sample data and demo accounts removed.');
  };
  window.demoLogin = function (role) {
    ensureDemoAccounts();
    closeLoginModal();
    toggleDemoPanel(false);
    if (session) logout();
    if (role === 'applicant' || role === 'applicant_new') {
      const who = role === 'applicant' ? DEMO_APPLICANT : DEMO_APPLICANT_NEW;
      startSession(who.name, who.email, null);
      navigateTo('myapps');
      toast(role === 'applicant' ? 'Signed in as the demo applicant.' : 'Signed in as a new applicant with no applications yet.');
    } else {
      const o = DEMO_OFFICIALS.find(x => x.role === role);
      startSession(o.name, o.email, o.role);
      toast(`Signed in as ${OFFICIAL_ROLES[role].label} (demo).`);
    }
  };

  const ROLE_BUTTONS = [
    ['applicant', 'APP', 'Applicant', 'Has applications at every stage'],
    ['applicant_new', 'NEW', 'New applicant', 'No applications yet (empty states)'],
    ['department', 'DEP', 'Department Officer', 'Scrutiny; issues Sanction Orders and Approval Letters, releases funds, monitors (9.1.1)'],
    ['sec_incentives', 'SEC', 'Sub-Evaluation Committee', 'Examines proposals and incentive claims of all Sub-components, recommends to the AMC (9.1.6)'],
    ['amc', 'AMC', 'Approval & Monitoring Committee', 'Approves projects, assistance, claims and changes; reviews progress (9.1.4)'],
    ['pma', 'PMA', 'Project Management Agency', 'If engaged by the Department: supports processing, verification, releases and monitoring (9.1.5)']
  ];
  const demoBtn = document.createElement('button');
  demoBtn.type = 'button';
  demoBtn.className = 'govbar__link demo-btn';
  demoBtn.textContent = 'Demo';
  demoBtn.setAttribute('aria-haspopup', 'dialog');
  demoBtn.setAttribute('aria-expanded', 'false');
  demoBtn.setAttribute('aria-label', 'Demonstration mode: sample data and one-click sign-in');
  demoBtn.onclick = () => toggleDemoPanel();
  document.querySelector('.govbar__right').prepend(demoBtn);
  const panel = document.createElement('div');
  panel.className = 'demo-panel';
  panel.id = 'demoPanel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Demonstration mode');
  panel.hidden = true;
  document.body.appendChild(panel);
  function renderDemoPanel() {
    panel.innerHTML = `
      <h3>Demonstration mode</h3>
      <p>Sign in with one click as any role to see how the portal works. All applications and accounts here are sample data, kept only in this browser.</p>
      <div class="demo-panel__roles">${ROLE_BUTTONS.map(r => `<button type="button" class="demo-role" onclick="demoLogin('${r[0]}')"><i aria-hidden="true">${r[1]}</i><span><strong>${r[2]}</strong><small>${r[3]}</small></span></button>`).join('')}</div>
      <div class="demo-panel__data">
        <button class="btn btn--outline btn--sm" type="button" onclick="loadDemoData()">${isDemo() ? 'Reload sample data' : 'Load sample data'}</button>
        ${isDemo() ? `<button class="btn btn--outline btn--sm" type="button" onclick="resetDemoData()">Remove sample data</button>` : ''}
      </div>`;
  }
  window.toggleDemoPanel = function (force) {
    const open = typeof force === 'boolean' ? force : panel.hidden;
    if (open) {
      renderDemoPanel();
      const top = Math.max(8, Math.round(demoBtn.getBoundingClientRect().bottom + 8));
      panel.style.top = top + 'px';
      panel.style.maxHeight = `calc(100vh - ${top + 12}px)`;
    }
    panel.hidden = !open;
    demoBtn.setAttribute('aria-expanded', String(open));
    if (open) { const first = panel.querySelector('.demo-role'); if (first) first.focus(); }
  };
  document.addEventListener('click', e => { if (!panel.hidden && !e.target.closest('#demoPanel') && e.target !== demoBtn) toggleDemoPanel(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { toggleDemoPanel(false); demoBtn.focus(); } });

  const loginForm = document.querySelector('#loginModal form');
  const loginDemo = document.createElement('div');
  loginDemo.className = 'login-demo';
  loginDemo.innerHTML = `<div class="login-demo__title">Demonstration accounts</div><div class="login-demo__list">${ROLE_BUTTONS.map(r => `<button type="button" onclick="demoLogin('${r[0]}')">${r[2].replace(' Sub-Evaluation Committee', ' SEC').replace('Approval & Monitoring Committee', 'AMC')}</button>`).join('')}</div>`;
  loginForm.after(loginDemo);

  const strip = document.getElementById('demoStripSlot') || document.createElement('div');   /* round 57: in the page from the start */
  strip.className = 'demo-strip';
  strip.setAttribute('role', 'note');
  if (!strip.parentElement) document.getElementById('main').prepend(strip);
  function updateDemoStrip() {
    strip.hidden = !isDemo();
    strip.innerHTML = `<div class="container"><span class="demo-strip__lead"><b>Demonstration data.</b> <span class="demo-strip__note">The applications and accounts on this portal are samples for showing how it works.${window.__cipsMemoryStorage ? ' This viewer does not allow saving, so changes last until the page is reloaded.' : ''}</span></span><button type="button" onclick="toggleDemoPanel(true)">Switch role</button><button type="button" onclick="resetDemoData()">Remove sample data</button><button type="button" data-cases="" onclick="navigateTo('cases')">All demo cases</button></div>`;
  }

  /* ================= Official dashboard insights ================= */
  const insights = document.createElement('div');
  insights.className = 'dash-insights';
  insights.id = 'dashInsights';
  document.getElementById('dashAttention').after(insights);
  const headActions = document.createElement('div');
  headActions.className = 'dash-head-actions';
  document.getElementById('dashRoleDesc').after(headActions);

  function monthsBack(n) {
    const out = [], d = new Date();
    d.setDate(1);
    for (let i = n - 1; i >= 0; i--) { const m = new Date(d.getFullYear(), d.getMonth() - i, 1); out.push(m); }
    return out;
  }
  const firstAt = (a, test) => { const h = a.history.find(test); return h ? new Date(h.at) : null; };
  const avg = arr => arr.length ? arr.reduce((s, x) => s + x, 0) / arr.length : null;
  function renderInsights() {
    const apps = roleScope(loadApps());
    const scoped = session.role && OFFICIAL_ROLES[session.role].group ? ` (${OFFICIAL_ROLES[session.role].group === 'incentives' ? 'Incentives' : 'Interventions'} pillar)` : '';
    const months = monthsBack(6);
    const counts = months.map(m => {
      const inMonth = apps.filter(a => { const d = new Date(a.submittedAt); return d.getFullYear() === m.getFullYear() && d.getMonth() === m.getMonth(); });
      return { label: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m.getMonth()], inc: inMonth.filter(a => a.group === 'incentives').length, int: inMonth.filter(a => a.group === 'interventions').length };
    });
    const maxM = Math.max(1, ...counts.map(c => c.inc + c.int));
    const durations = {
      dept: apps.map(a => { const f = firstAt(a, h => h.role === 'department' && /forwarded/i.test(h.action)); return f ? (f - new Date(a.submittedAt)) / DAY : null; }).filter(x => x != null),
      sec: apps.map(a => { const f = firstAt(a, h => h.role === 'department' && /forwarded/i.test(h.action)); const r = firstAt(a, h => /^sec_/.test(h.role || '') && /recommended/i.test(h.action)); return f && r ? (r - f) / DAY : null; }).filter(x => x != null),
      amc: apps.map(a => { const r = firstAt(a, h => /^sec_/.test(h.role || '') && /recommended/i.test(h.action)); const d = firstAt(a, h => h.role === 'amc' && /approved|rejected/i.test(h.action)); return r && d ? (d - r) / DAY : null; }).filter(x => x != null)
    };
    const st = [['PMA Scrutiny', durations.dept, '#1d3381'], ['PMA Recommendation', durations.sec, '#9a6700'], ['Department decision', durations.amc, '#5235b8']];
    const maxD = Math.max(1, ...st.map(s => avg(s[1]) || 0));
    const sanc = apps.filter(a => a.stage === 'sanctioned').length, rej = apps.filter(a => a.stage === 'rejected').length;
    const feed = apps.flatMap(a => a.history.map(h => ({ a, h }))).sort((x, y) => new Date(y.h.at) - new Date(x.h.at)).slice(0, 7);
    const icon = h => /approved/i.test(h.action) ? ['ok', 'OK'] : /rejected/i.test(h.action) ? ['no', 'NO'] : /deficiency|resubmission/i.test(h.action) ? ['no', '!'] : h.role === 'applicant' ? ['ap', 'APP'] : ['', window.v3Actor ? (/^(PMA|पीएमए)$/.test(window.v3Actor(h)) ? 'PMA' : 'DEP') : h.role === 'amc' ? 'AMC' : h.role === 'department' ? 'DEP' : 'SEC'];
    insights.innerHTML = `
      <div class="dash__card dash__card--activity">
        <h2 class="dash__queue-title">Recent activity</h2>
        <p>Latest actions${scoped || ' across the portal'}.</p>
        <div class="feed">${feed.length ? feed.map(({ a, h }) => { const ic = icon(h); return `<button type="button" onclick="openAppDetail('${esc(a.id)}')"><i class="${ic[0]}" aria-hidden="true">${ic[1]}</i><span><strong>${esc(h.action)}</strong><small>${esc(a.id)} · ${esc(window.v3Actor ? window.v3Actor(h) : roleLabel(h.role))} · ${timeAgo(h.at)}</small></span></button>`; }).join('') : '<p class="dash__empty">No activity yet.</p>'}</div>
      </div>`;
    headActions.innerHTML = `
      <button class="btn btn--accent btn--sm" type="button" onclick="exportCsv()">Export CSV</button>
      ${session.role === 'amc' ? `<button class="btn btn--ghost-light btn--sm" type="button" onclick="openAgenda()">Decision agenda</button>` : ''}`;
  }

  /* Table tools: search, filter by component, sort, export, turnaround chips */
  const tools = document.createElement('div');
  tools.className = 'tabletools';
  tools.innerHTML = `
    <label for="tblSearch" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Search applications</label>
    <input id="tblSearch" type="search" placeholder="Search by ID, entity or component" oninput="applyTableTools()">
    <label for="tblComp" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Filter by Sub-component</label>
    <select id="tblComp" onchange="applyTableTools()"><option value="">All Sub-components</option>${CODES.map(c => `<option value="${c}">${esc(COMPONENTS[c].title)}</option>`).join('')}</select>
    <label class="tabletools__mine" id="tblMineWrap" hidden><input type="checkbox" id="tblMine" checked onchange="applyTableTools()"> Only my pillar</label>
    <span class="tabletools__count" id="tblCount" aria-live="polite"></span>`;
  document.getElementById('dashPipeline').after(tools);
  const allTable = document.getElementById('dashAllTable');
  let sortCol = 3, sortDir = -1;
  allTable.querySelectorAll('thead th').forEach((th, i) => {
    if (i >= 6) return;
    th.classList.add('sortable');
    const label = th.textContent;
    th.innerHTML = `<button type="button">${label}</button>`;
    th.querySelector('button').onclick = () => { sortDir = sortCol === i ? -sortDir : 1; sortCol = i; applyTableTools(); };
  });
  const slaChip = app => {
    return '';
    if (app.code !== '1.2' || ['sanctioned', 'rejected'].includes(app.stage)) return '';
    const sla = COMPONENT_SLA['1.2'];
    const limit = app.deficiency ? sla.deficiencyDays : app.stage === 'sec_appraisal' ? sla.appraisalDays : app.stage === 'amc_review' ? sla.amcDays : null;
    if (!limit) return '';
    const left = limit - daysSince(lastActionAt(app));
    return left >= 0 ? `<br><span class="sla sla--ok">${left} day${left === 1 ? '' : 's'} left</span>` : `<br><span class="sla sla--late">Overdue by ${-left} day${left === -1 ? '' : 's'}</span>`;
  };
  function addChips(tbody) {
    const apps = loadApps();
    tbody.querySelectorAll('tr').forEach(tr => {
      const app = apps.find(a => a.id === (window.cipsIdOf || (x => String(x).trim()))(tr.cells[0].textContent));
      if (app && !tr.cells[1].querySelector('.sla')) tr.cells[1].insertAdjacentHTML('beforeend', slaChip(app));
    });
  }
  const sortValue = (tr, i) => {
    const t = tr.cells[i].textContent.trim();
    if (i === 3) { const d = Date.parse(t); return isNaN(d) ? 0 : d; }
    return t.toLowerCase();
  };
  window.applyTableTools = function () {
    const body = document.getElementById('dashAllBody');
    if (!body) return;
    addChips(body);
    addChips(document.getElementById('dashQueueBody'));
    const q = (document.getElementById('tblSearch').value || '').trim().toLowerCase();
    const comp = document.getElementById('tblComp').value;
    const grp = session && session.role && OFFICIAL_ROLES[session.role].group;
    document.getElementById('tblMineWrap').hidden = !grp;
    const mineOnly = grp && document.getElementById('tblMine').checked;
    const pillarOf = r => /KISM-1\.|CIPS-1\.|KISGMS\/(AIS|SGMZ|TLI|ECS)\//.test(r.cells[0].textContent) ? 'incentives' : 'interventions';
    const rows = [...body.querySelectorAll('tr')];
    rows.sort((a, b) => { const x = sortValue(a, sortCol), y = sortValue(b, sortCol); return (x > y ? 1 : x < y ? -1 : 0) * sortDir; }).forEach(r => body.appendChild(r));
    let shown = 0;
    rows.forEach(r => {
      const ok = (!q || r.textContent.toLowerCase().includes(q)) && (!comp || (window.cipsHasCode ? window.cipsHasCode(r.cells[0].textContent, comp) : r.cells[0].textContent.includes(`KISM-${comp}-`))) && (!mineOnly || pillarOf(r) === grp);
      r.hidden = !ok;
      if (ok) shown++;
    });
    allTable.querySelectorAll('thead th').forEach((th, i) => { if (th.classList.contains('sortable')) th.setAttribute('aria-sort', i === sortCol ? (sortDir > 0 ? 'ascending' : 'descending') : 'none'); });
    document.getElementById('tblCount').textContent = `${shown} of ${rows.length} shown`;
  };
  window.exportCsv = function () {
    const apps = loadApps();
    const visible = [...document.querySelectorAll('#dashAllBody tr')].filter(r => !r.hidden).map(r => (window.cipsIdOf || (x => x))(r.cells[0].textContent.trim()));   /* the table shows the reference number */
    const rows = apps.filter(a => visible.includes(a.id));
    const q = v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const header = ['Reference number', 'Sub-component', 'Entity', 'Applicant', 'Submitted', 'Stage', 'Currently with', 'Days since last action', 'Resubmissions used', 'Recommended / sanctioned assistance'];
    const lines = [header.map(q).join(',')].concat(rows.map(a => [
      window.cipsRefOf ? window.cipsRefOf(a.id) : a.id, (COMPONENTS[a.code] || {}).title || a.title, a.entityName, a.applicantName, new Date(a.submittedAt).toISOString().slice(0, 10),
      a.deficiency ? 'Deficiency: awaiting applicant' : STAGE_LABEL[a.stage], a.deficiency ? 'Applicant' : (currentHolderLabel(a) || '-'),
      daysSince(lastActionAt(a)), a.resubmitCount || 0, a.assist != null ? (window.v3Plain ? window.v3Plain(fmtAmt(a.assist, a.assistUnit), 'amounts') : fmtAmt(a.assist, a.assistUnit)) : ''
    ].map(q).join(',')));
    const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `khelo-india-applications-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    setTimeout(() => { URL.revokeObjectURL(link.href); link.remove(); }, 500);
    toast(`Exported ${rows.length} application${rows.length === 1 ? '' : 's'} as a CSV file.`);
  };

  /* AMC meeting agenda */
  const agenda = document.createElement('div');
  agenda.className = 'modal';
  agenda.id = 'agendaModal';
  agenda.onclick = e => { if (e.target === agenda) agenda.classList.remove('open'); };
  agenda.innerHTML = `<div class="modal__box modal__box--wide agenda" role="dialog" aria-modal="true" aria-labelledby="agendaTitle" id="agendaBody"></div>`;
  document.body.appendChild(agenda);
  window.openAgenda = function () {
    const items = loadApps().filter(a => a.stage === 'amc_review' && !a.deficiency).sort((a, b) => new Date(a.submittedAt) - new Date(b.submittedAt));
    const recAt = a => { const h = a.history.filter(x => /^sec_/.test(x.role || '') && /recommended/i.test(x.action)).pop(); return h ? fmtDate(h.at) : '-'; };
    document.getElementById('agendaBody').innerHTML = `
      <span class="eyebrow">Department of Sports: Decision desk</span>
      <h3 id="agendaTitle" style="margin-top:8px">Decision agenda: applications awaiting a decision</h3>
      <p class="app-detail__meta">Prepared ${fmtDate(new Date().toISOString())} · ${items.length} item${items.length === 1 ? '' : 's'}</p>
      ${items.length ? `<table><caption class="sr-only">Applications awaiting a decision</caption><thead><tr><th scope="col">#</th><th scope="col">Application</th><th scope="col">Entity</th><th scope="col">Recommended by</th><th scope="col">Recommended assistance</th></tr></thead><tbody>
        ${items.map((a, i) => `<tr><td>${i + 1}</td><td>${esc(a.id)}<br><span style="font-weight:600;color:var(--text)">${esc(a.title)}</span></td><td>${esc(a.entityName)}</td><td>PMA: Recommendation desk<br><span style="color:var(--muted)">${recAt(a)}</span></td><td>${a.assist != null ? fmtAmt(a.assist, a.assistUnit) : 'Set on the approved proposal'}</td></tr>`).join('')}
      </tbody></table>` : '<p class="dash__empty">No applications are waiting for the Department.</p>'}
      <div class="actions agenda__actions" style="justify-content:flex-start;flex-wrap:wrap">
        <button class="btn btn--solid" type="button" onclick="printAgenda()">Print agenda</button>
        <button class="btn btn--outline" type="button" onclick="document.getElementById('agendaModal').classList.remove('open')">Close</button>
      </div>`;
    agenda.classList.add('open');
  };
  window.printAgenda = function () {
    document.body.classList.add('print-agenda');
    const done = () => { document.body.classList.remove('print-agenda'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    window.print();
    setTimeout(done, 1000);
  };

  wrapAfter('renderDashboard', () => { if (session && session.role) { renderInsights(); applyTableTools(); } });
  wrapAfter('setDashStage', () => applyTableTools());

  /* ================= Applicant: summary tiles and filters ================= */
  const myBar = document.createElement('div');
  myBar.id = 'myappsSummary';
  document.getElementById('myappsList').before(myBar);
  let myFilter = 'all';
  window.setMyFilter = function (f) { myFilter = myFilter === f ? 'all' : f; renderMyApplications(); };
  const myBucket = a => a.deficiency ? 'action' : ['sanctioned', 'rejected'].includes(a.stage) ? 'decided' : 'review';
  /* "Action needed" also holds the approved applications with a step open for the applicant, as the bell does */
  const inBucket = (a, k) => myBucket(a) === k || (k === 'action' && !!window.v3Open && window.v3Open(a).length > 0);
  wrapAfter('renderMyApplications', () => {
    if (!session || session.role) { myBar.innerHTML = ''; return; }
    const mine = loadApps().filter(a => a.applicantEmail === session.email);
    const n = k => mine.filter(a => inBucket(a, k)).length;
    myBar.innerHTML = `
      <div class="myapps__bar"><button class="btn btn--accent btn--sm" type="button" onclick="navigateTo('apply')">Start a new application</button></div>
      ${mine.length ? `<div class="mytiles" role="group" aria-label="Filter your applications">
        <button type="button" class="mytile" aria-pressed="${myFilter === 'all'}" onclick="setMyFilter('all')"><b>${mine.length}</b><span>All applications</span></button>
        <button type="button" class="mytile warn" aria-pressed="${myFilter === 'action'}" onclick="setMyFilter('action')"><b>${n('action')}</b><span>Action needed</span></button>
        <button type="button" class="mytile" aria-pressed="${myFilter === 'review'}" onclick="setMyFilter('review')"><b>${n('review')}</b><span>Under review</span></button>
        <button type="button" class="mytile ok" aria-pressed="${myFilter === 'decided'}" onclick="setMyFilter('decided')"><b>${n('decided')}</b><span>Decided</span></button>
      </div>` : ''}`;
    if (myFilter !== 'all') {
      document.querySelectorAll('#myappsList .myapps__card').forEach(card => {
        const app = mine.find(a => a.id === (window.cipsIdOf || (x => String(x).trim()))(card.querySelector('.myapps__card-id').textContent));
        card.hidden = !app || !inBucket(app, myFilter);
      });
    }
  });

  // First visit on this browser: load the sample data so every screen has something to show.
  if (store.get('cipsNoSamples') !== '1') { const own = loadApps().filter(a => !a.demo); own.forEach(a => { if (a.applicantEmail === DEMO_APPLICANT_NEW.email) { a.applicantEmail = DEMO_APPLICANT.email; a.applicantName = DEMO_APPLICANT.name; } }); saveApps(own); store.set('cipsDemo', '0'); store.set('cipsNoSamples', '1'); }
  else if (isDemo() && store.get('cipsDemoVer') !== DEMO_VERSION) { ensureDemoAccounts(); saveApps(window.v3MergeSamples(buildDemoApps(), loadApps())); store.set('cipsDemoVer', DEMO_VERSION); }
  updateDemoStrip();
})();

