
(() => {
  /* A different workspace for each official role: Department inbox, committee board, AMC docket. */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const DAY = 86400000;
  const lastActionAt = a => a.history.length ? a.history[a.history.length - 1].at : a.submittedAt;
  const daysSince = iso => Math.max(0, Math.floor((Date.now() - new Date(iso)) / DAY));
  const plural = (n, one, many) => `${n} ${n === 1 ? one : (many || one + 's')}`;
  const fmtAmt = window.cipsFmtAmt;
  const indicative = window.cipsIndicative;
  const isOpen = a => !['sanctioned', 'rejected'].includes(a.stage);
  const myItem = a => session && session.role && !a.deficiency && routeToRole(a) === session.role && isOpen(a);
  const returnedByAmc = a => { const l = a.history[a.history.length - 1]; return a.stage === 'sec_appraisal' && l && l.role === 'amc' && /^Returned to/.test(l.action); };
  const recommendation = a => a.history.filter(h => /^sec_/.test(h.role || '') && /recommended to AMC/i.test(h.action)).pop();
  const perPlan = code => ['1.1', '1.4'].includes(code) ? 'per approved DPR' : 'per approved proposal';
  const sumByUnit = apps => {
    const t = {};
    apps.filter(a => a.assist != null).forEach(a => { t[a.assistUnit || 'Cr'] = (t[a.assistUnit || 'Cr'] || 0) + Number(a.assist); });
    const parts = ['Cr', 'lakh'].filter(u => t[u]).map(u => fmtAmt(t[u], u));
    return parts.length ? parts.join(' + ') : '₹0';
  };
  const rate = apps => { const s = apps.filter(a => a.stage === 'sanctioned').length, r = apps.filter(a => a.stage === 'rejected').length; return s + r ? Math.round(s / (s + r) * 100) + '%' : '-'; };
  // Turnaround limits exist only for Anchor Investment Support (1.2) in its Guidelines.
  const slaChip = a => {
    return '';
    if (a.code !== '1.2' || !isOpen(a)) return '';
    const sla = COMPONENT_SLA['1.2'];
    const limit = a.deficiency ? sla.deficiencyDays : a.stage === 'sec_appraisal' ? sla.appraisalDays : a.stage === 'amc_review' ? sla.amcDays : null;
    if (!limit) return '';
    const left = limit - daysSince(lastActionAt(a));
    return left >= 0 ? `<span class="sla sla--ok">${plural(left, 'day')} left of ${limit}</span>` : `<span class="sla sla--late">Overdue by ${plural(-left, 'day')}</span>`;
  };
  // One-line support rule per Sub-component, as stated in its Guidelines.
  const RULE = {
    '1.2': 'Investment-linked support as per the Operational Guidelines.',
    '1.1': 'Support fixed on the approved Detailed Project Report.',
    '1.3': 'Performance-linked incentive as per the Operational Guidelines.',
    '1.4': 'Centre-State cost sharing on the approved Detailed Project Report.',
    '2.1': 'Partial reimbursement of eligible testing and certification charges.',
    '2.2': 'Support for CoEs, research, testing labs and skilling as per the Guidelines.',
    '2.3': 'Grant support through recognised Incubators as per the Guidelines.',
    '2.4': 'Support fixed on the approved proposal.'
  };
  const ROLE_KIND = r => r === 'department' ? 'dept' : r === 'amc' ? 'amc' : 'sec';
  const EYEBROW = { dept: 'Scrutiny desk', sec: 'Recommendation board', amc: 'Decision board' };

  const css = document.createElement('style');
  css.textContent = `
    body.desk-sec #view-dashboard .page-head { background: var(--panel-strong); border-bottom: 3px solid var(--navy-700); }
    body.desk-amc #view-dashboard .page-head { background: var(--panel-strong); border-bottom: 3px solid var(--navy-700); }
    body.desk-sec #view-dashboard .page-head .eyebrow { color: var(--navy-700); }
    body.desk-amc #view-dashboard .page-head .eyebrow { color: var(--navy-700); }
    .dash__kpi-value.money { font-size: 22px; line-height: 1.25; padding-top: 6px; }
    .work { margin-bottom: 22px; }
    .work h2, .work h3 { font-size: 19px; font-weight: 800; color: var(--ink); }
    .work__head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
    .work__head p { font-size: 14px; margin-top: 2px; }
    .work--dept { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); gap: 18px; align-items: start; }
    .work--dept .dash__card + .dash__card { margin-top: 0; }
    .inbox__group { margin-top: 18px; }
    .inbox__group h3 { font-size: 12px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); margin-bottom: 10px; }
    .inbox__grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 12px; }
    .icard { border: 1px solid var(--line); border-radius: 2px; padding: 14px 16px; background: var(--card); display: flex; flex-direction: column; gap: 6px; }
    .icard--resub { border-color: #f5c992; background: var(--saffron-50); }
    .icard__top { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; font-weight: 800; color: var(--muted); }
    .icard__top code { font-size: 12px; color: var(--navy-700); }
    .icard h4 { font-size: 15px; font-weight: 800; color: var(--ink); line-height: 1.3; }
    .icard p { font-size: 13px; margin: 0; }
    .docbar { height: 6px; border-radius: 0; background: var(--bg); overflow: hidden; margin-top: 4px; }
    .docbar i { display: block; height: 100%; background: var(--green); }
    .icard small { font-size: 12px; font-weight: 600; color: var(--muted); }
    .icard__foot { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 6px; }
    .wait { display: grid; gap: 10px; margin-top: 14px; }
    .wait__item { border-bottom: 1px solid var(--line); padding-bottom: 12px; }
    .wait__item:last-child { border-bottom: 0; }
    .wait__top { display: flex; justify-content: space-between; gap: 8px; font-size: 13.5px; font-weight: 800; color: var(--ink); }
    .wait__item p { font-size: 13px; margin: 4px 0 6px; }
    .wait__bar { height: 8px; border-radius: 0; background: var(--bg); overflow: hidden; }
    .wait__bar i { display: block; height: 100%; border-radius: 0; background: var(--saffron); }
    .wait__bar i.late { background: var(--red); }
    .wait__meta { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; font-weight: 600; color: var(--muted); margin-top: 5px; flex-wrap: wrap; }
    .kanban { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; margin-top: 16px; }
    .kcol { background: var(--bg); border-radius: 2px; padding: 12px; min-height: 140px; }
    .kcol h3 { display: flex; justify-content: space-between; font-size: 12.5px; font-weight: 800; color: var(--ink); padding: 2px 4px 10px; border-bottom: 3px solid var(--navy-700); margin-bottom: 10px; }
    .kcol--warn h3 { border-color: var(--red); }
    .kcol--wait h3 { border-color: var(--saffron); }
    .kcol--amc h3 { border-color: #5235b8; }
    .kcol--done h3 { border-color: var(--green); }
    .kcol h3 span { color: var(--muted); }
    .kcard { background: var(--card); border: 1px solid var(--line); border-radius: 2px; padding: 10px 12px; margin-bottom: 8px; box-shadow: none; display: grid; gap: 4px; font-size: 13px; }
    .kcard code { font-size: 11.5px; color: var(--navy-700); font-weight: 700; }
    .kcard strong { font-size: 13.5px; color: var(--ink); line-height: 1.3; }
    .kcard .amt { font-weight: 800; color: var(--ink); }
    .kcard .amt small { font-weight: 600; color: var(--muted); }
    .kcard button { justify-self: start; margin-top: 4px; }
    .kcol__empty { font-size: 12.5px; color: var(--muted); padding: 6px 4px; }
    .ctiles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; margin-bottom: 22px; }
    .ctile { background: var(--card); border: 1px solid var(--line); border-radius: 2px; padding: 16px 18px; box-shadow: none; border-top: 2px solid var(--navy-700); }
    .ctile h4 { font-size: 15px; font-weight: 800; color: var(--ink); margin: 2px 0 10px; }
    .ctile dl { display: grid; grid-template-columns: 1fr auto; gap: 4px 10px; font-size: 13px; margin: 0; }
    .ctile dt { color: var(--muted); font-weight: 600; }
    .ctile dd { margin: 0; font-weight: 800; color: var(--ink); text-align: right; }
    .ctile p { font-size: 12px; color: var(--muted); margin-top: 10px; }
    .docket__list { list-style: none; margin: 16px 0 0; padding: 0; display: grid; gap: 12px; }
    .ditem { display: grid; grid-template-columns: 44px minmax(0, 1fr) 210px 150px; gap: 16px; align-items: center; border: 1px solid var(--line); border-radius: 2px; padding: 16px 18px; background: var(--card); }
    .ditem__n { width: 40px; height: 40px; border-radius: 1px; background: #efeafd; color: #3b2596; display: grid; place-items: center; font-weight: 800; font-size: 16px; }
    .ditem h3 { font-size: 16px; font-weight: 800; color: var(--ink); }
    .ditem h3 code { font-size: 12.5px; color: var(--navy-700); margin-right: 6px; }
    .ditem p { font-size: 13px; margin-top: 4px; }
    .ditem__fig span { display: block; font-size: 12px; font-weight: 700; color: var(--muted); }
    .ditem__fig b { display: block; font-size: 22px; font-weight: 800; color: var(--ink); letter-spacing: -.01em; }
    .ditem__fig small { font-size: 12px; color: var(--muted); }
    .ditem__act { display: grid; gap: 8px; justify-items: end; text-align: right; font-size: 12.5px; font-weight: 600; color: var(--muted); }
    .monitor-title { font-size: 13px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); margin: 8px 0 12px; }
    @media (min-width: 1101px) { .dash-insights--two { grid-template-columns: 1.25fr 1fr; } }
    @media (max-width: 1100px) {
      .work--dept { grid-template-columns: 1fr; }
      .kanban { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .ctiles { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .ditem { grid-template-columns: 44px minmax(0, 1fr); }
      .ditem__fig, .ditem__act { grid-column: 2; justify-items: start; text-align: left; }
    }
    @media (max-width: 640px) {
      .kanban, .ctiles { grid-template-columns: 1fr; }
      .ditem { grid-template-columns: 1fr; }
      .ditem__fig, .ditem__act { grid-column: 1; }
    }
  `;
  document.head.appendChild(css);

  const view = document.getElementById('view-dashboard');
  const eyebrow = view.querySelector('.page-head .eyebrow');
  const kpis = document.getElementById('dashKpis');
  const work = document.createElement('div');
  work.id = 'roleWork';
  kpis.after(work);
  const queueCard = document.getElementById('dashQueueTable').closest('.dash__card');
  const chartCard = document.getElementById('dashChart').closest('.dash__card');
  const insights = document.getElementById('dashInsights');
  const roleDesk = document.getElementById('roleDesk');
  const ctiles = document.createElement('div');
  ctiles.className = 'ctiles';
  ctiles.id = 'secComponents';
  roleDesk.before(ctiles);
  const monitorTitle = document.createElement('h3');
  monitorTitle.className = 'monitor-title';
  monitorTitle.textContent = 'Scheme monitoring';
  insights.before(monitorTitle);

  const kpi = (value, label, money) => `<div class="dash__kpi"><div class="dash__kpi-value${money ? ' money' : ''}">${value}</div><div class="dash__kpi-label">${label}</div></div>`;

  /* ---------- Department: inbox ---------- */
  function deptWork(apps, queue) {
    const resub = queue.filter(a => a.resubmitCount > 0).sort((a, b) => new Date(lastActionAt(a)) - new Date(lastActionAt(b)));
    const fresh = queue.filter(a => !a.resubmitCount).sort((a, b) => new Date(a.submittedAt) - new Date(b.submittedAt));
    const waiting = apps.filter(a => a.deficiency && a.stage === 'department_scrutiny').sort((a, b) => new Date(lastActionAt(a)) - new Date(lastActionAt(b)));
    const forwarded30 = apps.filter(a => a.history.some(h => h.role === 'department' && /forwarded/i.test(h.action) && daysSince(h.at) <= 30));
    kpis.innerHTML = kpi(queue.length, 'In your inbox') + kpi(apps.filter(a => daysSince(a.submittedAt) < 7).length, 'Received in the last 7 days')
      + kpi(resub.length, 'Back after resubmission') + kpi(waiting.length, 'Waiting on applicants') + kpi(forwarded30.length, 'Forwarded in the last 30 days');
    const icard = a => {
      const up = a.docs.filter(d => d.uploaded).length;
      return `<article class="icard${a.resubmitCount ? ' icard--resub' : ''}">
        <div class="icard__top"><code>${esc(a.id)}</code><span>${plural(daysSince(lastActionAt(a)), 'day')} waiting</span></div>
        <h4>${esc(a.entityName)}</h4><p>${esc(a.title)}</p>
        <div class="docbar" aria-hidden="true"><i style="width:${a.docs.length ? up / a.docs.length * 100 : 0}%"></i></div>
        <small>Documents: ${up} of ${a.docs.length} uploaded${a.resubmitCount ? ` · Resubmitted (${a.resubmitCount}/2)` : ''}</small>
        <div class="icard__foot"><span class="qtag">To: ${esc(COMMITTEE_LABEL[a.code])}</span><button class="btn btn--solid btn--sm" type="button" onclick="openAppDetail('${esc(a.id)}')">Scrutinise</button></div>
      </article>`;
    };
    const group = (title, list) => list.length ? `<div class="inbox__group"><h3>${title} (${list.length})</h3><div class="inbox__grid">${list.map(icard).join('')}</div></div>` : '';
    return `<div class="work work--dept">
      <section class="dash__card" aria-labelledby="inboxTitle">
        <div class="work__head"><div><h2 id="inboxTitle">Inbox</h2><p>Check each application for completeness, then forward it to its committee or return it to the applicant. Oldest first.</p></div></div>
        ${queue.length ? group('Back after resubmission', resub) + group('New applications', fresh) : '<p class="dash__empty">Your inbox is empty.</p>'}
      </section>
      <section class="dash__card" aria-labelledby="waitTitle">
        <h2 id="waitTitle">Waiting on applicants</h2><p style="font-size:14px">Deficiencies you raised. Applicants may respond up to 2 times.</p>
        ${waiting.length ? `<div class="wait">${waiting.map(a => {
          const d = daysSince(lastActionAt(a)), limit = null;
          return `<div class="wait__item"><div class="wait__top"><span>${esc(a.id)}</span><span>${plural(d, 'day')} open</span></div>
            <p>${esc(a.entityName)}: ${esc(a.deficiencyRemarks || 'See history')}</p>
            ${limit ? `<div class="wait__bar" role="img" aria-label="${d} of ${limit} days used"><i class="${d > limit ? 'late' : ''}" style="width:${Math.min(100, d / limit * 100)}%"></i></div>` : ''}
            <div class="wait__meta"><span>${limit ? (d > limit ? 'Past the 30-day limit' : `${limit - d} of 30 days left`) : 'Response time as prescribed by the Department'}</span><span>Responses used: ${a.resubmitCount || 0} of 2</span></div></div>`;
        }).join('')}</div>` : '<p class="dash__empty">No applicant owes you a response.</p>'}
      </section>
    </div>`;
  }

  /* ---------- Committee: appraisal board ---------- */
  function secWork(apps, queue) {
    const g = OFFICIAL_ROLES[session.role].group;
    const mine = apps.filter(a => (!g || a.group === g));
    const toAppraise = queue.filter(a => !returnedByAmc(a)).sort((a, b) => new Date(lastActionAt(a)) - new Date(lastActionAt(b)));
    const returned = queue.filter(returnedByAmc);
    const withApplicant = mine.filter(a => a.deficiency && a.stage === 'sec_appraisal');
    const atAmc = mine.filter(a => a.stage === 'amc_review' && !a.deficiency);
    const decided = mine.filter(a => !isOpen(a) && recommendation(a)).sort((a, b) => new Date(lastActionAt(b)) - new Date(lastActionAt(a)));
    kpis.innerHTML = kpi(toAppraise.length, 'To recommend') + kpi(returned.length, 'Sent back by the Department') + kpi(atAmc.length, 'With the Department')
      + kpi(sumByUnit(atAmc), 'Recommended, awaiting the Department', true) + kpi(rate(decided), 'Approval rate of your recommendations');
    const money = a => {
      if (a.assist != null) return `<span class="amt">${fmtAmt(a.assist, a.assistUnit)} <small>recommended</small></span>`;
      const ind = indicative(a);
      return `<span class="amt">${ind ? fmtAmt(ind.amount, ind.unit) : 'Amount ' + perPlan(a.code)} <small>${ind ? 'indicative' : ''}</small></span>`;
    };
    const kcard = (a, act, extra) => `<div class="kcard"><code>${esc(a.id)}</code><strong>${esc(a.entityName)}</strong><span>${esc(a.title)}</span>${money(a)}${extra || ''}${slaChip(a)}
      <button class="btn ${act ? 'btn--solid' : 'btn--outline'} btn--sm" type="button" onclick="openAppDetail('${esc(a.id)}')">${act || 'View'}</button></div>`;
    const col = (cls, title, list, fn) => `<div class="kcol ${cls}"><h3>${title}<span>${list.length}</span></h3>${list.length ? list.map(fn).join('') : '<p class="kcol__empty">Nothing here.</p>'}</div>`;
    const outcome = a => a.stage === 'sanctioned' ? '<span class="qtag qtag--ok">Sanctioned</span>' : '<span class="qtag qtag--no">Not approved</span>';
    const elig = a => a.eligibility && a.eligibility.status === 'pass' ? '<span class="qtag qtag--ok">Self-check: eligible</span>' : '<span class="qtag qtag--no">Self-check: not eligible</span>';
    return `<section class="dash__card work" aria-labelledby="boardTitle">
      <div class="work__head"><div><h2 id="boardTitle">Recommendation board · ${g === 'incentives' ? 'Incentives' : g === 'interventions' ? 'Interventions' : 'every Sub-component'}</h2><p>Examine each proposal against its Guidelines and recommend it to the Department with an assistance amount.</p></div></div>
      <div class="kanban">
        ${col('', 'To recommend', toAppraise, a => kcard(a, 'Recommend', elig(a)))}
        ${col('kcol--warn', 'Sent back by the Department', returned, a => kcard(a, 'Re-examine', `<span>Department: ${esc(a.history[a.history.length - 1].remarks)}</span>`))}
        ${col('kcol--wait', 'With the applicant', withApplicant, a => kcard(a, '', '<span class="qtag qtag--warn">Document resubmission</span>'))}
        ${col('kcol--amc', 'With the Department', atAmc, a => kcard(a, ''))}
        ${col('kcol--done', 'Decided', decided.slice(0, 5), a => kcard(a, '', outcome(a)))}
      </div>
    </section>`;
  }
  function secTiles(apps) {
    const g = OFFICIAL_ROLES[session.role].group;
    ctiles.innerHTML = Object.keys(COMPONENTS).filter(c => (c.startsWith('1') ? 'incentives' : 'interventions') === g).map(code => {
      const of = apps.filter(a => a.code === code);
      return `<div class="ctile"><h4>${esc(COMPONENTS[code].title)}</h4><dl>
        <dt>To recommend</dt><dd>${of.filter(a => a.stage === 'sec_appraisal').length}</dd>
        <dt>With the Department</dt><dd>${of.filter(a => a.stage === 'amc_review').length}</dd>
        <dt>Sanctioned</dt><dd>${of.filter(a => a.stage === 'sanctioned').length}</dd>
        <dt>Value recommended</dt><dd>${of.some(a => a.assist != null) ? sumByUnit(of.filter(a => a.assist != null && a.stage !== 'rejected')) : '-'}</dd></dl>
        <p>${esc(RULE[code])}</p></div>`;
    }).join('');
  }

  /* ---------- AMC: decision docket ---------- */
  function amcWork(apps, queue) {
    const items = queue.slice().sort((a, b) => new Date(lastActionAt(a)) - new Date(lastActionAt(b)));
    const sanctioned = apps.filter(a => a.stage === 'sanctioned');
    kpis.innerHTML = kpi(items.length, 'For decision') + kpi(sumByUnit(items), 'Recommended, awaiting decision', true) + kpi(sumByUnit(sanctioned), 'Sanctioned so far', true)
      + kpi(rate(apps), 'Approval rate') + kpi(apps.filter(returnedByAmc).length, 'Sent back, still with the PMA');
    return `<section class="dash__card work" aria-labelledby="docketTitle">
      <div class="work__head"><div><h2 id="docketTitle">Agenda for the next meeting</h2><p>${plural(items.length, 'proposal')} recommended by the Sub-Evaluation Committees, oldest first.</p></div>
        ${items.length ? '<button class="btn btn--outline btn--sm" type="button" onclick="openAgenda()">Print agenda</button>' : ''}</div>
      ${items.length ? `<ol class="docket__list">${items.map((a, i) => {
        const r = recommendation(a), ind = indicative(a), d = daysSince(lastActionAt(a));
        return `<li class="ditem"><span class="ditem__n" aria-hidden="true">${i + 1}</span>
          <div><h3><code>${esc(a.id)}</code>${esc(a.title)}</h3><p><b>${esc(a.entityName)}</b></p>
            <p>${r ? `Recommended by the ${esc(COMMITTEE_LABEL[a.code])} on ${fmtDate(r.at)}` : esc(COMMITTEE_LABEL[a.code])}</p></div>
          <div class="ditem__fig"><span>Recommended assistance</span><b>${a.assist != null ? fmtAmt(a.assist, a.assistUnit) : 'Not stated'}</b><small>${ind ? 'Indicative ' + fmtAmt(ind.amount, ind.unit) : 'Fixed ' + perPlan(a.code)}</small></div>
          <div class="ditem__act"><span>${plural(d, 'day')} with the Department</span>${slaChip(a)}<button class="btn btn--solid btn--sm" type="button" onclick="openAppDetail('${esc(a.id)}')">Decide</button></div></li>`;
      }).join('')}</ol>` : '<p class="dash__empty">Nothing is waiting for a decision.</p>'}
    </section>`;
  }

  const show = (el, on) => { if (el) el.hidden = !on; };
  const _render = window.renderDashboard;
  window.renderDashboard = function () {
    _render.apply(this, arguments);
    if (!session || !session.role) return;
    const kind = ROLE_KIND(session.role);
    document.body.classList.remove('desk-dept', 'desk-sec', 'desk-amc');
    document.body.classList.add('desk-' + kind);
    eyebrow.textContent = EYEBROW[kind];
    const apps = loadApps();
    const queue = apps.filter(myItem);
    work.innerHTML = kind === 'dept' ? deptWork(apps, queue) : kind === 'sec' ? secWork(apps, queue) : amcWork(apps, queue);
    if (kind === 'sec') secTiles(apps);
    show(document.getElementById('dashAttention'), false);
    show(queueCard, false);
    show(insights, kind !== 'sec');
    show(monitorTitle, kind === 'amc');
    if (insights.children[1]) insights.children[1].hidden = kind === 'dept';
    insights.classList.toggle('dash-insights--two', kind === 'dept');
    show(chartCard, kind === 'dept');
    show(roleDesk, kind !== 'dept');
    show(ctiles, kind === 'sec');
    // The AMC reads the docket first, then the money, then scheme-wide monitoring.
    if (kind === 'amc') work.after(roleDesk); else ctiles.after(roleDesk);
  };
  const _logout = window.logout;
  window.logout = function () { document.body.classList.remove('desk-dept', 'desk-sec', 'desk-amc'); eyebrow.textContent = 'Official dashboard'; return _logout.apply(this, arguments); };
})();

