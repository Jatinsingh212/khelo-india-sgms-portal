
(() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const CODES = Object.keys(COMPONENTS).sort();
  const pillarOf = code => code.startsWith('1') ? 'incentives' : 'interventions';
  const pillarName = code => pillarOf(code) === 'incentives' ? 'Incentives' : 'Interventions';
  const DAY = 86400000;
  const fmt = (n, d = 2) => (isFinite(n) ? n : 0).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
  const r2 = n => Math.round(n * 100) / 100;
  const r3 = n => Math.round(n * 1000) / 1000;
  const fmtDateTime = iso => new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  /* ================= Toasts replace browser pop-ups ================= */
  let swallowSubmitAlert = false;
  window.toast = function (msg) {
    const box = document.getElementById('toasts');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = String(msg);
    const close = document.createElement('button');
    close.type = 'button';
    close.setAttribute('aria-label', 'Dismiss message');
    close.innerHTML = '&times;';
    close.onclick = () => el.remove();
    el.appendChild(close);
    box.appendChild(el);
    let timer = setTimeout(() => el.remove(), 3500);
    el.addEventListener('mouseenter', () => clearTimeout(timer));
    el.addEventListener('mouseleave', () => { timer = setTimeout(() => el.remove(), 2000); });
    el.addEventListener('focusin', () => clearTimeout(timer));
  };
  window.alert = function (msg) {
    msg = String(msg);
    if (swallowSubmitAlert && /^Application submitted/.test(msg)) return;
    toast(msg);
  };

  /* ================= Grounded scheme facts ================= */
  const WHO = {
    '1.2': ['Companies incorporated under the Companies Act, 2013', 'Limited liability partnerships registered under applicable law', 'UDYAM Registration MSMEs', 'Start-ups recognised by DPIIT'],
    '1.1': ['State Industrial Development Corporations / Authorities', 'Existing Industrial Park Developers', 'Private Industrial Estate Developers'],
    '1.3': ['Companies incorporated under the Companies Act, 2013', 'Limited liability partnerships registered under applicable law', 'MSMEs holding Udyam Registration', 'Start-ups recognised by DPIIT', 'Undertaking manufacturing of Eligible Products in India, subject to applicable law and the conditions of the Guidelines'],
    '1.4': ['State Government corporation, agency, authority or SPV'],
    '2.1': ['Sports goods manufacturers holding a valid Udyam Registration', 'Start-ups recognised by the Department for Promotion of Industry and Internal Trade'],
    '2.2': ['Premier institution', 'Research organisation', 'Training provider', 'Company or association', 'Consortium'],
    '2.3': ['Approved Incubator, on behalf of a recognised start-up'],
    '2.4': ['Exhibitors: sports goods manufacturers, MSMEs, cluster units and associations, start-ups, suppliers of materials, components, machinery and technology, and design, testing and research institutions (7.1(i))', 'International participants: foreign exhibitors and country pavilions, global brands and retail chains, international buyers and sourcing agencies, investors, and technology and machinery providers (7.1(ii))', 'Buyers, investors and visitors: domestic buyers, distributors, institutional procurers, sports bodies, investors and trade visitors (7.1(iii))', 'Speakers: industry leaders, representatives of global brands, technical and design experts, athletes, academic and research institutions, and policy makers (7.1(iv))', 'Design, Innovation and Institutional Partners: national institutions of design, fashion technology and packaging, and other institutions of repute, which may contribute to the Expo identity, design challenges and capacity building for Exhibitors (7.1(v))']
  };
  const SUPPORT = {
    '1.2': 'Investment-linked financial assistance on Eligible Capital Investment (with enhanced support for an approved Cutting-edge Product), released progressively against verified cumulative Eligible Production as per the Operational Guidelines.',
    '1.1': 'Capital grant towards the approved Eligible Project Cost of sports-specific common facilities in an approved SGMZ, released in instalments as set in the Sanction Order and Operational Guidelines.',
    '1.3': 'A performance-linked incentive on Incremental Turnover of approved Eligible Products over 5 consecutive Performance Years, subject to annual and cumulative ceilings set out in the Operational Guidelines.',
    '1.4': 'Cost-shared capital support between the Government of India and the State Government, released in instalments set in the Sanction Order.',
    '2.1': 'Partial reimbursement of Testing Charges and Certification Charges (net of taxes, duties and cess) paid for recognised International Sports Federation certification, for first-time certification and renewal as per the Operational Guidelines.',
    '2.2': 'Support for Centres of Excellence, ANRF research co-funding, viability gap funding for testing laboratories, and skill development at MSDE common norms.',
    '2.3': 'Grant support for start-ups through a recognised Incubator, released in milestone-linked instalments as per the Operational Guidelines.',
    '2.4': 'The Department organises the Global Sports Goods Expo and its outreach and meets the expenditure under the GFR; participation charges for space and services may be levied, with concessional or waived charges for MSMEs, start-ups and first-time exhibitors, particularly in Edition I (5.1, 11.3).'
  };
  const HEADLINE = {
    '1.2': 'Investment-linked capital support', '1.1': 'Support for common infrastructure in SGMZs', '1.3': 'Performance-linked turnover incentive',
    '1.4': 'Capital support for existing clusters', '2.1': 'Testing and certification reimbursement', '2.2': 'CoEs, research, labs and skilling support',
    '2.3': 'Grant support through recognised Incubators', '2.4': 'Global Sports Goods Expo, two editions in India'
  };
  const TURNAROUND_11 = [
    'Preliminary scrutiny: within 15 working days of a complete application',
    'Deficiency response: within 30 days of the Department\'s communication',
    'Appraisal by the AMC Sub-Evaluation Committee: within 30 working days',
    'AMC decision: within 15 working days of the Committee\'s recommendation',
    'Sanction Order: within 15 working days of AMC approval'
  ];
  const defaultValues = code => {
    const v = {};
    COMPONENTS[code].fields.forEach(f => { v[f.id] = f.options ? f.options[0] : f.text ? '' : NaN; });
    return v;
  };

  /* ================= Support estimators ================= */
  const num = id => { const el = document.getElementById(id); return el ? parseFloat(el.value) : NaN; };
  const val = id => { const el = document.getElementById(id); return el ? el.value : ''; };
  const inField = (id, label, value) => `<div class="field"><label for="${id}">${label}</label><input id="${id}" type="number" min="0" step="any" inputmode="decimal" value="${value}" oninput="runCalc()"></div>`;
  const inSelect = (id, label, opts, value) => `<div class="field"><label for="${id}">${label}</label><select id="${id}" onchange="runCalc()">${opts.map(o => `<option value="${o[0]}"${o[0] === value ? ' selected' : ''}>${o[1]}</option>`).join('')}</select></div>`;
  const outBox = (label, value, note, cls) => `<div><div class="out-label">${label}</div><div class="big ${cls || ''}">${value}</div>${note ? `<div class="out-label" style="font-weight:600;margin-top:2px">${note}</div>` : ''}</div>`;
  const disclaimer = 'Indicative only. The actual amount is fixed after appraisal.';

  const CALC = {
    '1.2': {
      html: () => `${inField('k_eci', 'Eligible capital investment (₹ Cr)', 150)}`,
      run() {
        const eci = Math.max(0, num('k_eci') || 0), rate = 20, ceil = 100;
        const max = Math.min(eci * rate / 100, ceil), obligation = 3 * eci;
        const rows = [25, 50, 75, 100].map(p => `<tr><td>${p}% of target</td><td class="num">₹${fmt(obligation * p / 100)} Cr</td><td class="num">₹${fmt(max * p / 100)} Cr</td></tr>`).join('');
        return `<div class="outs">${outBox('Maximum assistance', `₹${fmt(max)} <small>Cr</small>`, eci * rate / 100 > ceil ? `Ceiling of ₹${ceil} Cr applies` : `${rate}% of eligible investment`, 'big--green')}
          ${outBox('Production obligation', `₹${fmt(obligation)} <small>Cr</small>`, '3 times the eligible investment')}</div>
          ${eci < 100 ? `<p class="source"><span class="tag tag--warn">Check</span> Verify that the project meets the minimum investment threshold in the Operational Guidelines.</p>` : ''}
          <table class="mini-table"><caption>Release against cumulative production</caption><thead><tr><th>Production achieved</th><th class="num">Cumulative production</th><th class="num">Assistance released up to</th></tr></thead><tbody>${rows}</tbody></table>
          <p class="source">Indicative only. The actual amount is determined in accordance with the Operational Guidelines and fixed in the Approval Letter after appraisal.</p>`;
      }
    },
    '1.1': {
      html: () => inField('k_cost', 'Eligible project cost (₹ Cr)', 250),
      run() {
        const cost = Math.max(0, num('k_cost') || 0), central = cost * 0.6, other = cost - central;
        return `<div class="outs">${outBox('Assistance, up to', `₹${fmt(central)} <small>Cr</small>`, '60% of eligible project cost', 'big--green')}
          ${outBox('Applicant and other sources', `₹${fmt(other)} <small>Cr</small>`, 'at least 40% of eligible project cost')}</div>
          <p class="source"><strong>Source:</strong> Operational Guidelines, Chapter 2, paragraphs 2.2.32 to 2.2.35: assistance is capped at 60% of the approved eligible project cost, for sports-specific common infrastructure and facilities. Land, general park infrastructure and recurring costs are not eligible. ${disclaimer}</p>`;
      }
    },
    '1.3': {
      html: () => `
        <div class="pills" role="group" aria-label="Load an example from the Guidelines">
          <button type="button" class="pill2" onclick="tlsExample(1)">Example: Scenario 1 (greenfield)</button>
          <button type="button" class="pill2" onclick="tlsExample(2)">Scenario 2 (brownfield)</button>
          <button type="button" class="pill2" onclick="tlsExample(5)">Scenario 5 (growth target missed)</button>
        </div>
        ${inSelect('k_type', 'Project type', [['g', 'Greenfield (new unit)'], ['b', 'Brownfield (expansion)']], 'g')}
        ${inField('k_inv', 'Eligible investment, excl. land and admin buildings (₹ Cr)', 10)}
        <div id="k_baseWrap" hidden>${inField('k_base', 'Base turnover: average of the last 3 years (₹ Cr)', 90)}</div>
        <div><div class="out-label" style="margin-bottom:6px">Turnover of eligible products in each Performance Year (₹ Cr)</div>
          <div class="yr-inputs">${[4, 4.48, 5.0176, 5.6197, 6.2941].map((t, i) => `<div><label for="k_t${i + 1}">Year ${i + 1}</label><input id="k_t${i + 1}" type="number" min="0" step="any" inputmode="decimal" value="${t}" oninput="runCalc()"></div>`).join('')}</div>
        </div>`,
      run() {
        const type = val('k_type'), inv = Math.max(0, num('k_inv') || 0), base = Math.max(0, num('k_base') || 0);
        document.getElementById('k_baseWrap').hidden = type !== 'b';
        const T = [1, 2, 3, 4, 5].map(i => num('k_t' + i));
        const annualCap = r3(inv * 0.05), cumCap = r3(inv * 0.15), rates = [10, 9, 8, 7, 6];
        let paid = 0, prevMet = true, prevThreshold = 0;
        const rows = T.map((t, i) => {
          const threshold = i === 0 ? (type === 'g' ? 0.5 : r2(base * 1.12)) : r2(1.12 * (prevMet ? T[i - 1] : prevThreshold));
          const ok = isFinite(t) && t >= threshold - 0.005;
          const incr = type === 'g' ? t : t - (i === 0 ? base : T[i - 1]);
          const computed = ok ? r3(Math.max(0, incr) * rates[i] / 100) : 0;
          const adm = ok ? r3(Math.max(0, Math.min(computed, annualCap, r3(cumCap - paid)))) : 0;
          paid = r3(paid + adm);
          prevMet = ok; prevThreshold = threshold;
          const capNote = ok && adm < computed ? ` <span class="tag tag--warn">capped</span>` : '';
          return `<tr${ok ? '' : ' class="muted"'}><td>Year ${i + 1}</td><td class="num">${isFinite(t) ? fmt(t) : '-'}</td><td class="num">${fmt(threshold)}</td><td>${ok ? '<span class="tag tag--ok">Met</span>' : '<span class="tag tag--no">Not met</span>'}</td><td class="num">${rates[i]}%</td><td class="num">${ok ? fmt(computed, 3) : 'Nil'}</td><td class="num">${ok && adm > 0 ? fmt(adm, 3) : 'Nil'}${capNote}</td></tr>`;
        }).join('');
        return `<div class="outs">${outBox('Total over 5 years', `₹${fmt(paid, 3)} <small>Cr</small>`, `Cumulative cap ₹${fmt(cumCap, 3)} Cr (15%)`, 'big--green')}
          ${outBox('Annual cap', `₹${fmt(annualCap, 3)} <small>Cr</small>`, '5% of eligible investment')}</div>
          ${inv < 10 ? `<p class="source"><span class="tag tag--warn">Check</span> Verify that the project meets the minimum eligible investment in the Operational Guidelines.</p>` : ''}
          <div style="overflow-x:auto"><table class="mini-table"><caption>Year by year (₹ Cr)</caption><thead><tr><th>Year</th><th class="num">Turnover</th><th class="num">Needed</th><th>12% rule</th><th class="num">Rate</th><th class="num">Computed</th><th class="num">Admissible</th></tr></thead><tbody>${rows}</tbody></table></div>
          <p class="source"><strong>Source:</strong> Operational Guidelines, Chapter 4, including the Annexure 4-F scenarios. Turnover must grow at least 12% a year (greenfield first-year turnover at least ₹0.5 Cr; brownfield first year at least 12% above the 3-year average). After a missed year, the next year's requirement builds on the missed requirement. Greenfield incentive is on the full turnover; brownfield on the increase over the previous year. ${disclaimer}</p>`;
      }
    },
    '1.4': {
      html: () => inField('k_cost', 'Approved project cost (₹ Cr)', 100),
      run() {
        const cost = Math.max(0, num('k_cost') || 0), central = cost * 0.5;
        return `<div class="outs">${outBox('Government of India, up to', `₹${fmt(central)} <small>Cr</small>`, '50% of approved project cost', 'big--green')}
          ${outBox('State Government, at least', `₹${fmt(cost - central)} <small>Cr</small>`, '50% of approved project cost')}</div>
          <p class="source"><strong>Source:</strong> Operational Guidelines, Chapter 5, paragraphs 5.2.28 and 5.2.29: the Government of India pays up to 50% and the State Government at least 50% of the approved project cost. The AMC may set ceilings for a project or an intervention, and the instalments are set in the Sanction Order (5.6.1). ${disclaimer}</p>`;
      }
    },
    '2.1': {
      html: () => `${inSelect('k_cert', 'Certification', [['first', 'First-time'], ['renewal', 'Renewal']], 'first')}${inField('k_fee', 'Certification / testing charges paid (₹ lakh)', 10)}`,
      run() {
        const fee = Math.max(0, num('k_fee') || 0), rate = val('k_cert') === 'first' ? 70 : 50;
        return `<div class="outs">${outBox('Reimbursement', `₹${fmt(fee * rate / 100)} <small>lakh</small>`, `${rate}% of the charges paid`, 'big--green')}
          ${outBox('You bear', `₹${fmt(fee - fee * rate / 100)} <small>lakh</small>`, `${100 - rate}% of the charges paid`)}</div>
          <p class="source"><strong>Source:</strong> Operational Guidelines, Chapter 6, paragraph 6.2.8: up to 70% of the actual expenditure for first-time certification and up to 50% for renewal. Claim within 3 months of the certificate being issued (6.5.2). ${disclaimer}</p>`;
      }
    },
    '2.2': {
      html: () => `${inSelect('k_sup', 'Support sought', [['coe', 'Centre of Excellence'], ['anrf', 'ANRF research co-funding'], ['vgf', 'VGF for testing laboratory'], ['skill', 'Skill development']], 'coe')}${inField('k_cost', 'Project cost (₹ Cr)', 40)}`,
      run() {
        const cost = Math.max(0, num('k_cost') || 0), sup = val('k_sup');
        const max = { coe: Math.min(cost, 35), anrf: Math.min(cost / 2, 15), vgf: Math.min(cost / 2, 10), skill: null }[sup];
        const rule = { coe: 'As per Operational Guidelines', anrf: 'Co-funded with ANRF', vgf: 'Viability gap funding', skill: 'A share of the Eligible Project Cost, approved at MSDE Common Norms' }[sup];
        const plan = { coe: [25, 30, 30, 15], anrf: [30, 40, 30], vgf: [30, 40, 30], skill: [30, 40, 30] }[sup];
        const rows = plan.map((p, i) => `<tr><td>${['First', 'Second', 'Third', 'Fourth'][i]} instalment</td><td class="num">${p}%</td><td class="num">${max == null ? 'Of the amount the AMC approves' : '₹' + fmt(max * p / 100) + ' Cr'}</td></tr>`).join('');
        return `<div class="outs">${outBox(sup === 'skill' ? 'Assistance' : 'Maximum assistance', max == null ? 'As the AMC determines' : `₹${fmt(max)} <small>Cr</small>`, rule, 'big--green')}
          ${outBox(sup === 'anrf' ? 'Paid by ANRF' : 'Balance to be met by you', max == null ? 'The rest of the cost' : `₹${fmt(Math.max(0, cost - max))} <small>Cr</small>`, sup === 'anrf' ? 'Nothing from you towards the project cost' : sup === 'skill' ? 'Any expenditure beyond the approved share is borne by the institution (7.2.51)' : 'From your own or partner funds')}</div>
          <table class="mini-table"><caption>Release against milestones</caption><thead><tr><th>Instalment</th><th class="num">Share</th><th class="num">Amount</th></tr></thead><tbody>${rows}</tbody></table>
          <p class="source"><strong>Source:</strong> Operational Guidelines, Chapter 7: paragraphs 7.2.11, 7.2.25, 7.2.38 and 7.2.50 for the support, 7.6.5 to 7.6.9 for the instalments. Each instalment after the first needs at least 70% of the earlier releases used (7.6.1). ${disclaimer}</p>`;
      }
    },
    '2.3': {
      html: () => inField('k_ask', 'Grant requested (₹ lakh)', 20),
      run() {
        const ask = Math.max(0, num('k_ask') || 0), grant = Math.min(ask, 20);
        const rows = [['First', 40], ['Second', 40], ['Third', 20]].map(r => `<tr><td>${r[0]} instalment</td><td class="num">${r[1]}%</td><td class="num">₹${fmt(grant * r[1] / 100)} lakh</td></tr>`).join('');
        return `<div class="outs">${outBox('Grant, up to', `₹${fmt(grant)} <small>lakh</small>`, ask > 20 ? 'Capped at ₹20 lakh per start-up' : 'Non-equity, non-dilutive', 'big--green')}
          ${outBox('Project period', 'Up to 18 <small>months</small>', 'With at least two milestones')}</div>
          <table class="mini-table"><caption>Release by instalment</caption><thead><tr><th>Instalment</th><th class="num">Share</th><th class="num">Amount</th></tr></thead><tbody>${rows}</tbody></table>
          <p class="source">Released in milestone-linked instalments through a recognised Incubator as per the Operational Guidelines. ${disclaimer}</p>`;
      }
    }
  };
  window.tlsExample = function (n) {
    const set = (id, v) => { document.getElementById(id).value = v; };
    const ex = {
      1: { type: 'g', inv: 10, base: 90, t: [4, 4.48, 5.0176, 5.6197, 6.2941] },
      2: { type: 'b', inv: 50, base: 90, t: [105, 118, 133, 149, 167] },
      5: { type: 'b', inv: 50, base: 100, t: [114, 125, 142, 162, 184] }
    }[n];
    set('k_type', ex.type); set('k_inv', ex.inv); set('k_base', ex.base);
    ex.t.forEach((t, i) => set('k_t' + (i + 1), t));
    runCalc();
    if (n !== 1) toast(`Scenario ${n} uses illustrative figures for demonstration purposes.`);
  };
  let currentScheme = null;
  window.runCalc = function () {
    const out = document.getElementById('calcOut');
    if (out && CALC[currentScheme]) out.innerHTML = CALC[currentScheme].run();
  };

  /* ================= Quick eligibility check on the scheme page ================= */
  const quickValues = code => {
    const v = {};
    COMPONENTS[code].fields.forEach(f => {
      const el = document.getElementById('q_' + f.id);
      v[f.id] = f.options ? (el ? el.value : f.options[0]) : f.text ? (el ? el.value : '') : (el ? parseFloat(el.value) : NaN);
    });
    return v;
  };
  window.runQuickCheck = function () {
    const code = currentScheme, c = COMPONENTS[code];
    const v = quickValues(code);
    const filled = c.fields.filter(f => !f.options).every(f => f.text ? String(v[f.id]).trim() : isFinite(v[f.id]));
    const box = document.getElementById('qResult');
    const btn = document.getElementById('qApply');
    if (!filled) {
      box.style.display = 'none';
      btn.disabled = true;
    } else {
      const r = c.check(v);
      box.style.display = 'block';
      box.className = 'rule-validator rule-validator--' + r.status;
      box.innerHTML = `<div class="rule-validator__title">${esc(r.title)}</div><div class="rule-validator__desc">${esc(r.desc)}</div>`;
      btn.disabled = r.status !== 'pass';
    }
    renderReadiness();
  };
  window.applyWithAnswers = function () {
    const code = currentScheme, c = COMPONENTS[code];
    const values = {};
    c.fields.forEach(f => { values[f.id] = document.getElementById('q_' + f.id).value; });
    startApplication(code);
    c.fields.forEach(f => { const el = document.getElementById('f_' + f.id); if (el) el.value = values[f.id]; });
    validateRuleLogic();
    toast('Your answers have been carried into the application. Add your registered entity name to continue.');
  };

  /* ================= Document readiness checklist ================= */
  const readyKey = code => 'cipsReady:' + code;
  const readyList = code => { try { return JSON.parse(store.get(readyKey(code)) || '[]'); } catch (e) { return []; } };
  window.toggleReady = function (name, input) {
    const list = readyList(currentScheme);
    const i = list.indexOf(name);
    if (i >= 0) list.splice(i, 1); else list.push(name);
    store.set(readyKey(currentScheme), JSON.stringify(list));
    if (input) input.closest('.doc-check').classList.toggle('on', input.checked);
    updateReadySummary();
  };
  function updateReadySummary() {
    const box = document.getElementById('docReady');
    if (!box) return;
    const total = box.querySelectorAll('.doc-check input').length;
    const done = box.querySelectorAll('.doc-check input:checked').length;
    const pct = total ? Math.round(done / total * 100) : 0;
    const ring = box.querySelector('.ring');
    ring.style.setProperty('--p', pct);
    ring.setAttribute('aria-label', `${done} of ${total} documents ready`);
    ring.querySelector('span').textContent = pct + '%';
    box.querySelector('.ready strong').textContent = `${done} of ${total} documents ready`;
  }
  let renderedReadyFor = '';
  function renderReadiness() {
    const box = document.getElementById('docReady');
    if (!box) return;
    const c = COMPONENTS[currentScheme];
    const v = Object.assign(defaultValues(currentScheme), quickValues(currentScheme));
    const docs = c.docs(v), have = readyList(currentScheme);
    const sig = currentScheme + '|' + docs.join('|');
    if (sig === renderedReadyFor && box.childElementCount) return;
    renderedReadyFor = sig;
    const done = docs.filter(d => have.includes(d)).length;
    const pct = docs.length ? Math.round(done / docs.length * 100) : 0;
    let lastRank = 0;
    box.innerHTML = `
      <div class="ready"><div class="ring" style="--p:${pct}" role="img" aria-label="${done} of ${docs.length} documents ready"><span>${pct}%</span></div>
        <div><strong style="color:var(--ink)">${done} of ${docs.length} documents ready</strong><div class="out-label" style="font-weight:600">Tick what you already have. Saved on this device only.</div></div></div>
      ${docs.map(d => {
        const rank = docRank(d);
        const head = rank !== lastRank ? `<div class="doc-group-head" data-rank="${rank}">${docRankGroup(rank)}</div>` : '';
        lastRank = rank;
        return `${head}<label class="doc-check${have.includes(d) ? ' on' : ''}" data-rank="${rank}"><input type="checkbox" ${have.includes(d) ? 'checked' : ''} onchange="toggleReady(${esc(JSON.stringify(d))}, this)"> ${docRankBadge(rank)} <span class="doc-name">${esc(d)}</span></label>`;
      }).join('')}`;
  }

  /* ================= Scheme detail page ================= */
  const SECTIONS = [['eligibility', 'Who can apply'], ['check', 'Check eligibility'], ['estimate', 'Estimate support'], ['documents', 'Documents'], ['guidelines', 'Guidelines']];
  let tocObserver = null;
  window.openScheme = function (code) {
    if (!COMPONENTS[code]) { goToSchemes(); return; }
    currentScheme = code;
    const c = COMPONENTS[code];
    const docsCount = c.docs(defaultValues(code)).length;
    document.getElementById('schemeCrumb').textContent = `${code} ${c.title}`;
    document.getElementById('schemeEyebrow').textContent = `${pillarName(code)} · Sub-component ${code}`;
    document.getElementById('schemeTitle').textContent = c.title;
    document.getElementById('schemeOverview').textContent = c.overview;
    document.getElementById('schemeFacts').innerHTML = [
      `Support <b>${esc(HEADLINE[code])}</b>`,
      `<b>${docsCount}</b> documents`
    ].filter(Boolean).map(f => `<span class="fact">${f}</span>`).join('');
    document.getElementById('schemeActions').innerHTML = `
      ${code === '2.4' && window.CIPS_REV && CIPS_REV['2.4'] ? '' : `<button class="btn btn--accent scheme-card__apply" onclick="startApplication('${code}')">Apply now</button>`}
      <button type="button" class="btn btn--ghost-light" id="listenBtn" onclick="toggleListen()" aria-pressed="false">Listen</button>
      <button type="button" class="btn btn--ghost-light" onclick="window.print()">Print</button>`;
    document.getElementById('schemeToc').innerHTML = `<div class="scheme-toc__title">On this page</div>` + SECTIONS

      .map((s, i) => `<a href="#sec-${s[0]}" data-sec="${s[0]}" onclick="event.preventDefault(); document.getElementById('sec-${s[0]}').scrollIntoView({block:'start'}); document.getElementById('sec-${s[0]}').focus({preventScroll:true})"><i>${i + 1}</i>${s[1]}</a>`).join('');

    const fieldsHtml = c.fields.map(f => {
      const id = 'q_' + f.id;
      const input = f.options
        ? `<select id="${id}" onchange="runQuickCheck()">${f.options.map(o => `<option>${esc(o)}</option>`).join('')}</select>`
        : f.text ? `<input type="text" id="${id}" maxlength="200" autocomplete="off" placeholder="${esc(f.placeholder || '')}" oninput="runQuickCheck()">`
        : `<input type="number" min="0" step="any" inputmode="decimal" id="${id}" oninput="runQuickCheck()">`;
      return `<div class="field"><label for="${id}">${esc(f.label)}</label>${input}</div>`;
    }).join('');
    const rev = window.CIPS_REV && window.CIPS_REV[code];
    const g = c.guideline;
    const href = encodeURI(rev && rev.pdf ? rev.pdf : 'OG/' + g.file);
    const gType = rev ? 'PDF' : g.type;

    document.getElementById('schemeMain').innerHTML = `
      <section class="scard" id="sec-eligibility" tabindex="-1" aria-labelledby="h-elig">
        <h2 id="h-elig"><i>1</i>Who can apply</h2>
        ${(window.CIPS_GUIDE && CIPS_GUIDE.codes[code] && CIPS_GUIDE.codes[code].who) ? `<ul class="checks v2-who-list">${CIPS_GUIDE.codes[code].who.map(w => `<li>${esc(w)}</li>`).join('')}</ul><p class="source">As stated in the Operational Guidelines, Chapter ${CIPS_GUIDE.codes[code].chapter}.</p>` : `<p class="lead">${esc(SUPPORT[code])}</p>`}
        <div class="subhead">Eligibility criteria</div>
        <ul class="checks">${c.eligibility.map(e => `<li>${esc(e)}</li>`).join('')}</ul>
      </section>
      <section class="scard" id="sec-check" tabindex="-1" aria-labelledby="h-check">
        <h2 id="h-check"><i>2</i>Check your eligibility</h2>
        <p class="lead">Answer these questions to see, instantly, whether you meet the rules in the Operational Guidelines. Nothing is submitted.</p>
        <div class="fields" id="quickCheck" style="margin-top:18px">${fieldsHtml}</div>
        <div id="qResult" class="rule-validator" role="status" aria-live="polite"></div>
        <div class="qcheck-actions"><button class="btn btn--solid scheme-card__apply" id="qApply" onclick="applyWithAnswers()" disabled>Continue to apply with these answers &rarr;</button></div>
      </section>
      <section class="scard" id="sec-estimate" tabindex="-1" aria-labelledby="h-est">
        <h2 id="h-est"><i>3</i>Estimate your support</h2>
        ${CALC[code]
          ? `<p class="lead">Change the numbers to see how the rates, ceilings and release rules in the Guidelines apply to you.</p>
             <div class="calc${code === '1.3' ? ' calc--stack' : ''}"><div class="calc__inputs">${CALC[code].html()}</div><div class="calc__out" id="calcOut" aria-live="polite"></div></div>`
          : `<p class="lead">${esc(SUPPORT[code])}</p><p class="source">Support under this Sub-component is decided through a Call for Proposal and evaluation, so there is no fixed amount to estimate.</p>`}
      </section>
      <section class="scard" id="sec-documents" tabindex="-1" aria-labelledby="h-docs">
        <h2 id="h-docs"><i>4</i>Documents you will need</h2>
        <p class="lead">When you apply, choose them all at once (PDF, JPG or PNG, up to 10 MB each).</p>
        <div id="docReady"></div>
      </section>
      <section class="scard" id="sec-guidelines" tabindex="-1" aria-labelledby="h-og">
        <h2 id="h-og"><i>5</i>Operational Guidelines</h2>
        <div class="doc-card" style="display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap">
          <div style="display:flex;align-items:center;gap:14px">
            <span class="guidelines__row-icon" style="background:var(--navy-700);color:#fff;font-weight:700;padding:8px 12px;border-radius:6px">${gType}</span>
            <span class="doc-card__name" style="font-size:15px;font-weight:700">${esc(c.title)} - Operational Guidelines<small style="display:block;color:var(--muted);font-size:12.5px;font-weight:400;margin-top:2px">Official reference: MYAS-KISGMS-2026.</small></span>
          </div>
          <div style="display:flex;gap:10px;align-items:center">
            <button type="button" class="btn btn--solid btn--sm" onclick="openOgReader('${code}')">Read Guidelines Online</button>
            <a class="btn btn--outline btn--sm ext" href="${href}" target="_blank" rel="noopener" aria-label="View ${gType}: ${esc(c.title)} - Operational Guidelines (opens in a new window)">View ${gType}</a>
          </div>
        </div>
      </section>`;

    if (CALC[code]) runCalc();
    runQuickCheck();
    stopListen();
    navigateTo('scheme');
    document.title = `${c.title} | Khelo India Sports Goods Manufacturing Scheme | Department of Sports`;
    try { history.replaceState(null, '', '#/scheme/' + code); } catch (e) {}
    watchToc();
  };
  function watchToc() {
    if (tocObserver) tocObserver.disconnect();
    if (!('IntersectionObserver' in window)) return;
    tocObserver = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const id = e.target.id.replace('sec-', '');
        document.querySelectorAll('#schemeToc a').forEach(a => a.classList.toggle('active', a.dataset.sec === id));
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    document.querySelectorAll('#schemeMain .scard').forEach(s => tocObserver.observe(s));
  }

  /* Read aloud */
  let speaking = false;
  function stopListen() {
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    speaking = false;
    const b = document.getElementById('listenBtn');
    if (b) { b.textContent = 'Listen'; b.setAttribute('aria-pressed', 'false'); }
  }
  window.toggleListen = function () {
    if (!('speechSynthesis' in window)) { toast('Read aloud is not available in this browser.'); return; }
    if (speaking) { stopListen(); return; }
    const c = COMPONENTS[currentScheme];
    const text = `${c.title}. ${c.overview} Support: ${SUPPORT[currentScheme]} Eligibility: ${c.eligibility.join('. ')}. Applications are appraised by the ${COMMITTEE_LABEL[currentScheme]} and decided by the AMC.`;
    const u = new SpeechSynthesisUtterance(text.replace(/₹/g, 'rupees ').replace(/\bCr\b/g, 'crore'));
    u.lang = 'en-IN';
    u.onend = stopListen;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
    speaking = true;
    const b = document.getElementById('listenBtn');
    b.textContent = 'Stop'; b.setAttribute('aria-pressed', 'true');
  };

  store.del('cipsCompare');

  /* ================= Command palette (Ctrl+K) ================= */
  let palItems = [], palIndex = 0;
  const go = view => () => navigateTo(view);
  const PAGES = [
    ['Home', () => goHome()], ['About the scheme', go('about')], ['Apply to the scheme', go('apply')], 
    ['Operational Guidelines', go('guidelines')], ['FAQs', go('faqs')],
    ['Help', go('help')], ['Contact Us', go('contact')], ['Feedback', go('feedback')],
    ['Lodge a grievance', () => openGrievanceModal()], ['Accessibility Statement', go('accessibility')],
    ['Website Policies', go('policies')], ['Sitemap', go('sitemap')]
  ];
  function paletteData(q) {
    q = (window.cipsIdOf || (x => String(x).trim()))(q.trim()).toLowerCase();
    const items = [];
    const m = q.match(/^(?:kism|cips)-\d\.\d-\d{1,4}$/i);
    if (m && session && !session.role) { const id = q.toUpperCase(); items.push({ group: 'My Applications', label: `Open ${id}`, sub: 'View stage and updates in My Applications', icon: 'ID', run: () => navigateTo('myapps') }); }
    CODES.forEach(c => {
      const comp = COMPONENTS[c];
      /* no number, and the short text of the Sub-components page (the owner, 22 December 2026) */
      const about = ((window.KV3_TEXT || {})[c] || {}).about || [comp.overview, comp.overview];
      const hay = [c, comp.title, comp.overview, about.join(' '), SUPPORT[c], WHO[c].join(' ')].join(' ').toLowerCase();
      if (!q || q.split(/\s+/).every(w => hay.includes(w))) items.push({ group: 'Sub-components', label: comp.title, sub: about[document.documentElement.lang === 'hi' ? 1 : 0], icon: '→', run: () => openScheme(c) });
    });
    const pages = PAGES.slice();
    if (!session) pages.push(['Choose a demonstration role', () => openLoginModal()]);
    else if (session.role) pages.push(['Dashboard', go('dashboard')]);
    else pages.push(['My Applications', go('myapps')]);
    const hi = document.documentElement.lang === 'hi';
    pages.push([hi ? 'Switch to English' : 'हिन्दी में देखें (Switch to Hindi)', () => setLang(hi ? 'en' : 'hi')]);
    pages.forEach(p => { if (!q || p[0].toLowerCase().includes(q)) items.push({ group: 'Pages and settings', label: p[0], icon: '→', run: p[1] }); });
    if (session && session.role && q.length > 1) {
      loadApps().filter(a => (a.id + ' ' + a.entityName + ' ' + a.title).toLowerCase().includes(q)).slice(0, 6)
        .forEach(a => items.push({ group: 'Applications', label: `${a.id} · ${a.entityName}`, sub: a.title, icon: 'APP', run: () => openAppDetail(a.id) }));
    }
    return items;
  }
  function renderPalette() {
    const list = document.getElementById('paletteList');
    palItems = paletteData(document.getElementById('paletteInput').value);
    palIndex = Math.min(palIndex, Math.max(0, palItems.length - 1));
    if (!palItems.length) { list.innerHTML = `<div class="palette__empty">No results. Try a scheme name, a page, or an application reference such as KISM-1.3-0001.</div>`; return; }
    let html = '', group = '';
    palItems.forEach((it, i) => {
      if (it.group !== group) { group = it.group; html += `<div class="palette__group" role="presentation">${esc(group)}</div>`; }
      html += `<div class="palette__item" role="option" id="pal-${i}" aria-selected="${i === palIndex}" onclick="runPalette(${i})" onmousemove="palHover(${i})"><span class="palette__icon" aria-hidden="true">${esc(it.icon)}</span><span>${esc(it.label)}${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</span></div>`;
    });
    list.innerHTML = html;
    document.getElementById('paletteInput').setAttribute('aria-activedescendant', 'pal-' + palIndex);
  }
  window.palHover = function (i) {
    if (i === palIndex) return;
    palIndex = i;
    document.querySelectorAll('.palette__item').forEach((el, j) => el.setAttribute('aria-selected', String(j === i)));
    document.getElementById('paletteInput').setAttribute('aria-activedescendant', 'pal-' + i);
  };
  window.runPalette = function (i) {
    const it = palItems[i];
    if (!it) return;
    closePalette();
    it.run();
  };
  window.openPalette = function () {
    const m = document.getElementById('paletteModal');
    m.classList.add('open');
    const input = document.getElementById('paletteInput');
    input.value = '';
    palIndex = 0;
    renderPalette();
    input.focus();
  };
  window.closePalette = function () { document.getElementById('paletteModal').classList.remove('open'); };
  document.getElementById('paletteInput').addEventListener('input', () => { palIndex = 0; renderPalette(); });
  document.getElementById('paletteInput').addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      palIndex = (palIndex + (e.key === 'ArrowDown' ? 1 : -1) + palItems.length) % Math.max(1, palItems.length);
      renderPalette();
      const el = document.getElementById('pal-' + palIndex);
      if (el) el.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') { e.preventDefault(); runPalette(palIndex); }
    else if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
  });
  document.addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); }
  });

  /* ================= Notifications bell ================= */
  window.toggleBell = function (force) {
    const panel = document.getElementById('bellPanel');
    const open = typeof force === 'boolean' ? force : panel.hidden;
    panel.hidden = !open;
    document.getElementById('bellBtn').setAttribute('aria-expanded', String(open));
  };
  document.addEventListener('click', e => { if (!e.target.closest('#bellWrap')) { const p = document.getElementById('bellPanel'); if (p && !p.hidden) toggleBell(false); } });
  function updateBell() {
    const wrap = document.getElementById('bellWrap');
    if (!session) { wrap.hidden = true; return; }
    wrap.hidden = false;
    const apps = loadApps();
    let items = [], count = 0;
    /* the steps an approval leaves open for the person signed in are counted too, as in the lists (v3Open, v3Step and v3Stand are in the version 3 script) */
    const steps = a => (window.v3Open ? window.v3Open(a) : []), say = t => esc(window.v3Step ? window.v3Step(t) : t);
    const line = (a, mark, text) => `<button type="button" class="bell__item" onclick="toggleBell(false); openAppDetail('${a.id}')">${mark} · ${esc(a.id)}<small>${text}</small></button>`;
    if (session.role) {
      const queue = apps.filter(a => !['sanctioned', 'rejected'].includes(a.stage) && !a.deficiency && routeToRole(a) === session.role)
        .sort((a, b) => new Date(a.submittedAt) - new Date(b.submittedAt));
      const open = apps.flatMap(a => steps(a).map(t => [a, t]));
      const regs = session.role === 'pma' && window.v3Regs ? window.v3Regs.load().filter(r => r.status === 'pending') : [];
      count = queue.length + open.length + regs.length;
      items = regs.slice(0, 6).map(r => `<button type="button" class="bell__item" onclick="toggleBell(false); v3ToRegs()"><b>${say('Registration to verify')}</b> · ${esc(r.id)}<small>${esc(r.entity || '')}</small></button>`).concat(queue.slice(0, 6).map(a => {
        const at = a.history.length ? a.history[a.history.length - 1].at : a.submittedAt;
        const d = Math.max(0, Math.floor((Date.now() - new Date(at)) / DAY));
        return `<button type="button" class="bell__item" onclick="toggleBell(false); openAppDetail('${a.id}')"><b>Waiting ${d} day${d === 1 ? '' : 's'}</b> · ${esc(a.id)}<small>${esc(a.entityName)}, ${esc(a.title)}</small></button>`;
      }), open.slice(0, 6).map(([a, t]) => line(a, `<b>${say(t)}</b>`, `${esc(a.entityName)}, ${esc(a.title)}`)));
    } else {
      const mine = apps.filter(a => a.applicantEmail === session.email);
      const needs = mine.filter(a => a.deficiency || steps(a).length).sort((a, b) => !!b.deficiency - !!a.deficiency);
      const done = mine.filter(a => a.stage === 'sanctioned' && !needs.includes(a));
      const about = (a, t) => `<span>${esc(a.title)}</span>: <span>${t}</span>`;
      count = needs.length;
      items = needs.map(a => line(a, '<b>Action needed</b>', about(a, a.deficiency ? say('respond to the deficiency') : steps(a).map(say).join('; '))))
        .concat(done.map(a => line(a, '<b class="ok">Approved</b>', about(a, say((window.v3Stand && window.v3Stand(a)) || `${a.code === '1.2' ? 'Approval Letter' : 'Sanction Order'} to be uploaded`)))));
    }
    const badge = document.getElementById('bellBadge');
    badge.hidden = !count;
    badge.textContent = count;
    document.getElementById('bellBtn').setAttribute('aria-label', `Notifications, ${count} need attention`);
    document.getElementById('bellPanel').innerHTML = `<div class="bell__head">${session.role ? 'Waiting for your action' : 'Your applications'}</div>` + (items.length ? items.join('') : `<div class="bell__empty">You're all caught up.</div>`);
  }
  const wrapAfter = (name, after) => { const orig = window[name]; window[name] = function () { const r = orig.apply(this, arguments); after.apply(this, arguments); return r; }; };
  ['startSession', 'logout', 'renderDashboard', 'renderMyApplications', 'closeAppDetail'].forEach(n => wrapAfter(n, updateBell));
  window.cipsBell = updateBell;

  /* ================= Acknowledgement receipt ================= */
  const _submitFinalForm = submitFinalForm;
  window.submitFinalForm = function () {
    const before = loadApps().length;
    swallowSubmitAlert = true;
    try { _submitFinalForm(); } finally { swallowSubmitAlert = false; }
    const apps = loadApps();
    if (apps.length > before) {
      store.del('cipsDraft');
      updateBell();
      showReceipt(apps[apps.length - 1]);
    }
  };
  function showReceipt(app) {
    const done = app.docs.filter(d => d.uploaded).length;
    document.getElementById('receiptBody').innerHTML = `
      <div class="receipt__top">
        <div class="receipt__icon" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg></div>
        <div><h3 id="receiptTitle">Application submitted</h3><p style="font-size:14px">Acknowledgement · Department of Sports, Government of India</p></div>
      </div>
      <div class="receipt__id"><span class="out-label">Application Reference Number</span><code>${esc(app.id)}</code><button class="btn btn--outline btn--xs" onclick="copyAppId('${esc(app.id)}')">Copy Reference</button></div>
      <dl>
        <dt>Sub-component</dt><dd>${esc(app.title)}</dd>
        <dt>Registered entity</dt><dd>${esc(app.entityName)}</dd>
        <dt>Applicant</dt><dd>${esc(app.applicantName)} (${esc(app.applicantEmail)})</dd>
        <dt>Submitted on</dt><dd>${fmtDateTime(app.submittedAt)}</dd>
        <dt>Eligibility check</dt><dd>${esc(app.eligibility ? app.eligibility.title : '-')}</dd>
        <dt>Documents uploaded</dt><dd>${done} of ${app.docs.length}${app.otherDocs && app.otherDocs.length ? ` · ${app.otherDocs.length} other supporting documents attached` : ''}</dd>
      </dl>
      <div class="receipt__next"><strong>What happens next:</strong> your application is now under review. You can follow it under My Applications; keep this ID to track it.</div>
      <div class="receipt__actions">
        <button class="btn btn--solid" onclick="printReceipt()">Print acknowledgement</button>
        <button class="btn btn--outline" onclick="closeReceipt(); navigateTo('myapps')">Open My Applications</button>
        <button class="btn btn--outline" onclick="closeReceipt()">Close</button>
      </div>`;
    document.getElementById('receiptModal').classList.add('open');
  }
  window.closeReceipt = function () { document.getElementById('receiptModal').classList.remove('open'); };
  window.printReceipt = function () {
    document.body.classList.add('print-receipt');
    const done = () => { document.body.classList.remove('print-receipt'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    window.print();
    setTimeout(done, 1000);
  };
  window.copyAppId = function (id) {
    const ok = () => toast(`Copied ${id}`);
    if (navigator.clipboard) navigator.clipboard.writeText(id).then(ok, () => toast(id));
    else toast(id);
  };

  /* ================= Save and resume an application ================= */
  let draftTimer = null;
  function saveDraft() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => {
      if (!document.getElementById('view-apply').classList.contains('active')) return;
      const c = COMPONENTS[currentSelectedComp];
      const values = {};
      c.fields.forEach(f => { const el = document.getElementById('f_' + f.id); if (el) values[f.id] = el.value; });
      const entity = document.getElementById('entityName').value.trim();
      const touched = entity || c.fields.some(f => f.options ? values[f.id] !== f.options[0] : values[f.id] !== '');
      if (!touched) return;
      store.set('cipsDraft', JSON.stringify({ comp: currentSelectedComp, entity, values, at: new Date().toISOString() }));
    }, 400);
  }
  ['input', 'change'].forEach(ev => document.getElementById('view-apply').addEventListener(ev, e => { if (e.target.closest('#compFields') || e.target.id === 'entityName') saveDraft(); }));
  function showDraftBanner() {
    const banner = document.getElementById('draftBanner');
    let d = null;
    try { d = JSON.parse(store.get('cipsDraft') || 'null'); } catch (e) {}
    if (!d || !COMPONENTS[d.comp] || document.getElementById('entityName').value.trim()) { banner.hidden = true; return; }
    banner.hidden = false;
    banner.innerHTML = `<span><strong>Continue where you left off?</strong> Your application for ${esc(COMPONENTS[d.comp].title)}${d.entity ? ' (' + esc(d.entity) + ')' : ''} was saved on this device on ${fmtDateTime(d.at)}. Documents are not saved and must be added again.</span>
      <button class="btn btn--solid btn--sm" onclick="resumeDraft()">Continue</button><button class="btn btn--outline btn--sm" onclick="discardDraft()">Discard</button>`;
  }
  window.resumeDraft = function () {
    let d = null;
    try { d = JSON.parse(store.get('cipsDraft') || 'null'); } catch (e) {}
    if (!d) return;
    setFormComp(d.comp);
    document.getElementById('entityName').value = d.entity || '';
    Object.entries(d.values || {}).forEach(([k, v]) => { const el = document.getElementById('f_' + k); if (el) el.value = v; });
    validateRuleLogic();
    goToStep(2);
    document.getElementById('draftBanner').hidden = true;
  };
  window.discardDraft = function () { store.del('cipsDraft'); document.getElementById('draftBanner').hidden = true; toast('Saved application discarded.'); };

  /* ================= Dashboard: applications by component ================= */
  const STAGE_COLORS = [
    ['department_scrutiny', 'PMA Scrutiny', '#1d3381'], ['sec_appraisal', 'PMA Appraisal', '#9a6700'],
    ['amc_review', 'Department decision', '#5235b8'], ['deficiency', 'Awaiting applicant', '#b42318'], ['closed', 'Sanctioned or not approved', '#127044']
  ];
  const stageKey = a => a.deficiency ? 'deficiency' : ['sanctioned', 'rejected'].includes(a.stage) ? 'closed' : a.stage;
  function renderChart() {
    const el = document.getElementById('dashChart');
    if (el) { el.innerHTML = ''; const c = el.closest('.dash__card'); if (c) c.hidden = true; }
    return;
    if (!el || !session || !session.role) return;
    const apps = loadApps();
    const max = Math.max(1, ...CODES.map(c => apps.filter(a => a.code === c).length));
    el.innerHTML = CODES.map(c => {
      const mine = apps.filter(a => a.code === c);
      const segs = STAGE_COLORS.map(s => { const n = mine.filter(a => stageKey(a) === s[0]).length; return n ? `<i style="width:${n / max * 100}%;background:${s[2]}" title="${s[1]}: ${n}"></i>` : ''; }).join('');
      return `<div class="hbar"><span class="hbar__label"><span class="code">${c}</span><span>${esc(COMPONENTS[c].title)}</span></span><span class="hbar__track">${segs}</span><span class="hbar__n">${mine.length}</span></div>`;
    }).join('');
    el.setAttribute('aria-label', 'Applications by component: ' + CODES.map(c => `${c} ${apps.filter(a => a.code === c).length}`).join(', '));
    document.getElementById('dashChartLegend').innerHTML = STAGE_COLORS.map(s => `<span><i style="background:${s[2]}"></i>${s[1]}</span>`).join('');
  }
  wrapAfter('renderDashboard', renderChart);

  /* ================= Page titles, banners and reveal ================= */
  const TITLES = { home: 'Khelo India Sports Goods Manufacturing Scheme', about: 'About the scheme', apply: 'Apply', track: 'Track Application', faqs: 'FAQs', guidelines: 'Operational Guidelines', myapps: 'My Applications', dashboard: 'Dashboard', help: 'Help', sitemap: 'Sitemap', contact: 'Contact Us', feedback: 'Feedback', accessibility: 'Accessibility Statement', terms: 'Terms & Conditions', privacy: 'Privacy Policy', copyright: 'Copyright Policy', hyperlinking: 'Hyperlinking Policy', policies: 'Website Policies', compare: 'Compare Sub-components', scheme: 'Scheme' };
  wrapAfter('navigateTo', view => {
    document.title = view === 'home' ? 'Khelo India Sports Goods Manufacturing Scheme | Department of Sports, Government of India' : `${TITLES[view] || 'Khelo India'} | Khelo India Sports Goods Manufacturing Scheme | Department of Sports`;
    if (view !== 'scheme') stopListen();
    if (view === 'apply') showDraftBanner();
    updateBell();
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('#view-home .kpi, #view-home .section-head, #view-home .flow-card, #view-home .track-band, #view-home .pstep, #view-home .home-cta__box').forEach(el => { el.classList.add('reveal'); io.observe(el); });
  }

  /* ================= Deep links ================= */
  function route2() {
    const h = location.hash;
    let m;
    if ((m = h.match(/^#\/scheme\/([a-z\d.-]+)$/))) openScheme((window.v3CodeOf && window.v3CodeOf(m[1])) || m[1]);   /* by name, or by the older number */
    else if (h === '#/scheme') goToSchemes();
    else if (/^#\/compare/.test(h)) goHome();
  }
  window.addEventListener('hashchange', route2);

  updateBell();
  route2();
})();

