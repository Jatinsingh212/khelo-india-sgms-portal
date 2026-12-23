/* The pages of a person who has signed in (23 December 2026; the owner chose the drawing "Side menu"):
   1. a menu at the left, for the applicant and for the two offices;
   2. My Applications: what the applicant has to do comes first, the other applications below it;
   3. the Dashboard of the PMA and of the Department of Sports: what waits for the office, where the applications are,
      and the records;
   4. an application, opened: a page of its own, with the stages on top and the work straight after them;
   5. the bell, which shows the same list as the page.
   The older screens go on working underneath: every action is still theirs, and is checked by the server. This file decides
   only what is shown and where. It is loaded last; its styles are in desk-*.css. If it does not run, the older pages show. */
(() => {
  const K = window.KV3; if (!K) return;
  const { $, $$, esc, hi, T, after, ready, sess, fmtDay } = K;
  window.__ksBell = true;                                       /* the bell is written here (part 5) */
  const PER = 15, DAY = 864e5;
  const el = id => document.getElementById(id);
  const refOf = id => (window.cipsRefOf ? window.cipsRefOf(id) : id), idOf = t => (window.cipsIdOf ? window.cipsIdOf(t) : t);
  const nameOf = code => esc(K.title(code));
  const typed = s => `<span data-v3-typed="1">${esc(s || '')}</span>`;   /* written by a person: the older code, which changes the portal's own words, leaves it alone */
  const time = d => new Date(d).getTime() || 0;
  const day = d => esc(fmtDay(d));
  const dayNo = t => Math.floor((t + 5.5 * 36e5) / DAY), daysFrom = d => Math.max(0, dayNo(Date.now()) - dayNo(time(d)));   /* calendar days in India */
  const waited = d => { const n = daysFrom(d); return n === 0 ? T('today', 'आज से') : `${n} ${T(n === 1 ? 'day' : 'days', 'दिन')}`; };
  const lastAt = a => { const h = a.history || []; return (h.length ? h[h.length - 1].at : '') || a.submittedAt; };
  const isOpen = a => !['sanctioned', 'rejected'].includes(a.stage);
  const phase = a => { try { return a.life && window.v3Life ? window.v3Life.phase(a) : null; } catch (e) { return null; } };
  const own = () => { const s = sess(); return !s || s.role ? [] : K.apps().filter(a => (window.v3Owns ? window.v3Owns(a) : a.applicantEmail === s.email)); };
  /* the office signed in: 'pma' or 'department', and nothing for an applicant */
  const who = () => { const d = window.v3Desk && window.v3Desk(), s = sess(); return d && s && s.role ? d.who : ''; };
  const ARROW = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4"/></svg>';

  /* ================= the steps after an approval, in words ================= */
  /* every pending step of an approved application, whichever desk of the office is open (see cipsTasks in v3-layer-js) */
  const tasks = a => {
    if (a.stage !== 'sanctioned' || !window.cipsTasks) return [];
    window.__ksAllTasks = true;
    try { return window.cipsTasks(a) || []; } catch (e) { return []; } finally { window.__ksAllTasks = false; }
  };
  const inHi = s => { if (!hi()) return s; const c = window.cipsHiTr ? window.cipsHiTr(s) : s; return c !== s || !window.cipsR36Tr ? c : window.cipsR36Tr(s); };
  const amt = s => (hi() ? s.replace(/\bcrore\b/g, 'करोड़').replace(/\blakh\b/g, 'लाख') : s);
  const bare = s => String(s || '').replace(/ \([^)]*\)$/, '');       /* "Approval Letter (designation of SGMZ)" */
  const noRef = x => x.replace(/, meeting \d+(?:\.\d+)*$/, '').replace(/, \d+(?:\.\d+)* के अनुरूप$/, '').replace(/ \(\d+(?:\.\d+)+\)$/, '');
  const T_HI = [
    [/^Accept the (.+?)(?: by (\d+ \w+ \d+))?$/, m => (m[2] ? `${fmtDay(new Date(m[2] + ' 12:00'))} तक ` : '') + `${inHi(m[1])} स्वीकार करें`],
    [/^Sign and upload: (.+)$/, m => `हस्ताक्षर करके अपलोड करें: ${inHi(m[1])}`], [/^Submit evidence: (.+)$/, m => `साक्ष्य जमा करें: ${inHi(m[1])}`],
    [/^Respond on (.+)$/, m => `उत्तर दें: ${inHi(m[1])}`], [/^Refund (.+)$/, m => `राशि वापस करें: ${amt(m[1])}`],
    [/^Submit the completion documents$/, () => 'समापन दस्तावेज़ जमा करें'], [/^Submit the revised statements/, () => 'स्वीकृति आदेश से पहले संशोधित विवरण जमा करें']
  ];
  const say = s => {
    const t = String(s || '').replace(/^Evidence for: /, 'Submit evidence: ');
    if (hi()) for (const [re, f] of T_HI) { const m = re.exec(t); if (m) return noRef(f(m)); }
    return noRef(t);
  };
  /* what a step is about, the small line under it, and the word on its button; k is used to count steps of one kind */
  const STEP = [
    [/^Upload the (.+)$/, m => ['let', inHi(bare(m[1])), T('To be uploaded', 'अपलोड किया जाना है'), /Order/.test(m[1]) ? T('Upload order', 'आदेश अपलोड करें') : T('Upload letter', 'पत्र अपलोड करें')]],
    [/^Acceptance period over/, () => ['lps', T('Acceptance', 'स्वीकृति'), T('The period is over', 'अवधि समाप्त'), T('Record lapse', 'व्यपगमन दर्ज करें')]],
    [/^Record (?:execution|the copy received): (.+)$/, m => ['agr', T('Agreement', 'समझौता'), inHi(m[1]), T('Record agreement', 'समझौता दर्ज करें')]],
    [/^Verify evidence: (.+)$/, m => ['cps', T('Conditions', 'शर्तें'), noRef(inHi(m[1])), T('Verify evidence', 'साक्ष्य सत्यापित करें')]],
    [/^Verify completion and close/, () => ['cls', T('Completion', 'समापन'), T('Documents received', 'दस्तावेज़ प्राप्त'), T('Close project', 'परियोजना बंद करें')]],
    [/^Record PFMS release: (.+)$/, m => ['rel', T('Release', 'राशि जारी करना'), inHi(m[1]), T('Record release', 'राशि दर्ज करें')]],
    [/^Confirm refund of (.+)$/, m => ['ref', T('Refund', 'राशि वापसी'), amt(m[1]), T('Confirm refund', 'वापसी की पुष्टि करें')]],
    [/^Review: (.+), (.+)$/, m => ['rep', T('Report', 'रिपोर्ट'), `${inHi(m[1])}, ${inHi(m[2])}`, T('Review', 'समीक्षा करें')]],
    [/^Decide: (.+)$/, (m, t) => ['req', T('Request', 'अनुरोध'), noRef(inHi(m[1])), t.role === 'amc' ? T('Decide', 'निर्णय लें') : T('Examine', 'जांचें')]],
    [/^Verify (.+)$/, (m, t) => ['clm', T('Claim', 'दावा'), inHi(m[1]), t.role === 'amc' ? T('Decide', 'निर्णय लें') : T('Verify claim', 'दावा सत्यापित करें')]],
    [/^Accept the (.+?)(?: by .+)?$/, m => ['acc', T('Acceptance', 'स्वीकृति'), inHi(bare(m[1])), /Order/.test(m[1]) ? T('Accept order', 'आदेश स्वीकार करें') : T('Accept letter', 'पत्र स्वीकार करें')]],
    [/^Sign and upload: (.+)$/, m => ['agr', T('Agreement', 'समझौता'), inHi(m[1]), T('Upload agreement', 'समझौता अपलोड करें')]],
    [/^Evidence for: (.+)$/, m => ['cps', T('Conditions', 'शर्तें'), noRef(inHi(m[1])), T('Submit evidence', 'साक्ष्य जमा करें')]],
    [/^Respond on (.+)$/, m => ['clm', T('Claim', 'दावा'), T('Returned for correction', 'सुधार के लिए लौटाया गया'), T('Respond', 'उत्तर दें')]],
    [/^Refund (.+)$/, m => ['ref', T('Refund', 'राशि वापसी'), amt(m[1]), T('Record refund', 'वापसी दर्ज करें')]],
    [/^Submit the completion documents$/, () => ['cls', T('Completion', 'समापन'), T('Documents awaited', 'दस्तावेज़ प्रतीक्षित'), T('Submit documents', 'दस्तावेज़ जमा करें')]],
    [/^Submit the revised statements/, () => ['stm', T('Revised statements', 'संशोधित विवरण'), T('Before the Sanction Order', 'स्वीकृति आदेश से पहले'), T('Submit statements', 'विवरण जमा करें')]]
  ];
  const stepOf = t => {
    for (const [re, f] of STEP) { const m = re.exec(t.text || ''); if (m) { const [k, n, sub, btn] = f(m, t); return { k, n, sub, btn }; } }
    return { k: 'oth', n: say(t.text), sub: '', btn: T('Open', 'खोलें') };
  };

  /* the history, in plain words: the records keep the older texts */
  const REC = {
    approval: ['Recommended to the AMC for approval', 'एएमसी को अनुमोदन की अनुशंसा'], 'approval with conditions': ['Recommended to the AMC for approval with conditions', 'एएमसी को शर्तों सहित अनुमोदन की अनुशंसा'],
    'deferment pending information': ['Recommended to the AMC: wait for more information', 'एएमसी को अनुशंसा: और जानकारी की प्रतीक्षा'], rejection: ['Recommended to the AMC for rejection', 'एएमसी को अस्वीकृति की अनुशंसा']
  };
  const DID = [
    [/^Application submitted$/, () => T('Application submitted', 'आवेदन जमा किया गया')],
    [/^Applicant resubmitted(?: documents)? \((\d)\/2/, m => T(`Response submitted (${m[1]} of 2)`, `उत्तर जमा किया गया (2 में से ${m[1]})`)],
    [/^Document marked for resubmission: (.+)$/, m => T(`To be corrected: ${m[1]}`, `सुधारा जाना है: ${inHi(m[1])}`)],
    [/^Scrutiny complete · /, () => T('Scrutiny completed. Sent for recommendation.', 'जांच पूरी। अनुशंसा के लिए भेजा गया।')],
    [/^Verified by the Department · placed before the AMC/, () => T('Scrutiny completed. Placed before the AMC.', 'जांच पूरी। एएमसी के समक्ष रखा गया।')],
    [/^Rejected at preliminary scrutiny: a mandatory condition is not met$/, () => T('Not approved at scrutiny: a mandatory condition is not met', 'जांच पर अनुमोदित नहीं: एक अनिवार्य शर्त पूरी नहीं')],
    [/^Returned for deficiency \(/, () => T('Returned for correction', 'सुधार के लिए लौटाया गया')],
    [/^Appraisal complete · recommended to AMC: (.+)$/, m => (REC[m[1]] ? T(...REC[m[1]]) : inHi(m[0]))],
    [/^AMC approved with conditions/, () => T('Approved with conditions', 'शर्तों सहित अनुमोदित')],
    [/^AMC approved/, () => T('Approved', 'अनुमोदित')],
    [/^AMC deferred the decision/, () => T('Decision deferred for more information', 'और जानकारी के लिए निर्णय स्थगित')],
    [/^Returned to .+ by AMC$/, () => T('Sent back to the PMA', 'पीएमए को वापस भेजा गया')],
    [/^AMC rejected the application$/, () => T('Not approved', 'अनुमोदित नहीं')],
    [/^(.+?) issued by the Department(?:, for and on behalf of the President of India)?$/, m => T(`${bare(m[1])} issued`, `${inHi(bare(m[1]))} जारी`)]
  ];
  const did = h => { const s = String(h.action || ''); for (const [re, f] of DID) { const m = re.exec(s); if (m) return f(m); } return inHi(s); };

  /* ================= the stages of an application ================= */
  const letterOf = a => (['1.1', '1.2', '1.3'].includes(a.code) ? 'Approval Letter' : 'Sanction Order');
  const direct = a => !!(window.v3NoMoneyZone && window.v3NoMoneyZone(a));       /* an additional zone: no recommendation, no money */
  const PMA_LINE = /^(Scrutiny complete|Rejected at preliminary scrutiny|Returned for deficiency \(Department scrutiny\)|Document marked for resubmission|Verified by the Department · placed before the AMC)/;
  const byPma = h => /^sec_/.test(h.role || '') || h.role === 'pma' || (h.role === 'department' && PMA_LINE.test(h.action || ''));   /* the PMA's scrutiny signs with an older name of the Department's desk */
  const officeOf = h => (h.role === 'applicant' ? T('Applicant', 'आवेदक') : h.role === 'amc' ? T('AMC', 'एएमसी') : byPma(h) ? T('PMA', 'पीएमए') : T('Department of Sports', 'खेल विभाग'));
  const whereOf = a => {
    if (a.stage === 'rejected') { const h = (a.history || []).filter(x => /reject/i.test(x.action || '')).pop(); return h && h.role === 'department' ? 'scr' : 'dec'; }
    if (isOpen(a)) return a.stage === 'amc_review' ? 'dec' : a.stage === 'sec_appraisal' ? 'rec' : 'scr';
    const p = phase(a) || { key: 'issue', letter: 0 };
    return p.key === 'closed' ? 'end' : p.key === 'lapsed' || p.key === 'accept' || (p.key === 'issue' && !p.letter) ? 'let' : 'run';
  };
  const stagesOf = a => {
    const h = a.history || [], last = f => { const l = h.filter(f); return l.length ? l[l.length - 1].at : ''; }, L = a.life || {}, o = who(), at = whereOf(a), p = phase(a) || {};
    const list = [
      { k: 'sub', n: T('Submitted', 'जमा किया गया'), at: a.submittedAt },
      { k: 'scr', n: T('Scrutiny', 'जांच'), of: 'pma', at: last(x => x.role === 'department' && /forwarded|placed before/i.test(x.action || '')) },
      { k: 'rec', n: T('Recommendation', 'अनुशंसा'), of: 'pma', at: last(x => /^sec_/.test(x.role || '') && /recommended/i.test(x.action || '')) },
      { k: 'dec', n: T('Decision', 'निर्णय'), of: 'amc', at: last(x => x.role === 'amc' && /^(AMC )?(approved|rejected|sanctioned)/i.test(x.action || '')) },
      { k: 'let', n: inHi(letterOf(a)), of: 'dos', at: ((L.letters || [])[0] || {}).at },
      { k: 'run', n: direct(a) ? T('Implementation', 'कार्यान्वयन') : T('Implementation and claims', 'कार्यान्वयन और दावे'), of: 'app' },
      { k: 'end', n: T('Completed', 'पूर्ण'), at: at === 'end' ? (L.closure || {}).closedAt || lastAt(a) : '' }
    ].filter(s => !(s.k === 'rec' && direct(a)));
    const i = list.findIndex(s => s.k === at), gone = a.stage === 'rejected' || p.key === 'lapsed';
    const OFF = { pma: T('PMA', 'पीएमए'), amc: T('AMC', 'एएमसी'), dos: T('Department of Sports', 'खेल विभाग'), app: T('Applicant', 'आवेदक') };
    const here = list[i]; if (o && here && here.k === 'run') { const pl = placeOf(a); if (OFF[pl]) here.of = pl; }
    list.forEach((s, j) => {
      s.s = j < i || at === 'end' ? 'done' : j === i ? 'now' : '';
      if (s.s === 'done') s.d = s.at ? fmtDay(s.at) : '';
      else if (s.s === 'now') {
        const mine = o && ((o === 'pma' && s.of === 'pma') || (o === 'department' && (s.of === 'amc' || s.of === 'dos')));
        s.d = a.stage === 'rejected' ? T(`Not approved on ${fmtDay(lastAt(a))}`, `${fmtDay(lastAt(a))} को अनुमोदित नहीं`)
          : p.key === 'lapsed' ? T(`Lapsed on ${fmtDay(L.lapsed.at)}`, `${fmtDay(L.lapsed.at)} को व्यपगत`)
          : a.deficiency ? T(`Returned on ${fmtDay(lastAt(a))}`, `${fmtDay(lastAt(a))} को लौटाया गया`)
          : s.k === 'let' ? (p.key === 'accept' ? T('To be accepted by the applicant', 'आवेदक द्वारा स्वीकार किया जाना है') : T('To be uploaded', 'अपलोड किया जाना है'))
          : o ? OFF[s.of] + (mine ? T(', this office', ', यह कार्यालय') : '') : T(`Since ${fmtDay(lastAt(a))}`, `${fmtDay(lastAt(a))} से`);
      } else s.d = o && s.of ? OFF[s.of] : '';
    });
    return gone ? list.slice(0, i + 1) : list;      /* nothing follows a refusal or a lapse */
  };
  const stageList = (a, cls) => `<ol class="${cls}" aria-label="${T('Stages of this application', 'इस आवेदन के चरण')}">${stagesOf(a).map((s, i, l) => `<li class="${s.s ? 'is-' + s.s : ''}"${s.s === 'now' ? ' aria-current="step"' : ''}><b>${s.s === 'now' ? `<i class="ks-nth">${T(`Stage ${i + 1} of ${l.length}: `, `${l.length} में से चरण ${i + 1}: `)}</i>` : ''}${esc(s.n)}</b>${s.d ? ` <span>${esc(s.d)}</span>` : ''}</li>`).join('')}</ol>`;
  const TAG = {
    back: () => T('Returned for correction', 'सुधार के लिए लौटाया गया'), wait: () => T('Under review', 'समीक्षाधीन'), yes: () => T('Approved', 'अनुमोदित'), no: () => T('Not approved', 'अनुमोदित नहीं'),
    end: () => T('Completed', 'पूर्ण'), lapse: () => T('Approval lapsed', 'अनुमोदन व्यपगत')
  };
  const stateOf = a => {
    if (a.stage === 'rejected') return 'no'; if (isOpen(a)) return a.deficiency ? 'back' : 'wait';
    const p = phase(a); return p && p.key === 'closed' ? 'end' : p && p.key === 'lapsed' ? 'lapse' : 'yes';
  };
  const tag = a => { const s = stateOf(a); return `<span class="ks-tag ks-tag--${s === 'lapse' ? 'no' : s}">${TAG[s]()}</span>`; };

  /* ================= parts used on every page ================= */
  const ROLE = { table: ' role="table"', thead: ' role="rowgroup"', tbody: ' role="rowgroup"', tfoot: ' role="rowgroup"', tr: ' role="row"', td: ' role="cell"', 'th scope="col"': ' role="columnheader"', 'th scope="row"': ' role="rowheader"' };   /* on a phone the rows stand as blocks; the table stays a table for a screen reader */
  /* writes a part of the page only when it has changed, and keeps the field or button in use */
  const put = (box, html) => {
    if (!box || (box.__ks === html && box.childNodes.length)) return;
    const f = document.activeElement, id = f && box.contains(f) ? f.id : '', at = id && f.selectionStart != null ? f.selectionStart : null;
    box.__ks = html; box.innerHTML = html.replace(/<(table|thead|tbody|tfoot|tr|td|th scope="(?:col|row)")(?=[\s>])/g, (m, t) => m + ROLE[t]);
    const n = id && el(id); if (n) { n.focus({ preventScroll: true }); if (at != null) try { n.setSelectionRange(at, at); } catch (e) {} }
  };
  const frame = v => {
    if (!$(':scope > .ks-side', v)) v.insertAdjacentHTML('afterbegin', '<div class="ks-side"><nav class="ks-menu"></nav></div><div class="ks-work"><div class="ks-work__in"></div></div>');
    v.classList.add('ks-on');
    return [$(':scope > .ks-side > .ks-menu', v), $(':scope > .ks-work > .ks-work__in', v)];
  };
  const clear = v => { if (v && v.classList.contains('ks-on')) { v.classList.remove('ks-on'); v.removeAttribute('data-ks'); $$(':scope > .ks-side, :scope > .ks-work', v).forEach(x => x.remove()); } };
  let fold = false;                                              /* the menu on a phone: one line until it is opened */
  const item = (id, text, n, cur, sub) => `<li><button type="button" class="ks-item${sub ? ' ks-item--sub' : ''}" id="ksM-${id}" data-ksgo="${id}"${cur === id ? ' aria-current="page"' : ''}><span>${text}</span>${n == null ? '' : `<span class="ks-n">${n}</span>`}</button></li>`;
  const menu = (nav, label, html) => {
    nav.setAttribute('aria-label', label);
    put(nav, `<button type="button" class="ks-fold" id="ksFold" aria-expanded="${fold}" aria-controls="ksList">${T('In this section', 'इस अनुभाग में')} ${ARROW}</button><div class="ks-list${fold ? ' is-open' : ''}" id="ksList">${html}</div>`);
  };
  const crumb = (path, here) => `<nav class="ks-crumb" aria-label="${T('Breadcrumb', 'पृष्ठ पथ')}"><a href="#/" data-v3go="home">${T('Home', 'मुख्य पृष्ठ')}</a><i aria-hidden="true">/</i>${path.map(p => `<button type="button" class="ks-link" data-ksgo="${p[0]}">${p[1]}</button><i aria-hidden="true">/</i>`).join('')}<span aria-current="page">${here}</span></nav>`;
  const head = (path, title, here, tools) => `<div class="ks-head"><div>${crumb(path, here || title)}<h1 class="ks-h1" id="ksH" tabindex="-1">${title}</h1></div>${tools ? `<div class="ks-tools">${tools}</div>` : ''}</div>`;
  const h2 = (text, n, small) => `<h2 class="ks-h2">${text}${n == null ? '' : ` <span>(${n})</span>`}${small ? `<small>${small}</small>` : ''}</h2>`;
  const none = text => `<p class="ks-none">${text}</p>`;
  const table = (cls, caption, heads, rows) => `<div class="ks-box"><table class="ks-t ${cls}"><caption class="v3-sr">${caption}</caption><thead><tr>${heads.map(h => (h[0] === '-' ? `<th scope="col"><span class="v3-sr">${h.slice(1)}</span></th>` : `<th scope="col">${h}</th>`)).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
  const openBtn = (a, word, solid, desk) => `<button type="button" class="ks-btn${solid ? ' ks-btn--solid' : ''}" data-ksopen="${esc(a.id)}"${desk ? ` data-ksdesk="${desk}"` : ''}>${word}<span class="v3-sr"> ${esc(refOf(a.id))}</span></button>`;
  let whole = false;                                             /* on paper the whole list is printed, not one page of it */
  const cut = (list, p) => (whole ? list : list.slice(p * PER, p * PER + PER));
  const pager = (key, total, p) => {
    const n = Math.ceil(total / PER); if (n < 2 || whole) return '';
    const a = p * PER + 1, b = Math.min(total, (p + 1) * PER);
    return `<div class="ks-foot"><span role="status">${T(`Showing ${a} to ${b} of ${total}`, `${total} में से ${a} से ${b}`)}</span><div><button type="button" class="ks-btn" data-ksturn="${key}:${p - 1}"${p ? '' : ' disabled'}>${T('Previous', 'पिछला')}</button><button type="button" class="ks-btn" data-ksturn="${key}:${p + 1}"${p < n - 1 ? '' : ' disabled'}>${T('Next', 'अगला')}</button></div></div>`;
  };
  const inRange = (n, p) => Math.min(p, Math.max(0, Math.ceil(n / PER) - 1));

  /* ================= 2. My Applications ================= */
  const my = { page: 'all', p: 0, rows: null };                  /* rows: the applications whose stages are unfolded */
  const MY = {
    all: ['My Applications', 'मेरे आवेदन'], back: ['Returned for correction', 'सुधार के लिए लौटाए गए'], wait: ['Under review', 'समीक्षाधीन'],
    yes: ['Approved', 'अनुमोदित'], no: ['Not approved', 'अनुमोदित नहीं'], inc: ['Incubator empanelment', 'इनक्यूबेटर सूचीबद्धता']
  };
  const myName = k => T(MY[k][0], MY[k][1]);
  const groupOf = a => (a.stage === 'rejected' ? 'no' : a.stage === 'sanctioned' ? 'yes' : a.deficiency ? 'back' : 'wait');
  const AUTO = /^Resubmit the marked documents\.?$/;             /* the sentence the portal writes by itself */
  /* what the applicant has to do on an application */
  const myWork = a => {
    if (a.deficiency && isOpen(a)) {
      const used = a.resubmitCount || 0, marked = (a.docs || []).filter(d => d.flagged), said = a.deficiencyRemarks && !(marked.length && AUTO.test(a.deficiencyRemarks)) ? a.deficiencyRemarks : '';
      if (used >= 2) return { need: false };
      return { need: true, typed: !!said, text: said || (marked.length ? T('Upload corrected file: ', 'संशोधित फ़ाइल अपलोड करें: ') + inHi(marked[0].name) : T('Correct the application and submit it again.', 'आवेदन सुधारें और दोबारा जमा करें।')),
        more: said ? 0 : marked.length - 1, unit: 'doc', btn: T('Respond', 'उत्तर दें') };
    }
    const t = tasks(a).filter(x => x.role === 'applicant'); if (!t.length) return { need: false };
    const s = stepOf(t[0]), l = ((a.life || {}).letters || [])[0];
    return { need: true, text: say(t[0].text), more: t.length - 1, unit: 'step', btn: s.btn, small: s.k === 'acc' && l && l.at ? T(`Issued on ${fmtDay(l.at)}`, `${fmtDay(l.at)} को जारी`) : '' };
  };
  const moreText = (n, unit) => (!(n > 0) ? '' : unit === 'doc' ? T(`and ${n} more ${n === 1 ? 'document' : 'documents'}`, `और ${n} दस्तावेज़`) : T(`and ${n} more ${n === 1 ? 'step' : 'steps'}`, `और ${n} चरण`));
  /* where an application stands when nothing is asked of the applicant */
  const standing = a => {
    const on = fmtDay(lastAt(a)), k = whereOf(a), s = stagesOf(a).find(x => x.k === k) || { n: '' }, p = phase(a) || {};
    if (a.stage === 'rejected') return [s.n, T(`Decided on ${on}`, `${on} को निर्णय`)];
    if (p.key === 'closed') return [T('Completed', 'पूर्ण'), T(`Completed on ${fmtDay((a.life.closure || {}).closedAt || lastAt(a))}`, `${fmtDay((a.life.closure || {}).closedAt || lastAt(a))} को पूर्ण`)];
    if (p.key === 'lapsed') return [s.n, T(`Lapsed on ${fmtDay(a.life.lapsed.at)}`, `${fmtDay(a.life.lapsed.at)} को व्यपगत`)];
    if (p.key === 'issue') return [p.letter ? T('Implementation', 'कार्यान्वयन') : s.n, p.letter ? T('Sanction Order to be uploaded', 'स्वीकृति आदेश अपलोड किया जाना है') : T('The Department of Sports will upload it.', 'खेल विभाग इसे अपलोड करेगा।')];
    if (a.deficiency) return [s.n, T('Both resubmissions are used. Await the decision.', 'दोनों पुनः-प्रस्तुतियां हो चुकी हैं। निर्णय की प्रतीक्षा करें।')];
    return [p.label === 'Designated' ? T('Zone designated', 'क्षेत्र अधिसूचित') : k === 'run' ? T('Implementation', 'कार्यान्वयन') : s.n, T(`Since ${on}`, `${on} से`)];
  };
  const appCell = a => `<th scope="row"><span class="ks-name">${nameOf(a.code)}</span><span class="ks-sm">${esc(refOf(a.id))}</span></th>`;
  const stagesBtn = a => { const o = my.rows.has(a.id); return `<button type="button" class="ks-more" id="ksS-${esc(a.id)}" data-ksrow="${esc(a.id)}" aria-expanded="${o}">${T('Stages', 'चरण')}<span class="v3-sr"> ${esc(refOf(a.id))}</span>${ARROW}</button>`; };
  const stagesRow = a => (my.rows.has(a.id) || whole ? `<tr class="ks-detail"><td colspan="5">${stageList(a, 'ks-stages')}</td></tr>` : '');
  const drawMine = () => {
    const v = el('view-myapps'), s = sess(); if (!v) return;
    if (!s || s.role) { clear(v); my.rows = null; return; }
    const [nav, box] = frame(v), all = own(), n = k => all.filter(a => groupOf(a) === k).length, inc = !!el('r36Inc');
    if (my.page === 'inc' && !inc) my.page = 'all';
    const cur = my.page, page = MY[cur];
    if (v.dataset.ks !== cur) v.dataset.ks = cur;
    menu(nav, T('Menu of the applicant', 'आवेदक का मेनू'), `<ul>${item('all', myName('all'), all.length, cur)}${all.length ? ['back', 'wait', 'yes', 'no'].map(k => item(k, T(MY[k][0], k === 'back' ? 'लौटाए गए' : MY[k][1]), n(k), cur, true)).join('') : ''}</ul>
      <ul class="ks-gap">${inc ? item('inc', myName('inc'), null, cur) : ''}${item('grv', T('Grievances', 'शिकायतें'), null, cur)}${item('help', T('Help', 'सहायता'), null, cur)}</ul>`);
    const path = cur === 'all' ? [] : [['all', myName('all')]], tools = cur === 'inc' ? '' : `<button type="button" class="ks-btn" data-v3go="apply">${T('New application', 'नया आवेदन')}</button>`;
    if (cur === 'inc') { put(box, head(path, myName(cur))); return; }
    const list = all.filter(a => cur === 'all' || groupOf(a) === cur).map(a => ({ a, w: myWork(a) }));
    /* returned applications first, then the oldest approval that waits; below, the latest first */
    const need = list.filter(x => x.w.need).sort((x, y) => !!y.a.deficiency - !!x.a.deficiency || time(lastAt(x.a)) - time(lastAt(y.a)));
    const rest = list.filter(x => !x.w.need).sort((x, y) => time(y.a.submittedAt) - time(x.a.submittedAt));
    if (!my.rows) my.rows = new Set(need.slice(0, 1).map(x => x.a.id));
    const flat = need.concat(rest); my.p = inRange(flat.length, my.p);
    const show = cut(flat, my.p), up = show.filter(x => x.w.need), down = show.filter(x => !x.w.need);
    const upRow = ({ a, w }, i) => { const used = a.resubmitCount || 0, small = [w.small, moreText(w.more, w.unit)].filter(Boolean).join(', ');
      return `<tr>${appCell(a)}<td><span class="ks-clamp"${w.typed ? ' data-v3-typed="1"' : ''}>${esc(w.text)}</span>${small ? `<span class="ks-sm">${esc(small)}</span>` : ''}</td>
        <td>${tag(a)}${a.deficiency ? `<span class="ks-sm">${T(`Resubmissions used: ${used} of 2`, `पुनः-प्रस्तुतियां: 2 में से ${used}`)}</span>` : whereOf(a) === 'run' ? `<span class="ks-sm">${T('Under implementation', 'कार्यान्वयन जारी')}</span>` : ''}</td>
        <td>${openBtn(a, w.btn, i === 0 && my.p === 0)}</td><td>${stagesBtn(a)}</td></tr>${stagesRow(a)}`; };
    const downRow = ({ a }) => { const [st, sm] = standing(a); return `<tr>${appCell(a)}<td>${esc(st)}<span class="ks-sm">${esc(sm)}</span></td><td>${tag(a)}</td><td>${openBtn(a, T('View', 'देखें'))}</td><td>${stagesBtn(a)}</td></tr>${stagesRow(a)}`; };
    const act = '-' + T('Action', 'कार्रवाई'), stg = '-' + T('Stages', 'चरण'), app = T('Application', 'आवेदन'), sta = T('Status', 'स्थिति');
    put(box, `${head(path, T(page[0], page[1]), '', tools)}${up.length ? h2(T('Action required from you', 'आपसे अपेक्षित कार्रवाई'), need.length) + table('ks-t--mine', T('Applications on which you have to act', 'वे आवेदन जिन पर आपको कार्रवाई करनी है'), [app, T('Next step', 'अगला चरण'), sta, act, stg], up.map(upRow)) : ''}
      ${down.length ? h2(T('No action required from you', 'आपसे कोई कार्रवाई अपेक्षित नहीं'), rest.length) + table('ks-t--mine', T('The other applications', 'अन्य आवेदन'), [app, T('Stage', 'चरण'), sta, act, stg], down.map(downRow)) : ''}
      ${flat.length ? pager('my', flat.length, my.p) : none(all.length ? T('No application is in this list.', 'इस सूची में कोई आवेदन नहीं है।') : T('You have not submitted any application yet. Use "New application" to apply.', 'आपने अभी कोई आवेदन जमा नहीं किया है। आवेदन करने के लिए "नया आवेदन" चुनें।'))}`);
  };

  /* ================= 3. the offices ================= */
  const OFFICE = { pma: ['Project Management Agency (PMA)', 'परियोजना प्रबंधन एजेंसी (पीएमए)'], department: ['Department of Sports', 'खेल विभाग'] };
  const PLACE = {                                                /* in the order of the owner's notes: the AMC decides, then the Department, the PMA and the applicant */
    amc: ['AMC', 'एएमसी', 'Approval and Monitoring Committee (AMC)', 'अनुमोदन एवं निगरानी समिति (एएमसी)'], dos: ['Department of Sports', 'खेल विभाग'], pma: ['PMA', 'पीएमए', 'Project Management Agency (PMA)', 'परियोजना प्रबंधन एजेंसी (पीएमए)'],
    app: ['Applicant', 'आवेदक', 'With the applicant', 'आवेदक के पास'], end: ['Completed', 'पूर्ण']
  };
  const RECORD = { all: ['All applications', 'सभी आवेदन'], regs: ['Registrations', 'पंजीकरण'], calls: ['Calls for Proposals', 'प्रस्ताव आमंत्रण'], inc: ['Incubators', 'इनक्यूबेटर'], done: ['Actions taken', 'की गई कार्रवाई'], mis: ['MIS report', 'एमआईएस रिपोर्ट'] };
  const RECORDS = { pma: ['all', 'regs', 'done', 'mis'], department: ['all', 'calls', 'inc', 'done', 'mis'] };
  /* the records kept by an older screen: the desk it belongs to, and its heading */
  const OLD = { regs: { desk: 'verify', vtab: 'regs', h: 'v3RegsH' }, calls: { desk: 'letters', tab: 'calls', h: 'v2CallsAdminTitle' }, inc: { desk: 'letters', tab: 'inc', h: 'r36IncDeptH' } };
  const pageTitle = id => { const p = PLACE[id] || RECORD[id]; return p[2] ? T(p[2], p[3]) : T(p[0], p[1]); }, pageWord = id => { const p = PLACE[id] || RECORD[id]; return T(p[0], p[1]); };
  /* with whom an application is */
  const placeOf = a => {
    if (a.stage === 'rejected') return 'end';
    if (isOpen(a)) return a.deficiency ? 'app' : a.stage === 'amc_review' ? 'amc' : 'pma';
    const p = phase(a); if (p && (p.key === 'closed' || p.key === 'lapsed')) return 'end';
    const r = tasks(a).map(t => t.role);
    return r.includes('amc') ? 'amc' : r.includes('department') ? 'dos' : r.some(x => x === 'pma' || /^sec_/.test(x)) ? 'pma' : 'app';
  };
  const DESK = { pma: r => (/^sec_/.test(r) ? 'appraisal' : r === 'pma' ? 'verify' : ''), department: r => (r === 'amc' ? 'decision' : r === 'department' ? 'letters' : '') };
  const STAGE_DESK = { pma: { department_scrutiny: 'scrutiny', sec_appraisal: 'appraisal' }, department: { amc_review: 'decision' } };
  const lastIs = a => (a.history || [])[(a.history || []).length - 1] || {};
  const cameBack = a => { const h = lastIs(a); return /resubmitted/i.test(h.action || '') ? T(`Resubmitted (${a.resubmitCount || 1} of 2)`, `दोबारा जमा (2 में से ${a.resubmitCount || 1})`) : a.stage === 'sec_appraisal' && h.role === 'amc' && /^Returned to/.test(h.action || '') ? T('Sent back by the Department', 'विभाग ने वापस भेजा') : ''; };
  /* where an open application stands, as a step: { k, n, sub, btn } */
  const openStep = a => {
    const k = whereOf(a), n = T(...{ scr: ['Scrutiny', 'जांच'], rec: ['Recommendation', 'अनुशंसा'], dec: ['Decision', 'निर्णय'] }[k]);
    return { k, n, sub: cameBack(a) || (k === 'dec' ? T('AMC', 'एएमसी') : ''), btn: { scr: T('Check', 'जांच करें'), rec: T('Recommend', 'अनुशंसा करें'), dec: T('Decide', 'निर्णय लें') }[k] };
  };
  /* everything that waits for an office, one line for an application at a desk, oldest first */
  const pending = o => {
    const out = [];
    K.apps().forEach(a => {
      if (isOpen(a)) { const d = !a.deficiency && STAGE_DESK[o][a.stage]; if (d) out.push(Object.assign({ a, desk: d, at: lastAt(a), more: 0 }, openStep(a))); return; }
      const by = {};
      tasks(a).forEach(t => { const d = DESK[o](t.role); if (!d) return; if (by[d]) by[d].more++; else by[d] = Object.assign({ a, desk: d, at: lastAt(a), more: 0 }, stepOf(t)); });
      Object.values(by).forEach(x => out.push(x));
    });
    if (o === 'pma' && window.v3Regs) window.v3Regs.load().filter(r => r.status === 'pending').forEach(r => out.push({ reg: r, k: 'reg', n: T('Registration', 'पंजीकरण'), sub: T('To be verified', 'सत्यापित किया जाना है'), btn: T('Verify', 'सत्यापित करें'), at: r.submittedAt || r.at, more: 0 }));
    return out.sort((x, y) => time(x.at) - time(y.at));
  };
  /* "2 decisions of the AMC and 2 releases, oldest first" */
  const NOUN = {
    scr: ['application to check', 'applications to check', 'जांच'], rec: ['application to recommend', 'applications to recommend', 'अनुशंसा'], dec: ['decision of the AMC', 'decisions of the AMC', 'एएमसी निर्णय'], reg: ['registration', 'registrations', 'पंजीकरण'],
    let: ['letter to upload', 'letters to upload', 'पत्र'], agr: ['agreement', 'agreements', 'समझौता'], cps: ['condition to verify', 'conditions to verify', 'शर्तें'], rel: ['release', 'releases', 'राशि जारी करना'], clm: ['claim', 'claims', 'दावा'],
    req: ['request', 'requests', 'अनुरोध'], rep: ['report', 'reports', 'रिपोर्ट'], ref: ['refund', 'refunds', 'राशि वापसी'], cls: ['completion', 'completions', 'समापन'], lps: ['lapse', 'lapses', 'व्यपगमन'], oth: ['other step', 'other steps', 'अन्य']
  };
  const summary = list => {
    const by = {}; list.forEach(x => { const k = x.k === 'req' && x.a && DESK.department('amc') === x.desk ? 'dec' : x.k; by[k] = (by[k] || 0) + 1; });
    const ORDER = ['dec', 'scr', 'rec', 'reg', 'let'], rank = k => (ORDER.indexOf(k) + 1) || 9;
    const keys = Object.keys(by).sort((x, y) => rank(x) - rank(y) || by[y] - by[x]), first = keys.length > 3 ? keys.slice(0, 2) : keys, left = keys.slice(first.length).reduce((n, k) => n + by[k], 0);
    const part = first.map(k => `${by[k]} ${hi() ? NOUN[k][2] : NOUN[k][by[k] === 1 ? 0 : 1]}`).concat(left ? [T(`${left} other ${left === 1 ? 'step' : 'steps'}`, `${left} अन्य`)] : []);
    const text = part.length > 1 ? part.slice(0, -1).join(', ') + T(' and ', ' और ') + part[part.length - 1] : part[0];
    return list.length > 1 ? T(`${text}, oldest first`, `${text}, सबसे पुराना पहले`) : text;
  };
  let page = 'home', moving = false;
  const st = { home: { p: 0 }, amc: { p: 0 }, dos: { p: 0 }, pma: { p: 0 }, app: { p: 0 }, end: { p: 0 }, all: { p: 0, code: '', q: '', k: '' }, done: { p: 0, q: '' } };
  const fresh = () => { Object.keys(st).forEach(k => { Object.assign(st[k], { p: 0 }, 'q' in st[k] ? { q: '' } : {}, 'code' in st[k] ? { code: '', k: '' } : {}); }); };
  const amountOf = a => {
    try { const i = window.cipsIndicative && window.cipsIndicative(a), s = a.assist != null ? window.cipsFmtAmt(a.assist, a.assistUnit) : i ? window.cipsFmtAmt(i.amount, i.unit) : ''; return s ? amt(window.v3Plain ? window.v3Plain(s, 'amounts') : s) : ''; } catch (e) { return ''; }
  };
  const whoCell = a => `<th scope="row"><span class="ks-name">${typed(a.entityName)}</span><span class="ks-sm">${esc(refOf(a.id))}</span></th>`;
  /* an amount is a line of text under the Sub-component, never a cell of its own (the owner's notes) */
  const subCell = (a, m) => `<td>${nameOf(a.code)}${m ? `<span class="ks-sm">${T('Amount', 'राशि')}: ${esc(m)}</span>` : ''}</td>`;
  const stepCell = x => { const sub = [x.sub, moreText(x.more, 'step')].filter(Boolean).join(', '); return `<td>${esc(x.n)}${sub ? `<span class="ks-sm">${esc(sub)}</span>` : ''}</td>`; };
  const dayCell = (d, small, l) => `<td class="ks-nw"${l ? ` data-l="${l}"` : ''}>${day(d)}${small ? `<span class="ks-sm">${small}</span>` : ''}</td>`;
  const H = { who: () => T('Applicant', 'आवेदक'), sub: () => T('Sub-component', 'उप-घटक'), stage: () => T('Stage', 'चरण'), wait: () => T('Waiting since', 'कब से लंबित'), act: () => '-' + T('Action', 'कार्रवाई') };
  const workRow = (x, i, p) => (x.reg
    ? `<tr><th scope="row"><span class="ks-name">${typed(x.reg.entity)}</span><span class="ks-sm">${esc(x.reg.id)}</span></th><td>${T('Registration on this portal', 'इस पोर्टल पर पंजीकरण')}</td>${stepCell(x)}${dayCell(x.at, waited(x.at), H.wait())}<td><button type="button" class="ks-btn${i || p ? '' : ' ks-btn--solid'}" data-ksgo="regs">${x.btn}<span class="v3-sr"> ${esc(x.reg.id)}</span></button></td></tr>`
    : `<tr>${whoCell(x.a)}${subCell(x.a, amountOf(x.a))}${stepCell(x)}${dayCell(x.at, waited(x.at), H.wait())}<td>${openBtn(x.a, x.btn, !i && !p, x.desk)}</td></tr>`);
  /* the lists by place: an application that waits for this office has its named button, the others can be read */
  const restStep = a => {
    if (a.stage === 'rejected') return { n: T('Not approved', 'अनुमोदित नहीं'), sub: T(`At ${whereOf(a) === 'scr' ? 'Scrutiny' : 'Decision'}`, whereOf(a) === 'scr' ? 'जांच पर' : 'निर्णय पर') };
    if (isOpen(a)) return a.deficiency ? { n: T('Correction', 'सुधार'), sub: T(`Returned at ${whereOf(a) === 'rec' ? 'Recommendation' : 'Scrutiny'}`, whereOf(a) === 'rec' ? 'अनुशंसा से लौटाया गया' : 'जांच से लौटाया गया') } : openStep(a);
    const p = phase(a) || {}; if (p.key === 'closed') return { n: T('Completed', 'पूर्ण'), sub: '' }; if (p.key === 'lapsed') return { n: T('Approval lapsed', 'अनुमोदन व्यपगत'), sub: '' };
    const t = tasks(a), i = t.findIndex(x => x.role !== 'applicant'), x = t[i < 0 ? 0 : i];
    return x ? Object.assign(stepOf(x), { more: t.filter(y => (y.role === 'applicant') === (x.role === 'applicant')).length - 1 }) : { n: p.label === 'Designated' ? T('Zone designated', 'क्षेत्र अधिसूचित') : T('Implementation', 'कार्यान्वयन'), sub: T('No step pending', 'कोई चरण लंबित नहीं') };
  };
  const hit = (a, q) => { q = q.trim().toLowerCase(); return !q || `${a.id} ${refOf(a.id)} ${a.entityName || ''}`.toLowerCase().includes(q); };
  const field = (id, label, inner) => `<div class="ks-field"><label for="${id}">${label}</label>${inner}</div>`;
  const search = (id, q) => field(id, T('Search', 'खोजें'), `<input type="search" id="${id}" value="${esc(q)}" autocomplete="off" placeholder="${T('Application number or applicant', 'आवेदन संख्या या आवेदक')}">`);
  const link = (act, text) => `<button type="button" class="ks-btn" data-ksdo="${act}">${text}</button>`;
  const allList = () => { const s = st.all; return K.apps().filter(a => (!s.code || a.code === s.code) && (!s.k || placeOf(a) === s.k) && hit(a, s.q)).sort((a, b) => time(b.submittedAt) - time(a.submittedAt)); };
  const VIEW = {
    home: (o, list) => {
      const s = st.home; s.p = inRange(list.length, s.p); const agenda = o === 'department' && list.some(x => x.k === 'dec');
      return `${head([], T(OFFICE[o][0], OFFICE[o][1]), T('Dashboard', 'डैशबोर्ड'), agenda ? link('agenda', T('Agenda of the meeting', 'बैठक की कार्यसूची')) : '')}${h2(T('Pending with this office', 'इस कार्यालय में लंबित'), list.length, list.length ? summary(list) : '')}
        ${list.length ? table('ks-t--work', T('Work pending with this office, oldest first', 'इस कार्यालय में लंबित कार्य, सबसे पुराना पहले'), [H.who(), H.sub(), H.stage(), H.wait(), H.act()], cut(list, s.p).map((x, i) => workRow(x, i, s.p))) + pager('home', list.length, s.p) : none(T('Nothing is pending with this office.', 'इस कार्यालय में कुछ लंबित नहीं है।'))}`;
    },
    place: (o, list, k) => {
      const s = st[k], l = K.apps().filter(a => placeOf(a) === k).sort((a, b) => (k === 'end' ? time(lastAt(b)) - time(lastAt(a)) : time(lastAt(a)) - time(lastAt(b)))); s.p = inRange(l.length, s.p);
      const word = { amc: ['Waiting for a decision', 'निर्णय की प्रतीक्षा में'], dos: ['Waiting for the Department', 'विभाग की प्रतीक्षा में'], pma: ['Waiting for the PMA', 'पीएमए की प्रतीक्षा में'], app: ['Applications', 'आवेदन'], end: ['Completed and not approved', 'पूर्ण और अनुमोदित नहीं'] }[k];
      const agenda = o === 'department' && k === 'amc' && l.length;
      return `${head([['home', T('Dashboard', 'डैशबोर्ड')]], pageTitle(k), pageWord(k), agenda ? link('agenda', T('Agenda of the meeting', 'बैठक की कार्यसूची')) : '')}${h2(T(word[0], word[1]), l.length)}
        ${l.length ? table('ks-t--work', pageTitle(k), [H.who(), H.sub(), H.stage(), k === 'end' ? T('Date', 'तिथि') : T('Since', 'कब से'), H.act()], cut(l, s.p).map(a => { const m = list.filter(x => x.a === a || (x.a && x.a.id === a.id)), x = m.find(y => (k === 'amc' ? y.desk === 'decision' : k === 'dos' ? y.desk === 'letters' : true)); return `<tr>${whoCell(a)}${subCell(a, amountOf(a))}${stepCell(x || restStep(a))}${dayCell(lastAt(a), k === 'end' ? '' : waited(lastAt(a)), k === 'end' ? T('Date', 'तिथि') : T('Since', 'कब से'))}<td>${x ? openBtn(a, x.btn, false, x.desk) : openBtn(a, T('View', 'देखें'))}</td></tr>`; })) + pager(k, l.length, s.p) : none(T('No application is here at present.', 'इस समय यहां कोई आवेदन नहीं है।'))}`;
    },
    all: () => {
      const s = st.all, every = K.apps(), l = allList(); s.p = inRange(l.length, s.p);
      const codes = K.CODES.filter(c => every.some(a => a.code === c));
      return `${head([['home', T('Dashboard', 'डैशबोर्ड')]], pageTitle('all'), '', every.length ? link('csv', T('Download (CSV)', 'डाउनलोड (CSV)')) + link('print', T('Print', 'प्रिंट')) : '')}
        <div class="ks-filter">${field('ksPlace', T('With', 'किसके पास'), `<select id="ksPlace"><option value="">${T('All', 'सभी')}</option>${Object.keys(PLACE).map(k => `<option value="${k}"${k === s.k ? ' selected' : ''}>${pageWord(k)}</option>`).join('')}</select>`)}${field('ksCode', H.sub(), `<select id="ksCode"><option value="">${T('All', 'सभी')}</option>${codes.map(c => `<option value="${c}"${c === s.code ? ' selected' : ''}>${nameOf(c)}</option>`).join('')}</select>`)}${search('ksQ', s.q)}</div>
        ${h2(T('Applications', 'आवेदन'), l.length)}${l.length ? table('ks-t--work', pageTitle('all'), [H.who(), H.sub(), T('With', 'किसके पास'), T('Submitted on', 'जमा करने की तिथि'), H.act()],
          cut(l, s.p).map(a => { const r = restStep(a), k = placeOf(a); return `<tr>${whoCell(a)}${subCell(a, amountOf(a))}<td data-l="${T('With', 'किसके पास')}">${pageWord(k)}${k === 'end' && a.stage !== 'rejected' ? '' : `<span class="ks-sm">${esc(r.n)}</span>`}</td>${dayCell(a.submittedAt, '', T('Submitted on', 'जमा करने की तिथि'))}<td>${openBtn(a, T('View', 'देखें'))}</td></tr>`; })) + pager('all', l.length, s.p) : none(T('No application matches.', 'कोई आवेदन मेल नहीं खाता।'))}`;
    },
    done: o => {
      const mine = h => (o === 'pma' ? byPma(h) : (h.role === 'amc' || h.role === 'department') && !byPma(h)), s = st.done;
      const every = K.apps().flatMap(a => (a.history || []).filter(mine).map(h => ({ a, h }))).sort((x, y) => time(y.h.at) - time(x.h.at)), l = every.filter(x => hit(x.a, s.q)); s.p = inRange(l.length, s.p);
      return `${head([['home', T('Dashboard', 'डैशबोर्ड')]], pageTitle('done'), '', every.length ? link('print', T('Print', 'प्रिंट')) : '')}${every.length ? `<div class="ks-filter ks-filter--one">${search('ksQD', s.q)}</div>` : ''}
        ${every.length ? h2(T('Latest first', 'नवीनतम पहले'), l.length) : ''}${l.length ? table('ks-t--done', T('Actions taken by this office, latest first', 'इस कार्यालय द्वारा की गई कार्रवाई, नवीनतम पहले'), [T('Date', 'तिथि'), H.who(), T('Action taken', 'की गई कार्रवाई'), H.act()],
          cut(l, s.p).map(({ a, h }) => `<tr>${dayCell(h.at)}${whoCell(a)}<td><span class="ks-act">${esc(did(h))}</span>${h.remarks ? `<span class="ks-sm" data-v3-typed="1">${esc(h.remarks)}</span>` : ''}</td><td>${openBtn(a, T('View', 'देखें'))}</td></tr>`)) + pager('done', l.length, s.p) : none(every.length ? T('No action matches.', 'कोई कार्रवाई मेल नहीं खाती।') : T('This office has not taken any action yet.', 'इस कार्यालय ने अभी कोई कार्रवाई नहीं की है।'))}`;
    },
    /* the MIS report: numbers in a plain table, one line for a Sub-component; the amounts are text under its name */
    mis: () => {
      const every = K.apps(), COL = [['Received', 'प्राप्त', () => true], ['Under review', 'समीक्षाधीन', isOpen], ['Approved', 'अनुमोदित', a => a.stage === 'sanctioned'], ['Not approved', 'अनुमोदित नहीं', a => a.stage === 'rejected']];
      const cr = n => `₹${(+n).toLocaleString('en-IN', { maximumFractionDigits: 2 })} ${T('crore', 'करोड़')}`;
      const money = l => { const L = window.v3Life; if (!L) return ''; const ok = l.filter(a => a.stage === 'sanctioned' && a.life), s = ok.reduce((n, a) => n + (+L.sanctioned(a) || 0), 0), r = ok.reduce((n, a) => n + (+L.released(a) || 0), 0); return s ? `<span class="ks-sm">${T('Sanctioned', 'स्वीकृत')}: ${cr(s)}, ${T('released', 'जारी')}: ${r ? cr(r) : '₹0'}</span>` : ''; };
      const line = (name, l) => `<tr><th scope="row"><span class="ks-name">${name}</span>${money(l)}</th>${COL.map(c => `<td data-l="${T(c[0], c[1])}">${l.filter(c[2]).length}</td>`).join('')}</tr>`;
      const marked = window.cipsMatrixOf ? every.filter(a => a.score && window.cipsMatrixOf(a)) : [];
      const rank = K.CODES.filter(c => marked.some(a => a.code === c)).map(c => `<tr class="ks-group"><th scope="colgroup" colspan="4">${nameOf(c)}</th></tr>` + marked.filter(a => a.code === c).sort((a, b) => b.score.total - a.score.total).map((a, i) => { const m = window.cipsMatrixOf(a), tot = esc(m.total || 100), got = esc(a.score.total); return `<tr><td class="ks-rank">${i + 1}</td>${whoCell(a)}<td>${T(`${got} out of ${tot}`, `${tot} में से ${got}`)}<span class="ks-sm">${m.min == null ? '' : a.score.total >= m.min ? T('Minimum score met', 'न्यूनतम अंक प्राप्त') : T('Below the minimum score', 'न्यूनतम अंक से कम')}</span></td><td>${openBtn(a, T('View', 'देखें'))}</td></tr>`; }).join(''));
      return `${head([['home', T('Dashboard', 'डैशबोर्ड')]], pageTitle('mis'), '', link('print', T('Print', 'प्रिंट')))}${h2(T('Applications by Sub-component', 'उप-घटक के अनुसार आवेदन'), null, T(`As on ${fmtDay(Date.now())}`, `${fmtDay(Date.now())} की स्थिति`))}
        <div class="ks-box"><table class="ks-t ks-t--mis"><caption class="v3-sr">${T('Number of applications under each Sub-component', 'प्रत्येक उप-घटक के आवेदनों की संख्या')}</caption><thead><tr><th scope="col">${H.sub()}</th>${COL.map(c => `<th scope="col">${T(c[0], c[1])}</th>`).join('')}</tr></thead><tbody>${K.CODES.filter(c => c !== '2.4' || every.some(a => a.code === c)).map(c => line(nameOf(c), every.filter(a => a.code === c))).join('')}</tbody><tfoot>${line(T('Total', 'कुल'), every)}</tfoot></table></div>
        ${rank.length ? h2(T('Marks given to proposals', 'प्रस्तावों को दिए गए अंक'), null, T('Highest first', 'सर्वाधिक पहले')) + table('ks-t--marks', T('Marks given to proposals, highest first', 'प्रस्तावों को दिए गए अंक, सर्वाधिक पहले'), [T('Rank', 'क्रम'), H.who(), T('Marks', 'अंक'), H.act()], rank) : ''}`;
    }
  };
  const drawOffice = () => {
    const v = el('view-dashboard'), o = who(); if (!v) return;
    if (!o) { clear(v); return; }
    const recs = RECORDS[o].filter(i => i !== 'inc' || ((window.CIPS_SPEC || {})['2.3'] || {}).empanelment);
    if (page !== 'home' && !PLACE[page] && !recs.includes(page)) page = 'home';
    const [nav, box] = frame(v), list = pending(o), apps = K.apps(), at = {}; apps.forEach(a => { const k = placeOf(a); at[k] = (at[k] || 0) + 1; });
    if (v.dataset.ks !== page) v.dataset.ks = page;
    const regs = list.filter(x => x.reg).length;
    menu(nav, T('Menu of the Dashboard', 'डैशबोर्ड का मेनू'), `<ul>${item('home', T('Dashboard', 'डैशबोर्ड'), null, page)}</ul>
      <h2 class="ks-mh">${T('Where the applications are', 'आवेदन किसके पास हैं')}</h2><ul class="ks-places">${Object.keys(PLACE).map(k => item(k, pageWord(k), at[k] || 0, page)).join('')}</ul>
      <h2 class="ks-mh">${T('Records', 'अभिलेख')}</h2><ul>${recs.map(k => item(k, pageWord(k), k === 'regs' && regs ? regs : null, page)).join('')}</ul>`);
    if (OLD[page]) { if (OLD[page].tab && window.cipsDashTab) { const p = el('r39P-' + OLD[page].tab); if (p && p.hidden) window.cipsDashTab(OLD[page].tab); } put(box, head([['home', T('Dashboard', 'डैशबोर्ड')]], pageTitle(page))); }
    else put(box, PLACE[page] ? VIEW.place(o, list, page) : VIEW[page](o, list));
    bell(o, list);
  };
  /* the office's desk underneath, changed without a message; false when the portal did not allow it */
  const toDesk = (id, vtab) => {
    const d = window.v3Desk && window.v3Desk(); if (!d) return false; if (vtab) window.__v3VerifyTab = vtab;
    if (d.id !== id) { moving = true; try { window.v3SwitchDesk(d.who, id, 'nofocus'); } finally { moving = false; } }
    else if (vtab && window.__v3SyncVerifyTab) window.__v3SyncVerifyTab();
    return !!who() && window.v3Desk().id === id;
  };

  /* ================= drawing, and moving between the pages ================= */
  const nameOnly = () => { const n = el('sessionName'), s = sess(); if (n && s && s.role) { const t = `${T('Welcome', 'स्वागत है')}, ${s.name}`; if (n.textContent !== t) n.textContent = t; n.title = t; } };
  /* marks on the page itself, for the styles: a page of a person who has signed in; an application open */
  const marks = () => { const v = $('.view.active'), c = document.body.classList, o = !!openId(); c.toggle('ks-open', o); c.toggle('ks-in', o || !!(v && v.classList.contains('ks-on'))); };
  const draw = () => { try { nameOnly(); drawMine(); drawOffice(); ring(); } catch (e) { console.error('ks', e); } marks(); };
  const toTop = v => { const y = v ? v.getBoundingClientRect().top + window.scrollY : 0; if (window.scrollY > y) window.scrollTo({ top: Math.max(0, y), behavior: 'instant' }); };
  /* the address history: a page of the menu is one step, an opened application is one more */
  const here = () => { const s = sess(); return s ? { ksPage: s.role ? page : my.page, ksWho: who() || 'applicant' } : {}; };
  const step = (from, to) => { try { if (!(window.history.state || {}).ksPage) window.history.replaceState(from, '', location.href); window.history.pushState(to, '', location.href); } catch (e) {} };
  const show = (id, going) => {
    const s = sess(); if (!s) return;
    fold = false;
    if (id === 'grv') { if (window.openGrievanceModal) window.openGrievanceModal(); return; }
    const from = here();
    if (id === 'help') { window.navigateTo('help'); step(from, { ksView: 'help' }); return; }
    const v = s.role ? 'dashboard' : 'myapps'; if (($('.view.active') || {}).id !== 'view-' + v) window.navigateTo(v);
    if (s.role) {
      const was = page, old = OLD[id]; page = id;
      if (old && !toDesk(old.desk, old.vtab)) page = was;
      if (page !== was) fresh();
    } else { if (my.page !== id) my.p = 0; my.page = id; }
    const to = here(); if (!going && to.ksPage !== from.ksPage) step(from, to);
    draw();
    toTop(el('view-' + v)); const h = $('#ksH', el('view-' + v)); if (h) h.focus({ preventScroll: true });
  };

  /* ================= 4. an application, opened ================= */
  const CASE = () => el('appDetailModal'), openId = () => { const p = CASE(); return p && p.classList.contains('open') ? p.dataset.app : ''; };
  let want = '', back = '', seen = '', wayOpen = false;
  const openApp = (id, desk) => { want = desk || ''; try { window.openAppDetail(id); } finally { want = ''; } };
  /* before an application opens: the desk that has work on it, and the page it goes back to */
  const before = id => {
    const s = sess(); if (!s || openId()) return;
    const o = who();
    if (o) { const d = want || (pending(o).find(x => x.a && x.a.id === id) || {}).desk; if (d) toDesk(d); }
    if (!sess()) return;
    const v = s.role ? 'dashboard' : 'myapps'; if (($('.view.active') || {}).id !== 'view-' + v) window.navigateTo(v);
    back = id;
  };
  const dateTime = d => { try { return new Date(d).toLocaleString(hi() ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }); } catch (e) { return fmtDay(d); } };
  const caseTop = a => {
    const o = who(), from = o ? [['home', T('Dashboard', 'डैशबोर्ड')]].concat(page === 'home' || OLD[page] ? [] : [[page, pageWord(page)]]) : [['all', myName('all')]].concat(my.page === 'all' || my.page === 'inc' ? [] : [[my.page, myName(my.page)]]);
    return `<nav class="ks-crumb" aria-label="${T('Breadcrumb', 'पृष्ठ पथ')}"><button type="button" class="ks-link ks-back" data-ksback="1"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M6.5 2 3.5 5l3 3"/></svg>${T('Back', 'वापस')}</button><a href="#/" data-v3go="home">${T('Home', 'मुख्य पृष्ठ')}</a>${from.map(p => `<i aria-hidden="true">/</i><button type="button" class="ks-link" data-ksgo="${p[0]}">${p[1]}</button>`).join('')}</nav>
      <div class="ks-title"><h1 class="ks-h1" id="ksCaseH" tabindex="-1">${esc(refOf(a.id))}</h1>${tag(a)}<button type="button" class="ks-link ks-guide" data-ksguide="${esc(a.code)}">${T('View Guidelines', 'दिशानिर्देश देखें')}</button></div>
      <p class="ks-what"><b>${nameOf(a.code)}</b>, ${typed(a.entityName)}</p><div class="ks-way${wayOpen ? ' is-open' : ''}">${stageList(a, 'ks-line')}<button type="button" class="ks-more ks-waybtn" id="ksWay" aria-expanded="${wayOpen}">${T('Stages', 'चरण')}${ARROW}</button></div>`;
  };
  /* the history: the date and the office on a small line, then what was done, then the remarks */
  const history = a => {
    const box = el('appDetailTimeline'); if (!box || (box.firstElementChild && box.firstElementChild.classList.contains('ks-h'))) return;
    box.innerHTML = (a.history || []).slice().reverse().map(h => `<div class="ks-h"><p class="ks-h__s"><span>${esc(dateTime(h.at))}</span><span>${officeOf(h)}</span></p><p class="ks-h__t">${esc(did(h))}</p>${h.remarks ? `<p class="ks-h__r" data-v3-typed="1">${esc(h.remarks)}</p>` : ''}${h.role === 'applicant' ? '' : `<p class="ks-h__b">${typed(h.actor)}</p>`}</div>`).join('');
  };
  const title = (pane, text, n) => { let h = $(':scope > .ks-ph', pane); if (!h) { h = document.createElement('h2'); h.className = 'ks-ph'; pane.prepend(h); } else if (h !== pane.firstElementChild) pane.prepend(h); const t = `${text}${n ? ` <span>(${n})</span>` : ''}`; if (h.__t !== t) { h.__t = t; h.innerHTML = t; } };
  window.ksCase = () => {
    const m = CASE(), id = openId(), box = m && $('.modal__box', m); if (!id || !box) return;
    const a = K.apps().find(x => x.id === id); if (!a) return;
    const o = who(), is = c => box.classList.contains('v3-cw--' + c), act = el('appDetailAction');
    const mode = is('life') ? 'life' : is('def') ? 'def' : is('single') ? 'read' : is('eval') ? 'eval' : isOpen(a) && whereOf(a) === 'dec' ? 'dec' : 'work';
    const first = seen !== id; seen = id; if (first) wayOpen = false;                       /* the first pass on this application */
    if (m.dataset.ks !== mode) m.dataset.ks = mode; const w = o ? 'office' : 'applicant'; if (m.dataset.who !== w) m.dataset.who = w;
    let top = $(':scope > .ks-top', m); if (!top) { top = document.createElement('div'); top.className = 'ks-top'; m.prepend(top); }
    put(top, caseTop(a));
    history(a);
    m.toggleAttribute('data-mark', !!$('#appDetailDocs .v3-docstbl__mk .btn', box));
    const pane = k => $(`.v3-cw-pane[data-cwp="${k}"]`, box), docs = $$('#appDetailDocs tr.v3-doc-tr, #appDetailDocs > .doc-check-row', box).length;
    if (pane('docs')) title(pane('docs'), T('Documents submitted', 'जमा किए गए दस्तावेज़'), docs);
    if (pane('details')) title(pane('details'), T('Proposal details', 'प्रस्ताव का विवरण'));
    if (pane('history')) title(pane('history'), T('History', 'इतिहास'));
    /* what an applicant reads when nothing is asked */
    let note = $(':scope > .ks-note', box.querySelector('.v3-cw-left') || box);
    if (mode === 'read' && !o) {
      if (!note) { note = document.createElement('p'); note.className = 'ks-note'; $('.v3-cw-left', box).prepend(note); }
      const r = a.stage === 'rejected' ? lastIs(a) : null, said = r && r.remarks;
      const t = r ? `${T(`The application was not approved on ${fmtDay(r.at)}.`, `आवेदन ${fmtDay(r.at)} को अनुमोदित नहीं हुआ।`)}${said ? ` ${T('Reason', 'कारण')}: ${typed(said)}` : ''}` : T('No action is required from you at this stage.', 'इस चरण पर आपसे कोई कार्रवाई अपेक्षित नहीं है।');
      if (note.__t !== t) { note.__t = t; note.innerHTML = t; }
    } else if (note) note.remove();
    /* the figures of the case stand beside the decision, and with the proposal otherwise */
    const brief = el('appDetailBrief'), fields = el('appDetailFields');
    if (brief && act) { if ((mode === 'eval' || mode === 'dec') && brief.parentElement !== act.parentElement) act.before(brief); else if (!(mode === 'eval' || mode === 'dec') && fields && brief.parentElement !== fields.parentElement) fields.before(brief); }
    /* a response that has come in: what the applicant wrote, and which files are new */
    const r1 = o && isOpen(a) && !a.deficiency && (a.history || []).filter(h => /^Applicant resubmitted/.test(h.action || '')).pop();
    let again = $('.ks-again', act.parentElement);
    if (r1) {
      const files = (a.docs || []).filter(x => x.resubAt && Math.abs(time(x.resubAt) - time(r1.at)) < 6e5).map(x => inHi(x.name)), n = a.resubmitCount || 1;
      const t = `<b>${T(`Response received on ${fmtDay(r1.at)} (${n} of 2)`, `${fmtDay(r1.at)} को उत्तर प्राप्त (2 में से ${n})`)}</b>${files.length ? `<br>${T('New files', 'नई फ़ाइलें')}: ${esc(files.join('; '))}` : ''}${r1.remarks ? `<br>${typed(files.length ? r1.remarks.replace(/ Documents replaced: [^]*$/, '') : r1.remarks)}` : ''}`;
      if (!again) { again = document.createElement('p'); again.className = 'ks-again'; act.before(again); }
      if (again.__t !== t) { again.__t = t; again.innerHTML = t; }
    } else if (again) again.remove();
    /* the list of common reasons stands above the remarks it writes into */
    const why = $('.v3-cw-reasonwrap', act), lab = $('label[for="actionRemarks"]', act); if (why && lab && why.nextElementSibling !== lab) lab.before(why);
    const todo = $('.r36-todo > strong', act), needs = T('What you need to do', 'आपको क्या करना है'); if (todo && todo.textContent !== needs) todo.textContent = needs;
    if (pane('rules')) $$('details.r36-block', pane('rules')).forEach(x => { x.open = true; });
    $$('#appDetailFields dd', box).forEach(x => { const s = x.textContent.trim(); if (!x.children.length && /^\d{4}-\d\d-\d\d$/.test(s)) x.textContent = fmtDay(s + 'T12:00'); });
    /* what the PMA has put on record stands with the proposal, at the left; the box at the right is for the decision */
    const rec = $('.v3-recd', act);
    if (fields) { $$('.v3-recd', fields.parentElement).forEach(x => { if (rec || x.dataset.app !== id) x.remove(); }); if (rec) { rec.dataset.app = id; const h = $('h5', rec); if (h) h.textContent = T('Recommendation of the PMA', 'पीएमए की अनुशंसा'); fields.before(rec); } }
    if (mode === 'dec' && first && $('.v3-recd', fields.parentElement)) { const b = $('.v3-cw-tab[data-cwt="details"]', box); if (b) b.click(); }
    const other = el('r47OtherView'); if (other && pane('docs') && other.parentElement !== pane('docs')) pane('docs').append(other);
    /* the three checks of the scrutiny, in short words */
    const checks = $$('fieldset.scrut label', act);
    if (checks.length === 3) {
      const put3 = (l, t) => { const n = [...l.childNodes].filter(x => x.nodeType === 3 && x.data.trim()).pop(); if (n && n.data.trim() !== t) n.data = ' ' + t; }, up = (a.docs || []).filter(d => d.uploaded).length;
      put3(checks[0], T(`All documents uploaded (${up} of ${(a.docs || []).length})`, `सभी दस्तावेज़ अपलोड (${(a.docs || []).length} में से ${up})`));
      put3(checks[1], T('Legible, signed, in the applicant\u2019s name', 'पठनीय, हस्ताक्षरित, आवेदक के नाम पर'));
      put3(checks[2], T('Conditions under Rules to check met', 'जांचने योग्य नियमों की शर्तें पूरी'));
    }
  };

  /* the language is changed while an application is open: it is written again, and what was typed is put back */
  const again = () => {
    const id = openId(), m = CASE(); if (!id) return;
    const box = $('.modal__box', m), tab = $('.v3-cw-tab.is-on', box), t = tab && tab.dataset.cwt, y = window.scrollY, skip = f => f.id === 'v3CwReasonSel' || /^(button|submit|hidden)$/.test(f.type);
    const key = (f, i, l) => f.id || `${f.name || f.type}#${l.filter(x => !x.id && (x.name || x.type) === (f.name || f.type)).indexOf(f)}`;
    const read = () => { const l = $$('input, select, textarea', m).filter(f => !skip(f)); return new Map(l.map((f, i) => [key(f, i, l), f])); };
    const was = [...read()].map(([k, f]) => [k, f.type === 'file' ? { files: f.files } : /checkbox|radio/.test(f.type) ? { on: f.checked } : { v: f.value }, f.tagName]);
    window.openAppDetail(id);
    const fill = only => { const now = read(); was.forEach(([k, x, tg]) => { const f = now.get(k); if (!f || (only && tg !== only)) return; if (x.files) { if (x.files.length) { try { f.files = x.files; f.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {} } } else if ('on' in x) { if (f.checked !== x.on) { f.checked = x.on; f.dispatchEvent(new Event('change', { bubbles: true })); } } else if (f.value !== x.v) { f.value = x.v; f.dispatchEvent(new Event(tg === 'SELECT' ? 'change' : 'input', { bubbles: true })); } }); };
    setTimeout(() => { if (openId() !== id) return; fill('SELECT'); fill(); const b = t && $(`.v3-cw-tab[data-cwt="${t}"]`, box); if (b && !b.classList.contains('is-on')) b.click(); window.scrollTo({ top: y, behavior: 'instant' }); }, 210);
  };

  /* an open application takes the place of the page, in the address history too: the browser's Back closes it */
  let shown = false, pushed = false, popped = false, backing = false, how = '', titleWas = '';
  const enter = () => { try { window.history.pushState({ ksCase: openId() }, '', location.href); pushed = true; } catch (e) {} };
  const turned = () => {
    const now = !!openId(); if (now === shown) return; shown = now; marks();
    const main = el('main'); if (main) { if (now) main.setAttribute('role', 'none'); else main.removeAttribute('role'); }
    if (now) {
      titleWas = document.title; const a = K.apps().find(x => x.id === openId()); if (a) document.title = `${refOf(a.id)} | ${T('Khelo India Sports Goods Manufacturing Scheme', 'खेलो इंडिया खेल सामग्री विनिर्माण स्कीम')} | ${T('Department of Sports', 'खेल विभाग')}`;
      if (!pushed) enter();
      const h = el('ksCaseH'); if (h) h.focus({ preventScroll: true });
    } else {
      if (how !== 'left' && titleWas) document.title = titleWas;
      if (pushed) { pushed = false; if (how === 'own' && !popped) { backing = true; window.history.back(); } }
      if (how !== 'left' && back) { const id = back; setTimeout(() => { if (openId()) return; const v = $('.view.active'), b = v && ($(`[data-ksopen="${id}"]`, v) || $('#ksH', v)); if (b) b.focus({ preventScroll: true }); }, 0); }
      back = ''; seen = '';
    }
    how = '';
  };
  window.addEventListener('popstate', () => {
    const to = window.history.state || {}, s = sess(), id = openId();
    if (backing) { backing = false; if (id && !pushed) enter(); return; }
    if (to.ksCase) { if (s && to.ksCase !== id && K.apps().some(a => a.id === to.ksCase)) { pushed = true; window.openAppDetail(to.ksCase); } return; }
    if (id) { popped = true; pushed = false; window.closeAppDetail(); setTimeout(() => { popped = false; }, 0); }
    if (to.ksView) { if (s) window.navigateTo(to.ksView); }
    else if (to.ksPage && s && to.ksWho === (who() || 'applicant') && (to.ksPage !== here().ksPage || !$('.view.active.ks-on'))) show(to.ksPage, true);
  });

  /* ================= 5. the bell shows the same list as the page ================= */
  const ring = () => { const s = sess(), o = who(); if (o) bell(o, pending(o)); else if (s && !s.role) bell('', []); };
  const bell = (o, list) => {
    const b = el('bellBadge'), p = el('bellPanel'), btn = el('bellBtn'); if (!b || !p || !btn) return;
    const line = (attr, word, sm) => `<button type="button" class="bell__item" ${attr}><b>${word}</b><small>${sm}</small></button>`;
    const items = o ? list.map(x => (x.reg ? line('data-ksgo="regs"', T('Registration to verify', 'सत्यापन हेतु पंजीकरण'), `${esc(x.reg.id)}, ${typed(x.reg.entity)}`) : line(`data-ksopen="${esc(x.a.id)}" data-ksdesk="${x.desk}"`, esc(`${x.n}${x.sub ? ': ' + x.sub : ''}`), `${esc(refOf(x.a.id))}, ${typed(x.a.entityName)}`)))
      : own().map(a => ({ a, w: myWork(a) })).filter(x => x.w.need).sort((x, y) => !!y.a.deficiency - !!x.a.deficiency).map(x => line(`data-ksopen="${esc(x.a.id)}"`, esc(x.a.deficiency ? T('Returned for correction', 'सुधार के लिए लौटाया गया') : x.w.text), `${esc(refOf(x.a.id))}, ${nameOf(x.a.code)}`));
    const sent = o ? [] : own().filter(a => isOpen(a) && !a.deficiency && a.resubmitCount && /resubmitted/i.test(lastIs(a).action || '')).map(a => line(`data-ksopen="${esc(a.id)}"`, T('Response sent', 'उत्तर भेजा गया'), `${esc(refOf(a.id))}, ${T('back with the PMA', 'पीएमए के पास वापस')}`));
    b.hidden = !items.length; b.textContent = items.length;
    btn.setAttribute('aria-label', T(`Notifications: ${items.length} pending`, `सूचनाएं: ${items.length} लंबित`));
    p.__ks = null;
    put(p, `<div class="bell__head">${o ? T('Pending with this office', 'इस कार्यालय में लंबित') : T('Action required from you', 'आपसे अपेक्षित कार्रवाई')} (${items.length})</div>${items.concat(sent).slice(0, 8).join('') || `<div class="bell__empty">${T('Nothing is pending.', 'कुछ लंबित नहीं है।')}</div>`}`);
  };

  /* ================= the list of applications as a file: the older export, given this page's list ================= */
  const csv = () => {
    const ids = new Set(allList().map(a => a.id)), rows = $$('#dashAllBody tr'), was = rows.map(r => r.hidden);
    rows.forEach(r => { r.hidden = !r.cells[0] || !ids.has(idOf(r.cells[0].textContent.trim())); });
    try { window.exportCsv(); } finally { rows.forEach((r, i) => { r.hidden = was[i]; }); }
  };

  /* ================= clicks and fields ================= */
  document.addEventListener('click', e => {
    const t = s => e.target.closest && e.target.closest(s); let b;
    const shut = () => { if (t('#bellPanel') && window.toggleBell) window.toggleBell(false); };
    if ((b = t('[data-ksopen]'))) { shut(); if (openId() && openId() !== b.dataset.ksopen) window.closeAppDetail(); openApp(b.dataset.ksopen, b.dataset.ksdesk); }
    else if ((b = t('[data-ksgo]'))) { shut(); if (openId()) window.closeAppDetail(); show(b.dataset.ksgo); }
    else if (t('[data-ksback]')) window.closeAppDetail();
    else if ((b = t('[data-ksguide]'))) { if (window.openOgReader) window.openOgReader(b.dataset.ksguide); }
    else if (t('#ksFold')) { fold = !fold; draw(); }
    else if (t('#ksWay')) { wayOpen = !wayOpen; window.ksCase(); }
    else if ((b = t('[data-ksrow]'))) { const id = b.dataset.ksrow; if (my.rows.has(id)) my.rows.delete(id); else my.rows.add(id); drawMine(); }
    else if ((b = t('[data-ksturn]'))) { const [k, p] = b.dataset.ksturn.split(':'); if (k === 'my') my.p = +p; else st[k].p = +p; draw(); const v = $('.view.active'), h = v && $('.ks-h2', v); toTop(v); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
    else if ((b = t('[data-ksdo]'))) { if (b.dataset.ksdo === 'csv') csv(); else if (b.dataset.ksdo === 'print') window.print(); else if (window.openAgenda) window.openAgenda(); }
    else if (t('#v3nav-dashboard') && who()) { page = 'home'; setTimeout(draw, 0); }
    else if (t('#v3nav-myapps') && sess() && !who()) { my.page = 'all'; my.p = 0; setTimeout(draw, 0); }
    else if ((b = t('#appDetailModal a[href="#"]'))) e.preventDefault();
  });
  document.addEventListener('change', e => { const i = e.target.id, s = st.all; if (i === 'ksPlace') s.k = e.target.value; else if (i === 'ksCode') s.code = e.target.value; else return; s.p = 0; draw(); });
  document.addEventListener('input', e => { const s = { ksQ: st.all, ksQD: st.done }[e.target.id]; if (!s) return; s.q = e.target.value; s.p = 0; draw(); });

  /* ================= ordinary punctuation: the older screens join the parts of a line with a middle dot =================
     changed on the screen only, after everything else has been written, and put back before the language is changed */
  const said = new WeakMap();
  const plainText = t => {
    if (/^\s*Deficiency · Action Needed\s*$/i.test(t)) return 'Returned for correction';
    if (/^\s*कमी · कार्रवाई आवश्यक\s*$/.test(t)) return 'सुधार के लिए लौटाया गया';
    return t.replace(/^(\s*)Admit · (\S)/, (x, s, c) => `${s}Admit and ${c.toLowerCase()}`).replace(/^(\s*)स्वीकार करें · /, '$1स्वीकार कर ')
      .replace(/^\s*· /, ', ').replace(/ · (submitted|by the|जमा|आवेदक द्वारा|खेल विभाग द्वारा)/, ', $1').replace(/(\d|[ap]m|पूर्वाह्न|अपराह्न) · /, '$1: ').replace(/^(Verified|Examined) · /, '$1: ').replace(' · ', '; ');
  };
  const dots = root => {
    if (!root || !root.textContent.includes('·')) return;
    const w = document.createTreeWalker(root, 4), list = []; let n; while ((n = w.nextNode())) if (n.data.includes('·') && (said.get(n) || {}).now !== n.data && !n.parentElement.closest('[data-v3-typed], textarea')) list.push(n);
    list.forEach(n => { const was = n.data, now = plainText(was); said.set(n, { was, now }); if (now !== was) n.data = now; });
  };
  const dotsBack = root => { if (!root) return; const w = document.createTreeWalker(root, 4); let n; while ((n = w.nextNode())) { const s = said.get(n); if (s && s.now === n.data) { n.data = s.was; said.delete(n); } } };
  /* the table of the calls stands as blocks on a phone: each part says what it is */
  const labels = () => $$('#v2CallsAdmin tbody tr:not(.v2-ca__edit)').forEach(r => { const h = $$('thead th', r.closest('table')); [...r.cells].forEach((c, i) => { const t = h[i] && !$('.sr-only', h[i]) ? h[i].textContent.trim() : ''; if (i && t && c.dataset.l !== t) c.dataset.l = t; }); });
  const watch = root => { if (!root) return; let on = 0; const run = () => { on = 0; try { dots(root); labels(); } catch (e) { console.error('ks', e); } }; new MutationObserver(() => { if (!on) on = requestAnimationFrame(run); }).observe(root, { childList: true, subtree: true, characterData: true }); run(); };

  /* ================= in step with the older screens ================= */
  const start = () => {
    const sl = window.setLang;
    if (sl) { const f = function () { ['trackResult', 'appDetailModal', 'view-dashboard'].forEach(i => dotsBack(el(i))); return sl.apply(this, arguments); }; Object.assign(f, sl); window.setLang = f; }
    const oa = window.openAppDetail;
    if (oa) { const f = function (id) { before(id); return oa.apply(this, arguments); }; Object.assign(f, oa); window.openAppDetail = f; }
    watch(el('trackResult')); watch($('#appDetailModal .modal__box')); watch(el('view-dashboard'));
    const m = CASE(); if (m) new MutationObserver(turned).observe(m, { attributes: true, attributeFilter: ['class'] });
    after('closeAppDetail', () => { how = window.__caseLeft ? 'left' : 'own'; draw(); });
    ['renderMyApplications', 'renderDashboard'].forEach(n => after(n, draw));
    ['navigateTo', 'goHome'].forEach(n => after(n, draw));
    after('setLang', () => { draw(); again(); });
    /* a new sign-in starts on the first page */
    ['startSession', 'logout'].forEach(n => after(n, () => { if (!moving) { page = 'home'; my.page = 'all'; my.p = 0; my.rows = null; fold = false; fresh(); } draw(); }));
    draw();
  };
  [['beforeprint', true], ['afterprint', false]].forEach(([n, v]) => window.addEventListener(n, () => { whole = v; if (!openId()) draw(); }));
  ready(() => setTimeout(start, 0));
})();
