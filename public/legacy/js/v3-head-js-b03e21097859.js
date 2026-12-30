
/* Version 3, safety work of 30 November 2026. Runs first, before the portal's own scripts.
   Everything a person types is neutralised where it is read back from the browser's storage: the characters that can
   open an HTML tag or break out of an attribute are replaced by look-alike characters, so typed text is always shown
   as text. The pages also escape it where they print it.
   This is a browser-only demonstration: anyone with the browser's developer tools can change these scripts and the
   stored records. A production portal must enforce every rule on a server. */
(() => {
  const MAP = { '<': '‹', '>': '›', '"': '”', "'": '’', '`': '‘' };
  const text = s => String(s).replace(/[<>"'`]/g, c => MAP[c]);
  const IDS = /^(id|refNo|regId|code|zoneId)$/;
  const clean = (v, key) => {
    if (typeof v === 'string') {
      if (key === 'password') return v;
      const t = text(v);
      return IDS.test(key || '') ? t.replace(/[^A-Za-z0-9._\/ -]/g, '') : t;
    }
    if (Array.isArray(v)) return v.map(x => clean(x, key));
    if (v && typeof v === 'object') { const o = {}; Object.keys(v).forEach(k => { o[text(k)] = clean(v[k], k); }); return o; }
    return v;
  };
  window.v3Clean = clean;
  window.v3CleanText = text;
  /* records that hold text typed by applicants or officers */
  const KEYS = /^(cipsApplications|cipsV3Regs|cipsIncubators|cipsCalls|cipsCallsLog|cipsDraft|cipsRecent|cipsOfficials|cipsZones|cipsV2Signin)$/;
  /* also used by the portal's in-memory storage, where the browser has none */
  const last = new Map();
  const stored = (key, raw) => {
    if (raw == null || !KEYS.test(String(key))) return raw;
    const l = last.get(key); if (l && l.raw === raw) return l.out;      /* the screens ask for the same records many times over */
    let out; try { out = JSON.stringify(clean(JSON.parse(raw))); } catch (e) { out = text(raw); }
    last.set(key, { raw, out }); return out;
  };
  window.v3CleanStored = stored;
  try {
    const get = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key) { return stored(key, get.call(this, key)); };
  } catch (e) {}
})();

/* Version 3, safety work of 30 November 2026: scheme rules the workflow reads.
   Working reference for Anchor Investment Support (1.2): the revised Operational Guidelines of November 2026
   (OG/revised/AIS OG revised.pdf), as the owner decided. It is not claimed to be Gazette-notified. */
(() => {
  /* ---------- letters, agreements, conditions and claim papers that apply to one application ---------- */
  const CONDITIONAL = /\(if |third[- ]party|Tier-1|Post Disbursement|Lease or hire|Bill of Entry|technology, IPR/i;
  const optional = d => {
    const name = typeof d === 'string' ? d : d.name;
    if (!CONDITIONAL.test(name) || /where applicable/i.test(name)) return d;
    return typeof d === 'string' ? name + ' (where applicable)' : Object.assign({}, d, { name: name + ' (where applicable)' });
  };
  window.v3Spec = (sp, app) => {
    if (!sp) return sp;
    const code = typeof app === 'string' ? app : app && app.code;
    /* Turnover Linked Support: after approval the one letter in sequence is the Sanction Order (25.2). The return at
       scrutiny, a demand for recovery and a withdrawal are events, not steps every approved case must pass. */
    if (code === '1.3') return Object.assign({}, sp, { letters: (sp.letters || []).filter(l => !/^(Return for rectification|Demand for recovery|Withdrawal of approval)/i.test(l.kind)) });
    if (code === '1.2') {
      const v = (app && typeof app === 'object' && app.values) || {};
      const expansion = /expansion/i.test(v.nature || ''), tier1 = /^yes$/i.test(v.ecosys || '');
      /* the Approval Letter is the instrument (25.1); the baseline is communicated for an Expansion Project only
         (12.13); additional Eligible Products are approved on request (8.13), not for every case */
      const letters = (sp.letters || []).filter(l => !/additional Eligible Products/i.test(l.kind)).filter(l => expansion || !/Baseline/i.test(l.kind));
      /* the revised Guidelines ask no agreement with the Department; the Tier-1 contract applies only where that
         investment is counted. Papers about third-party assets, leases and technology are claim evidence. */
      const agreements = (sp.agreements || []).filter(a => tier1 && /Tier-1/i.test(a.name));
      const conditionsPrecedent = (sp.conditionsPrecedent || []).filter(c => expansion || !/Baseline/i.test(c.text));
      /* the sales of the Base Year are asked of an Expansion Project only; a Greenfield Project has none (8.10) */
      const fields = ((sp.claims || {}).fields || []).filter(f => expansion || f.id !== 'baseline_sales').map(f => (f.id === 'baseline_sales' ? Object.assign({}, f, { showIf: null }) : f));
      const claims = sp.claims && Object.assign({}, sp.claims, { documents: (sp.claims.documents || []).map(optional), fields });
      return Object.assign({}, sp, { letters, agreements, conditionsPrecedent, claims });
    }
    return sp;
  };

  const apps = () => (typeof loadApps === 'function' ? loadApps() : []);

  /* sample applications beside the ones people made themselves; a sample whose number is taken gets the next one */
  window.v3MergeSamples = (samples, current) => {
    const own = (current || []).filter(a => a && !a.demo), taken = new Set(own.map(a => a.id)), out = [];
    (samples || []).forEach(a => {
      if (taken.has(a.id)) {
        const stem = a.id.replace(/\d+$/, ''); let n = 1;
        const used = new Set([...own, ...samples].map(x => x.id).concat(out.map(x => x.id)));
        while (used.has(stem + String(n).padStart(4, '0'))) n++;
        a = Object.assign({}, a, { id: stem + String(n).padStart(4, '0') }); if (a.refNo) a.refNo = a.id;
      }
      out.push(a);
    });
    return out.concat(own);
  };

  /* ---------- the register of designated Sports Goods Manufacturing Zones ----------
     A zone is on the register once its SGMZ application (1.1) is approved and the designation Approval Letter issued.
     The Department records the zone's name when it issues that letter. An official's browser holds every application, so the
     register is read from them; an applicant's holds only their own, so the server gives it the register (zones.ts). */
  const given = () => { try { const l = JSON.parse(localStorage.getItem('cipsZones') || 'null'); return Array.isArray(l) ? l : null; } catch (e) { return null; } };
  const zones = () => given() || apps().filter(a => a.code === '1.1' && a.stage === 'sanctioned' && a.life && a.life.letters && a.life.letters[0] && !a.life.lapsed)
    .map(a => ({ id: a.id, name: a.zoneName || `${a.entityName} zone`, ref: window.cipsRefOf ? window.cipsRefOf(a.id) : a.id }));
  const investor = a => a.regId || String(a.applicantEmail || '').toLowerCase();
  /* Anchor Investors already approved in a zone, other than the one asking (8.2, 23.2: not more than 4) */
  const investorsIn = (zoneId, except) => { const g = given(); return g ? Array.from({ length: (g.find(z => z.id === zoneId) || {}).investors || 0 }) : approvedIn(zoneId, except); };
  const approvedIn = (zoneId, except) => [...new Set(apps().filter(a => a.code === '1.2' && a.zoneId === zoneId && a.stage === 'sanctioned' && !(a.life && a.life.lapsed)).map(investor).filter(k => k !== except))];
  window.v3Zones = { list: zones, investor, investorsIn, MAX: 4 };

  /* ---------- sample data: give the designated demo zone a name and the demo Anchor cases a zone ---------- */
  const placeDemo = () => {
    if (typeof loadApps !== 'function' || typeof saveApps !== 'function') return;
    const list = loadApps(); let changed = false;
    list.forEach(a => { if (a.demo && a.code === '1.1' && !a.zoneName) { a.zoneName = `${String(a.entityName || '').replace(/\s*\(Demo\)\s*$/, '')} SGMZ (Demo)`; changed = true; } });
    const z = list.filter(a => a.code === '1.1' && a.stage === 'sanctioned' && a.life && a.life.letters && a.life.letters[0]);
    if (z.length) list.forEach(a => { if (a.demo && a.code === '1.2' && !a.zoneId) { a.zoneId = z[0].id; a.zoneName = z[0].zoneName; changed = true; } });
    if (changed) saveApps(list);
  };
  /* approvals recorded in this browser before 30 November 2026 numbered their letters and conditions against the longer
     lists: the entries that no longer apply are taken out once, so the rest keep their places */
  const renumber = () => {
    if (typeof loadApps !== 'function' || typeof saveApps !== 'function') return;
    const list = loadApps(); let changed = false;
    list.forEach(a => {
      const L = a.life; if (!L || L.v3) return;
      L.v3 = 1; changed = true;
      if (a.code !== '1.2' && a.code !== '1.3') return;
      const expansion = /expansion/i.test((a.values || {}).nature || '');
      const gone = l => (a.code === '1.3' ? /^(Return for rectification|Demand for recovery|Withdrawal of approval)/i : expansion ? /additional Eligible Products/i : /additional Eligible Products|Baseline/i).test((l && l.kind) || '');
      if (L.letters) L.letters = L.letters.filter(l => l && !gone(l));
      /* Anchor: the baseline is the second condition; without an expansion the later ones move up by one */
      if (a.code === '1.2' && !expansion && L.cps) { const moved = {}; Object.keys(L.cps).forEach(k => { const i = +k; if (i !== 1) moved[i > 1 ? i - 1 : i] = L.cps[k]; }); L.cps = moved; }
      if (a.code === '1.2' && !/^yes$/i.test((a.values || {}).ecosys || '')) L.agreements = {};
    });
    if (changed) saveApps(list);
  };
  const hook = () => {
    try { renumber(); } catch (e) { console.error('v3 records', e); }
    const load = window.loadDemoData; if (typeof load !== 'function' || load.v3Placed) return;
    window.loadDemoData = function () {
      const own = apps().filter(a => !a.demo);
      const r = load.apply(this, arguments);
      try {
        if (own.length) { saveApps(window.v3MergeSamples(apps().filter(a => a.demo), own)); if (typeof renderDashboard === 'function' && (document.querySelector('.view.active') || {}).id === 'view-dashboard') renderDashboard(); }
        placeDemo();
      } catch (e) { console.error('v3 sample data', e); }
      return r;
    };
    window.loadDemoData.v3Placed = true;
    try { if (localStorage.getItem('cipsDemo') === '1') placeDemo(); } catch (e) {}
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook); else hook();
})();

