
(() => {
  /* Role-specific workspaces: each official sees the desk for their own step, and does that step's work in the review dialog. */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const DAY = 86400000;
  const lastActionAt = a => a.history.length ? a.history[a.history.length - 1].at : a.submittedAt;
  const daysSince = iso => Math.max(0, Math.floor((Date.now() - new Date(iso)) / DAY));
  const plural = (n, one, many) => `${n} ${n === 1 ? one : (many || one + 's')}`;
  const fmtAmt = window.cipsFmtAmt;
  const indicative = window.cipsIndicative;
  const wrapAfter = (name, after) => { const orig = window[name]; window[name] = function () { const r = orig.apply(this, arguments); after.apply(this, arguments); return r; }; };
  const perPlan = code => ['1.1', '1.4'].includes(code) ? 'Per approved DPR' : 'Per approved proposal';
  const isOpen = a => !['sanctioned', 'rejected'].includes(a.stage);
  const pillarName = g => g === 'incentives' ? 'Incentives' : 'Interventions';
  const sumByUnit = apps => {
    const t = {};
    apps.filter(a => a.assist != null).forEach(a => { t[a.assistUnit || 'Cr'] = (t[a.assistUnit || 'Cr'] || 0) + Number(a.assist); });
    const parts = ['Cr', 'lakh'].filter(u => t[u]).map(u => fmtAmt(t[u], u));
    return parts.length ? parts.join(' + ') : '₹0';
  };
  const lastBy = (a, test) => a.history.filter(test).pop();
  const returnedByAmc = a => { const l = a.history[a.history.length - 1]; return a.stage === 'sec_appraisal' && l && l.role === 'amc' && /^Returned to/.test(l.action); };
  const recommendation = a => lastBy(a, h => /^sec_/.test(h.role || '') && /recommended to AMC/i.test(h.action));
  const myItem = a => session && session.role && !a.deficiency && routeToRole(a) === session.role && isOpen(a);

  const css = document.createElement('style');
  css.textContent = `
    .rolestep { list-style: none; display: flex; flex-wrap: wrap; gap: 6px; margin: 18px 0 0; padding: 0; }
    .rolestep li { display: inline-flex; align-items: center; gap: 8px; padding: 5px 10px 5px 5px; border-radius: 2px; font-size: 12.5px; font-weight: 700; color: var(--muted); background: var(--card); border: 1px solid var(--line-strong); }
    .rolestep li b { width: 22px; height: 22px; border-radius: 1px; display: grid; place-items: center; font-size: 11.5px; background: var(--blue-50); color: var(--navy-700); }
    .rolestep li.done { color: var(--text); }
    .rolestep li.here { background: var(--saffron); color: var(--navy-950); border-color: var(--saffron); }
    .rolestep li.here b { background: var(--navy-950); color: #fff; }
    .rolestep li.here::after { content: "Your step"; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: .06em; padding-left: 6px; border-left: 1px solid rgba(0,0,0,.25); }
    .qmeta { display: block; margin-top: 4px; font-size: 12px; font-weight: 600; color: var(--muted); line-height: 1.4; }
    .qmeta b { color: var(--ink); }
    .qtag { display: inline-block; margin-top: 4px; font-size: 11px; font-weight: 800; letter-spacing: .03em; text-transform: uppercase; padding: 2px 7px; border-radius: 2px; background: var(--blue-50); color: var(--navy-700); }
    .qtag--warn { background: var(--saffron-50); color: var(--saffron-text); }
    .qtag--ok { background: var(--green-50); color: var(--green); }
    .qtag--no { background: var(--red-50); color: var(--red); }
    .desk-table { width: 100%; border-collapse: collapse; font-size: 14px; min-width: 640px; }
    .desk-table th, .desk-table td { text-align: left; padding: 12px 14px; border-bottom: 1px solid var(--line); vertical-align: top; }
    .desk-table th { font-size: 11.5px; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); background: var(--bg); }
    .desk-table td.num, .desk-table th.num { text-align: right; white-space: nowrap; }
    .desk-table tfoot td { font-weight: 800; color: var(--ink); background: var(--bg); }
    .desk-table .bar { height: 8px; border-radius: 1px; background: var(--bg); overflow: hidden; min-width: 80px; margin-top: 6px; }
    .desk-table .bar i { display: block; height: 100%; background: var(--green); border-radius: 0; }
    .desk-note { margin-top: 12px; font-size: 13px; color: var(--muted); }
    .brief { margin: 16px 0 4px; border: 1px solid var(--line); border-radius: 2px; padding: 16px 18px; background: var(--bg); }
    .brief h4 { font-size: 13px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--navy-700); }
    .brief__row { display: flex; flex-wrap: wrap; gap: 6px 22px; margin-top: 10px; }
    .brief__fig { display: grid; gap: 2px; }
    .brief__fig span { font-size: 12px; font-weight: 700; color: var(--muted); }
    .brief__fig b { font-size: 20px; font-weight: 800; color: var(--ink); }
    .brief p { margin-top: 8px; font-size: 13.5px; }
    .brief--amc { border-color: #c9bdf2; background: #f6f3ff; }
    .brief--warn { border-color: #f5c992; background: var(--saffron-50); }
    .scrut { border: 1px solid var(--line); border-radius: 2px; padding: 12px 16px 14px; margin: 0 0 14px; }
    .scrut legend { font-size: 13px; font-weight: 800; padding: 0 6px; color: var(--ink); }
    .scrut label { display: flex; gap: 10px; align-items: flex-start; padding: 6px 0; font-size: 14px; color: var(--ink); cursor: pointer; }
    .scrut input { width: 18px; height: 18px; margin-top: 2px; accent-color: var(--green); flex-shrink: 0; }
    .scrut__note { font-size: 12.5px; color: var(--muted); margin-top: 6px; }
    .remark-chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 8px; }
    .remark-chips span { font-size: 12px; font-weight: 700; color: var(--muted); align-self: center; }
    .remark-chips button { border: 1px solid var(--line-strong); background: var(--card); border-radius: 2px; padding: 4px 10px; font: inherit; font-size: 12.5px; font-weight: 600; color: var(--navy-700); }
    .remark-chips button:hover { border-color: var(--navy-700); background: var(--blue-50); }
    .amount-field { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 10px; margin: 0 0 14px; }
    .amount-field label { display: grid; gap: 6px; font-size: 13.5px; font-weight: 700; color: var(--ink); }
    .amount-field input, .amount-field select { box-sizing: border-box; height: 44px; border: 1px solid var(--field-border); border-radius: 2px; padding: 0 12px; font: inherit; font-size: 15px; color: var(--ink); background: var(--card); }
    .amount-field input { width: 160px; }
    .amount-field small { flex-basis: 100%; font-size: 12.5px; color: var(--muted); }
    .btn[disabled] { opacity: .45; cursor: not-allowed; box-shadow: none; }
    @media (max-width: 640px) { .rolestep li.here::after { display: none; } }
  `;
  document.head.appendChild(css);

  /* ---------- Where this role sits in the process ---------- */
  const STEPS = ['Applicant submits', 'Department scrutiny', 'Committee appraisal', 'Department decision', 'Sanction Order'];
  const STEP_OF = { department: 1, sec_incentives: 2, sec_interventions: 2, amc: 3 };
  const stepper = document.createElement('ol');
  stepper.className = 'rolestep';
  stepper.setAttribute('aria-label', 'Where your role sits in the approval process');
  document.getElementById('dashRoleDesc').after(stepper);
  function renderStepper() {
    const here = STEP_OF[session.role];
    stepper.innerHTML = STEPS.map((s, i) => `<li class="${i === here ? 'here' : i < here ? 'done' : ''}"${i === here ? ' aria-current="step"' : ''}><b>${i + 1}</b>${s}</li>`).join('');
  }

  /* ---------- Attention cards for each role ---------- */
  const card = (tone, kicker, title, desc, link) => `<div class="att${tone ? ' att--' + tone : ''}"><span class="att__kicker">${kicker}</span><span class="att__title">${title}</span><span class="att__desc">${desc}</span>${link || ''}</div>`;
  const linkTo = (label, js) => `<button class="att__link" onclick="${js}">${label} &rarr;</button>`;
  function oldestCard(queue) {
    if (!queue.length) return card('green', 'Your queue', 'Nothing waiting for you', 'New work appears here as soon as it reaches your step.');
    const o = queue.slice().sort((a, b) => new Date(lastActionAt(a)) - new Date(lastActionAt(b)))[0], d = daysSince(lastActionAt(o));
    return card('amber', 'Oldest in your queue', `${esc(o.id)} · ${plural(d, 'day')} waiting`, `${esc(o.entityName)}, ${esc(o.title)}`, linkTo('Review now', `openAppDetail('${esc(o.id)}')`));
  }
  function roleCards(apps, queue) {
    const role = session.role;
    if (role === 'department') {
      const resub = queue.filter(a => a.resubmitCount > 0);
      const waiting = apps.filter(a => a.deficiency && a.stage === 'department_scrutiny');
      const week = apps.filter(a => daysSince(a.submittedAt) < 7);
      const oldestWait = waiting.length ? Math.max(...waiting.map(a => daysSince(lastActionAt(a)))) : 0;
      return [
        oldestCard(queue),
        card('', 'Received in the last 7 days', plural(week.length, 'new application'), `${week.filter(a => a.group === 'incentives').length} Incentives · ${week.filter(a => a.group === 'interventions').length} Interventions`),
        resub.length
          ? card('amber', 'Back after resubmission', plural(resub.length, 'application'), 'The applicant has responded to your deficiency. Check the corrected documents.', linkTo('Open', `openAppDetail('${esc(resub[0].id)}')`))
          : card('green', 'Back after resubmission', 'None waiting', 'Applications you returned come back here once the applicant responds.'),
        card(waiting.length ? 'red' : 'green', 'Deficiencies you raised', waiting.length ? `${plural(waiting.length, 'applicant')} yet to respond` : 'All answered', waiting.length ? `Oldest open for ${plural(oldestWait, 'day')}. Anchor Investment applicants have 30 days to respond.` : 'No open deficiencies from Department scrutiny.', waiting.length ? linkTo('See the list', "document.getElementById('roleDesk').scrollIntoView({block:'start'})") : '')
      ].join('');
    }
    if (role === 'amc') {
      const pending = apps.filter(a => a.stage === 'amc_review' && !a.deficiency);
      const sanctioned = apps.filter(a => a.stage === 'sanctioned');
      const returned = apps.filter(returnedByAmc);
      return [
        oldestCard(queue),
        card('', 'Recommended, awaiting decision', sumByUnit(pending), `Across ${plural(pending.length, 'application')} recommended by the Sub-Evaluation Committees.`, pending.length ? linkTo('Open the agenda', 'openAgenda()') : ''),
        card('green', 'Sanctioned so far', sumByUnit(sanctioned), `${plural(sanctioned.length, 'Sanction Order')} issued.`, linkTo('By Sub-component', "document.getElementById('roleDesk').scrollIntoView({block:'start'})")),
        card(returned.length ? 'amber' : 'green', 'Returned to committees', returned.length ? plural(returned.length, 'application') : 'None', returned.length ? 'Sent back for re-examination and not yet recommended again.' : 'Nothing is waiting on a committee after a return.')
      ].join('');
    }
    const g = OFFICIAL_ROLES[role].group;
    const mine = apps.filter(a => (!g || a.group === g));
    const returned = mine.filter(returnedByAmc);
    const atAmc = mine.filter(a => a.stage === 'amc_review');
    const sanc = mine.filter(a => a.stage === 'sanctioned').length, rej = mine.filter(a => a.stage === 'rejected').length;
    return [
      oldestCard(queue),
      returned.length
        ? card('red', 'Sent back by the Department', plural(returned.length, 'application'), `The Department asked: “${esc(returned[0].history[returned[0].history.length - 1].remarks || 'Re-examine')}”`, linkTo('Re-examine', `openAppDetail('${esc(returned[0].id)}')`))
        : card('green', 'Sent back by the Department', 'None', 'The Department has not sent anything back to you.'),
      card('', 'With the Department on your recommendation', plural(atAmc.length, 'application'), `Recommended assistance: ${sumByUnit(atAmc)}`),
      card('green', 'Outcome of your recommendations', `${sanc} sanctioned · ${rej} not approved`, `${pillarName(g)} pillar, all time.`, linkTo('See them', "document.getElementById('roleDesk').scrollIntoView({block:'start'})"))
    ].join('');
  }

  /* ---------- Extra detail on each queue row ---------- */
  function enrichQueue(apps) {
    document.querySelectorAll('#dashQueueBody tr').forEach(tr => {
      if (tr.dataset.enriched) return;
      const a = apps.find(x => x.id === tr.cells[0].textContent.trim());
      if (!a) return;
      tr.dataset.enriched = '1';
      const comp = tr.cells[1], ent = tr.cells[2];
      if (session.role === 'department') {
        const up = a.docs.filter(d => d.uploaded).length;
        comp.insertAdjacentHTML('beforeend', `<span class="qmeta">Goes to: <b>${esc(COMMITTEE_LABEL[a.code])}</b></span>`);
        ent.insertAdjacentHTML('beforeend', `<span class="qmeta">Documents: <b>${up} of ${a.docs.length}</b> uploaded</span>${a.resubmitCount ? `<span class="qtag qtag--warn">Resubmitted (${a.resubmitCount}/2)</span>` : ''}`);
      } else if (session.role === 'amc') {
        const r = recommendation(a);
        comp.insertAdjacentHTML('beforeend', r ? `<span class="qmeta">Recommended by ${esc(COMMITTEE_LABEL[a.code])}, ${fmtDate(r.at)}</span>` : '');
        ent.insertAdjacentHTML('beforeend', `<span class="qmeta">Recommended: <b>${a.assist != null ? fmtAmt(a.assist, a.assistUnit) : 'amount not stated'}</b></span>`);
      } else {
        const ind = indicative(a);
        const pass = a.eligibility && a.eligibility.status === 'pass';
        comp.insertAdjacentHTML('beforeend', `<span class="qtag ${pass ? 'qtag--ok' : 'qtag--no'}">${pass ? 'Self-check: eligible' : 'Self-check: not eligible'}</span>`);
        ent.insertAdjacentHTML('beforeend', `<span class="qmeta">Indicative support: <b>${ind ? fmtAmt(ind.amount, ind.unit) : perPlan(a.code).toLowerCase()}</b></span>${returnedByAmc(a) ? '<span class="qtag qtag--warn">Returned by the AMC</span>' : ''}`);
      }
    });
  }

  /* ---------- A panel of each role's own work ---------- */
  const desk = document.createElement('div');
  desk.className = 'dash__card';
  desk.id = 'roleDesk';
  desk.style.marginTop = '22px';
  document.getElementById('dashQueueTable').closest('.dash__card').after(desk);
  function renderDesk(apps) {
    const role = session.role;
    if (role === 'department') {
      const rows = apps.filter(a => a.deficiency && a.stage === 'department_scrutiny').sort((a, b) => new Date(lastActionAt(a)) - new Date(lastActionAt(b)));
      desk.innerHTML = `<h2 class="dash__queue-title">Deficiencies you raised</h2><p>Applications you returned to the applicant during scrutiny. They come back to your queue when the applicant responds.</p>
        ${rows.length ? `<div class="table-wrap"><table class="desk-table"><caption class="sr-only">Deficiencies you raised</caption><thead><tr><th scope="col">Application</th><th scope="col">Entity</th><th scope="col">What you asked for</th><th scope="col" class="num">Open for</th><th scope="col" class="num">Responses used</th><th scope="col"><span class="sr-only" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Action</span></th></tr></thead><tbody>
        ${rows.map(a => { const d = daysSince(lastActionAt(a)); const late = false; return `<tr><td><b>${esc(a.id)}</b><span class="qmeta">${esc(a.title)}</span></td><td>${esc(a.entityName)}</td><td>${esc(a.deficiencyRemarks || 'See history')}</td><td class="num">${plural(d, 'day')}${a.code === '1.2' ? `<span class="qmeta">${late ? 'Past the 30-day limit' : `${30 - d} days left of 30`}</span>` : ''}</td><td class="num">${a.resubmitCount || 0} of 2</td><td><button class="btn btn--outline btn--sm" onclick="openAppDetail('${esc(a.id)}')">View</button></td></tr>`; }).join('')}
        </tbody></table></div>` : '<p class="dash__empty">No open deficiencies from Department scrutiny.</p>'}`;
      return;
    }
    if (role === 'amc') {
      const rows = Object.keys(COMPONENTS).map(code => {
        const of = apps.filter(a => a.code === code);
        const s = of.filter(a => a.stage === 'sanctioned');
        return { code, title: COMPONENTS[code].title, sanc: s, pending: of.filter(a => a.stage === 'amc_review' && !a.deficiency), rej: of.filter(a => a.stage === 'rejected').length };
      });
      const maxS = Math.max(1, ...rows.map(r => r.sanc.length));
      desk.innerHTML = `<h2 class="dash__queue-title">Sanctioned assistance by Sub-component</h2><p>Commitments made through Sanction Orders, and what is waiting for the next meeting.</p>
        <div class="table-wrap"><table class="desk-table"><caption class="sr-only">Sanctioned assistance by Sub-component</caption><thead><tr><th scope="col">Sub-component</th><th scope="col" class="num">Sanctioned</th><th scope="col" class="num">Assistance sanctioned</th><th scope="col" class="num">Not approved</th><th scope="col" class="num">Awaiting decision</th></tr></thead><tbody>
        ${rows.map(r => `<tr><td>${esc(r.title)}<div class="bar"><i style="width:${r.sanc.length / maxS * 100}%"></i></div></td><td class="num">${r.sanc.length}</td><td class="num">${r.sanc.some(a => a.assist != null) ? sumByUnit(r.sanc) : r.sanc.length ? perPlan(r.code) : '-'}</td><td class="num">${r.rej}</td><td class="num">${r.pending.length}${r.pending.length ? `<span class="qmeta">${r.pending.some(a => a.assist != null) ? sumByUnit(r.pending) : ''}</span>` : ''}</td></tr>`).join('')}
        </tbody><tfoot><tr><td>All Sub-components</td><td class="num">${rows.reduce((n, r) => n + r.sanc.length, 0)}</td><td class="num">${sumByUnit(rows.flatMap(r => r.sanc))}</td><td class="num">${rows.reduce((n, r) => n + r.rej, 0)}</td><td class="num">${rows.reduce((n, r) => n + r.pending.length, 0)}</td></tr></tfoot></table></div>
        <p class="desk-note">Amounts in crore and lakh are shown separately, as each Sub-component's Guidelines state them. Turnover Linked Support figures are ceilings: payment is made year by year against turnover growth.</p>`;
      return;
    }
    const g = OFFICIAL_ROLES[role].group;
    const rec = apps.filter(a => (!g || a.group === g) && recommendation(a)).sort((a, b) => new Date(recommendation(b).at) - new Date(recommendation(a).at));
    const outcome = a => a.stage === 'sanctioned' ? '<span class="qtag qtag--ok">Sanctioned</span>' : a.stage === 'rejected' ? '<span class="qtag qtag--no">Not approved</span>' : returnedByAmc(a) ? '<span class="qtag qtag--warn">Returned to you</span>' : '<span class="qtag">With the Department</span>';
    desk.innerHTML = `<h2 class="dash__queue-title">Your recommendations</h2><p>Everything your committee has recommended to the Department of Sports in the ${pillarName(g)} pillar, and what the Department decided.</p>
      ${rec.length ? `<div class="table-wrap"><table class="desk-table"><caption class="sr-only">Your recommendations and their outcomes</caption><thead><tr><th scope="col">Application</th><th scope="col">Entity</th><th scope="col">Recommended on</th><th scope="col" class="num">Recommended assistance</th><th scope="col">Outcome</th></tr></thead><tbody>
      ${rec.map(a => `<tr><td><b>${esc(a.id)}</b><span class="qmeta">${esc(a.title)}</span></td><td>${esc(a.entityName)}</td><td>${fmtDate(recommendation(a).at)}</td><td class="num">${a.assist != null ? fmtAmt(a.assist, a.assistUnit) : '-'}</td><td>${outcome(a)}</td></tr>`).join('')}
      </tbody></table></div>` : '<p class="dash__empty">Nothing recommended yet.</p>'}`;
  }

  wrapAfter('renderDashboard', () => {
    if (!session || !session.role) return;
    const apps = loadApps();
    const queue = apps.filter(myItem);
    renderStepper();
    document.getElementById('dashAttention').innerHTML = roleCards(apps, queue);
    enrichQueue(apps);
    renderDesk(apps);
  });

  /* ---------- The review dialog: each role's own step ---------- */
  const fields = document.getElementById('appDetailFields');
  const brief = document.createElement('div');
  fields.before(brief);
  const amountInput = (id, label, amount, unit, hint) => `
    <div class="amount-field">
      <label for="${id}">${label} (₹)<input id="${id}" type="number" min="0" step="0.01" inputmode="decimal" value="${amount != null ? Math.round(amount * 100) / 100 : ''}"></label>
      <label for="${id}Unit">Unit<select id="${id}Unit"><option value="Cr"${unit !== 'lakh' ? ' selected' : ''}>Crore</option><option value="lakh"${unit === 'lakh' ? ' selected' : ''}>Lakh</option></select></label>
      <small>${hint}</small>
    </div>`;
  const indicativeHtml = (ind, code) => ind
    ? `<div class="brief__fig"><span>Indicative support</span><b>${fmtAmt(ind.amount, ind.unit)}</b></div>`
    : `<div class="brief__fig"><span>Indicative support</span><b>${perPlan(code)}</b></div>`;
  const CHIPS = ['Upload a signed copy of the board resolution.', 'Audited financial statements for the latest year are missing.', 'A document is illegible. Please upload a clear scan.', 'The registration certificate does not match the applicant name.'];
  window.addRemark = function (i) {
    const t = document.getElementById('actionRemarks');
    t.value = (t.value.trim() ? t.value.trim() + ' ' : '') + CHIPS[i];
    t.focus();
  };
  window.updateScrutiny = function () {
    const boxes = [...document.querySelectorAll('.scrut input')];
    const done = boxes.every(b => b.checked);
    const fwd = document.getElementById('btnForward');
    if (fwd) fwd.disabled = !done;
    const note = document.getElementById('scrutNote');
    if (note) note.textContent = done ? 'All checks done. You can forward this application.' : `Tick all ${boxes.length} checks to forward. To return it instead, add remarks and choose Return for Deficiency.`;
  };

  wrapAfter('openAppDetail', id => {
    const app = loadApps().find(a => a.id === id);
    brief.innerHTML = '';
    const box = document.querySelector('#appDetailModal .modal__box');
    if (box) box.scrollTop = 0;
    if (!app || !session) return;
    const ind = indicative(app);
    const role = session.role;
    const action = document.getElementById('appDetailAction');
    const mine = myItem(app);
    const rec = recommendation(app);

    if (!role) {
      if (app.deficiency && app.applicantEmail === session.email) {
        const used = app.resubmitCount || 0;
        const docs = app.docs.filter(x => x.flagged);
        brief.innerHTML = used >= 2
          ? `<div class="brief brief--warn"><h4>No more responses allowed</h4><p>You have used both of your 2 responses. The reviewing authority will decide how to proceed${app.deficiencyRemarks ? `. Latest remark: ${esc(app.deficiencyRemarks)}` : ''}.</p></div>`
          : `<div class="brief brief--warn"><h4>Action needed from you</h4><p>${app.deficiencyRemarks ? esc(app.deficiencyRemarks) : `Replace ${plural(docs.length, 'document')} marked by the reviewer.`} You have used ${used} of 2 responses.</p></div>`;
      }
      if (app.stage === 'sanctioned') brief.innerHTML = `<div class="brief"><h4>Sanctioned assistance</h4><div class="brief__row"><div class="brief__fig"><span>Amount approved by the Department of Sports</span><b>${app.assist != null ? fmtAmt(app.assist, app.assistUnit) : 'Approved'}</b></div></div><p>Released as set out in the Operational Guidelines for ${esc(app.title)}.</p><div style="margin-top:10px"><button type="button" class="btn btn--solid btn--sm" onclick="openSanctionOrder('${esc(app.id)}')"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:5px;vertical-align:middle" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>View Official Sanction Order</button></div></div>`;
      return;
    }

    if (role === 'department' && mine) {
      const up = app.docs.filter(d => d.uploaded).length;
      brief.innerHTML = `<div class="brief"><h4>Scrutiny</h4><div class="brief__row">
        <div class="brief__fig"><span>Documents uploaded</span><b>${up} of ${app.docs.length}</b></div>
        <div class="brief__fig"><span>Applicant's eligibility self-check</span><b>${app.eligibility && app.eligibility.status === 'pass' ? 'Eligible' : 'Not eligible'}</b></div>
        <div class="brief__fig"><span>Forwards to</span><b style="font-size:15px">PMA: Recommendation desk</b></div></div>
        ${app.resubmitCount ? `<p><b>Resubmitted (${app.resubmitCount} of 2).</b> Check the corrected documents against your earlier remarks in the history below.</p>` : ''}</div>`;
      const fwd = [...action.querySelectorAll('button')].find(b => /deptAct\([^)]*'forward'\)/.test(b.getAttribute('onclick') || ''));
      if (fwd) { fwd.id = 'btnForward'; fwd.setAttribute('aria-describedby', 'scrutNote'); }
      action.insertAdjacentHTML('afterbegin', `<fieldset class="scrut"><legend>Scrutiny checklist</legend>
        <label><input type="checkbox" onchange="updateScrutiny()"> Every document listed in the Guidelines is uploaded (${up} of ${app.docs.length})</label>
        <label><input type="checkbox" onchange="updateScrutiny()"> Documents are legible, signed and in the applicant's name</label>
        <label><input type="checkbox" onchange="updateScrutiny()"> The eligibility self-check matches what the documents show</label>
        <p class="scrut__note" id="scrutNote" aria-live="polite"></p></fieldset>`);
      const remarks = document.getElementById('actionRemarks');
      if (remarks) remarks.insertAdjacentHTML('beforebegin', `<div class="remark-chips"><span>Common deficiencies:</span>${CHIPS.map((c, i) => `<button type="button" onclick="addRemark(${i})">${esc(c.replace(/\.$/, ''))}</button>`).join('')}</div>${app.code === '1.2' ? '<p class="scrut__note" style="margin:0 0 8px">If returned, the applicant has 30 days to respond (Anchor Investment Support Guidelines).</p>' : ''}`);
      updateScrutiny();
      return;
    }

    if (/^sec_/.test(role) && mine) {
      const back = returnedByAmc(app) ? app.history[app.history.length - 1] : null;
      brief.innerHTML = `${back ? `<div class="brief brief--warn"><h4>Sent back by the Department</h4><p><b>${fmtDate(back.at)}:</b> ${esc(back.remarks || 'Re-examine and recommend again.')}</p></div>` : ''}
        <div class="brief"><h4>Recommendation</h4><div class="brief__row">${indicativeHtml(ind, app.code)}
        <div class="brief__fig"><span>Applicant's eligibility self-check</span><b>${app.eligibility && app.eligibility.status === 'pass' ? 'Eligible' : 'Not eligible'}</b></div></div>
        <p>${ind ? esc(ind.basis) : `The Guidelines for this Sub-component fix support on the approved ${['1.1', '1.4'].includes(app.code) ? 'Detailed Project Report' : 'proposal'}, so there is no formula to apply here.`}</p></div>`;
      const remarks = document.getElementById('actionRemarks');
      const start = app.assist != null ? app.assist : ind ? ind.amount : null;
      if (remarks) remarks.previousElementSibling.insertAdjacentHTML('beforebegin', amountInput('recAmount', 'Recommended assistance', start, app.assistUnit || (ind && ind.unit), 'Used when you recommend this case. The Department of Sports sees it in its decision brief and agenda.'));
      return;
    }

    if (role === 'amc' && mine) {
      brief.innerHTML = `<div class="brief brief--amc"><h4>Decision brief</h4><div class="brief__row">
        <div class="brief__fig"><span>Recommended assistance</span><b>${app.assist != null ? fmtAmt(app.assist, app.assistUnit) : 'Not stated'}</b></div>
        ${indicativeHtml(ind, app.code)}
        <div class="brief__fig"><span>Recommended by</span><b style="font-size:15px">PMA: Recommendation desk</b></div></div>
        ${rec ? `<p><b>${fmtDate(rec.at)}, ${esc(rec.actor)}:</b> ${esc(rec.remarks || 'No remarks')}</p>` : ''}</div>`;
      const remarks = document.getElementById('actionRemarks');
      if (remarks) remarks.previousElementSibling.insertAdjacentHTML('beforebegin', amountInput('sancAmount', 'Assistance to sanction', app.assist != null ? app.assist : ind ? ind.amount : null, app.assistUnit || (ind && ind.unit), 'Used when you choose Approve. It is written into the Sanction Order record and shown to the applicant.'));
      return;
    }

    // Officials looking at an application that is not at their step: a read-only summary.
    if (app.assist != null || ind) {
      const sancBtn = app.stage === 'sanctioned'
        ? `<div style="margin-top:10px"><button type="button" class="btn btn--solid btn--sm" onclick="openSanctionOrder('${esc(app.id)}')"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:5px;vertical-align:middle" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>View Official Sanction Order</button></div>`
        : '';
      brief.innerHTML = `<div class="brief"><h4>Assistance</h4><div class="brief__row">
        ${app.assist != null ? `<div class="brief__fig"><span>${app.stage === 'sanctioned' ? 'Sanctioned' : 'Recommended'}</span><b>${fmtAmt(app.assist, app.assistUnit)}</b></div>` : ''}${indicativeHtml(ind, app.code)}</div>
        <p>${mine ? '' : 'View only. Only the authority currently holding this application can act on it.'}</p>${sancBtn}</div>`;
    }
  });

  /* Carry the amounts through the committee's and the AMC's actions */
  const readAmount = id => {
    const el = document.getElementById(id);
    if (!el || el.value === '') return null;
    const n = Number(el.value);
    /* a box the screen fills itself (2.2 skill: the total of the activity heads, to 4 decimals) is kept as it is, so
       the sanction is the heads approved (41.4); a typed amount keeps 2 decimals */
    return isFinite(n) && n >= 0 ? { amount: el.readOnly ? Math.round(n * 10000) / 10000 : Math.round(n * 100) / 100, unit: document.getElementById(id + 'Unit').value } : null;
  };
  const toCr = (n, unit) => unit === 'lakh' ? n / 100 : n;
  // Returns a message when the amount typed is unusable, so the action can be stopped before anything is saved.
  const amountProblem = (id, inputId) => {
    const el = document.getElementById(inputId);
    if (!el) return '';
    const app = loadApps().find(a => a.id === id);
    const ind = app && indicative(app);
    const raw = el.value.trim();
    if (raw === '') return ind ? 'Enter the assistance amount before continuing.' : '';
    const n = Number(raw);
    if (!isFinite(n) || n < 0) return 'Enter an amount of zero or more.';
    const unit = document.getElementById(inputId + 'Unit').value;
    if (ind && toCr(n, unit) > toCr(ind.max, ind.unit) + 0.0001) return `That is more than the Guidelines allow here (up to ${fmtAmt(ind.max, ind.unit)}). Lower the amount to continue.`;
    return '';
  };
  const withAmount = (fnName, inputId, isGo, label) => {
    const orig = window[fnName];
    window[fnName] = function (id, action) {
      if (isGo(action)) {
        const problem = amountProblem(id, inputId);
        if (problem) {
          const el = document.getElementById(inputId);
          el.setAttribute('aria-invalid', 'true');
          (window.cipsFieldError ? cipsFieldError(el, problem) : alert(problem));
          el.focus();
          return;
        }
      }
      const amt = isGo(action) ? readAmount(inputId) : null;
      const before = (loadApps().find(a => a.id === id) || {}).stage;
      orig.apply(this, arguments);
      const apps = loadApps();
      const app = apps.find(a => a.id === id);
      if (!app || !amt || app.stage === before) return;
      app.assist = amt.amount;
      app.assistUnit = amt.unit;
      const h = app.history[app.history.length - 1];
      h.remarks = `${h.remarks ? h.remarks.replace(/\.?$/, '. ') : ''}${label}: ${fmtAmt(amt.amount, amt.unit)}.`;
      saveApps(apps);
      if (session && session.role) renderDashboard();
    };
  };
  withAmount('secAct', 'recAmount', a => a === 'recommend', 'Recommended assistance');
  withAmount('amcAct', 'sancAmount', a => a === 'approve' || a === 'approve_cond', 'Sanctioned assistance');

  /* Applicant: show the sanctioned amount on the card */
  wrapAfter('renderMyApplications', () => {
    if (!session || session.role) return;
    const apps = loadApps();
    document.querySelectorAll('#myappsList .myapps__card').forEach(c => {
      const a = apps.find(x => x.id === c.querySelector('.myapps__card-id').textContent.trim());
      if (!a) return;
      const box = c.querySelector('.approved-box');
      if (box) {
        const p = box.querySelector('p');
        if (p && a.assist != null && !p.dataset.amt) {
          p.dataset.amt = '1';
          p.insertAdjacentHTML('beforeend', ` <b>Sanctioned assistance: ${fmtAmt(a.assist, a.assistUnit)}.</b>`);
        }
        if (!box.querySelector('.btn-sanc-order')) {
          box.insertAdjacentHTML('beforeend', `<div style="margin-top:10px"><button type="button" class="btn btn--solid btn--sm btn-sanc-order" onclick="openSanctionOrder('${a.id}')"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:5px;vertical-align:middle" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>View Official Sanction Order</button></div>`);
        }
      }
    });
  });
})();

