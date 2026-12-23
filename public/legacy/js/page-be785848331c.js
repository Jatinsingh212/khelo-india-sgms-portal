
(() => {
  /* Demo cases: a guide to every situation in the sample data, each opened as the right role in one click. Also: who may open which application. */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const byTag = tag => loadApps().find(a => a.demoCase === tag);

  const ROLES = {
    applicant: 'Applicant', applicant_new: 'New applicant', department: 'Department Officer', sec_incentives: 'Sub-Evaluation Committee',
    amc: 'AMC', guest: 'Public (no login)'
  };
  const FILTERS = [['all', 'All cases'], ['applicant', 'Applicant'], ['department', 'Department'], ['sec', 'Committees'], ['amc', 'AMC'], ['public', 'Public and empty']];
  const bucket = r => r === 'applicant' || r === 'applicant_new' ? (r === 'applicant_new' ? 'public' : 'applicant') : r === 'department' ? 'department' : /^sec_/.test(r) ? 'sec' : r === 'amc' ? 'amc' : 'public';

  // [group, title, what it is, role, case tag, what to try]
  const CASES = [
    ['What an applicant sees', 'Just submitted', 'Waiting for the Department. Nothing is needed from the applicant yet.', 'applicant', 'mine-submitted', 'The progress bar shows Department scrutiny as the current step.'],
    ['What an applicant sees', 'Department asked for a correction', 'The Department returned the application with a remark. No document is flagged, so the applicant confirms the fix and resubmits.', 'applicant', 'mine-dept-def', 'Choose the resubmit button. The count moves to 1 of 2 and the application goes back to the Department.'],
    ['What an applicant sees', 'A committee flagged a document', 'A Sub-Evaluation Committee marked one document for resubmission with a comment.', 'applicant', 'doc-flag', 'Choose Submit Response without uploading a file: it asks for a replacement first.'],
    ['What an applicant sees', 'Both resubmissions already used', 'The applicant has used 2 of 2 responses and the Department found another problem.', 'applicant', 'mine-limit', 'No further response is possible. The dialog says to await the reviewing authority.'],
    ['What an applicant sees', 'Resubmitted and back with the committee', 'The applicant answered a deficiency once and the Department forwarded the application.', 'applicant', 'mine-resubmitted', 'The history shows the resubmission and the forward. One of two responses is used.'],
    ['What an applicant sees', 'With the AMC for decision', 'Recommended by the committee and waiting for the final decision.', 'applicant', 'mine-amc', 'The card shows the AMC as the current holder.'],
    ['What an applicant sees', 'Sanctioned, with the amount', 'Approved by the AMC. The sanctioned assistance is shown to the applicant.', 'applicant', 'mine-sanctioned-formula', 'Open it: the amount sanctioned appears at the top of the dialog.'],
    ['What an applicant sees', 'Sanctioned, in lakh', 'A certification reimbursement, sanctioned in lakh rather than crore.', 'applicant', 'mine-sanctioned-2.1', 'Amounts keep the unit each Sub-component uses.'],
    ['What an applicant sees', 'Not approved', 'The AMC rejected the application and recorded why.', 'applicant', 'mine-rejected', 'The status reads Rejected. Remarks stay with the reviewers.'],
    ['What an applicant sees', 'A new applicant with nothing yet', 'An account with no applications, to see the empty states.', 'applicant_new', null, 'My Applications shows an empty state with a link to the schemes, and the bell is quiet.'],

    ['Department scrutiny', 'A new application to scrutinise', 'Documents are all in. The Department checks them before forwarding.', 'department', 'new-2.3', 'Forward stays locked until all three checks are ticked. Add a common deficiency remark with one click.'],
    ['Department scrutiny', 'Back after the applicant resubmitted', 'The applicant answered a deficiency and the application is back in the inbox, shown first.', 'department', 'resub-back', 'The card is highlighted and shows resubmission 1 of 2.'],
    ['Department scrutiny', 'Waiting on an applicant', 'The Department returned this application. It leaves the inbox until the applicant responds.', 'department', 'dept-def', 'It appears under Waiting on applicants, with how long it has been open.'],
    ['Department scrutiny', 'A cluster proposal sent back to the State', 'A State proposal under Support for Existing Clusters was returned for a correction.', 'department', 'dept-def-1.4', 'It waits on the applicant until the State responds.'],
    ['Department scrutiny', 'A deficiency open for a long time', 'An Anchor Investment applicant has not answered a deficiency for several weeks.', 'department', 'sla-applicant-overdue', 'The Waiting on applicants list shows how long it has been open.'],
    ['Department scrutiny', 'An applicant at 2 of 2 responses', 'The applicant cannot answer again, so the decision rests with the reviewing authority.', 'department', 'mine-limit', 'The history shows three deficiencies and two resubmissions.'],

    ['Committee appraisal', 'Anchor Investment: in appraisal', 'An Anchor Investment proposal with the committee.', 'sec_incentives', 'sla-sec-ok', 'The board card shows how long it has been with the committee.'],
    ['Committee appraisal', 'Sent back by the Department', 'The AMC sent the application back with a request to re-examine the projections.', 'sec_incentives', 'amc-returned', 'The dialog shows the AMC remark first. Recommend again with a revised amount.'],
    ['Committee appraisal', 'Support fixed on the DPR', 'Zones and clusters are supported on the approved Detailed Project Report, so no formula figure is shown.', 'sec_incentives', 'sec-dpr', 'The amount is optional here. Recommend with the field empty.'],
    ['Committee appraisal', 'An amount above what the Guidelines allow', 'A Centre of Excellence is capped, so a larger figure is blocked.', 'sec_incentives', 'sec-2.2', 'Type an amount above the cap and choose Recommend: it is refused, with the maximum shown.'],
    ['Committee appraisal', 'A flagged document, waiting on the applicant', 'The committee marked a document and the application is with the applicant.', 'sec_incentives', 'doc-flag', 'The board lists it under With the applicant.'],
    ['Committee appraisal', 'Two documents flagged', 'More than one document needs resubmission.', 'sec_incentives', 'multi-flag', 'The applicant must replace both before submitting a response.'],
    ['Committee appraisal', 'Whole application returned', 'The committee returned the application itself, not a single document.', 'sec_incentives', 'sec-def', 'The remark is shown on the history and to the applicant.'],

    ['Department decision', 'Anchor Investment: on the agenda', 'Recommended by the committee and waiting on the AMC.', 'amc', 'sla-amc-ok', 'The agenda item shows how long it has been with the AMC.'],
    ['Department decision', 'A project supported on its DPR', 'The committee could not state a formula figure, so the amount is the AMC to set.', 'amc', 'amc-dpr', 'Approve with the amount empty, or enter one.'],
    ['Department decision', 'Approve, return or reject', 'A normal decision on a formula-based Sub-component.', 'amc', 'amc-formula', 'Choose Reject with no remarks: it asks for them. Try an amount above the Guidelines: it is refused.'],

    ['History and outcomes', 'The longest journey', 'A deficiency, a resubmission, a return by the AMC, a revised recommendation, then sanction.', 'amc', 'journey', 'Read the history from the bottom up. The sanctioned amount is lower than the first recommendation.'],
    ['History and outcomes', 'Rejected after being returned', 'The AMC returned it once, the committee revised, and the AMC still rejected it.', 'amc', 'rejected-after-return', 'The last remark explains why.'],
    ['History and outcomes', 'Rejected', 'The AMC did not approve this one.', 'amc', 'rejected-1.3', 'It counts toward the approval rate.'],
    ['History and outcomes', 'Sanctioned on a DPR, no formula amount', 'A zone sanctioned against its approved DPR.', 'amc', 'sanctioned-dpr', 'The totals table shows Per approved DPR rather than a figure.'],

    ['What an applicant sees', 'Track one of your applications by its ID', 'Track Application is for signed-in applicants and shows only their own applications.', 'applicant', 'mine-amc', 'The full history, stage and any action needed are shown.', 'track'],
    ['What an applicant sees', 'Someone else\'s application ID', 'An applicant enters an ID that is not theirs.', 'applicant', 'sanctioned-1.3', 'The tracker says no application was found in their account, the same as for an ID that does not exist.', 'track']
  ];

  const css = document.createElement('style');
  css.textContent = `
    .case-filter { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 40px; }
    body.role-applicant .session-info__name { max-width: 110px; }
    .case-filter button { border: 1px solid var(--line-strong); background: var(--card); border-radius: 2px; padding: 7px 16px; font: inherit; font-size: 13.5px; font-weight: 700; color: var(--navy-700); }
    .case-filter button[aria-pressed="true"] { background: var(--blue-50); border-color: var(--line-strong); color: var(--navy-800); }
    .case-group { margin-bottom: 26px; }
    .case-group h2 { font-size: 18px; font-weight: 800; color: var(--ink); margin-bottom: 12px; }
    .case-group h2 span { font-size: 13px; font-weight: 700; color: var(--muted); margin-left: 8px; }
    .case-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 14px; }
    .case { background: var(--card); border: 1px solid var(--line); border-radius: 2px; padding: 18px; box-shadow: none; display: flex; flex-direction: column; gap: 8px; }
    .case__role { align-self: flex-start; font-size: 11px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; padding: 3px 8px; border-radius: 2px; background: var(--blue-50); color: var(--navy-700); }
    .case h3 { font-size: 16px; font-weight: 800; color: var(--ink); line-height: 1.3; }
    .case p { font-size: 13.5px; margin: 0; }
    .case__try { color: var(--ink); }
    .case__try b { color: var(--saffron-text); }
    .case .btn { align-self: flex-start; margin-top: auto; }
    .case__id { font-size: 12px; color: var(--muted); font-weight: 600; }
    .cov { width: 100%; border-collapse: collapse; font-size: 14px; min-width: 620px; }
    .cov th, .cov td { padding: 10px 12px; border-bottom: 1px solid var(--line); text-align: right; }
    .cov th:first-child, .cov td:first-child { text-align: left; }
    .cov th { font-size: 11.5px; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); background: var(--bg); }
    .cov td.zero { color: var(--red); font-weight: 800; }
    .cov td.has { font-weight: 700; color: var(--ink); }
    .doc-warn { margin: 14px 0; padding: 12px 14px; border-radius: 2px; background: var(--saffron-50); border: 1px solid #ecc999; color: var(--ink); font-size: 14px; font-weight: 600; }
    .doc-warn[hidden] { display: none; }
    .track-private { margin-top: 14px; font-size: 12.5px; color: var(--muted); }
  `;
  document.head.appendChild(css);

  const view = document.createElement('section');
  view.id = 'view-cases';
  view.className = 'view';
  view.setAttribute('aria-label', 'Demo cases');
  view.innerHTML = `
    <div class="page-head"><div class="container">
      <nav class="crumbs" aria-label="Breadcrumb"><a onclick="goHome()">Home</a><i>/</i><span aria-current="page">Demo cases</span></nav>
      <span class="eyebrow">Demonstration</span><h1>Demo cases</h1>
      <p>Every situation the sample data covers. Choose a case to open it as the right role, with notes on what to look for.</p>
    </div></div>
    <div class="page-body"><div class="container">
      <div class="case-filter" id="caseFilter" role="group" aria-label="Filter cases"></div>
      <div id="caseList"></div>
      <div class="dash__card" id="caseCoverage" style="margin-top:8px"></div>
    </div></div>`;
  document.getElementById('main').appendChild(view);

  let filter = 'all';
  window.setCaseFilter = f => { filter = f; renderCases(); };
  function renderCoverage() {
    const apps = loadApps();
    const cols = [['New', a => a.stage === 'department_scrutiny' && !a.deficiency], ['Waiting on applicant', a => a.deficiency], ['With a committee', a => a.stage === 'sec_appraisal' && !a.deficiency],
      ['With the Department', a => a.stage === 'amc_review'], ['Sanctioned', a => a.stage === 'sanctioned'], ['Not approved', a => a.stage === 'rejected']];
    document.getElementById('caseCoverage').innerHTML = `<h2 class="dash__queue-title">Coverage of the sample data</h2><p>How many sample applications sit at each stage, for every Sub-component. Nothing is left empty.</p>
      <div class="table-wrap"><table class="cov"><caption style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Sample applications by Sub-component and stage</caption><thead><tr><th scope="col">Sub-component</th>${cols.map(c => `<th scope="col">${c[0]}</th>`).join('')}</tr></thead><tbody>
      ${Object.keys(COMPONENTS).map(code => `<tr><td>${esc(COMPONENTS[code].title)}</td>${cols.map(c => { const n = apps.filter(a => a.code === code && c[1](a)).length; return `<td class="${n ? 'has' : 'zero'}">${n}</td>`; }).join('')}</tr>`).join('')}
      </tbody></table></div>`;
  }
  window.renderCases = function () {
    document.getElementById('caseFilter').innerHTML = FILTERS.map(f => `<button type="button" aria-pressed="${filter === f[0]}" onclick="setCaseFilter('${f[0]}')">${f[1]}</button>`).join('');
    const groups = [];
    CASES.forEach((c, i) => {
      if (filter !== 'all' && bucket(c[3]) !== filter) return;
      let g = groups.find(x => x.name === c[0]);
      if (!g) groups.push(g = { name: c[0], items: [] });
      g.items.push([c, i]);
    });
    document.getElementById('caseList').innerHTML = groups.map(g => `<section class="case-group" aria-label="${esc(g.name)}"><h2>${esc(g.name)}<span>${g.items.length} case${g.items.length === 1 ? '' : 's'}</span></h2><div class="case-grid">
      ${g.items.map(([c, i]) => { const app = c[4] && byTag(c[4]); return `<article class="case"><span class="case__role">${ROLES[c[3]]}</span><h3>${esc(c[1])}</h3><p>${esc(c[2])}</p><p class="case__try"><b>Try:</b> ${esc(c[5])}</p>${app ? `<span class="case__id">${esc(app.id)} · ${esc(app.entityName)}</span>` : ''}<button class="btn btn--solid btn--sm" type="button" onclick="openCase(${i})">Open as ${ROLES[c[3]].toLowerCase().replace('public (no login)', 'a visitor')}</button></article>`; }).join('')}
    </div></section>`).join('') || '<p class="dash__empty">No cases in this group.</p>';
    renderCoverage();
  };
  window.openCase = function (i) {
    const c = CASES[i];
    const app = c[4] && byTag(c[4]);
    if (c[6] === 'track') {
      demoLogin(c[3]);
      goTrack(app ? app.id : 'KISM-1.2-0001');
      return;
    }
    demoLogin(c[3]);
    if (app) openAppDetail(app.id);
  };
  window.CIPS_CASES = CASES;

  /* The ways in */
  const panel = document.getElementById('demoPanel');
  const observer = new MutationObserver(() => {
    const data = panel.querySelector('.demo-panel__data');
    if (data && !data.querySelector('[data-cases]')) data.insertAdjacentHTML('afterbegin', '<button class="btn btn--accent btn--sm" type="button" data-cases onclick="toggleDemoPanel(false); navigateTo(\'cases\')">All demo cases</button>');
  });
  observer.observe(panel, { childList: true });
  const strip = document.querySelector('.demo-strip');
  const stripObs = new MutationObserver(() => {
    const row = strip.querySelector('.container');
    if (row && !row.querySelector('[data-cases]')) row.insertAdjacentHTML('beforeend', '<button type="button" data-cases onclick="navigateTo(\'cases\')">All demo cases</button>');
  });
  stripObs.observe(strip, { childList: true });
  // the strip was already filled before this script ran
  if (strip.querySelector('.container') && !strip.querySelector('[data-cases]')) strip.querySelector('.container').insertAdjacentHTML('beforeend', '<button type="button" data-cases onclick="navigateTo(\'cases\')">All demo cases</button>');

  const _nav = window.navigateTo;
  window.navigateTo = function (v) {
    const r = _nav.apply(this, arguments);
    if (v === 'cases') {
      renderCases();
      document.title = 'Demo cases | Khelo India Sports Goods Manufacturing Scheme | Department of Sports';
    }
    return r;
  };

  /* An applicant may open only their own applications */
  const _open = window.openAppDetail;
  window.openAppDetail = function (id) {
    const app = loadApps().find(a => a.id === id);
    if (session && !session.role && app && app.applicantEmail !== session.email) { alert('You can open only your own applications.'); return; }
    return _open.apply(this, arguments);
  };

  /* An action runs only while the application is still waiting at this official's step (a stale dialog or a repeated click must not act twice) */
  ['deptAct', 'secAct', 'amcAct'].forEach(fn => {
    const orig = window[fn];
    window[fn] = function (id) {
      const app = loadApps().find(a => a.id === id);
      const waiting = app && session && session.role && !app.deficiency && !['sanctioned', 'rejected'].includes(app.stage) && routeToRole(app) === session.role;
      if (!waiting) {
        alert('This application is no longer waiting for your action. The list has been refreshed.');
        closeAppDetail();
        if (session && session.role) renderDashboard();
        return;
      }
      return orig.apply(this, arguments);
    };
  });

  /* Review step: say plainly when documents are still missing (the portal allows submitting anyway, so the applicant should know what follows) */
  const _go = window.goToStep;
  window.goToStep = function (n) {
    const r = _go.apply(this, arguments);
    if (n === 4) {
      const rows = document.querySelectorAll('#compDocs .doc-row').length;
      const done = document.querySelectorAll('#compDocs .doc-row.done').length;
      let el = document.getElementById('docWarn');
      if (!el) {
        el = document.createElement('p');
        el.id = 'docWarn';
        el.className = 'doc-warn';
        el.setAttribute('role', 'status');
        document.querySelector('.step-panel[data-step="4"] .declaration').before(el);
      }
      const missing = rows - done;
      el.hidden = missing <= 0;
      el.textContent = `${missing} of ${rows} document${rows === 1 ? '' : 's'} ${missing === 1 ? 'is' : 'are'} not uploaded yet. You can still submit, but the Department will return the application for a deficiency until every document is in.`;
    }
    return r;
  };
})();

