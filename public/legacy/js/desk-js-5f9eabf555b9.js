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
  /* a remark as it was typed. The sentence the portal itself puts at its end with an amount is not typed: it follows the language of the page */
  const CLOSING = /^([^]*?)\s*((?:Recommended|Sanctioned|Approved) [Aa]ssistance: ₹ ?[\d,]+(?:\.\d+)? ?(?:Cr|crore|lakh)\.?)$/;
  /* the applicant's reply is kept as one text: on a Hindi page the portal's own words in it are said in Hindi, what was written stays */
  const REPLY = /^(?:Comment: ([^]*?))?(?:(?:^| )Documents replaced: ([^]*?)\.)?(?:(?:^| )Responding to: ([^]*))?$/;
  const docsHi = s => { const w = s.split(', '), out = []; for (let i = 0, j, h; i < w.length; i = j) { for (j = w.length; j > i; j--) { const t = w.slice(i, j).join(', '); h = inHi(t); if (h !== t) break; } if (j === i) h = w[j++]; out.push(h); } return out.join(', '); };
  const reply = s => { const m = hi() && REPLY.exec(s || ''); return m ? [m[1] && `टिप्पणी: ${typed(m[1])}`, m[2] && `बदले गए दस्तावेज़: <span>${esc(docsHi(m[2]))}।</span>`, m[3] && `इसके उत्तर में: ${typed(m[3])}`].filter(Boolean).join(' ') : ''; };
  const remark = s => { if (s === 'Maximum of 2 resubmission rounds completed at Application Scrutiny.') return `<span>${T(s, 'आवेदन जांच पर अधिकतम 2 पुनः-प्रस्तुति चक्र पूरे हो चुके हैं।')}</span>`; const r = reply(s); if (r) return r; const m = CLOSING.exec(s || ''); return m ? `${m[1] ? typed(m[1]) + ' ' : ''}<span>${esc(m[2])}</span>` : typed(s); };
  const time = d => new Date(d).getTime() || 0;
  const day = d => esc(fmtDay(d));
  const dayNo = t => Math.floor((t + 5.5 * 36e5) / DAY), daysFrom = d => Math.max(0, dayNo(Date.now()) - dayNo(time(d)));   /* calendar days in India */
  const waited = d => { const n = daysFrom(d); return n === 0 ? T('today', 'आज से') : `${n} ${T(n === 1 ? 'day' : 'days', 'दिन')}`; };
  const lastAt = a => { const h = a.history || []; return (h.length ? h[h.length - 1].at : '') || a.submittedAt; };
  const isOpen = a => !['sanctioned', 'rejected'].includes(a.stage);
  const phase = a => { try { return a.life && window.v3Life ? window.v3Life.phase(a) : null; } catch (e) { return null; } };
  const own = () => { const s = sess(); return !s || s.role ? [] : K.apps().filter(a => (window.v3Owns ? window.v3Owns(a) : a.applicantEmail === s.email)); };
  /* the office signed in: 'pma' or 'department', and nothing for an applicant */
  const who = () => { const s = sess(); return s && s.role ? 'department' : ''; };
  const ARROW = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4"/></svg>';

  /* ================= the steps after an approval, in words ================= */
  /* every pending step of an approved application, whichever desk of the office is open (see cipsTasks in v3-layer-js) */
  const tasks = a => {
    if (a.stage !== 'sanctioned' || !window.cipsTasks) return [];
    window.__ksAllTasks = true;
    try { return window.cipsTasks(a) || []; } catch (e) { return []; } finally { window.__ksAllTasks = false; }
  };
  const inHi = s => { if (!hi()) return s; const c = window.cipsHiTr ? window.cipsHiTr(s) : s; return c !== s || !window.cipsR36Tr ? c : window.cipsR36Tr(s); };
  const amt = s => (hi() ? s.replace(/\b(?:crore|Cr)\b/g, 'करोड़').replace(/\blakh\b/g, 'लाख') : s);
  const bare = s => String(s || '').replace(/ \([^)]*\)$/, '');       /* "Approval Letter (designation of SGMZ)" */
  /* the period of a report: "Apr 2026 to Jun 2026", "FY 2026-27" */
  const per = s => (hi() ? String(s).replace(/^FY /, 'वित्त वर्ष ').replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)t? (\d{4})\b/g, (x, m, y) => new Date(`1 ${m} ${y}`).toLocaleDateString('hi-IN', { month: 'long', year: 'numeric' })).replace(/(\d{4}) to /, '$1 से ') : s);
  /* a report by its name only: "Quarterly Review Report (self-certified): category, products ..." */
  const shortRep = s => s.replace(/\s*[(:].*$/, '');
  /* a claim or an instalment by its full name: some Sub-components keep it as "First" only */
  const CLAIM = {
    'Annual claim': ['Annual claim', 'वार्षिक दावा'], Reimbursement: ['Reimbursement', 'प्रतिपूर्ति'], 'Single reimbursement': ['Reimbursement', 'प्रतिपूर्ति'],
    'First instalment': ['First instalment', 'पहली किस्त'], 'Subsequent instalment(s)': ['Subsequent instalment', 'अगली किस्त'], 'Each subsequent instalment': ['Subsequent instalment', 'अगली किस्त'], 'Final instalment': ['Final instalment', 'अंतिम किस्त'],
    First: ['First instalment', 'पहली किस्त'], Second: ['Second instalment', 'दूसरी किस्त'], Third: ['Third instalment', 'तीसरी किस्त'], Final: ['Final instalment', 'अंतिम किस्त']
  };
  const claim = s => {
    const y = /^(.+) for FY (\S+)$/.exec(s), g = /^(.+): (First|Second|Third|Final)$/.exec(s);
    if (y) return T(`${claim(y[1])} for FY ${y[2]}`, `वित्त वर्ष ${y[2]} का ${claim(y[1])}`);
    return g ? `${inHi(g[1])}: ${claim(g[2])}` : CLAIM[s] ? T(...CLAIM[s]) : inHi(s);
  };
  /* a name that may carry the number of a clause in brackets */
  const nameHi = s => { const c = inHi(s); return c !== s ? bare(c) : inHi(bare(s)); };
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
    [/^Upload the (.+)$/, m => ['let', inHi(bare(m[1])), T('To be uploaded', 'अपलोड होना है'), /Order/.test(m[1]) ? T('Upload order', 'आदेश अपलोड करें') : T('Upload letter', 'पत्र अपलोड करें')]],
    [/^Record the Base Year sales$/, () => ['bas', T('Base Year sales', 'आधार वर्ष की बिक्री'), T('To be recorded', 'दर्ज होनी है'), T('Record sales', 'बिक्री दर्ज करें')]],
    [/^Acceptance period over/, () => ['lps', T('Acceptance', 'पत्र स्वीकार करना'), T('The period is over', 'अवधि समाप्त'), T('Record lapse', 'व्यपगमन दर्ज करें')]],
    [/^Record (?:execution|the copy received): (.+)$/, m => ['agr', T('Agreement', 'समझौता'), inHi(m[1]), T('Record agreement', 'समझौता दर्ज करें')]],
    [/^Verify evidence: (.+)$/, m => ['cps', T('Conditions', 'शर्तें'), noRef(inHi(m[1])), T('Verify evidence', 'साक्ष्य सत्यापित करें')]],
    [/^Verify completion and close/, () => ['cls', T('Completion', 'समापन'), T('Documents received', 'दस्तावेज़ प्राप्त'), T('Close project', 'परियोजना बंद करें')]],
    [/^Record PFMS release: (.+)$/, m => ['rel', T('Release', 'राशि जारी करना'), claim(m[1]), T('Record release', 'जारी राशि दर्ज करें')]],
    [/^Recover (.+) paid too much$/, m => ['rcv', T('Recovery', 'वसूली'), amt(m[1]), T('Raise recovery', 'वसूली शुरू करें')]],
    [/^Confirm refund of (.+)$/, m => ['ref', T('Refund', 'राशि वापसी'), amt(m[1]), T('Confirm refund', 'वापसी की पुष्टि करें')]],
    [/^Review: (.+), (.+)$/, m => ['rep', T('Report', 'रिपोर्ट'), `${shortRep(inHi(m[1]))}, ${per(m[2])}`, T('Review', 'समीक्षा करें')]],
    [/^Decide: (.+)$/, (m, t) => ['req', T('Request', 'अनुरोध'), noRef(inHi(m[1])), t.role === 'amc' ? T('Decide', 'निर्णय लें') : T('Examine', 'जांचें')]],
    [/^Verify (.+)$/, (m, t) => ['clm', T('Claim', 'दावा'), claim(m[1]), t.role === 'amc' ? T('Decide', 'निर्णय लें') : T('Verify claim', 'दावा सत्यापित करें')]],
    [/^Accept the (.+?)(?: by .+)?$/, m => ['acc', T('Acceptance', 'पत्र स्वीकार करना'), inHi(bare(m[1])), /Order/.test(m[1]) ? T('Accept order', 'आदेश स्वीकार करें') : T('Accept letter', 'पत्र स्वीकार करें')]],
    [/^Sign and upload: (.+)$/, (m, t) => ['agr', T('Agreement', 'समझौता'), (t.back ? T('Returned for correction: ', 'सुधार के लिए लौटाया गया: ') : '') + inHi(m[1]), T('Upload agreement', 'समझौता अपलोड करें')]],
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
    approval: ['Recommended for approval', 'अनुमोदन की अनुशंसा'], 'approval with conditions': ['Recommended for approval with conditions', 'शर्तों सहित अनुमोदन की अनुशंसा'],
    'deferment pending information': ['Wait for more information', 'और जानकारी की प्रतीक्षा'], rejection: ['Recommended for rejection', 'अस्वीकृति की अनुशंसा']
  };
  const DID = [
    [/^Application submitted$/, () => T('Application submitted', 'आवेदन जमा किया गया')],
    [/^Applicant resubmitted(?: documents)? \((\d)\/2/, m => T(`Response submitted (${m[1]} of 2)`, `उत्तर जमा किया गया (2 में से ${m[1]})`)],
    [/^Document marked for resubmission: (.+)$/, m => T(`To be corrected: ${m[1]}`, `सुधारा जाना है: ${inHi(m[1])}`)],
    [/^Scrutiny complete · /, () => T('Scrutiny completed. Moved to Recommendations.', 'जांच पूरी। अनुशंसाओं के लिए भेजा गया।')],
    [/^Verified by the Department · placed before the AMC/, () => T('Scrutiny completed. Moved to Decision.', 'जांच पूरी। निर्णय के लिए रखा गया।')],
    [/^Rejected at preliminary scrutiny: a mandatory condition is not met$/, () => T('Not approved at scrutiny: a mandatory condition is not met', 'जांच पर अनुमोदित नहीं: एक अनिवार्य शर्त पूरी नहीं')],
    [/^Rejected at scrutiny: maximum of 2 resubmissions reached$/, () => T('Rejected at scrutiny: 2 resubmission rounds completed', 'जांच पर अस्वीकृत: 2 पुनः-प्रस्तुति चक्र पूरे हुए')],
    [/^Application reopened by the Department of Sports$/, () => T('Application reopened', 'आवेदन पुनः खोला गया')],
    [/^Returned for deficiency \(/, () => T('Returned for correction', 'सुधार के लिए लौटाया गया')],
    [/^Appraisal complete · recommended to AMC: (.+)$/, m => (REC[m[1]] ? T(...REC[m[1]]) : inHi(m[0]))],
    [/^AMC approved with conditions/, () => T('Approved with conditions', 'शर्तों सहित अनुमोदित')],
    [/^AMC approved/, () => T('Approved', 'अनुमोदित')],
    [/^AMC deferred the decision/, () => T('Decision deferred for more information', 'और जानकारी के लिए निर्णय स्थगित')],
    [/^Returned to .+ by AMC$/, () => T('Sent back to Recommendations', 'अनुशंसाओं पर वापस भेजा गया')],
    [/^AMC rejected the application$/, () => T('Not approved', 'अनुमोदित नहीं')],
    [/^(.+?) issued by the Department(?:, for and on behalf of the President of India)?$/, m => T(`${bare(m[1])} issued`, `${inHi(bare(m[1]))} जारी`)],
    /* after the approval */
    [/^(.+?) accepted by the applicant$/, m => T(`${bare(m[1])} accepted by the applicant`, `आवेदक ने ${inHi(bare(m[1]))} स्वीकार किया`)],
    [/^(.+?) lapsed: not accepted within the period$/, m => T(`${bare(m[1])} lapsed: not accepted within the period`, `${inHi(bare(m[1]))} व्यपगत: अवधि के भीतर स्वीकार नहीं किया गया`)],
    [/^Project Lead[’']s letter of acceptance of the terms uploaded$/, m => T(m[0], 'शर्तों की स्वीकृति का प्रोजेक्ट लीड का पत्र अपलोड हुआ')],
    [/^Signed agreement uploaded: (.+)$/, m => T(m[0], `हस्ताक्षरित समझौता अपलोड हुआ: ${nameHi(m[1])}`)],
    [/^Signed agreement returned to the applicant: (.+)$/, m => T(m[0], `हस्ताक्षरित समझौता आवेदक को लौटाया गया: ${nameHi(m[1])}`)],
    [/^Agreement executed: (.+)$/, m => T(m[0], `समझौता निष्पादित: ${nameHi(m[1])}`)],
    [/^Copy received: (.+)$/, m => T(m[0], `प्रति प्राप्त: ${nameHi(m[1])}`)],
    [/^Evidence uploaded for a condition precedent$/, m => T(m[0], 'पूर्ववर्ती शर्त का साक्ष्य अपलोड हुआ')],
    [/^Condition precedent verified$/, m => T(m[0], 'पूर्ववर्ती शर्त सत्यापित')],
    [/^Evidence returned to the applicant$/, m => T(m[0], 'साक्ष्य आवेदक को लौटाया गया')],
    [/^Base Year sales recorded: (₹.+)$/, m => T(m[0], `आधार वर्ष की बिक्री दर्ज: ${amt(m[1])}`)],
    [/^Base Year sales corrected: (₹.+) to (₹.+)$/, m => T(m[0], `आधार वर्ष की बिक्री सुधारी गई: ${amt(m[1]).replace(/ and /g, ' और ')} से ${amt(m[2])}`)],
    [/^Base Year sales from FY (\d{4}-\d{2}): (₹.+), a product was added$/, m => T(m[0], `आधार वर्ष की बिक्री, वित्त वर्ष ${m[1]} से: ${amt(m[2])}, उत्पाद जोड़ा गया`)],
    [/^Brownfield baseline verified by the PMA/, () => T('Brownfield baseline verified', 'ब्राउनफील्ड आधार रेखा सत्यापित')],
    [/^(.+) filed: (₹.+)$/, m => T(`${claim(m[1])} filed: ${m[2]}`, `${claim(m[1])} दाखिल: ${amt(m[2])}`)],
    [/^(.+) approved for (₹.+)$/, m => T(`${claim(m[1])} approved for ${m[2]}`, `${claim(m[1])} अनुमोदित: ${amt(m[2])}`)],
    [/^(.+): (₹.+) released through PFMS$/, m => T(`${claim(m[1])}: ${m[2]} released through PFMS`, `${claim(m[1])}: पीएफएमएस से ${amt(m[2])} जारी`)],
    [/^(.+) returned to the claimant$/, m => T(`${claim(m[1])} returned for correction`, `सुधार के लिए वापस: ${claim(m[1])}`)],
    [/^(.+) sent back to the AMC$/, m => T(`${claim(m[1])} sent back to the AMC`, `एएमसी को वापस: ${claim(m[1])}`)],
    [/^(.+) resubmitted$/, m => T(`${claim(m[1])} submitted again`, `दोबारा जमा: ${claim(m[1])}`)],
    [/^(.+) submitted for (.+)$/, m => T(m[0], `${nameHi(m[1])} जमा: ${inHi(m[2])}`)],
    [/^(.+), (.+): reviewed$/, m => T(`${m[1]} reviewed: ${m[2]}`, `${nameHi(m[1])}, ${inHi(m[2])}: समीक्षा पूरी`)],
    [/^Inspection recorded$/, m => T(m[0], 'निरीक्षण दर्ज')],
    [/^Request made: (.+)$/, m => T(`Request made: ${bare(m[1])}`, `अनुरोध किया गया: ${nameHi(m[1])}`)],
    [/^Request approved: (.+)$/, m => T(`Request approved: ${bare(m[1])}`, `अनुरोध अनुमोदित: ${nameHi(m[1])}`)],
    [/^Request returned: (.+)$/, m => T(`Request returned: ${bare(m[1])}`, `अनुरोध लौटाया गया: ${nameHi(m[1])}`)],
    [/^Request declined: (.+)$/, m => T(`Request not approved: ${bare(m[1])}`, `अनुरोध अनुमोदित नहीं: ${nameHi(m[1])}`)],
    [/^Recovery of (₹.+?) raised: (.+)$/, m => T(m[0], `${amt(m[1])} की वसूली शुरू: ${nameHi(m[2])}`)],
    [/^Recovery of (₹.+?) counted for the Base Year figure$/, m => T(m[0], `${amt(m[1])} की वसूली आधार वर्ष के आंकड़े के लिए गिनी गई`)],
    [/^Refund of (₹.+) made$/, m => T(m[0], `${amt(m[1])} वापस किए गए`)],
    [/^Refund of (₹.+) received$/, m => T(m[0], `${amt(m[1])} की वापसी प्राप्त`)],
    [/^Completion documents submitted$/, m => T(m[0], 'समापन दस्तावेज़ जमा')],
    [/^Completion verified; project closed$/, m => T(m[0], 'समापन सत्यापित; परियोजना बंद')],
    [/^(.+) rejected$/, m => T(`${claim(m[1])} not approved`, `${claim(m[1])} अनुमोदित नहीं`)]
  ];
  const did = h => { const s = String(h.action || ''); for (const [re, f] of DID) { const m = re.exec(s); if (m) return f(m); } return inHi(s); };

  /* ================= the stages of an application ================= */
  const letterOf = a => (['1.1', '1.2', '1.3'].includes(a.code) ? 'Approval Letter' : 'Sanction Order');
  const direct = a => !!(window.v3NoMoneyZone && window.v3NoMoneyZone(a));       /* an additional zone: no recommendation, no money */
  const PMA_LINE = /^(Scrutiny complete|Rejected at preliminary scrutiny|Returned for deficiency \(Department scrutiny\)|Document marked for resubmission|Verified by the Department · placed before the AMC)/;
  const byPma = h => /^sec_/.test(h.role || '') || h.role === 'pma' || (h.role === 'department' && PMA_LINE.test(h.action || ''));   /* the PMA's scrutiny signs with an older name of the Department's desk */
  const officeOf = h => (h.role === 'applicant' ? T('Applicant', 'आवेदक') : T('Department of Sports', 'खेल विभाग'));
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
      { k: 'scr', n: T('Application Scrutiny', 'आवेदन जांच'), of: 'dos', at: last(x => x.role === 'department' && /forwarded|placed before/i.test(x.action || '')) },
      { k: 'rec', n: T('Recommendations', 'अनुशंसाएं'), of: 'dos', at: last(x => /^sec_/.test(x.role || '') && /recommended/i.test(x.action || '')) },
      { k: 'dec', n: T('Decision', 'निर्णय'), of: 'dos', at: last(x => x.role === 'amc' && /^(AMC )?(approved|rejected|sanctioned)/i.test(x.action || '')) },
      { k: 'let', n: inHi(letterOf(a)), of: 'dos', at: ((L.letters || [])[0] || {}).at },
      { k: 'run', n: direct(a) ? T('Implementation', 'कार्यान्वयन') : T('Implementation and claims', 'कार्यान्वयन और दावे'), of: 'app', at: at === 'end' ? (L.claims || []).map(c => (c.release || {}).date || (c.release || {}).at || '').sort().pop() || (L.closure || {}).at || '' : '' },   /* the last release */
      { k: 'end', n: T('Completed', 'पूर्ण'), at: at === 'end' ? (L.closure || {}).closedAt || lastAt(a) : '' }
    ].filter(s => !(s.k === 'rec' && direct(a)));
    const i = list.findIndex(s => s.k === at), gone = a.stage === 'rejected' || p.key === 'lapsed';
    const OFF = { pma: T('Department of Sports', 'खेल विभाग'), amc: T('Department of Sports', 'खेल विभाग'), dos: T('Department of Sports', 'खेल विभाग'), app: T('Applicant', 'आवेदक') };
    const here = list[i]; if (o && here && here.k === 'run') { let pl = placeOf(a); if (pl === 'dos' && !openSteps(a, o).some(x => x.mine)) pl = 'app'; if (OFF[pl]) here.of = pl; }
    list.forEach((s, j) => {
      s.s = j < i || at === 'end' ? 'done' : j === i ? 'now' : '';
      if (s.s === 'done') s.d = s.at ? fmtDay(s.at) : '';
      else if (s.s === 'now') {
        const mine = o && ((o === 'pma' && s.of === 'pma') || (o === 'department' && (s.of === 'amc' || s.of === 'dos')));
        s.d = a.stage === 'rejected' ? T(`Not approved on ${fmtDay(lastAt(a))}`, `${fmtDay(lastAt(a))} को अनुमोदित नहीं`)
          : p.key === 'lapsed' ? T(`Lapsed on ${fmtDay(L.lapsed.at)}`, `${fmtDay(L.lapsed.at)} को व्यपगत`)
          : a.deficiency ? T(`Returned on ${fmtDay(lastAt(a))}`, `${fmtDay(lastAt(a))} को लौटाया गया`)
          : s.k === 'let' ? (p.key === 'accept' ? T('To be accepted by the applicant', 'आवेदक द्वारा स्वीकार किया जाना है') : T('To be uploaded', 'अपलोड होना है'))
          : o ? OFF[s.of] + (mine ? T(', this office', ', यह कार्यालय') : '') : T(`Since ${fmtDay(lastAt(a))}`, `${fmtDay(lastAt(a))} से`);
        s.tone = gone ? 'stop' : a.deficiency ? 'back' : '';
      } else s.d = o && s.of ? OFF[s.of] : '';
    });
    return gone ? list.slice(0, i + 1) : list;      /* nothing follows a refusal or a lapse */
  };
  /* one design for the stages wherever they are shown: a panel, a ticked green circle for what is done, the stage in hand in
     a coloured box, the number of each stage still to come (the owner, 24 December 2026) */
  const DOT = { done: '<svg viewBox="0 0 12 12"><path d="M2.5 6.3 5 8.8l4.5-5.3"/></svg>', stop: '<svg viewBox="0 0 12 12"><path d="M3 3l6 6M9 3l-6 6"/></svg>' };
  const stageList = (a, cls) => `<ol class="ks-tl ${cls}" aria-label="${T('Stages of this application', 'इस आवेदन के चरण')}">${stagesOf(a).map((s, i, l) => `<li class="${s.s ? 'is-' + s.s : 'is-next'}${s.tone ? ' is-' + s.tone : ''}"${s.s === 'now' ? ' aria-current="step"' : ''}><i class="ks-dot" aria-hidden="true">${DOT[s.tone || s.s] || i + 1}</i><b>${s.s === 'now' ? `<i class="ks-nth">${T(`Stage ${i + 1} of ${l.length}: `, `${l.length} में से चरण ${i + 1}: `)}</i>` : ''}${esc(s.n)}${s.s === 'done' ? `<i class="v3-sr"> ${T('(done)', '(पूरा)')}</i>` : ''}</b>${s.d ? ` <span class="ks-when">${esc(s.d)}</span>` : ''}</li>`).join('')}</ol>`;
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
  const MENU_IC = {
    home: '<svg class="ks-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><rect x="14" y="14" width="7" height="7" rx="1.2"/></svg>',
    all: '<svg class="ks-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/></svg>',
    rejected: '<svg class="ks-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M15 9l-6 6M9 9l6 6"/></svg>',
    mis: '<svg class="ks-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3v18h18"/><path d="M7 16v-5M12 16V8M17 16v-3"/></svg>',
    calls: '<svg class="ks-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>',
    notices: '<svg class="ks-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>',
    inc: '<svg class="ks-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21h18M5 21V7l7-4 7 4v14"/></svg>',
    regs: '<svg class="ks-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><path d="M17 11l2 2 4-4"/></svg>',
    scrutiny: '<svg class="ks-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>',
    appraisal: '<svg class="ks-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    decision: '<svg class="ks-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 4v6c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V7l8-4z"/><path d="M9 12l2 2 4-4"/></svg>',
    upload: '<svg class="ks-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3m0 0-4 4m4-4 4 4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>'
  };
  const item = (id, text, n, cur, sub) => {
    const ic = !sub && MENU_IC[id] ? MENU_IC[id] : '';
    const numCls = n == null ? '' : Number(n) === 0 ? ' ks-n--zero' : id === 'home' ? ' ks-n--hero' : id === 'rejected' ? ' ks-n--rej' : ' ks-n--active';
    return `<li><button type="button" class="ks-item${sub ? ' ks-item--sub' : ''}" id="ksM-${id}" data-ksgo="${id}"${cur === id ? ' aria-current="page"' : ''}><span class="ks-item__l">${ic}<span class="ks-item__t">${text}</span></span>${n == null ? '' : `<span class="ks-n${numCls}">${n}</span>`}</button></li>`;
  };
  const menu = (nav, label, html) => {
    nav.setAttribute('aria-label', label);
    put(nav, `<button type="button" class="ks-fold" id="ksFold" aria-expanded="${fold}" aria-controls="ksList">${T('In this section', 'इस अनुभाग में')} ${ARROW}</button><div class="ks-list${fold ? ' is-open' : ''}" id="ksList">${html}</div>`);
  };
  const crumb = (path, here) => `<nav class="ks-crumb" aria-label="${T('Breadcrumb', 'पृष्ठ पथ')}"><a href="#/" data-v3go="home">${T('Home', 'मुख्य पृष्ठ')}</a><i aria-hidden="true">/</i>${path.map(p => `<button type="button" class="ks-link" data-ksgo="${p[0]}">${p[1]}</button><i aria-hidden="true">/</i>`).join('')}<span aria-current="page">${here}</span></nav>`;
  const head = (path, title, here, tools) => `<div class="ks-head"><div>${crumb(path, here || title)}<h1 class="ks-h1" id="ksH" tabindex="-1">${title}</h1></div>${tools ? `<div class="ks-tools">${tools}</div>` : ''}</div>`;
  const h2 = (text, n, small) => `<h2 class="ks-h2">${text}${n == null ? '' : ` <span>(${n})</span>`}${small ? `<small>${small}</small>` : ''}</h2>`;
  const none = text => `<p class="ks-none">${text}</p>`;
  const table = (cls, caption, heads, rows) => `<div class="ks-box"><table class="ks-t ${cls}"><caption class="v3-sr">${caption}</caption><thead><tr>${heads.map(renderHeadCell).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
  const openBtn = (a, word, solid, desk) => `<button type="button" class="ks-btn${solid ? ' ks-btn--solid' : ''}" data-ksopen="${esc(a.id)}"${desk ? ` data-ksdesk="${desk}"` : ''}${word === T('View', 'देखें') ? '' : ' data-ksact="1"'}>${word}<span class="v3-sr"> ${esc(refOf(a.id))}</span></button>`;
  let whole = false;                                             /* on paper the whole list is printed, not one page of it */
  const cut = (list, p) => (whole ? list : list.slice(p * PER, p * PER + PER));
  const pager = (key, total, p) => {
    const n = Math.ceil(total / PER); if (n < 2 || whole) return '';
    const a = p * PER + 1, b = Math.min(total, (p + 1) * PER), of = { home: ['', ''], done: [' actions', ' कार्रवाई'] }[key] || [' applications', ' आवेदनों'];
    return `<div class="ks-foot"><span role="status">${T(`Showing ${a} to ${b} of ${total}${of[0]}`, `${total}${of[1]} में से ${a} से ${b}`)}</span><div><button type="button" class="ks-btn" data-ksturn="${key}:${p - 1}"${p ? '' : ' disabled'}>${T('Previous', 'पिछला')}</button><button type="button" class="ks-btn" data-ksturn="${key}:${p + 1}"${p < n - 1 ? '' : ' disabled'}>${T('Next', 'अगला')}</button></div></div>`;
  };
  const inRange = (n, p) => Math.min(p, Math.max(0, Math.ceil(n / PER) - 1));

  /* ================= 2. My Applications ================= */
  const my = { page: 'all', p: 0, rows: null };                  /* rows: the applications whose stages are unfolded */
  const MY = {
    all: ['My Applications', 'मेरे आवेदन'], back: ['Returned for correction', 'सुधार के लिए लौटाए गए'], wait: ['Under review', 'समीक्षाधीन'],
    yes: ['Approved', 'अनुमोदित'], no: ['Not approved', 'अनुमोदित नहीं'], inc: ['Incubator empanelment', 'इन्क्यूबेटर सूचीबद्धता']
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
    const t = tasks(a).filter(x => x.role === 'applicant').sort((x, y) => !!y.back - !!x.back), rep = openings(a, '').find(x => x.must);      /* a report whose period is over */
    if (!t.length) return rep ? { need: true, text: `${rep.btn}: ${rep.sub}`, btn: rep.btn } : { need: false };
    const s = stepOf(t[0]), l = ((a.life || {}).letters || [])[0] || {}, on = l.at ? fmtDay(l.at) : '', up = l.file && l.file.at && fmtDay(l.file.at) === on;   /* the period counts from the upload; the letter has a date of its own */
    return { need: true, text: t[0].back ? s.sub : say(t[0].text), more: t.length - (rep ? 0 : 1), unit: 'step', btn: s.btn, small: s.k !== 'acc' || !on ? '' : up ? T(`Uploaded on ${on}`, `${on} को अपलोड`) : T(`Issued on ${on}`, `${on} को जारी`) };
  };
  /* the newest letter, as long as nothing has happened since it was uploaded */
  const newLetter = a => { const l = ((a.life || {}).letters || []).filter(x => x && x.file && x.file.k).pop(); return l && /issued by the Department/.test(lastIs(a).action || '') ? { n: bare(l.kind), on: fmtDay(l.file.at) } : null; };
  const inWords = (n, m, f) => `${inHi(n)} ${/सूचना$/.test(inHi(n)) ? f : m}`;      /* "सूचना" is feminine */
  const moreText = (n, unit) => (!(n > 0) ? '' : unit === 'doc' ? T(`and ${n} more ${n === 1 ? 'document' : 'documents'}`, `और ${n} दस्तावेज़`) : T(`and ${n} more ${n === 1 ? 'step' : 'steps'}`, `और ${n} चरण`));
  const due = (a, p) => bare((window.v3Life.letters(a)[p.letter] || {}).kind || 'Sanction Order');
  /* where an application stands when nothing is asked of the applicant: one of the three steps, and what is known of it */
  const standing = a => {
    const on = fmtDay(lastAt(a)), l3 = three(a), s = l3[isOpen(a) ? 1 : 2], p = phase(a) || {};
    if (a.stage === 'rejected') return [s.n, T(`Decided on ${on}`, `${on} को निर्णय`)];
    if (p.key === 'closed') return [s.n, T(`Completed on ${fmtDay((a.life.closure || {}).closedAt || lastAt(a))}`, `${fmtDay((a.life.closure || {}).closedAt || lastAt(a))} को पूर्ण`)];
    if (p.key === 'lapsed') return [s.n, T(`Lapsed on ${fmtDay(a.life.lapsed.at)}`, `${fmtDay(a.life.lapsed.at)} को व्यपगत`)];
    if (p.key === 'issue') return [s.n, T(`${due(a, p)} to be uploaded`, inWords(due(a, p), 'अपलोड होना है', 'अपलोड होनी है'))];
    if (a.deficiency) return [s.n, T('Both resubmissions are used. Await the decision.', 'दोनों पुनः-प्रस्तुतियां हो चुकी हैं। निर्णय की प्रतीक्षा करें।')];
    const l = newLetter(a), may = openings(a, '').find(x => x.first);
    if (a.reopened && isOpen(a)) return [s.n, T(`Reopened on ${fmtDay(a.reopenedAt || lastAt(a))}`, `${fmtDay(a.reopenedAt || lastAt(a))} को पुनः खोला गया`)];
    return [s.n, l ? T(`${l.n} uploaded on ${l.on}`, inWords(l.n, `${l.on} को अपलोड किया गया`, `${l.on} को अपलोड की गई`)) : may ? T(`${may.n} can be requested now`, `${may.n} का अनुरोध अब किया जा सकता है`) : p.label === 'Designated' ? T('Zone designated', 'क्षेत्र नामित') : s.d];
  };
  const appCell = a => `<th scope="row"><span class="ks-name">${nameOf(a.code)}</span><span class="ks-sm">${esc(refOf(a.id))}</span></th>`;
  const stagesBtn = a => { const o = my.rows.has(a.id); return `<button type="button" class="ks-more" id="ksS-${esc(a.id)}" data-ksrow="${esc(a.id)}" aria-expanded="${o}">${T('Stages', 'चरण')}<span class="v3-sr"> ${esc(refOf(a.id))}</span>${ARROW}</button>`; };
  const stagesRow = a => (my.rows.has(a.id) || whole ? `<tr class="ks-detail"><td colspan="5">${threeList(a)}</td></tr>` : '');
  const drawMine = () => {
    const v = el('view-myapps'), s = sess(); if (!v) return;
    if (!s || s.role) { clear(v); my.rows = null; return; }
    const [nav, box] = frame(v), all = own(), n = k => all.filter(a => groupOf(a) === k).length, inc = !!el('r36Inc');
    if (my.page === 'inc' && !inc) my.page = 'all';
    const cur = my.page, page = MY[cur];
    if (v.dataset.ks !== cur) v.dataset.ks = cur;
    menu(nav, T('Menu of the applicant', 'आवेदक का मेनू'), `<ul>${item('all', myName('all'), all.length, cur)}${all.length ? ['back', 'wait', 'yes', 'no'].map(k => item(k, T(MY[k][0], k === 'back' ? 'लौटाए गए' : MY[k][1]), n(k), cur, true)).join('') : ''}</ul>${inc ? `<ul class="ks-gap">${item('inc', myName('inc'), null, cur)}</ul>` : ''}`);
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
        <td>${tag(a)}${a.deficiency ? `<span class="ks-sm">${T(`Resubmissions used: ${used} of 2`, `पुनः-प्रस्तुतियां: 2 में से ${used}`)}</span>` : ''}</td>
        <td>${openBtn(a, w.btn, i === 0 && my.p === 0)}</td><td>${stagesBtn(a)}</td></tr>${stagesRow(a)}`; };
    const downRow = ({ a }) => { const [st, sm] = standing(a); return `<tr>${appCell(a)}<td>${esc(st)}<span class="ks-sm">${esc(sm)}</span></td><td>${tag(a)}</td><td>${openBtn(a, T('View', 'देखें'))}</td><td>${stagesBtn(a)}</td></tr>${stagesRow(a)}`; };
    const act = '-' + T('Action', 'कार्रवाई'), stg = '-' + T('Stages', 'चरण'), app = T('Application', 'आवेदन'), sta = T('Status', 'स्थिति');
    put(box, `${head(path, T(page[0], page[1]), '', tools)}${up.length ? h2(T('Action required from you', 'आपसे अपेक्षित कार्रवाई'), need.length) + table('ks-t--mine', T('Applications on which you have to act', 'वे आवेदन जिन पर आपको कार्रवाई करनी है'), [app, T('Next step', 'अगला चरण'), sta, act, stg], up.map(upRow)) : ''}
      ${down.length ? h2(T('No action required from you', 'आपसे कोई कार्रवाई अपेक्षित नहीं'), rest.length) + table('ks-t--mine', T('The other applications', 'अन्य आवेदन'), [app, T('Stage', 'चरण'), sta, act, stg], down.map(downRow)) : ''}
      ${flat.length ? pager('my', flat.length, my.p) : none(all.length ? T('No application is in this list.', 'इस सूची में कोई आवेदन नहीं है।') : T('You have not submitted any application yet. Use "New application" to apply.', 'आपने अभी कोई आवेदन जमा नहीं किया है। आवेदन करने के लिए "नया आवेदन" चुनें।'))}`);
  };

  /* ================= 3. Department of Sports dashboard (no PMA/AMC) ================= */
  const OFFICE = { department: ['Department of Sports', 'खेल विभाग'] };
  const PLACE = {
    regs: ['Verify Registrations', 'पंजीकरण सत्यापन'],
    scrutiny: ['Application Scrutiny', 'आवेदन जांच'],
    appraisal: ['Recommendations', 'अनुशंसाएं'],
    decision: ['Decision', 'निर्णय'],
    upload: ['Upload Letter', 'पत्र अपलोड करें']
  };
  const STAGE_OF_PLACE = { scrutiny: 'department_scrutiny', appraisal: 'sec_appraisal', decision: 'amc_review' };
  const WITH = {
    open: ['Under review', 'समीक्षाधीन'],
    app: ['Returned to applicant', 'आवेदक के पास (लौटाया गया)'],
    scrutiny: ['Application Scrutiny', 'आवेदन जांच'],
    appraisal: ['Recommendations', 'अनुशंसाएं'],
    decision: ['Decision', 'निर्णय'],
    upload: ['Upload Letter', 'पत्र अपलोड करें'],
    approved: ['Approved', 'अनुमोदित'],
    dos: ['Department of Sports (Post-approval)', 'खेल विभाग (अनुमोदन के बाद)'],
    end: ['Completed', 'पूर्ण'],
    no: ['Rejected', 'अस्वीकृत']
  };
  const RECORD = {
    all: ['All applications', 'सभी आवेदन'],
    rejected: ['Rejected', 'अस्वीकृत'],
    mis: ['MIS report', 'एमआईएस रिपोर्ट'],
    calls: ['Calls for Proposals', 'प्रस्ताव आमंत्रण'],
    notices: ['Notices and Announcements', 'सूचनाएं और घोषणाएं'],
    inc: ['Incubators', 'इन्क्यूबेटर']
  };
  const RECORDS = { department: ['all', 'rejected', 'mis', 'calls', 'notices', 'inc'] };
  /* the records kept by an older screen: the desk it belongs to, and its heading */
  const OLD = { regs: { desk: 'verify', vtab: 'regs', h: 'v3RegsH' }, calls: { desk: 'letters', tab: 'calls', h: 'v2CallsAdminTitle' }, inc: { desk: 'letters', tab: 'inc', h: 'r36IncDeptH' } };
  const pageTitle = id => { const p = PLACE[id] || RECORD[id] || WITH[id]; return p ? (p[2] ? T(p[2], p[3]) : T(p[0], p[1])) : id; };
  const pageWord = id => { const p = PLACE[id] || RECORD[id] || WITH[id]; return p ? T(p[0], p[1]) : id; };
  /* with whom / where an application stands */
  const letterToUpload = a => {
    if (!a || a.stage !== 'sanctioned') return '';
    const p = phase(a);
    if (p && (p.key === 'closed' || p.key === 'lapsed')) return '';
    const ls = (a.life || {}).letters || [];
    const missing = ls.find(l => l && !(l.file && l.file.k));
    if (missing) return bare(missing.kind || letterOf(a));
    if (p && p.key === 'issue') {
      const specL = window.v3Life && window.v3Life.letters ? window.v3Life.letters(a)[p.letter || 0] : null;
      return bare((specL && specL.kind) || letterOf(a));
    }
    if (!p && !ls.some(l => l && l.file && l.file.k)) return letterOf(a);
    return '';
  };
  const needsLetterUpload = a => !!letterToUpload(a);
  const uploadText = kind => (/Sanction/i.test(kind) ? T('Upload Sanction Order', 'स्वीकृति आदेश अपलोड करें') : T('Upload Approval Letter', 'अनुमोदन पत्र अपलोड करें'));
  const placeOf = a => {
    if (a.stage === 'rejected') return 'no';
    if (isOpen(a)) return a.deficiency ? 'app' : a.stage === 'amc_review' ? 'decision' : a.stage === 'sec_appraisal' ? 'appraisal' : 'scrutiny';
    const p = phase(a); if (p && (p.key === 'closed' || p.key === 'lapsed')) return 'end';
    if (needsLetterUpload(a)) return 'upload';
    return 'dos';
  };
  const DESK = { department: r => (/^sec_/.test(r) ? 'appraisal' : r === 'amc' ? 'decision' : r === 'pma' ? 'verify' : r === 'department' ? 'letters' : '') };
  const STAGE_DESK = { department: { department_scrutiny: 'scrutiny', sec_appraisal: 'appraisal', amc_review: 'decision' } };
  const lastIs = a => (a.history || [])[(a.history || []).length - 1] || {};
  const cameBack = a => {
    const h = lastIs(a);
    if (a.reopened && isOpen(a) && /reopened/i.test(h.action || '')) return T('Reopened', 'पुनः खोला गया');
    if (/resubmitted/i.test(h.action || '')) return T(`Resubmitted (${a.resubmitCount || 1} of 2)`, `दोबारा जमा (2 में से ${a.resubmitCount || 1})`);
    if (/^(sec_appraisal|department_scrutiny)$/.test(a.stage) && h.role === 'amc' && /^Returned to/.test(h.action || '')) return T('Sent back from Decision', 'निर्णय से वापस भेजा गया');
    return '';
  };
  /* where an open application stands, as a step: { k, n, sub, btn } */
  const openStep = a => {
    const k = whereOf(a), n = T(...{ scr: ['Application Scrutiny', 'आवेदन जांच'], rec: ['Recommendations', 'अनुशंसाएं'], dec: ['Decision', 'निर्णय'] }[k]);
    return { k, n, sub: cameBack(a) || (a.reopened && isOpen(a) ? T('Reopened', 'पुनः खोला गया') : ''), btn: { scr: T('Check', 'जांच करें'), rec: T('Recommend', 'अनुशंसा करें'), dec: T('Decide', 'निर्णय लें') }[k] };
  };
  /* everything that waits for the Department of Sports, oldest first */
  const pending = () => {
    const out = [];
    K.apps().forEach(a => {
      if (isOpen(a)) { const d = !a.deficiency && STAGE_DESK.department[a.stage]; if (d) out.push(Object.assign({ a, desk: d, at: lastAt(a), more: 0 }, openStep(a))); return; }
      const by = {};
      tasks(a).forEach(t => { const d = t.role !== 'applicant' ? DESK.department(t.role) : ''; if (!d) return; if (by[d]) by[d].more++; else by[d] = Object.assign({ a, desk: d, at: lastAt(a), more: 0 }, stepOf(t)); });
      Object.values(by).forEach(x => out.push(x));
    });
    if (window.v3Regs) window.v3Regs.load().filter(r => r.status === 'pending').forEach(r => out.push({ reg: r, k: 'reg', n: T('Verify Registration', 'पंजीकरण सत्यापन'), sub: T('To be verified', 'सत्यापित किया जाना है'), btn: T('Verify', 'सत्यापित करें'), at: r.submittedAt || r.at, more: 0 }));
    return out.sort((x, y) => time(x.at) - time(y.at));
  };
  const NOUN = {
    scr: ['application for scrutiny', 'applications for scrutiny', 'आवेदन जांच'], rec: ['recommendation', 'recommendations', 'अनुशंसा'], dec: ['decision', 'decisions', 'निर्णय'], reg: ['registration to verify', 'registrations to verify', 'पंजीकरण'],
    let: ['letter to upload', 'letters to upload', 'पत्र'], bas: ['Base Year figure', 'Base Year figures', 'आधार वर्ष के आंकड़े'], agr: ['agreement', 'agreements', 'समझौता'], cps: ['condition to verify', 'conditions to verify', 'शर्तें'], rel: ['release', 'releases', 'राशि जारी करना'], clm: ['claim', 'claims', 'दावा'],
    req: ['request', 'requests', 'अनुरोध'], rep: ['report', 'reports', 'रिपोर्ट'], ref: ['refund', 'refunds', 'राशि वापसी'], rcv: ['recovery', 'recoveries', 'वसूली'], cls: ['completion', 'completions', 'समापन'], lps: ['lapse', 'lapses', 'व्यपगमन'], oth: ['other step', 'other steps', 'अन्य']
  };
  const summary = list => {
    const by = {}; list.forEach(x => { const k = x.k === 'req' && x.a && DESK.department('amc') === x.desk ? 'dec' : x.k; by[k] = (by[k] || 0) + 1; });
    const ORDER = ['reg', 'scr', 'rec', 'dec', 'let'], rank = k => (ORDER.indexOf(k) + 1) || 9;
    const keys = Object.keys(by).sort((x, y) => rank(x) - rank(y) || by[y] - by[x]), first = keys.length > 3 ? keys.slice(0, 2) : keys, left = keys.slice(first.length).reduce((n, k) => n + by[k], 0);
    const part = first.map(k => `${by[k]} ${hi() ? NOUN[k][2] : NOUN[k][by[k] === 1 ? 0 : 1]}`).concat(left ? [T(`${left} other ${left === 1 ? 'step' : 'steps'}`, `${left} अन्य`)] : []);
    const text = part.length > 1 ? part.slice(0, -1).join(', ') + T(' and ', ' और ') + part[part.length - 1] : part[0];
    return list.length > 1 ? T(`${text}, oldest first`, `${text}, सबसे पुराना पहले`) : text;
  };
  let page = 'home', moving = false;
  const st = {
    home: { p: 0, q: '', code: '', sort: { k: 'date', d: 'asc' } },
    regs: { q: '', sort: { k: 'date', d: 'desc' } },
    scrutiny: { p: 0, q: '', code: '', sort: { k: 'date', d: 'asc' } },
    appraisal: { p: 0, q: '', code: '', sort: { k: 'date', d: 'asc' } },
    decision: { p: 0, q: '', code: '', sort: { k: 'date', d: 'asc' } },
    upload: { p: 0, q: '', code: '', sort: { k: 'date', d: 'asc' } },
    all: { p: 0, code: '', q: '', k: '', sort: { k: 'date', d: 'desc' } },
    rejected: { p: 0, code: '', q: '', ask: '', err: '', sort: { k: 'date', d: 'desc' } },
    mis: {}, calls: {}, notices: { q: '' }, inc: { q: '' }
  };
  /* the page Notices and Announcements of the Department: what has been typed and chosen, the reason why it was not taken, the
     notice that is about to be removed (the owner, 28 December 2026) */
  const nt = {}, ntClear = () => Object.assign(nt, { title: '', files: [], err: null, no: [], ask: '' }); ntClear();
  const fresh = () => { ntClear(); Object.keys(st).forEach(k => { Object.assign(st[k], 'p' in st[k] ? { p: 0 } : {}, 'q' in st[k] ? { q: '' } : {}, 'code' in st[k] ? { code: '' } : {}, 'k' in st[k] ? { k: '' } : {}, 'ask' in st[k] ? { ask: '', err: '' } : {}); }); };
  const asMoney = s => amt(window.v3Plain ? window.v3Plain(s, 'amounts') : s);
  const amountOf = a => {
    try { const i = window.cipsIndicative && window.cipsIndicative(a), s = a.assist != null ? window.cipsFmtAmt(a.assist, a.assistUnit) : i ? window.cipsFmtAmt(i.amount, i.unit) : ''; return s ? asMoney(s) : ''; } catch (e) { return ''; }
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
    if (isOpen(a)) return a.deficiency ? { n: T('Correction', 'सुधार'), sub: T(`Returned at ${whereOf(a) === 'rec' ? 'Recommendation' : 'Scrutiny'}, resubmissions used: ${a.resubmitCount || 0} of 2`, `${whereOf(a) === 'rec' ? 'अनुशंसा से लौटाया गया' : 'जांच से लौटाया गया'}, पुनः-प्रस्तुतियां: 2 में से ${a.resubmitCount || 0}`) } : openStep(a);
    const p = phase(a) || {}; if (p.key === 'closed') return { n: T('Completed', 'पूर्ण'), sub: '' }; if (p.key === 'lapsed') return { n: T('Approval lapsed', 'अनुमोदन व्यपगत'), sub: '' };
    const t = tasks(a), i = t.findIndex(x => x.role !== 'applicant'), x = t[i < 0 ? 0 : i];
    return x ? Object.assign(stepOf(x), { more: t.filter(y => (y.role === 'applicant') === (x.role === 'applicant')).length - 1 }) : { n: p.label === 'Designated' ? T('Zone designated', 'क्षेत्र नामित') : T('Implementation', 'कार्यान्वयन'), sub: T('No step pending', 'कोई चरण लंबित नहीं') };
  };
  const hit = (a, q) => { q = String(q || '').trim().toLowerCase(); return !q || `${a.id} ${refOf(a.id)} ${a.entityName || ''} ${a.applicantName || ''} ${K.title(a.code) || ''} ${(lastIs(a).remarks || '')}`.toLowerCase().includes(q); };
  const hitWork = (x, q) => { q = String(q || '').trim().toLowerCase(); if (!q) return true; return x.reg ? `${x.reg.id} ${x.reg.entity || ''} ${x.reg.nodal || ''} ${x.reg.email || ''} ${x.reg.mobile || ''}`.toLowerCase().includes(q) : hit(x.a, q) || `${x.n || ''} ${x.sub || ''}`.toLowerCase().includes(q); };
  const field = (id, label, inner) => `<div class="ks-field"><label for="${id}">${label}</label>${inner}</div>`;
  const search = (id, q, ph) => field(id, T('Search', 'खोजें'), `<input type="search" id="${id}" value="${esc(q || '')}" autocomplete="off" placeholder="${ph || T('Application number or applicant', 'आवेदन संख्या या आवेदक')}">`);
  const link = (act, text) => `<button type="button" class="ks-btn" data-ksdo="${act}">${text}</button>`;
  const allList = () => {
    const s = st.all;
    const matchK = a => !s.k ? true : s.k === 'open' ? isOpen(a) : s.k === 'approved' ? a.stage === 'sanctioned' : s.k === 'app' ? isOpen(a) && !!a.deficiency : s.k === 'no' ? a.stage === 'rejected' : placeOf(a) === s.k;
    return sortApps(K.apps().filter(a => (!s.code || a.code === s.code) && matchK(a) && hit(a, s.q)), s.sort, 'submitted');
  };
  const rejList = () => {
    const s = st.rejected;
    return sortApps(K.apps().filter(a => a.stage === 'rejected' && (!s.code || a.code === s.code) && hit(a, s.q)), s.sort, 'last');
  };
  const codeOpts = sel => `<option value="">${T('All', 'सभी')}</option>${K.CODES.filter(c => c !== '2.4').map(c => `<option value="${c}"${c === sel ? ' selected' : ''}>${nameOf(c)}</option>`).join('')}`;
  const subFilter = (id, sel) => field(id, H.sub(), `<select id="${id}" data-kscode="${id}">${codeOpts(sel)}</select>`);
  const SORT_SVG = '<svg class="ks-sort__svg" viewBox="0 0 10 14" aria-hidden="true"><path class="ks-up" d="M5 1.5 8.5 5.5h-7z"/><path class="ks-dn" d="M5 12.5 1.5 8.5h7z"/></svg>';
  const sortHead = (tbl, col, label) => {
    const cur = (st[tbl] && st[tbl].sort) || {};
    const dir = cur.k === col ? cur.d : '';
    const cls = dir ? ` is-${dir}` : '';
    return `{SORT:${tbl}:${col}:${cls}}${label}`;
  };
  const cmpStr = (a, b) => String(a || '').localeCompare(String(b || ''), undefined, { sensitivity: 'base' });
  const stageTextOf = a => (a.stage === 'rejected' ? T('At Application Scrutiny', 'आवेदन जांच पर') : (restStep(a).n || ''));
  /* ss2: per-stage tickers for All applications (with backflow for returned, sent-back, and reopened cases) */
  const TICK_SVG = {
    done: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.4 6.2 4.9 8.7l4.7-5.3"/></svg>',
    active: '<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="2.7"/></svg>',
    returned: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 3.2 1.8 5.9l2.7 2.7"/><path d="M2 5.9h5.3a2.2 2.2 0 0 1 0 4.4H5.8"/></svg>',
    reopened: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M9.6 5.2A3.7 3.7 0 1 0 8.5 8.8"/><path d="M9.8 2.4v2.9H6.9"/></svg>',
    rejected: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.1 3.1l5.8 5.8M8.9 3.1l-5.8 5.8"/></svg>',
    na: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 6h6"/></svg>',
    wait: '<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="2.6"/></svg>'
  };
  const STAGE_RANK = { rejected: 6, returned: 5, reopened: 4, active: 3, done: 2, wait: 1, na: 0 };
  const stageFlowOf = a => {
    const h = a.history || [], last = h[h.length - 1] || {}, isDir = direct(a);
    const rejLine = a.stage === 'rejected' ? h.filter(x => /reject/i.test(x.action || '')).pop() : null;
    const rejAtScr = a.stage === 'rejected' && (a.rejectedAtStage === 'department_scrutiny' || (rejLine && rejLine.role === 'department'));
    const sentBackFromDec = isOpen(a) && !a.deficiency && last.role === 'amc' && /^Returned to/.test(last.action || '');
    const p = phase(a) || {};
    const letterPdfUp = a.stage === 'sanctioned' && (((a.life || {}).letters || []).some(l => l && l.file && l.file.k) || !!a.life?.accepted || !!a.life?.lapsed || !!a.life?.closure);
    const mk = (s, lbl) => ({ s, lbl: lbl || '' });

    if (a.stage === 'sanctioned') {
      const upKind = letterToUpload(a);
      const decLbl = p.key === 'closed' ? T('Closed', 'पूर्ण') : p.key === 'lapsed' ? T('Lapsed', 'व्यपगत') : upKind ? uploadText(upKind) : T('Approved', 'अनुमोदित');
      const decObj = upKind ? { s: 'done', lbl: decLbl, cls: 'upload' } : mk('done', decLbl);
      return { scr: mk('done', ''), rec: isDir ? mk('na', T('Skipped', 'लागू नहीं')) : mk('done', ''), dec: decObj };
    }
    if (a.stage === 'rejected') {
      if (rejAtScr) return { scr: mk('rejected', T('Rejected', 'अस्वीकृत')), rec: mk('wait', ''), dec: mk('wait', '') };
      return { scr: mk('done', ''), rec: isDir ? mk('na', T('Skipped', 'लागू नहीं')) : mk('done', ''), dec: mk('rejected', T('Rejected', 'अस्वीकृत')) };
    }
    if (a.stage === 'amc_review') {
      return { scr: mk('done', ''), rec: isDir ? mk('na', T('Skipped', 'लागू नहीं')) : mk('done', ''), dec: mk('active', T('Pending', 'लंबित')) };
    }
    if (a.stage === 'sec_appraisal') {
      if (a.deficiency) return { scr: mk('done', ''), rec: mk('returned', T('Returned', 'लौटाया गया')), dec: mk('wait', '') };
      if (sentBackFromDec) return { scr: mk('done', ''), rec: mk('active', T('Sent back', 'वापस भेजा गया')), dec: mk('returned', T('Returned', 'लौटाया गया')) };
      return { scr: mk('done', ''), rec: mk('active', T('Pending', 'लंबित')), dec: mk('wait', '') };
    }
    /* department_scrutiny */
    if (a.deficiency) return { scr: mk('returned', T('Returned', 'लौटाया गया')), rec: isDir ? mk('na', T('Skipped', 'लागू नहीं')) : mk('wait', ''), dec: mk('wait', '') };
    if (sentBackFromDec) return { scr: mk('active', T('Sent back', 'वापस भेजा गया')), rec: isDir ? mk('na', T('Skipped', 'लागू नहीं')) : mk('wait', ''), dec: mk('returned', T('Returned', 'लौटाया गया')) };
    if (a.reopened) return { scr: mk('reopened', T('Reopened', 'पुनः खोला गया')), rec: isDir ? mk('na', T('Skipped', 'लागू नहीं')) : mk('wait', ''), dec: mk('wait', '') };
    return { scr: mk('active', T('Pending', 'लंबित')), rec: isDir ? mk('na', T('Skipped', 'लागू नहीं')) : mk('wait', ''), dec: mk('wait', '') };
  };
  const stageWord = (s, lbl) => lbl || ({ done: T('Done', 'पूर्ण'), active: T('Pending', 'लंबित'), returned: T('Returned', 'लौटाया गया'), reopened: T('Reopened', 'पुनः खोला गया'), rejected: T('Rejected', 'अस्वीकृत'), na: T('Not applicable', 'लागू नहीं'), wait: T('Not reached', 'अभी नहीं') }[s] || '');
  const tickCell = (stObj, colLabel) => {
    const title = stageWord(stObj.s, stObj.lbl);
    return `<td class="ks-stg" data-l="${esc(colLabel)}"><span class="ks-tick ks-tick--${stObj.s}" title="${esc(title)}" aria-label="${esc(colLabel + ': ' + title)}">${TICK_SVG[stObj.s]}</span>${stObj.lbl ? `<span class="ks-tick-lbl ks-tick-lbl--${stObj.cls || stObj.s}">${esc(stObj.lbl)}</span>` : ''}</td>`;
  };
  const stageLegend = () => `<div class="ks-legend" aria-label="${T('Stage ticker legend', 'चरण संकेतक विवरण')}">
    <span><i class="ks-tick ks-tick--done" aria-hidden="true">${TICK_SVG.done}</i>${T('Done', 'पूर्ण')}</span>
    <span><i class="ks-tick ks-tick--active" aria-hidden="true">${TICK_SVG.active}</i>${T('In stage', 'प्रक्रिया में')}</span>
    <span><i class="ks-tick ks-tick--returned" aria-hidden="true">${TICK_SVG.returned}</i>${T('Returned', 'लौटाया गया')}</span>
    <span><i class="ks-tick ks-tick--reopened" aria-hidden="true">${TICK_SVG.reopened}</i>${T('Reopened', 'पुनः खोला गया')}</span>
    <span><i class="ks-tick ks-tick--rejected" aria-hidden="true">${TICK_SVG.rejected}</i>${T('Rejected', 'अस्वीकृत')}</span>
  </div>`;
  const sortApps = (arr, sort, dateKind) => {
    const s = sort || { k: 'date', d: 'desc' }, mul = s.d === 'asc' ? 1 : -1;
    return arr.slice().sort((a, b) => {
      if (s.k === 'name') return cmpStr(a.entityName, b.entityName) * mul;
      if (s.k === 'sub') return cmpStr(K.title(a.code), K.title(b.code)) * mul;
      if (s.k === 'scr' || s.k === 'rec' || s.k === 'dec') {
        const ra = STAGE_RANK[stageFlowOf(a)[s.k].s] || 0, rb = STAGE_RANK[stageFlowOf(b)[s.k].s] || 0;
        return (ra - rb || time(a.submittedAt) - time(b.submittedAt)) * mul;
      }
      if (s.k === 'stage') {
        const key = x => (dateKind === 'submitted' ? T(...WITH[placeOf(x)]) : x.stage === 'rejected' ? (x.rejectedAtStage === 'department_scrutiny' || whereOf(x) === 'scr' ? 'At Application Scrutiny ' : 'At Decision ') + (lastIs(x).remarks || '') : stageTextOf(x));
        return cmpStr(key(a), key(b)) * mul;
      }
      const ta = dateKind === 'submitted' ? time(a.submittedAt) : time(lastAt(a));
      const tb = dateKind === 'submitted' ? time(b.submittedAt) : time(lastAt(b));
      return (ta - tb) * mul;
    });
  };
  const sortWork = (arr, sort) => {
    const s = sort || { k: 'date', d: 'asc' }, mul = s.d === 'asc' ? 1 : -1;
    return arr.slice().sort((x, y) => {
      if (s.k === 'name') return cmpStr(x.reg ? x.reg.entity : x.a.entityName, y.reg ? y.reg.entity : y.a.entityName) * mul;
      if (s.k === 'sub') return cmpStr(x.reg ? 'Registration' : K.title(x.a.code), y.reg ? 'Registration' : K.title(y.a.code)) * mul;
      if (s.k === 'stage') return cmpStr(x.n, y.n) * mul;
      return (time(x.at) - time(y.at)) * mul;
    });
  };
  function renderHeadCell(h) {
    if (h[0] === '-') return `<th scope="col"><span class="v3-sr">${h.slice(1)}</span></th>`;
    const m = /^\{SORT:([^:]+):([^:]+):([^}]*)\}([\s\S]*)$/.exec(h);
    if (!m) return `<th scope="col">${h}</th>`;
    const [, tbl, col, cls, lbl] = m;
    const aria = cls.includes('is-asc') ? ' aria-sort="ascending"' : cls.includes('is-desc') ? ' aria-sort="descending"' : '';
    return `<th scope="col"${aria}><button type="button" class="ks-sort${cls}" data-kssort="${tbl}:${col}"><span>${lbl}</span>${SORT_SVG}</button></th>`;
  }
  const reopenApp = (id, remarks, src) => {
    const clean = String(remarks || '').trim();
    if (!clean) {
      if (src === 'list') { st.rejected.err = T('Write remarks before reopening the application.', 'आवेदन पुनः खोलने से पहले टिप्पणी लिखें।'); draw(); const ta = el('ksReopenTxt-' + id); if (ta) ta.focus(); }
      else { const er = el('ksCaseReopenErr'); if (er) { er.hidden = false; er.textContent = T('Write remarks before reopening the application.', 'आवेदन पुनः खोलने से पहले टिप्पणी लिखें।'); } const ta = el('ksCaseReopenTxt'); if (ta) ta.focus(); }
      return false;
    }
    const list = typeof loadApps === 'function' ? loadApps() : K.apps(), a = list.find(x => x.id === id);
    if (!a || a.stage !== 'rejected') return false;
    const now = new Date().toISOString(), by = (sess() || {}).name || 'Department of Sports';
    a.stage = 'department_scrutiny';
    a.deficiency = false; a.deficiencyRemarks = ''; a.resubmitCount = 0; delete a.rejectedAtStage; delete a.rejectedAuto;
    (a.docs || []).forEach(d => { if (d) { d.flagged = false; delete d.pendingFlag; } });
    a.reopened = true; a.reopenedAt = now; a.reopenedBy = by; a.reopenedRemarks = clean; a.reopenCount = (a.reopenCount || 0) + 1; a.reopenUnread = true;
    a.notifications = Array.isArray(a.notifications) ? a.notifications : [];
    a.notifications.push({ id: 'nt' + Date.now(), kind: 'reopened', at: now, message: 'Your application has been reopened by the Department of Sports.', remarks: clean, read: false });
    a.history = Array.isArray(a.history) ? a.history : [];
    a.history.push({ actor: by, role: 'department', action: 'Application reopened by the Department of Sports', remarks: clean, at: now });
    if (typeof saveApps === 'function') saveApps(list); else localStorage.setItem('cipsApplications', JSON.stringify(list));
    st.rejected.ask = ''; st.rejected.err = '';
    if (src === 'case' && typeof window.closeAppDetail === 'function') window.closeAppDetail();
    if (typeof renderDashboard === 'function') renderDashboard(); else draw();
    K.say(T(`Application ${refOf(id)} reopened and moved to Application Scrutiny. The applicant has been notified.`, `आवेदन ${refOf(id)} पुनः खोला गया और आवेदन जांच में भेजा गया। आवेदक को सूचित कर दिया गया है।`));
    return true;
  };
  window.ksReopenApp = reopenApp;
  const applyOldSearch = () => {
    const qMap = { regs: ['#v3Regs tbody tr', st.regs.q, 'registration'], inc: ['#r39P-inc tbody tr', st.inc.q, 'incubator'] };
    const cfg = qMap[page]; if (!cfg) return;
    const rows = $$(cfg[0]), q = String(cfg[1] || '').trim().toLowerCase();
    let shown = 0;
    rows.forEach(r => {
      if (r.classList.contains('ks-old-empty')) return;
      const ok = !q || r.textContent.toLowerCase().includes(q);
      r.style.display = ok ? '' : 'none';
      if (ok) shown++;
    });
    $$('tbody .ks-old-empty').forEach(x => x.remove());
    if (rows.length && !shown) {
      const tb = rows[0].parentElement, cols = (rows[0].cells || []).length || 1;
      tb.insertAdjacentHTML('beforeend', `<tr class="ks-old-empty"><td colspan="${cols}" class="ks-none">${T(`No ${cfg[2]} matches your search.`, `आपकी खोज से कोई अभिलेख मेल नहीं खाता।`)}</td></tr>`);
    }
    if (page === 'regs') decorateRegsSort();
  };
  const decorateRegsSort = () => {
    const tbl = $('#v3Regs table'); if (!tbl) return;
    const ths = $$('thead th', tbl);
    const cols = [[0, 'date'], [1, 'name'], [2, 'signatory'], [4, 'status']];
    const cur = st.regs.sort || { k: 'date', d: 'desc' };
    cols.forEach(([idx, col]) => {
      const th = ths[idx]; if (!th) return;
      const base = th.dataset.ksLbl || th.textContent.trim(); th.dataset.ksLbl = base;
      const cls = cur.k === col ? ` is-${cur.d}` : '';
      th.setAttribute('aria-sort', cur.k === col ? (cur.d === 'asc' ? 'ascending' : 'descending') : 'none');
      th.innerHTML = `<button type="button" class="ks-sort${cls}" data-kssort="regs:${col}"><span>${esc(base)}</span>${SORT_SVG}</button>`;
    });
    const tb = $('tbody', tbl); if (!tb) return;
    const rows = $$(':scope > tr:not(.ks-old-empty):not(.v3-retrow)', tb);
    if (rows.length < 2) return;
    const mul = cur.d === 'asc' ? 1 : -1;
    const val = (r, k) => {
      if (k === 'date') return ((r.cells[0] || {}).textContent || '').trim();
      if (k === 'name') return ((r.cells[1] || {}).textContent || '').trim();
      if (k === 'signatory') return ((r.cells[2] || {}).textContent || '').trim();
      return ((r.cells[4] || {}).textContent || '').trim();
    };
    const sorted = rows.slice().sort((a, b) => {
      if (cur.k === 'date') {
        const ra = (window.v3Regs ? window.v3Regs.load() : []).find(x => val(a, 'date').startsWith(x.id));
        const rb = (window.v3Regs ? window.v3Regs.load() : []).find(x => val(b, 'date').startsWith(x.id));
        return ((ra ? time(ra.submittedAt) : 0) - (rb ? time(rb.submittedAt) : 0)) * mul;
      }
      return cmpStr(val(a, cur.k), val(b, cur.k)) * mul;
    });
    if (sorted.some((r, i) => r !== rows[i])) {
      $$(':scope > tr.v3-retrow', tb).forEach(x => x.remove());
      sorted.forEach(r => tb.appendChild(r));
    }
  };
  const VIEW = {
    home: (o, list) => {
      const s = st.home;
      const filt = list.filter(x => (!s.code || (!x.reg && x.a && x.a.code === s.code)) && hitWork(x, s.q));
      const l = sortWork(filt, s.sort); s.p = inRange(l.length, s.p); const agenda = list.some(x => x.k === 'dec');
      return `${head([], T(OFFICE.department[0], OFFICE.department[1]), T('Dashboard', 'डैशबोर्ड'), agenda ? link('agenda', T('Agenda of the meeting', 'बैठक की कार्यसूची')) : '')}
        <div class="ks-filter ks-filter--two">${subFilter('ksCode-home', s.code)}${search('ksQ-home', s.q, T('Search application, applicant or registration', 'आवेदन, आवेदक या पंजीकरण खोजें'))}</div>
        ${h2(T('Pending with Department of Sports', 'खेल विभाग में लंबित'), l.length, l.length ? summary(l) : '')}
        ${l.length ? table('ks-t--work', T('Work pending with this office, oldest first', 'इस कार्यालय में लंबित कार्य, सबसे पुराना पहले'), [sortHead('home', 'name', H.who()), sortHead('home', 'sub', H.sub()), sortHead('home', 'stage', H.stage()), sortHead('home', 'date', H.wait()), H.act()], cut(l, s.p).map((x, i) => workRow(x, i, s.p))) + pager('home', l.length, s.p) : none(list.length ? T('No pending item matches your search.', 'आपकी खोज से कोई लंबित कार्य मेल नहीं खाता।') : T('Nothing is pending with this office.', 'इस कार्यालय में कुछ लंबित नहीं है।'))}`;
    },
    place: (o, list, k) => {
      const s = st[k], isUp = k === 'upload', stage = STAGE_OF_PLACE[k];
      const all = isUp ? K.apps().filter(needsLetterUpload) : K.apps().filter(a => a.stage === stage);
      const filt = all.filter(a => (!s.code || a.code === s.code) && hit(a, s.q));
      const l = sortApps(filt, s.sort, 'last'); s.p = inRange(l.length, s.p);
      const word = { scrutiny: ['Applications at Scrutiny', 'जांच स्तर पर आवेदन'], appraisal: ['Applications for Recommendations', 'अनुशंसा हेतु आवेदन'], decision: ['Applications for Decision', 'निर्णय हेतु आवेदन'], upload: ['Letters & Sanction Orders to Upload', 'अपलोड हेतु अनुमोदन पत्र और स्वीकृति आदेश'] }[k];
      const agenda = k === 'decision' && all.some(a => !a.deficiency);
      return `${head([['home', T('Dashboard', 'डैशबोर्ड')]], pageTitle(k), pageWord(k), agenda ? link('agenda', T('Agenda of the meeting', 'बैठक की कार्यसूची')) : '')}
        <div class="ks-filter ks-filter--two">${subFilter('ksCode-' + k, s.code)}${search('ksQ-' + k, s.q)}</div>
        ${h2(T(word[0], word[1]), l.length)}
        ${l.length ? table('ks-t--work', pageTitle(k), [sortHead(k, 'name', H.who()), sortHead(k, 'sub', H.sub()), sortHead(k, 'stage', H.stage()), sortHead(k, 'date', T('Since', 'कब से')), H.act()], cut(l, s.p).map(a => {
          if (isUp) {
            const kind = letterToUpload(a), lbl = uploadText(kind);
            return `<tr>${whoCell(a)}${subCell(a, amountOf(a))}<td>${esc(inHi(bare(kind)))}<span class="ks-sm">${T('To be uploaded', 'अपलोड होना है')}</span></td>${dayCell(lastAt(a), waited(lastAt(a)), T('Since', 'कब से'))}<td><button type="button" class="ks-btn ks-btn--solid" data-ksopen="${esc(a.id)}" data-ksdesk="letters" data-ksact="1" data-kssec="letters">${esc(lbl)}<span class="v3-sr"> ${esc(refOf(a.id))}</span></button></td></tr>`;
          }
          const m = list.filter(x => x.a && x.a.id === a.id), x = m[0];
          return `<tr>${whoCell(a)}${subCell(a, amountOf(a))}${stepCell(x || restStep(a))}${dayCell(lastAt(a), waited(lastAt(a)), T('Since', 'कब से'))}<td>${x ? openBtn(a, x.btn, false, x.desk) : openBtn(a, T('View', 'देखें'))}</td></tr>`;
        })) + pager(k, l.length, s.p) : none(all.length ? T('No application matches your search.', 'आपकी खोज से कोई आवेदन मेल नहीं खाता।') : T('No application is here at present.', 'इस समय यहां कोई आवेदन नहीं है।'))}`;
    },
    all: () => {
      const s = st.all, every = K.apps(), l = allList(); s.p = inRange(l.length, s.p);
      const lScr = T('Scrutiny', 'जांच'), lRec = T('Recommendations', 'अनुशंसाएं'), lDec = T('Decision', 'निर्णय');
      return `${head([['home', T('Dashboard', 'डैशबोर्ड')]], pageTitle('all'), '', every.length ? link('csv', T('Download (CSV)', 'डाउनलोड (CSV)')) + link('print', T('Print', 'प्रिंट')) : '')}
        <div class="ks-filter">${field('ksPlace', T('Status', 'स्थिति'), `<select id="ksPlace"><option value="">${T('All', 'सभी')}</option>${['open', 'app', 'scrutiny', 'appraisal', 'decision', 'upload', 'approved', 'dos', 'end', 'no'].map(k => `<option value="${k}"${k === s.k ? ' selected' : ''}>${T(WITH[k][0], WITH[k][1])}</option>`).join('')}</select>`)}${field('ksCode', H.sub(), `<select id="ksCode">${codeOpts(s.code)}</select>`)}${search('ksQ', s.q)}</div>
        <div class="ks-h2row">${h2(T('Applications', 'आवेदन'), l.length)}${l.length ? stageLegend() : ''}</div>
        ${l.length ? `<div class="ks-box ks-box--all"><table class="ks-t ks-t--all"><caption class="v3-sr">${pageTitle('all')}</caption><thead><tr>${[sortHead('all', 'name', H.who()), sortHead('all', 'sub', H.sub()), sortHead('all', 'scr', lScr), sortHead('all', 'rec', lRec), sortHead('all', 'dec', lDec), sortHead('all', 'date', T('Submitted on', 'जमा करने की तिथि')), H.act()].map(renderHeadCell).join('')}</tr></thead><tbody>${
          cut(l, s.p).map(a => { const f = stageFlowOf(a); return `<tr>${whoCell(a)}${subCell(a, amountOf(a))}${tickCell(f.scr, lScr)}${tickCell(f.rec, lRec)}${tickCell(f.dec, lDec)}${dayCell(a.submittedAt, '', T('Submitted on', 'जमा करने की तिथि'))}<td>${openBtn(a, T('View', 'देखें'))}</td></tr>`; }).join('')
        }</tbody></table></div>` + pager('all', l.length, s.p) : none(T('No application matches.', 'कोई आवेदन मेल नहीं खाता।'))}`;
    },
    rejected: () => {
      const s = st.rejected, every = K.apps().filter(a => a.stage === 'rejected'), l = rejList(); s.p = inRange(l.length, s.p);
      const rowHtml = a => {
        const at = lastAt(a), rLine = (a.history || []).filter(h => /reject/i.test(h.action || '')).pop() || {};
        const where = a.rejectedAtStage === 'department_scrutiny' || rLine.role === 'department' ? T('At Application Scrutiny', 'आवेदन जांच पर') : T('At Decision', 'निर्णय पर');
        const reason = a.rejectedAuto ? T('2 resubmissions completed', '2 पुनः-प्रस्तुति चक्र पूरे हुए') : (rLine.remarks || '');
        const asking = s.ask === a.id;
        return `<tr>${whoCell(a)}${subCell(a, amountOf(a))}<td data-l="${T('Rejection details', 'अस्वीकृति विवरण')}"><span class="ks-act">${where}</span>${reason ? `<span class="ks-sm">${remark(reason)}</span>` : ''}${rLine.remarks && a.rejectedAuto ? `<span class="ks-sm">${remark(rLine.remarks)}</span>` : ''}</td>${dayCell(at, '', T('Rejected on', 'अस्वीकृति तिथि'))}<td class="ks-rej-acts"><button type="button" class="ks-btn ks-btn--solid" data-ksreopenask="${esc(a.id)}">${T('Reopen', 'पुनः खोलें')}<span class="v3-sr"> ${esc(refOf(a.id))}</span></button>${openBtn(a, T('View', 'देखें'))}</td></tr>`
          + (asking ? `<tr class="ks-reopen-row"><td colspan="5"><div class="ks-reopen-box"><label for="ksReopenTxt-${esc(a.id)}">${T('Remarks for reopening (required, sent to the applicant)', 'पुनः खोलने की टिप्पणी (अनिवार्य, आवेदक को भेजी जाएगी)')}</label><textarea id="ksReopenTxt-${esc(a.id)}" rows="2" placeholder="${T('Write why this rejected application is being reopened', 'लिखें कि यह अस्वीकृत आवेदन पुनः क्यों खोला जा रहा है')}"></textarea>${s.err ? `<p class="ks-err">${esc(s.err)}</p>` : ''}<div class="ks-reopen-btns"><button type="button" class="ks-btn ks-btn--solid" data-ksreopengo="${esc(a.id)}">${T('Confirm Reopen', 'पुनः खोलने की पुष्टि करें')}</button><button type="button" class="ks-btn" data-ksreopenask="">${T('Cancel', 'रद्द करें')}</button></div></div></td></tr>` : '');
      };
      return `${head([['home', T('Dashboard', 'डैशबोर्ड')]], pageTitle('rejected'), '', every.length ? link('print', T('Print', 'प्रिंट')) : '')}
        <div class="ks-filter ks-filter--two">${field('ksCodeRej', H.sub(), `<select id="ksCodeRej">${codeOpts(s.code)}</select>`)}${search('ksQ-rejected', s.q, T('Search rejected applications', 'अस्वीकृत आवेदन खोजें'))}</div>
        ${h2(T('Rejected applications', 'अस्वीकृत आवेदन'), l.length, T('Latest first', 'नवीनतम पहले'))}
        ${l.length ? table('ks-t--work ks-t--rej', T('Rejected applications, latest first', 'अस्वीकृत आवेदन, नवीनतम पहले'), [sortHead('rejected', 'name', H.who()), sortHead('rejected', 'sub', H.sub()), sortHead('rejected', 'stage', T('Stage & reason', 'चरण और कारण')), sortHead('rejected', 'date', T('Rejected on', 'अस्वीकृति तिथि')), H.act()],
          cut(l, s.p).map(rowHtml)) + pager('rejected', l.length, s.p) : none(every.length ? T('No rejected application matches.', 'कोई अस्वीकृत आवेदन मेल नहीं खाता।') : T('There are no rejected applications at present.', 'इस समय कोई अस्वीकृत आवेदन नहीं है।'))}`;
    },
    notices: () => {
      const s = st.notices, q = String(s.q || '').trim().toLowerCase(), all = K.notices(), l = all.filter(n => !q || String(n.name || '').toLowerCase().includes(q)), act = n => (nt.ask === n.id
        ? `<span class="ks-askq">${T('Remove this notice?', 'यह सूचना हटाएं?')}</span><button type="button" class="ks-btn ks-btn--solid" id="ksNYes" data-ksnyes="${esc(n.id)}">${T('Yes, remove', 'हां, हटाएं')}</button><button type="button" class="ks-btn" data-ksnx="">${T('Cancel', 'रद्द करें')}</button>`
        : `${n.url ? `<a class="ks-btn" href="${esc(n.url)}" target="_blank" rel="noopener" data-ux-named="1" data-ctx-done="1">${T('View', 'देखें')}<span class="v3-sr"> ${esc(n.name)} (PDF), ${T('opens in a new tab', 'नए टैब में खुलता है')}</span></a>` : `<button type="button" class="ks-btn" data-v3go="${esc(n.go)}">${T('View', 'देखें')}<span class="v3-sr"> ${esc(n.name)}</span></button>`}<button type="button" class="ks-btn" id="ksNx-${esc(n.id)}" data-ksnx="${esc(n.id)}">${T('Remove', 'हटाएं')}<span class="v3-sr"> ${esc(n.name)}</span></button>`);
      return `${head([['home', T('Dashboard', 'डैशबोर्ड')]], pageTitle('notices'))}${h2(T('Add a notice', 'सूचना जोड़ें'))}
        <form class="ks-notice" id="ksNotice" novalidate>
          <div class="ks-field"><label for="ksNTitle">${T('Title', 'शीर्षक')}</label><input type="text" id="ksNTitle" maxlength="250" autocomplete="off" required aria-required="true"${nt.err ? ' aria-invalid="true" aria-describedby="ksNErr"' : ''}>${nt.err ? `<p class="ks-err" id="ksNErr">${T(nt.err[0], nt.err[1])}</p>` : ''}</div>
          <div class="ks-nfile"><label for="ksNFile">${T('Document (PDF)', 'दस्तावेज़ (पीडीएफ)')}</label><input type="file" id="ksNFile" accept="application/pdf,.pdf" required aria-required="true"></div>
          <button type="submit" class="ks-btn ks-btn--solid" id="ksNAdd">${T('Add notice', 'सूचना जोड़ें')}</button>
        </form>
        <div class="ks-filter ks-filter--one">${search('ksQ-notices', s.q, T('Search notices', 'सूचनाएं खोजें'))}</div>
        ${h2(T('Notices on the portal', 'पोर्टल पर सूचनाएं'), l.length)}${l.length ? table('ks-t--notice', T('Notices on the portal, latest first', 'पोर्टल पर सूचनाएं, नवीनतम पहले'), [T('S. No.', 'क्र. सं.'), T('Notice', 'सूचना'), H.act()],
          l.map((n, i) => `<tr><td>${i + 1}</td><th scope="row">${n.html}</th><td>${act(n)}</td></tr>`)) : none(all.length ? T('No notice matches your search.', 'आपकी खोज से कोई सूचना मेल नहीं खाती।') : T('There is no notice at present.', 'इस समय कोई सूचना नहीं है।'))}`;
    },
    /* the MIS report: numbers redirect directly to the matching filtered list (ss5); no search bar (ss4) */
    mis: () => {
      const every = K.apps(), COL = [['Received', 'प्राप्त', () => true, 'all', ''], ['Under review', 'समीक्षाधीन', isOpen, 'all', 'open'], ['Approved', 'अनुमोदित', a => a.stage === 'sanctioned', 'all', 'approved'], ['Rejected', 'अस्वीकृत', a => a.stage === 'rejected', 'rejected', '']];
      const sum = n => (n ? asMoney(n < 1 ? window.cipsFmtAmt(n * 100, 'lakh') : window.cipsFmtAmt(n, 'Cr')) : '₹0');
      const money = l => { const L = window.v3Life; if (!L) return ''; const ok = l.filter(a => a.stage === 'sanctioned' && a.life), s0 = ok.reduce((n, a) => n + (+L.sanctioned(a) || 0), 0), r = ok.reduce((n, a) => n + (+L.released(a) || 0), 0); return s0 ? `<span class="ks-sm">${T('Sanctioned', 'स्वीकृत')}: ${sum(s0)}, ${T('released', 'जारी')}: ${sum(r)}</span>` : ''; };
      const numBtn = (n, target, code, k) => `<button type="button" class="ks-mis-num${n ? '' : ' is-zero'}" data-ksmis="${target}|${code}|${k}">${n}</button>`;
      const line = (name, l, code) => `<tr><th scope="row"><span class="ks-name">${name}</span>${money(l)}</th>${COL.map(c => `<td data-l="${T(c[0], c[1])}">${numBtn(l.filter(c[2]).length, c[3], code, c[4])}</td>`).join('')}</tr>`;
      const showCodes = K.CODES.filter(c => c !== '2.4' || every.some(a => a.code === c));
      return `${head([['home', T('Dashboard', 'डैशबोर्ड')]], pageTitle('mis'), '', link('print', T('Print', 'प्रिंट')))}
        ${h2(T('Applications by Sub-component', 'उप-घटक के अनुसार आवेदन'), null, T(`As on ${fmtDay(Date.now())}`, `${fmtDay(Date.now())} की स्थिति`))}
        <div class="ks-box"><table class="ks-t ks-t--mis"><caption class="v3-sr">${T('Number of applications under each Sub-component', 'प्रत्येक उप-घटक के आवेदनों की संख्या')}</caption><thead><tr><th scope="col">${H.sub()}</th>${COL.map(c => `<th scope="col">${T(c[0], c[1])}</th>`).join('')}</tr></thead><tbody>${showCodes.map(c => line(nameOf(c), every.filter(a => a.code === c), c)).join('')}</tbody><tfoot>${line(T('Total', 'कुल'), every, '')}</tfoot></table></div>`;
    }
  };
  /* a form drawn again keeps what has been typed and chosen */
  const ntFill = () => { const t = el('ksNTitle'), f = el('ksNFile'); if (!t || t === nt.box) return; nt.box = t; t.value = nt.title; if (window.v3Up) window.v3Up.set(f, nt.files, nt.no); };
  const ntAdd = async () => {
    const b = el('ksNAdd'), up = window.SGMS, f = nt.files[0], title = nt.title.replace(/\s+/g, ' ').trim(), say = (err, no) => { nt.err = err; nt.no = no || []; nt.box = null; const w = b && b.closest('.ks-work__in'); if (w) w.__ks = ''; draw(); const i = el(err ? 'ksNTitle' : 'ksNFile'); if (i) i.focus(); };
    if (!up || !b || b.disabled) return;
    const noT = title.length < 3 ? ['Enter the title of the notice.', 'सूचना का शीर्षक लिखें।'] : null, noF = f ? [] : [{ n: '', en: 'Choose the document as a PDF file.', hi: 'दस्तावेज़ पीडीएफ फ़ाइल के रूप में चुनें।' }];
    if (noT || !f) { say(noT, noF); return; }
    b.disabled = true; b.textContent = T('Adding the notice', 'सूचना जोड़ी जा रही है');
    const x = await up.upload(f), r = x.k ? up.changeNotice('POST', '', { title, key: x.k }) : { en: `was not uploaded. ${x.no[0]}`, hi: `अपलोड नहीं हुई। ${x.no[1]}`, n: f.name };
    if (r.ok) { ntClear(); nt.box = null; draw(); K.say(T('The notice is on the portal.', 'सूचना पोर्टल पर आ गई है।')); const h = $$('.ks-h2', el('view-dashboard'))[1]; if (h && page === 'notices') { h.setAttribute('tabindex', '-1'); h.focus(); } return; }
    if (page === 'notices') say(null, [{ n: r.n || '', en: r.en, hi: r.hi }]); else K.say(T(r.en, r.hi));
  };
  const ntAsk = id => { const was = nt.ask; nt.ask = id; draw(); const b = el(id ? 'ksNYes' : 'ksNx-' + was); if (b) b.focus(); };
  const ntDrop = id => { const r = window.SGMS.changeNotice('DELETE', '?id=' + encodeURIComponent(id)); nt.ask = ''; draw(); K.say(r.ok ? T('The notice was removed.', 'सूचना हटा दी गई।') : T(r.en, r.hi)); const h = $$('.ks-h2', el('view-dashboard'))[1]; if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } };
  const drawOffice = () => {
    const v = el('view-dashboard'), o = who(); if (!v) return;
    if (!o) { clear(v); return; }
    const recs = RECORDS.department.filter(i => i !== 'inc' || ((window.CIPS_SPEC || {})['2.3'] || {}).empanelment);
    if (page !== 'home' && !PLACE[page] && !recs.includes(page)) page = 'home';
    const [nav, box] = frame(v), list = pending(o), apps = K.apps();
    const regs = list.filter(x => x.reg).length;
    const at = {
      regs,
      scrutiny: apps.filter(a => a.stage === 'department_scrutiny').length,
      appraisal: apps.filter(a => a.stage === 'sec_appraisal').length,
      decision: apps.filter(a => a.stage === 'amc_review').length,
      upload: apps.filter(needsLetterUpload).length
    };
    const rejCount = apps.filter(a => a.stage === 'rejected').length;
    if (v.dataset.ks !== page) v.dataset.ks = page;
    menu(nav, T('Menu of the Dashboard', 'डैशबोर्ड का मेनू'), `<ul class="ks-topgrp">${item('home', T('Dashboard', 'डैशबोर्ड'), list.length || null, page)}</ul>
      <h2 class="ks-mh ks-mh--rec">${T('Records', 'अभिलेख')}</h2><ul class="ks-recs">${recs.map(k => item(k, pageWord(k), k === 'rejected' && rejCount ? rejCount : null, page)).join('')}</ul>
      <h2 class="ks-mh ks-mh--stg">${T('Where the applications are', 'आवेदन किसके पास हैं')}</h2><ul class="ks-places">${Object.keys(PLACE).map(k => item(k, pageWord(k), at[k] || 0, page)).join('')}</ul>`);
    if (OLD[page]) {
      if (OLD[page].tab && window.cipsDashTab) { const p = el('r39P-' + OLD[page].tab); if (p && p.hidden) window.cipsDashTab(OLD[page].tab); }
      if (page === 'calls') {
        put(box, head([['home', T('Dashboard', 'डैशबोर्ड')]], pageTitle(page)));
      } else {
        const ph = { regs: T('Search registration ID, entity, email or mobile', 'पंजीकरण संख्या, संस्था, ईमेल या मोबाइल खोजें'), inc: T('Search incubators', 'इन्क्यूबेटर खोजें') }[page];
        put(box, `${head([['home', T('Dashboard', 'डैशबोर्ड')]], pageTitle(page))}<div class="ks-filter ks-filter--one">${search('ksQ-' + page, (st[page] || {}).q || '', ph)}</div>`);
        setTimeout(applyOldSearch, 0);
      }
    } else {
      put(box, PLACE[page] ? VIEW.place(o, list, page) : VIEW[page](o, list));
      if (page === 'notices') ntFill();
    }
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
  /* work that others have sent since: asked for when a page of the menu is opened or the window comes to the front again,
     never while an application is open (its page is drawn from the records it was opened with) */
  let asked = Date.now();
  /* the newest registration stands first, and Verify acts at once: when one comes in, the row under the pointer, or the
     first one on the screen, stays where it is, and the keyboard stays at its button */
  const sameRow = drawAgain => {
    const rows = () => $$('#v3Regs tbody tr'), no = r => ((r.cells[0] || {}).firstChild || {}).textContent, at = document.activeElement, seen = r => { const b = r.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; };
    const was = rows().find(r => r.contains(at)) || rows().find(r => r.matches(':hover')) || rows().find(seen), id = was && no(was), y = was && was.getBoundingClientRect().top, k = was ? $$('a, button', was).indexOf(at) : -1;
    drawAgain();
    const now = id && rows().find(r => no(r) === id); if (!now) return;
    window.scrollBy({ top: now.getBoundingClientRect().top - y, behavior: 'instant' });
    const to = k >= 0 && $$('a, button', now)[k]; if (to) to.focus({ preventScroll: true });
  };
  const news = () => {
    const f = window.SGMS && window.SGMS.again; if (!f || !sess() || openId() || Date.now() - asked < 15e3) return; asked = Date.now();
    f(() => !openId() && !moving, () => {
      const name = who() ? 'renderDashboard' : 'renderMyApplications', regs = page === 'regs' && !$('#v3Regs .v3-retrow');      /* not while a remark is being written */
      if (window[name] && regs) sameRow(window[name]); else if (window[name] && !OLD[page]) window[name](); else draw();
    });
  };
  /* the address history: a page of the menu is one step, an opened application is one more */
  const here = () => { const s = sess(); return s ? { ksPage: s.role ? page : my.page, ksWho: who() || 'applicant' } : {}; };
  const step = (from, to) => { try { if (!(window.history.state || {}).ksPage) window.history.replaceState(from, '', location.href); window.history.pushState(to, '', location.href); } catch (e) {} };
  const show = (id, going) => {
    const s = sess(); if (!s) return;
    fold = false;
    const from = here();
    const v = s.role ? 'dashboard' : 'myapps'; if (($('.view.active') || {}).id !== 'view-' + v) window.navigateTo(v);
    if (s.role) {
      const was = page, old = OLD[id]; page = id;
      if (old) { if (!toDesk(old.desk, old.vtab)) page = was; else if (window.renderDashboard) window.renderDashboard(); }
      if (!going && page !== was && st[page]) st[page].p = 0;
    } else { if (my.page !== id) my.p = 0; my.page = id; }
    const to = here(); if (!going && to.ksPage !== from.ksPage) step(from, to);
    draw(); news();
    toTop(el('view-' + v)); const h = $('#ksH', el('view-' + v)); if (h) h.focus({ preventScroll: true });
  };

  /* ================= 4. an application, opened ================= */
  const CASE = () => el('appDetailModal'), openId = () => { const p = CASE(); return p && p.classList.contains('open') ? p.dataset.app : ''; };
  let want = '', back = '', seen = '', wayOpen = false;
  const openApp = (id, desk, act, sec, i) => {
    if (openId() === id && (!desk || desk === (window.v3Desk() || {}).id)) { if (act) toForm(id, sec, i); return; }      /* it is open already: what has been typed stays */
    want = desk || ''; try { window.openAppDetail(id); } finally { want = ''; }
    if (act) setTimeout(() => toForm(id, sec, i), 0);
  };
  /* the button named the step: after an approval the page opens at the form of that step, as the button under "What you need to do" does */
  const toForm = (id, sec, i) => {
    const a = K.apps().find(x => x.id === id), act = el('appDetailAction'); if (!a || !act || openId() !== id || CASE().dataset.ks !== 'life') return;
    if (!sec && !who()) { const n = tasks(a).filter(x => x.role === 'applicant' && x.sec === 'agreements').findIndex(x => x.back); if (n > 0) { sec = 'agreements'; i = n; } }      /* the lists name a returned agreement first: the page opens at its box */
    const o = who(), d = o && (window.v3Desk() || {}).id, k = sec || (tasks(a).find(x => x.sec && (o ? DESK[o](x.role) === d : x.role === 'applicant')) || (o ? '' : openings(a, '').find(x => x.must)) || {}).sec, s = k && partIn(act, k); if (!s) return;
    s.open = true;
    const box = formOf(s, i) || (i == null ? $('.r36-act', s) : null), f = (box && $$('input:not([type="hidden"]), select, textarea, button', box).find(x => x.getClientRects().length)) || $('summary', s);
    ksSelLife = k; ksSelLifeApp = id; const lr = $('.r36-life', act); if (lr) syncLifeSplit(lr);
    /* a long record stands above the form: the page then starts at the entry itself, so what is to be checked is seen first */
    const far = box && f.getBoundingClientRect().bottom - s.getBoundingClientRect().top > window.innerHeight - 60;
    (far ? box.closest('.r36-claim, .r36-list > li') || box : s).scrollIntoView({ block: 'start' }); f.focus({ preventScroll: true });
  };
  /* before an application opens: the desk that has work on it, and the page it goes back to */
  const HOME = { pma: 'verify', department: 'letters' };        /* the desk where an inspection is recorded, a letter uploaded and money recovered, at any time after an approval */
  const before = id => {
    const s = sess(), now = openId(); if (!s || (now === id && !want)) return;
    const o = who(), v = s.role ? 'dashboard' : 'myapps', y = window.scrollY, stays = !now && ($('.view.active') || {}).id === 'view-' + v;
    if (!o) {
      const list = typeof loadApps === 'function' ? loadApps() : K.apps(), mine = list.find(x => x.id === id);
      if (mine && mine.reopenUnread) { mine.reopenUnread = false; if (typeof saveApps === 'function') saveApps(list); }
    }
    if (o) { const a = K.apps().find(x => x.id === id), d = want || (pending(o).find(x => x.a && x.a.id === id) || {}).desk || (a && a.stage === 'sanctioned' ? HOME[o] : ''); if (d) toDesk(d); }
    if (!sess()) return;
    if (($('.view.active') || {}).id !== 'view-' + v) window.navigateTo(v);
    if (stays && window.scrollY !== y) window.scrollTo({ top: y, behavior: 'instant' });      /* the change of the desk went to the top of the list */
    back = id;
  };
  const dateTime = d => {
    const t = new Date(d); if (isNaN(t)) return fmtDay(d);
    if (hi()) return `${fmtDay(t)}, ${t.getHours() < 12 ? 'पूर्वाह्न' : 'अपराह्न'} ${t.getHours() % 12 || 12}:${String(t.getMinutes()).padStart(2, '0')}`;      /* written here, so that no other table writes am and pm in its own way */
    return t.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  };
  const caseTop = a => {
    const o = who(), from = o ? [['home', T('Dashboard', 'डैशबोर्ड')]].concat(page === 'home' || OLD[page] ? [] : [[page, pageWord(page)]]) : [['all', myName('all')]].concat(my.page === 'all' || my.page === 'inc' ? [] : [[my.page, myName(my.page)]]);
    return `<nav class="ks-crumb" aria-label="${T('Breadcrumb', 'पृष्ठ पथ')}"><button type="button" class="ks-link ks-back" data-ksback="1"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M6.5 2 3.5 5l3 3"/></svg>${T('Back', 'वापस')}</button><a href="#/" data-v3go="home">${T('Home', 'मुख्य पृष्ठ')}</a>${from.map(p => `<i aria-hidden="true">/</i><button type="button" class="ks-link" data-ksgo="${p[0]}">${p[1]}</button>`).join('')}</nav>
      <div class="ks-title"><h1 class="ks-h1" id="ksCaseH" tabindex="-1">${esc(refOf(a.id))}</h1>${tag(a)}${o ? '' : `<button type="button" class="ks-link ks-copy" data-kscopy="${esc(refOf(a.id))}">${T('Copy number', 'संख्या कॉपी करें')}</button>`}<button type="button" class="ks-link ks-guide" data-ksguide="${esc(a.code)}">${T('View Guidelines', 'दिशानिर्देश देखें')}</button></div>
      <p class="ks-what"><b>${nameOf(a.code)}</b>, ${typed(a.entityName)}</p>${o ? `<div class="ks-way${wayOpen ? ' is-open' : ''}">${stageList(a, 'ks-line')}<button type="button" class="ks-more ks-waybtn" id="ksWay" aria-expanded="${wayOpen}">${T('Stages', 'चरण')}${ARROW}</button></div>` : `<div class="ks-way3">${threeList(a)}</div>`}${o ? `<button type="button" class="ks-btn ks-tobox" data-kstobox="1">${T('What you need to do', 'आपको क्या करना है')}</button>` : ''}`;
  };
  /* the history: the date and the office on a small line, then what was done, then the remarks. An applicant reads only the
     entries that are meant for the applicant (window.cipsPublicEntry): no step and no comment between the offices, and no name */
  const told = h => { const s = h.orig || h.action || ''; return /^AMC approved/.test(s) ? TAG.yes() : /^(AMC rejected|Rejected at preliminary scrutiny)/.test(s) ? TAG.no() : did({ action: s }); };
  const histTone = h => {
    const s = String(h.orig || h.action || '');
    if (/reject/i.test(s)) return 'rej';
    if (/return|deficienc/i.test(s)) return 'ret';
    if (/approved|sanctioned/i.test(s) && !/recommend/i.test(s)) return 'app';
    if (/recommend/i.test(s)) return 'rec';
    if (h.role === 'applicant' || /submitted/i.test(s)) return 'sub';
    return 'scr';
  };
  const history = a => {
    const box = el('appDetailTimeline'), o = who(); if (!box || (box.firstElementChild && box.firstElementChild.classList.contains('ks-h'))) return;
    const list = o ? (a.history || []).slice() : (a.history || []).map(h => (window.cipsPublicEntry ? window.cipsPublicEntry(h, a) : h.role === 'applicant' ? h : null)).filter(Boolean);
    box.innerHTML = list.reverse().map(h => {
      const tone = histTone(h);
      const org = o || h.role === 'applicant' ? officeOf(h) : T('Department of Sports', 'खेल विभाग');
      const shortOrg = h.role === 'applicant' ? T('Applicant', 'आवेदक') : T('DoS', 'खेल विभाग');
      const actor = !o || h.role === 'applicant' ? '' : `<span class="ks-h__b">${typed(h.actor)}</span>`;
      const meta = [actor, `<span class="ks-h__dt">${esc(dateTime(h.at))}</span>`].filter(Boolean).join('');
      return `<div class="ks-h ks-h--${tone}">`
        + `<span class="ks-h__rail" aria-hidden="true"><i class="ks-h__dot"></i></span>`
        + `<div class="ks-h__card">`
        + `<div class="ks-h__top"><p class="ks-h__t">${esc(o ? did(h) : told(h))}</p><span class="ks-h__org ks-h__org--${tone}" title="${esc(org)}">${esc(shortOrg)}</span></div>`
        + (h.remarks ? `<p class="ks-h__r">${remark(h.remarks)}</p>` : '')
        + `<p class="ks-h__meta">${meta}</p>`
        + `</div></div>`;
    }).join('');
  };
  const title = (pane, text, n) => { let h = $(':scope > .ks-ph', pane); if (!h) { h = document.createElement('h2'); h.className = 'ks-ph'; pane.prepend(h); } else if (h !== pane.firstElementChild) pane.prepend(h); const t = `${text}${n ? ` <span>(${n})</span>` : ''}`; if (h.__t !== t) { h.__t = t; h.innerHTML = t; } };
  /* ================= after an approval: every part is a panel of its own (the owner, 24 December 2026) =================
     What to do stands on top. The steps follow in their order, with a number; what may come up at any time stands below them.
     Each heading says what the part is for and with whom it is. The forms inside are those of the older screens */
  const STEPS = ['letters', 'agreements', 'cps', 'claims', 'closure'], ANYTIME = ['reports', 'requests', 'monitoring', 'recovery'];
  const ALWAYS = ['claim', 'report', 'insp', 'request', 'recovery', 'rebase'].map(k => `[data-act-for="${k}"]`).join();      /* forms that belong to no pending step */
  const NEWEST = /^(claims|reports|requests|recovery)$/;          /* these lists show the newest entry first, the steps are counted from the oldest */
  const partIn = (act, k) => $(`details[data-sec="${k}"]`, act);
  /* the form of a pending step: the i-th of its part, or the one that is always there ("new") */
  const formOf = (s, i) => { const l = $$('.r36-act', s), due = l.filter(x => !x.matches(ALWAYS)), n = +i || 0; return (i === 'new' ? l.find(x => x.matches(ALWAYS)) : due[NEWEST.test(s.dataset.sec) ? due.length - 1 - n : n] || due[0]) || null; };
  /* what the applicant may ask for, or has to send, without anybody having begun it */
  const openings = (a, o) => {
    const V = window.v3Life || {}, L = a.life, out = []; if (!V.claimWaits || (phase(a) || {}).key !== 'impl') return out;
    const gone = (L.requests || []).some(q => q.status === 'approved' && /^Withdrawal of approval/i.test(q.kind || '')), rep = V.reportsDue(a), nx = V.nextClaim(a);
    if (rep.length) out.push({ sec: 'reports', must: true, n: T('Progress report', 'प्रगति रिपोर्ट'), sub: `${shortRep(inHi(rep[0].name))}, ${per(rep[0].period)}${rep.length > 1 ? T(` and ${rep.length - 1} more`, ` और ${rep.length - 1} अन्य`) : ''}`, btn: T('Submit report', 'रिपोर्ट जमा करें') });
    if (nx && !gone && !L.closure && !V.claimWaits(a)) out.push(nx.annual
      ? { sec: 'claims', n: T('Annual claim', 'वार्षिक दावा'), sub: o ? T('No claim is under process', 'कोई दावा प्रक्रिया में नहीं है') : T('One claim can be filed for each financial year', 'हर वित्त वर्ष के लिए एक दावा दाखिल किया जा सकता है'), btn: T('File claim', 'दावा दाखिल करें') }
      : /^Reimbursement/.test(nx.label) ? { sec: 'claims', first: true, n: claim(nx.label), sub: o ? T('Not filed yet', 'अभी दाखिल नहीं हुआ') : T('Can be filed now', 'अब दाखिल किया जा सकता है'), btn: T('File claim', 'दावा दाखिल करें') }
      : { sec: 'claims', first: !nx.n, n: claim(nx.label), sub: o ? T('Not requested yet', 'अभी अनुरोध नहीं किया गया') : nx.n ? T('Can be requested when its condition is met', 'इसकी शर्त पूरी होने पर अनुरोध किया जा सकता है') : T('Can be requested now', 'अब अनुरोध किया जा सकता है'), btn: T('Request instalment', 'किस्त का अनुरोध करें') });
    if (V.c25Pending(a) && (L.letters || []).length && !(L.requests || []).some(q => q.status === 'review' && V.isC25(q.kind))) out.push({ sec: 'requests', n: T('Financial assistance', 'वित्तीय सहायता'), sub: o ? T('Not asked for yet', 'अभी नहीं मांगी गई') : T('Can be asked for, for the common facilities of the zone', 'क्षेत्र की सामान्य सुविधाओं के लिए मांगी जा सकती है'), btn: T('Make a request', 'अनुरोध करें') });
    return out;
  };
  /* an approved claim whose money waits for the agreements or the conditions: nobody can record it yet */
  const held = a => { const V = window.v3Life || {}; return !!V.claimWaits && (phase(a) || {}).key === 'impl' && !(V.agrDone(a) && V.cpsDone(a)); };
  const stuck = a => (held(a) ? (a.life.claims || []).filter(c => c.status === 'approved') : []).map(c => { const s = stepOf({ role: 'department', sec: 'claims', text: `Record PFMS release: ${c.label}` }), w = after1(a, 'claims'); return Object.assign(s, { sub: `${s.sub}${T(`, after ${w}`, `, ${w} के बाद`)}`, sec: 'claims', i: 0, at: 'hold', desk: '', mine: false }); });
  /* a letter recorded before the portal kept the signed file */
  const noFile = (a, o) => (['closed', 'lapsed'].includes((phase(a) || {}).key) ? [] : a.life.letters.filter(x => x && !(x.file || {}).k)).map(x => ({ sec: 'letters', i: 0, at: 'dos', desk: o === 'department' ? HOME[o] : '', mine: o === 'department', n: inHi(bare(x.kind)), sub: T('Signed file to be uploaded', 'हस्ताक्षरित फ़ाइल अपलोड होनी है'), btn: T('Upload file', 'फ़ाइल अपलोड करें') }));
  /* every step now open: its part, its form, with whom it is, and whether it is for the person signed in */
  const openSteps = (a, o) => {
    const n = {}, at = r => (r === 'applicant' ? 'app' : r === 'amc' ? 'amc' : r === 'department' ? 'dos' : 'pma'), rank = x => STEPS.concat(ANYTIME).indexOf(x.sec);
    return tasks(a).filter(t => t.sec).map(t => { const k = t.sec + t.role, i = n[k] || 0; n[k] = i + 1; return Object.assign(stepOf(t), { sec: t.sec, i, at: at(t.role), desk: o ? DESK[o](t.role) : '', mine: o ? !!DESK[o](t.role) : t.role === 'applicant' }); })
      .concat(noFile(a, o), stuck(a), openings(a, o).map(x => Object.assign(x, { i: 'new', at: 'app', desk: '', mine: !o, opt: !x.must }))).sort((x, y) => rank(x) - rank(y));
  };
  const withWhom = (o, at) => (o && at === 'app' ? T('With the applicant', 'आवेदक के पास') : T(...WITH[o ? at : 'dos']));         /* an applicant is told of the Department only */
  const WAITS = () => T('Waiting', 'प्रतीक्षा में');
  const goTo = (x, solid) => `<button type="button" class="ks-btn${solid ? ' ks-btn--solid' : ''}" data-kstask="${x.sec}|${x.i}|${x.desk}">${esc(x.btn)}<span class="v3-sr">: ${esc(x.sub || x.n)}</span></button>`;
  const doBox = (a, o, list) => {
    const p = phase(a) || {}, L = a.life, must = list.filter(x => x.mine && !x.opt), may = list.filter(x => x.mine && x.opt), rest = list.filter(x => !x.mine), top = must.length ? must : may;      /* nothing has to be done: what can be done comes first */
    const row = (x, end) => `<li><span class="ks-do__w"><b>${esc(x.n)}</b>${x.sub ? `<span>${esc(x.sub)}</span>` : ''}</span>${end}</li>`, h = t => `<h3>${t}</h3>`;
    const on = p.key === 'closed' ? fmtDay((L.closure || {}).closedAt || lastAt(a)) : p.key === 'lapsed' ? fmtDay(L.lapsed.at) : '';
    const none = p.key === 'closed' ? T(`Nothing. The project was completed on ${on}.`, `कुछ नहीं। परियोजना ${on} को पूरी हुई।`) : p.key === 'lapsed' ? T(`Nothing. The approval lapsed on ${on}.`, `कुछ नहीं। अनुमोदन ${on} को व्यपगत हो गया।`) : T('Nothing at present.', 'इस समय कुछ नहीं।');
    return `<h2>${T('What you need to do', 'आपको क्या करना है')}</h2>${top.length ? `<ul>${top.map((x, i) => row(x, goTo(x, !i && (!x.opt || x.first)))).join('')}</ul>` : `<p>${none}</p>`}${must.length && may.length ? h(T('When you are ready', 'जब आप तैयार हों')) + `<ul>${may.map(x => row(x, goTo(x))).join('')}</ul>` : ''}${rest.length ? h(T('With others now', 'अभी दूसरों के पास')) + `<ul>${rest.map(x => row(x, x.at === 'hold' ? `<span class="ks-tag ks-tag--end">${WAITS()}</span>` : `<span class="ks-tag ks-tag--wait">${withWhom(o, x.at)}</span>`)).join('')}</ul>` : ''}`;
  };
  /* what a part is for */
  const DOCS_LAST = ['1.2', '2.3'];                               /* the applicant submits completion documents; elsewhere the Department of Sports closes the project itself */
  const about = (a, o, k) => {
    const V = window.v3Life, spec = V.claimsSpec(a) || {}, ls = V.letters(a), order = ls.some(l => /Order/.test(l.kind)), first = a.code !== '1.3', acc = !o && (phase(a) || {}).key === 'accept';
    switch (k) {
      case 'letters': return acc ? T('Signed by the Department of Sports. Read it, then accept its terms here.', 'खेल विभाग द्वारा हस्ताक्षरित। इसे पढ़ें, फिर इसकी शर्तें यहां स्वीकार करें।')
        : a.code === '1.1' ? (order ? T('The Approval Letter designates the zone. The Sanction Order sets the amount and the conditions.', 'अनुमोदन पत्र से क्षेत्र नामित होता है। स्वीकृति आदेश में राशि और शर्तें होती हैं।') : T('Signed by the Department of Sports. It designates the zone.', 'खेल विभाग द्वारा हस्ताक्षरित। इससे क्षेत्र नामित होता है।'))
        : order ? T('Signed by the Department of Sports. It sets the amount and the conditions.', 'खेल विभाग द्वारा हस्ताक्षरित। इसमें राशि और शर्तें होती हैं।') : T('Signed by the Department of Sports. It sets out the approved project and its terms.', 'खेल विभाग द्वारा हस्ताक्षरित। इसमें अनुमोदित परियोजना और उसकी शर्तें होती हैं।');
      case 'agreements': return o ? T('The applicant signs and uploads. The Department of Sports then records it.', 'आवेदक हस्ताक्षर करके अपलोड करता है। फिर खेल विभाग इसे दर्ज करता है।') : T('Sign and upload. The Department of Sports then records it.', 'हस्ताक्षर करके अपलोड करें। फिर खेल विभाग इसे दर्ज करता है।');
      case 'cps': return (a.code === '1.2' ? T('Needed before the first release. ', 'पहली राशि जारी होने से पहले आवश्यक। ') : first ? T('Needed before the first instalment. ', 'पहली किस्त से पहले आवश्यक। ') : T('Needed before a claim is processed. ', 'दावे पर कार्रवाई से पहले आवश्यक। '))
        + (o ? T('The applicant uploads the evidence and the Department of Sports verifies it.', 'आवेदक साक्ष्य अपलोड करता है और खेल विभाग उसे सत्यापित करता है।') : T('Upload the evidence, then the Department of Sports verifies it.', 'साक्ष्य अपलोड करें, फिर खेल विभाग उसे सत्यापित करता है।'));
      case 'claims': return spec.kind === 'reimbursement' ? T('The amount is paid once. The claim came with the application.', 'राशि एक बार दी जाती है। दावा आवेदन के साथ आया था।')
        : spec.kind === 'annual' ? (o ? T('The applicant files one claim for each financial year. It is checked, then the money is released.', 'आवेदक हर वित्त वर्ष के लिए एक दावा दाखिल करता है। जांच के बाद राशि जारी होती है।') : T('File one claim for each financial year. It is checked, then the money is released.', 'हर वित्त वर्ष के लिए एक दावा दाखिल करें। जांच के बाद राशि जारी होती है।'))
        : o ? T('The applicant requests each instalment. It is checked, then the money is released.', 'आवेदक हर किस्त का अनुरोध करता है। जांच के बाद राशि जारी होती है।') : T('Request each instalment here. It is checked, then the money is released.', 'हर किस्त का अनुरोध यहां करें। जांच के बाद राशि जारी होती है।');
      case 'closure': return spec.kind === 'reimbursement' ? T('The claim closes by itself when the money is released.', 'राशि जारी होने पर दावा अपने आप बंद हो जाता है।')
        : !DOCS_LAST.includes(a.code) ? T('The Department of Sports verifies completion and closes the project.', 'खेल विभाग पूर्णता सत्यापित करके परियोजना बंद करता है।')
        : o ? T('The applicant submits the completion documents and the Department of Sports closes the project.', 'आवेदक समापन दस्तावेज़ जमा करता है और खेल विभाग परियोजना बंद करता है।') : T('Submit the completion documents, then the Department of Sports closes the project.', 'समापन दस्तावेज़ जमा करें, फिर खेल विभाग परियोजना बंद करता है।');
      case 'reports': return o ? T('What the applicant reports about the progress of the project.', 'परियोजना की प्रगति पर आवेदक की रिपोर्ट।') : T('Report the progress of the project here.', 'परियोजना की प्रगति की रिपोर्ट यहां जमा करें।');
      case 'requests': return V.c25Pending(a) ? (o ? T('The applicant asks here for financial assistance, or for a change in the approved zone.', 'आवेदक यहां वित्तीय सहायता या अनुमोदित क्षेत्र में बदलाव मांगता है।') : T('Ask here for financial assistance, or before changing anything in the approved zone.', 'वित्तीय सहायता, या अनुमोदित क्षेत्र में किसी बदलाव से पहले अनुमोदन यहां मांगें।'))
        : o ? T('The applicant asks here before changing anything in the approved project.', 'अनुमोदित परियोजना में किसी बदलाव से पहले आवेदक यहां अनुमोदन मांगता है।') : T('Ask here before changing anything in the approved project.', 'अनुमोदित परियोजना में किसी बदलाव से पहले यहां अनुमोदन मांगें।');
      case 'monitoring': return o ? T('Visits to the project and what was found. One can be recorded at any time.', 'परियोजना के दौरे और उनके निष्कर्ष। इन्हें कभी भी दर्ज किया जा सकता है।') : T('Visits of the officials to the project and what they found.', 'परियोजना पर अधिकारियों के दौरे और उनके निष्कर्ष।');
      default: return T('Money to be returned, the reason and the last date.', 'वापस की जाने वाली राशि, कारण और अंतिम तिथि।');
    }
  };
  /* what has to come first, for a step that is not open yet */
  const after1 = (a, k) => {
    const V = window.v3Life, p = phase(a) || {}, l = p.key === 'issue' || p.key === 'accept' ? bare((V.letters(a)[p.letter || 0] || {}).kind || 'Sanction Order') : '';
    if (l && k !== 'closure') return p.key === 'accept' ? T(`the ${l} is accepted`, `${inHi(l)} स्वीकार होने`) : T(`the ${l} is uploaded`, `${inHi(l)} अपलोड होने`);
    if (k === 'claims' && V.baseWaits(a)) return T('the Base Year sales are recorded', 'आधार वर्ष की बिक्री दर्ज होने');
    if (k === 'claims' || k === 'letters') return [!V.agrDone(a) && T('the agreements are executed', 'समझौते निष्पादित होने'), !V.cpsDone(a) && T('the conditions precedent are verified', 'पूर्ववर्ती शर्तें सत्यापित होने')].filter(Boolean).join(T(' and ', ' और '));
    return a.code === '1.1' ? (V.closable(a) ? T('all pending requests, refunds and report reviews are finished', 'सभी लंबित अनुरोध, वापसी और रिपोर्ट समीक्षा पूरी होने') : T('the whole sanctioned amount is released', 'पूरी स्वीकृत राशि जारी होने')) : (V.claimsSpec(a) || {}).kind === 'annual' ? T('the last claim is released', 'अंतिम दावे की राशि जारी होने') : T('the final instalment is released', 'अंतिम किस्त जारी होने');
  };
  /* how a part stands: the colour and the words of its tag, a count, whether the step is done, and what it waits for */
  const partState = (a, o, k, list) => {
    const V = window.v3Life, L = a.life, p = phase(a) || {}, l = list.filter(x => x.sec === k), num = f => (f || []).length;
    const count = { letters: () => { const n = V.letters(a).length, x = V.letters(a).filter((y, i) => L.letters[i]).length; return n > 1 ? T(`${x} of ${n} uploaded`, `${n} में से ${x} अपलोड`) : ''; },
      agreements: () => { const g = V.agreements(a), x = g.filter((y, i) => (L.agreements[i] || {}).executed).length; return T(`${x} of ${g.length} executed`, `${g.length} में से ${x} निष्पादित`); },
      cps: () => { const g = V.cps(a), x = g.filter((y, i) => (L.cps[i] || {}).verified).length; return T(`${x} of ${g.length} verified`, `${g.length} में से ${x} सत्यापित`); } }[k];
    const s = { n: count ? count() : '' }, set = (tag, w, more) => Object.assign(s, { tag, w }, more), DONE = () => set('yes', T('Done', 'पूरा'), { done: true }), later = () => set('end', T('Not due yet', 'अभी देय नहीं'), { later: true });
    if (l.some(x => x.mine && !x.opt)) return set('back', T('Action needed', 'कार्रवाई अपेक्षित'), { now: true });
    const other = l.find(x => !x.mine); if (other && other.at === 'hold') return set('end', WAITS(), { now: true }); if (other) return set('wait', withWhom(o, other.at), { now: true });
    if (l.length) return set('wait', k === 'claims' ? ((V.claimsSpec(a) || {}).kind === 'instalment' ? T('Can be requested', 'अनुरोध किया जा सकता है') : T('Can be filed', 'दाखिल किया जा सकता है')) : T('Can be asked for', 'मांगा जा सकता है'), { now: true });
    if (p.key === 'lapsed' && STEPS.includes(k)) return k === 'letters' ? set('no', T('Lapsed', 'व्यपगत')) : set('end', T('Not due', 'देय नहीं'));
    switch (k) {
      case 'letters': return V.letters(a).every((x, i) => L.letters[i]) ? DONE() : later();
      case 'agreements': return V.agrDone(a) ? DONE() : later();
      case 'cps': return V.cpsDone(a) ? DONE() : later();
      case 'claims': return p.key === 'closed' || (p.key === 'impl' && (!V.nextClaim(a) || L.closure) && V.released(a) > 0) ? DONE() : later();
      case 'closure': return p.key === 'closed' ? DONE() : later();
      case 'reports': return num(L.reports) ? set('end', T(`${num(L.reports)} submitted`, `${num(L.reports)} जमा`)) : set('end', T('None due', 'कोई देय नहीं'));
      case 'requests': return num(L.requests) ? set('end', T(`${num(L.requests)} made`, `${num(L.requests)} किए गए`)) : set('end', T('No request', 'कोई अनुरोध नहीं'));
      case 'monitoring': return num(L.inspections) ? set('end', T(`${num(L.inspections)} recorded`, `${num(L.inspections)} दर्ज`)) : set('end', T('None recorded', 'कोई दर्ज नहीं'));
      default: return num(L.recoveries) ? set('yes', T('Received', 'प्राप्त')) : set('end', T('None', 'कोई नहीं'));
    }
  };
  /* one element of this page inside an older one: written again only when its words change */
  const bit = (host, tag, cls, html, put1) => {
    const key = cls.split(' ')[0]; let x = $(`:scope > .${key}`, host); if (html == null) { if (x) x.remove(); return null; }
    if (!x) { x = document.createElement(tag); put1(x); } if (x.className !== cls) x.className = cls; if (x.__t !== html) { x.__t = html; x.innerHTML = html; } return x;
  };
  let ksSelLife = '', ksSelLifeApp = '';
  const syncLifeSplit = root => {
    const split = $('.ks-life-split', root); if (!split) return;
    const secs = $$('.ks-ldetail > details.r36-life__sec[data-sec]', split); if (!secs.length) return;
    if (!ksSelLife || !secs.some(s => s.dataset.sec === ksSelLife)) ksSelLife = secs[0].dataset.sec;
    secs.forEach(s => {
      const on = s.dataset.sec === ksSelLife;
      s.classList.toggle('is-ks-sel', on);
      if (on && !s.open) s.open = true;
    });
    $$('.ks-lmaster__item[data-kspicklife]', split).forEach(b => {
      const on = b.dataset.kspicklife === ksSelLife;
      b.classList.toggle('is-ks-sel', on);
      if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
  };
  const lifePage = (a, o, act) => {
    const root = $('.r36-life', act), V = window.v3Life; if (!root || !a.life || !V || !V.claimWaits) return;
    const list = openSteps(a, o).filter(x => partIn(root, x.sec));
    const at = k => $(`:scope > details[data-sec="${k}"], :scope > .ks-life-split > .ks-ldetail > details[data-sec="${k}"]`, root);
    const one = STEPS.filter(at), two = ANYTIME.filter(at);
    const box = bit(root, 'section', 'ks-do', doBox(a, o, list), x => root.prepend(x));
    /* remove legacy section headings once wrapped in master-detail */
    $$(':scope > h2.ks-lh', root).forEach(x => x.remove());
    let split = $(':scope > .ks-life-split', root);
    if (!split) {
      split = document.createElement('div');
      split.className = 'ks-life-split';
      const master = document.createElement('aside');
      master.className = 'ks-lmaster';
      master.setAttribute('aria-label', T('Post-approval steps', 'अनुमोदन के बाद के चरण'));
      const detail = document.createElement('div');
      detail.className = 'ks-ldetail';
      split.append(master, detail);
      if (box) box.after(split); else root.prepend(split);
    }
    const master = $(':scope > .ks-lmaster', split), detail = $(':scope > .ks-ldetail', split);
    const seq = [...one.map(at), ...two.map(at)].filter(Boolean);
    const curKids = [...detail.children].filter(x => seq.includes(x));
    if (curKids.length !== seq.length || curKids.some((x, i) => x !== seq[i])) seq.forEach(x => detail.append(x));
    const navOne = [], navTwo = [];
    let firstAction = '', firstOpen = '';
    one.concat(two).forEach((k, i) => {
      const s = at(k), sum = $(':scope > summary', s), body = $(':scope > .r36-life__body', s), st = partState(a, o, k, list), step = i < one.length, add = x => sum.append(x);
      s.classList.toggle('ks-odd', i % 2 === 0);
      const ls = V.letters(a), name = $(':scope > span', sum); if (k === 'letters' && ls.length === 1) { const w = inHi(bare(ls[0].kind)); if (name.textContent !== w) name.textContent = w; }
      const wait = st.later ? after1(a, k) : '', opens = wait ? T(`Opens after ${wait}.`, `${wait} के बाद खुलेगा।`) : '';
      const paid = k === 'claims' && V.released(a) > 0 ? $$('.r36-ledger dd', body).slice(0, 2).map(x => x.textContent.trim()) : null;
      if (paid && paid.length === 2) st.n = /\d/.test(paid[0]) ? T(`${paid[1]} of ${paid[0]} released`, `${paid[0]} में से ${paid[1]} जारी`) : T(`${paid[1]} released`, `${paid[1]} जारी`);
      bit(sum, 'span', 'ks-say', esc(about(a, o, k)) + (opens ? ` <span>${esc(opens)}</span>` : ''), add);
      bit(sum, 'span', 'ks-st', `${st.n ? `<span class="ks-cnt">${esc(st.n)}</span>` : ''}<span class="ks-tag ks-tag--${st.tag}">${esc(st.w)}</span>`, add);
      const dot = bit(sum, 'i', `ks-nod${st.done ? ' is-done' : st.now ? ' is-now' : ''}`, step ? (st.done ? DOT.done : String(i + 1)) : null, add); if (dot) dot.setAttribute('aria-hidden', 'true');
      const label = (name ? name.textContent.trim() : k), sub = st.n || st.w;
      if (st.tag === 'back' && !firstAction) firstAction = k;
      if (st.now && !firstOpen) firstOpen = k;
      const itemHtml = `<button type="button" class="ks-lmaster__item${st.done ? ' is-done' : st.tag === 'back' ? ' is-back' : st.now ? ' is-now' : ''}" data-kspicklife="${esc(k)}">`
        + (step ? `<span class="ks-lmaster__n">${st.done ? '&#10003;' : i + 1}</span>` : `<span class="ks-lmaster__n ks-lmaster__n--any">&bull;</span>`)
        + `<span class="ks-lmaster__t"><b>${esc(label)}</b><small>${esc(sub)}</small></span>`
        + `<span class="ks-lmaster__dot ks-lmaster__dot--${st.tag}" aria-hidden="true"></span></button>`;
      (step ? navOne : navTwo).push(itemHtml);
      const head = k === 'claims' && !hi() && $('.r36-claimform > h5', body); if (head && /^Request the [A-Z]/.test(head.textContent)) head.textContent = head.textContent.replace(/^(Request the )(.)/, (x, w, c) => w + c.toLowerCase());
      /* inside: a sentence where a part would open empty or its form is not there yet, and a heading over what is on record */
      const recs = $(':scope > .r36-list', body), any = recs && recs.children.length, forms = $$('.r36-act', body);
      let t = null;
      if (k === 'claims') {
        const busy = (a.life.claims || []).some(c => ['review', 'returned', 'approved'].includes(c.status)), go = !V.agrDone(a) ? 'agreements' : 'cps', w = held(a) && !V.baseWaits(a) && (busy || V.claimWaits(a)) ? after1(a, k) : '';
        if (w) t = `${busy ? T(`The money can be released only after ${w}.`, `राशि ${w} के बाद ही जारी हो सकती है।`) : o ? T(`The applicant can request the first instalment after ${w}.`, `${w} के बाद आवेदक पहली किस्त का अनुरोध कर सकता है।`) : T(`You can request the first instalment after ${w}.`, `${w} के बाद आप पहली किस्त का अनुरोध कर सकते हैं।`)} <button type="button" class="ks-link" data-kstask="${go}|0|">${go === 'cps' ? T('Go to the conditions', 'शर्तों पर जाएं') : T('Go to the agreements', 'समझौतों पर जाएं')}</button>`;
        else if (st.later && opens) t = `${T('No claim can be made yet.', 'अभी दावा नहीं किया जा सकता।')} ${opens}`;
      } else if (!forms.length && !any) {
        const text = $$(':scope > :not(.ks-tell)', body).some(x => x.textContent.trim());
        if (!text) t = k === 'closure' ? (opens ? `${T('Nothing to do here yet.', 'यहां अभी कुछ नहीं करना है।')} ${opens}` : T('Nothing to do here at present.', 'यहां इस समय कुछ नहीं करना है।')) : { reports: () => T('No report has been submitted yet.', 'अभी कोई रिपोर्ट जमा नहीं हुई है।'), requests: () => T('No request has been made yet.', 'अभी कोई अनुरोध नहीं किया गया है।'), monitoring: () => T('No inspection has been recorded yet.', 'अभी कोई निरीक्षण दर्ज नहीं हुआ है।'), recovery: () => T('No recovery has been raised.', 'कोई वसूली दर्ज नहीं हुई है।') }[k]?.() || null;
      }
      bit(body, 'p', 'ks-tell', t, x => { const h = k === 'claims' && [$(':scope > .table-wrap', body), $(':scope > .r36-ledger', body)].find(Boolean); if (h) h.after(x); else body.prepend(x); });
      const over = { reports: () => T('Submitted', 'जमा की गई रिपोर्ट'), requests: () => T('Requests made', 'किए गए अनुरोध'), monitoring: () => T('Recorded', 'दर्ज निरीक्षण'), recovery: () => T('Raised', 'दर्ज वसूली') }[k];
      if (over) bit(body, 'h5', 'ks-past', any && forms.some(x => !recs.contains(x)) ? over() : null, x => recs.before(x));
      if (k === 'reports') { const l = V.reportsDue(a); bit(body, 'div', 'ks-due', l.length ? `<h5>${o ? T('Due from the applicant', 'आवेदक से देय') : T('Due now', 'अभी देय')}</h5><ul>${l.map(x => `<li>${esc(shortRep(inHi(x.name)))}, ${esc(per(x.period))}</li>`).join('')}</ul>` : null, x => body.prepend(x)); }
      if (k === 'reports') bit(body, 'h5', 'ks-ask', $(':scope > .r36-req-list li', body) ? T('Reports asked for', 'मांगी गई रिपोर्ट') : null, x => $(':scope > .r36-req-list', body).before(x));
      if (k === 'reports') {      /* that list explains each report, so its name is enough in the form and in the reports submitted */
        const past = a.life.reports || [], put = (x, w) => { if (x && w && x.textContent !== w) x.textContent = w; };
        [...(recs ? recs.children : [])].forEach((x, j) => { const r = past[past.length - 1 - j]; if (r) put($(':scope > strong', x), `${shortRep(inHi(r.name))}, ${per(r.period)}`); });
        $$('#r36rk option', body).forEach(x => put(x, shortRep(inHi(x.textContent))));
      }
    });
    const mHtml = `<div class="ks-lmaster__h">${T('Steps, in order', 'चरण, क्रम से')}</div>` + navOne.join('')
      + (navTwo.length ? `<div class="ks-lmaster__h ks-lmaster__h--any">${T('During the project', 'परियोजना के दौरान')}</div>` + navTwo.join('') : '');
    if (master.__t !== mHtml) { master.__t = mHtml; master.innerHTML = mHtml; }
    if (ksSelLifeApp !== a.id || !ksSelLife || !one.concat(two).includes(ksSelLife)) {
      ksSelLifeApp = a.id;
      ksSelLife = firstAction || firstOpen || (one.includes('claims') ? 'claims' : one[0] || two[0] || '');
    }
    syncLifeSplit(root);
  };
  window.ksCase = () => {
    const m = CASE(), id = openId(), box = m && $('.modal__box', m); if (!id || !box) return;
    const a = K.apps().find(x => x.id === id); if (!a) return;
    const o = who(), is = c => box.classList.contains('v3-cw--' + c), act = el('appDetailAction');
    const mode = is('life') ? 'life' : is('def') ? 'def' : is('single') ? (o ? 'see' : 'read') : is('eval') ? 'eval' : isOpen(a) && whereOf(a) === 'dec' ? 'dec' : 'work';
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
      const t = r ? `${T(`The application was not approved on ${fmtDay(r.at)}.`, `आवेदन ${fmtDay(r.at)} को अनुमोदित नहीं हुआ।`)}${said ? ` ${T('Reason', 'कारण')}: ${remark(said)}` : ''}`
        : a.reopened && isOpen(a) ? `<strong>${T('Reopened', 'पुनः खोला गया')}</strong>${a.reopenedAt ? ` ${T(`on ${fmtDay(a.reopenedAt)}`, `${fmtDay(a.reopenedAt)} को`)}` : ''}${a.reopenedRemarks ? `. ${T('Remarks', 'टिप्पणी')}: ${remark(a.reopenedRemarks)}` : ''}`
        : T('No action is required from you at this stage.', 'इस चरण पर आपसे कोई कार्रवाई अपेक्षित नहीं है।');
      if (note.__t !== t) { note.__t = t; note.innerHTML = t; }
    } else if (note) note.remove();
    let see = $('.v3-cw-right > .ks-see', box);
    if (mode === 'see') {
      if (!see) { see = document.createElement('div'); see.className = 'ks-see'; $('.v3-cw-right', box).append(see); }
      const on = fmtDay(lastAt(a)), k = placeOf(a), said = a.stage === 'rejected' && lastIs(a).remarks;
      const reopenForm = a.stage === 'rejected' ? `<div class="ks-reopen-case"><label for="ksCaseReopenTxt">${T('Remarks for reopening (required)', 'पुनः खोलने की टिप्पणी (अनिवार्य)')}</label><textarea id="ksCaseReopenTxt" rows="3" placeholder="${T('Write why this application is being reopened (notified to applicant)', 'लिखें कि यह आवेदन पुनः क्यों खोला जा रहा है')}"></textarea><p class="ks-err" id="ksCaseReopenErr" hidden></p><button type="button" class="ks-btn ks-btn--solid" data-kscasereopen="${esc(a.id)}">${T('Reopen application', 'आवेदन पुनः खोलें')}</button></div>` : '';
      const t = `<h2>${T('What you need to do', 'आपको क्या करना है')}</h2><p>${a.stage === 'rejected' ? T(`The application was rejected on ${on}. You may reopen it with remarks.`, `आवेदन ${on} को अस्वीकृत किया गया था। आप टिप्पणी के साथ इसे पुनः खोल सकते हैं।`) : a.deficiency ? T(`It was returned to the applicant on ${on}.`, `इसे ${on} को आवेदक को लौटाया गया।`) : T(`It is currently under ${T(WITH[k][0], WITH[k][1])} since ${on}.`, `यह ${on} से ${T(WITH[k][0], WITH[k][1])} के पास है।`)}</p>${said ? `<p>${T('Reason', 'कारण')}: ${remark(said)}</p>` : ''}${reopenForm}`;
      if (see.__t !== t) { see.__t = t; see.innerHTML = t; }
    } else if (see) see.remove();
    /* a step of the other desk is open: the forms that are always there after an approval are one press away */
    let also = $('.ks-also', act);
    if (mode === 'life' && o && window.v3Desk().id !== HOME[o]) {
      const to = (sec, w) => `<button type="button" class="ks-link" data-ksopen="${esc(id)}" data-ksdesk="${HOME[o]}" data-ksact="1" data-kssec="${sec}">${w}</button>`;
      const t = to('monitoring', T('Record an inspection', 'निरीक्षण दर्ज करें')) + (o === 'department' && ((a.life || {}).claims || []).some(c => c.release) ? to('recovery', T('Raise a recovery', 'वसूली दर्ज करें')) : '');
      if (!also) { also = document.createElement('p'); also.className = 'ks-also'; act.append(also); }
      if (also.__t !== t) { also.__t = t; also.innerHTML = t; }
    } else if (also) also.remove();
    /* the figures of the case stand beside the decision, and with the proposal otherwise */
    const brief = el('appDetailBrief'), fields = el('appDetailFields');
    if (brief && act) { if ((mode === 'eval' || mode === 'dec') && brief.parentElement !== act.parentElement) act.before(brief); else if (!(mode === 'eval' || mode === 'dec') && fields && brief.parentElement !== fields.parentElement) fields.before(brief); }
    /* a response that has come in: what the applicant wrote, and which files are new */
    const r1 = o && isOpen(a) && !a.deficiency && (a.history || []).filter(h => /^Applicant resubmitted/.test(h.action || '')).pop();
    let again = $('.ks-again', act.parentElement);
    if (r1) {
      const near = t => !!t && Math.abs(time(t) - time(r1.at)) < 6e5, n = a.resubmitCount || 1;
      const files = (a.docs || []).filter(x => near(x.resubAt)).map(x => esc(inHi(x.name))).concat(window.v3Files.asSent((a.otherDocs || []).filter(x => near(x.at))));
      const t = `<b>${T(`Response received on ${fmtDay(r1.at)} (${n} of 2)`, `${fmtDay(r1.at)} को उत्तर प्राप्त (2 में से ${n})`)}</b>${files.length ? `<br>${T('New files', 'नई फ़ाइलें')}: ${files.join('; ')}` : ''}${r1.remarks ? `<br>${remark(files.length ? r1.remarks.replace(/ Documents replaced: [^]*$/, '') : r1.remarks)}` : ''}`;
      if (!again) { again = document.createElement('p'); again.className = 'ks-again'; act.before(again); }
      if (again.__t !== t) { again.__t = t; again.innerHTML = t; }
    } else if (again) again.remove();
    /* Insert common reason dropdown removed (ss4) */
    const why = $('.v3-cw-reasonwrap', act); if (why) why.remove();
    if (mode === 'life') lifePage(a, o, act);
    if (pane('rules')) { $$('details.r36-block', pane('rules')).forEach(x => { x.open = true; }); dressRules(pane('rules')); }
    $$('#appDetailFields dd', box).forEach(x => { const s = x.textContent.trim(); if (!x.children.length && /^\d{4}-\d\d-\d\d$/.test(s)) x.textContent = fmtDay(s + 'T12:00'); });
    /* what the PMA has put on record stands with the proposal, at the left; the box at the right is for the decision */
    const rec = $('.v3-recd', act);
    if (fields) { $$('.v3-recd', fields.parentElement).forEach(x => { if (rec || x.dataset.app !== id) x.remove(); }); if (rec) { rec.dataset.app = id; const h = $('h5', rec); if (h) h.textContent = T('Recommendation record', 'अनुशंसा अभिलेख'); fields.before(rec); } }
    if (mode === 'dec') $$('.r36-pre > .r36-score', box).forEach(x => { if (!x.__ksOpen) { x.__ksOpen = 1; x.open = $$('tbody tr', x).length < 4; } });   /* the assessment is read before the decision; a long table of marks opens with the arrow, its total stands in the heading */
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
    const was = [...read()].map(([k, f]) => [k, f.type === 'file' ? { files: f.files, why: window.v3Up ? window.v3Up.why(f) : [] } : /checkbox|radio/.test(f.type) ? { on: f.checked } : { v: f.value }, f.tagName]);
    const parts = $$('#appDetailAction details[data-sec]', m).map(x => [x.dataset.sec, x.open]);
    window.openAppDetail(id); named(id);
    parts.forEach(([k, on]) => { const x = partIn(el('appDetailAction'), k); if (x) x.open = on; });
    const fill = only => { const now = read(); was.forEach(([k, x, tg]) => { const f = now.get(k); if (!f || (only && tg !== only)) return; if (x.files) { if (x.files.length || x.why.length) { try { if (window.v3Up) window.v3Up.set(f, [...x.files], x.why); else f.files = x.files; f.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {} } } else if ('on' in x) { if (f.checked !== x.on) { f.checked = x.on; f.dispatchEvent(new Event('change', { bubbles: true })); } } else if (f.value !== x.v) { f.value = x.v; f.dispatchEvent(new Event(tg === 'SELECT' ? 'change' : 'input', { bubbles: true })); } }); };
    setTimeout(() => { if (openId() !== id) return; fill('SELECT'); fill(); const b = t && $(`.v3-cw-tab[data-cwt="${t}"]`, box); if (b && !b.classList.contains('is-on')) b.click(); window.scrollTo({ top: y, behavior: 'instant' }); }, 210);
  };

  /* an open application takes the place of the page, in the address history too: the browser's Back closes it */
  let shown = '', pushed = false, popped = false, backing = false, how = '', titleWas = '', titleOwn = '';
  const enter = () => { try { window.history.pushState({ ksCase: openId() }, '', location.href); pushed = true; } catch (e) {} };
  const named = id => { const a = K.apps().find(x => x.id === id); if (a) document.title = titleOwn = `${refOf(a.id)} | ${T('Khelo India Sports Goods Manufacturing Scheme', 'खेलो इंडिया खेल सामग्री विनिर्माण स्कीम')} | ${T('Department of Sports', 'खेल विभाग')}`; };
  const turned = () => {
    const now = openId(); if (now === shown) { marks(); return; } const was = shown; shown = now; marks();
    const main = el('main'); if (main) { if (now) main.setAttribute('role', 'none'); else main.removeAttribute('role'); }
    if (now) {
      if (!was) titleWas = document.title;
      named(now);
      if (!pushed) enter(); else if (was) try { window.history.replaceState({ ksCase: now }, '', location.href); } catch (e) {}      /* another application took its place */
      const h = el('ksCaseH'); if (h) h.focus({ preventScroll: true });
    } else {
      if (titleWas && document.title === titleOwn && sess()) document.title = titleWas;      /* another page, or signing out, has written its own */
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
    if (to.ksPage && s && to.ksWho === (who() || 'applicant') && (to.ksPage !== here().ksPage || !$('.view.active.ks-on'))) show(to.ksPage, true);
  });

  /* ================= 5. the bell shows the same list as the page ================= */
  const ring = () => { const s = sess(), o = who(); if (o) bell(o, pending(o)); else if (s && !s.role) bell('', []); };
  const bell = (o, list) => {
    const b = el('bellBadge'), p = el('bellPanel'), btn = el('bellBtn'); if (!b || !p || !btn) return;
    const line = (attr, word, sm) => `<button type="button" class="bell__item" ${attr}><b>${word}</b><small>${sm}</small></button>`;
    const items = o ? list.map(x => (x.reg ? line('data-ksgo="regs"', T('Registration to verify', 'सत्यापन हेतु पंजीकरण'), `${esc(x.reg.id)}, ${typed(x.reg.entity)}`) : line(`data-ksopen="${esc(x.a.id)}" data-ksdesk="${x.desk}" data-ksact="1"`, esc(`${x.n}${x.sub ? ': ' + x.sub : ''}`), `${esc(refOf(x.a.id))}, ${typed(x.a.entityName)}`)))
      : own().map(a => ({ a, w: myWork(a) })).filter(x => x.w.need).sort((x, y) => !!y.a.deficiency - !!x.a.deficiency).map(x => line(`data-ksopen="${esc(x.a.id)}" data-ksact="1"`, esc(x.a.deficiency ? T('Returned for correction', 'सुधार के लिए लौटाया गया') : x.w.text), `${esc(refOf(x.a.id))}, ${nameOf(x.a.code)}`))
        .concat(own().filter(a => a.reopened && isOpen(a) && a.reopenUnread).map(a => line(`data-ksopen="${esc(a.id)}"`, T('Application reopened', 'आवेदन पुनः खोला गया'), `${esc(refOf(a.id))}${a.reopenedRemarks ? ': ' + typed(a.reopenedRemarks) : ''}`)));
    const sent = o ? [] : own().filter(a => isOpen(a) && !a.deficiency && a.resubmitCount && /resubmitted/i.test(lastIs(a).action || '')).map(a => line(`data-ksopen="${esc(a.id)}"`, T('Response sent', 'उत्तर भेजा गया'), `${esc(refOf(a.id))}, ${T('under process', 'प्रक्रिया में')}`));
    const reopenedRead = o ? [] : own().filter(a => a.reopened && isOpen(a) && !a.reopenUnread && daysFrom(a.reopenedAt || lastAt(a)) <= 30).map(a => line(`data-ksopen="${esc(a.id)}"`, T('Application reopened', 'आवेदन पुनः खोला गया'), `${esc(refOf(a.id))}${a.reopenedRemarks ? ': ' + typed(a.reopenedRemarks) : ''}`));
    const came = o ? [] : own().map(a => ({ a, l: myWork(a).need ? null : newLetter(a) })).filter(x => x.l).map(({ a, l }) => line(`data-ksopen="${esc(a.id)}"`, esc(T(`${l.n} uploaded`, inWords(l.n, 'अपलोड किया गया', 'अपलोड की गई'))), `${esc(refOf(a.id))}, ${nameOf(a.code)}`));
    /* the decision, as long as nothing has followed it, for a month */
    const told1 = o ? [] : own().filter(a => !isOpen(a) && /^(AMC approved|AMC rejected|Rejected at preliminary scrutiny|Rejected at scrutiny)/.test(lastIs(a).action || '') && daysFrom(lastAt(a)) <= 30 && !myWork(a).need).map(a => line(`data-ksopen="${esc(a.id)}"`, a.stage === 'rejected' ? TAG.no() : TAG.yes(), `${esc(refOf(a.id))}, ${nameOf(a.code)}`));
    const news1 = reopenedRead.concat(told1, came, sent);
    b.hidden = !items.length; b.textContent = items.length;
    btn.setAttribute('aria-label', T(`Notifications: ${items.length} pending`, `सूचनाएं: ${items.length} लंबित`));
    p.__ks = null;
    put(p, `<div class="bell__head">${o ? T('Pending with this office', 'इस कार्यालय में लंबित') : T('Action required from you', 'आपसे अपेक्षित कार्रवाई')} (${items.length})</div>${items.join('') || `<div class="bell__empty">${T('Nothing is pending.', 'कुछ लंबित नहीं है।')}</div>`}${news1.length ? `<div class="bell__head">${T('For your information', 'आपकी जानकारी के लिए')} (${news1.length})</div>${news1.join('')}` : ''}`);
  };

  /* ================= the list of applications as a file, in the words of the list on the screen ================= */
  const csv = () => {
    const l = allList(), n = l.length, ymd = d => (time(d) ? new Date(time(d) + 5.5 * 36e5).toISOString().slice(0, 10) : '');       /* the day in India */
    const cell = v => { const s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); return `"${(/^[=+@-]./.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; };     /* a name that begins like a formula stays a name in Excel */
    const head = [T('Reference number', 'संदर्भ संख्या'), T('Sub-component', 'उप-घटक'), T('Entity', 'संस्था'), T('Applicant', 'आवेदक'), T('Submitted', 'जमा किया गया'), T('Scrutiny', 'जांच'), T('Recommendations', 'अनुशंसाएं'), T('Decision', 'निर्णय'), T('Stage', 'चरण'), T('Status', 'स्थिति'), T('Days since last action', 'अंतिम कार्रवाई से दिन'), T('Resubmissions used', 'प्रयुक्त पुनः-प्रस्तुतियां'), T('Recommended / sanctioned assistance', 'अनुशंसित / स्वीकृत सहायता')];
    const rows = l.map(a => { const r = restStep(a), k = placeOf(a), f = stageFlowOf(a); return [refOf(a.id), K.title(a.code), a.entityName, a.applicantName, ymd(a.submittedAt), stageWord(f.scr.s, f.scr.lbl), stageWord(f.rec.s, f.rec.lbl), stageWord(f.dec.s, f.dec.lbl), r.n, T(WITH[k][0], WITH[k][1]), daysFrom(lastAt(a)), a.resubmitCount || 0, a.assist != null ? amountOf(a) : '']; });
    const url = URL.createObjectURL(new Blob(['\ufeff' + [head].concat(rows).map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a');
    a.href = url; a.download = `khelo-india-applications-${ymd(Date.now())}.csv`; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 500);
    K.say(T(`Exported ${n} application${n === 1 ? '' : 's'} as a CSV file.`, `${n} आवेदन सीएसवी फ़ाइल में निर्यात किए गए।`));
  };

  /* ================= the agenda of the meeting: what waits for the decision of the AMC, the oldest first ================= */
  const agenda = () => {
    const m = el('agendaModal'), box = el('agendaBody'); if (!m || !box) return;
    const l = K.apps().filter(a => a.stage === 'amc_review' && !a.deficiency).sort((x, y) => time(x.submittedAt) - time(y.submittedAt)), n = l.length;
    const last = (a, f) => (a.history || []).filter(f).pop();
    const advice = a => {
      const r = last(a, h => /^sec_/.test(h.role || '') && /recommended/i.test(h.action || '')), s = r ? null : last(a, h => /placed before|forwarded/i.test(h.action || ''));
      const w = r ? (/: approval with conditions$/.test(r.action) ? T('Approval with conditions', 'शर्तों सहित अनुमोदन') : /: rejection$/.test(r.action) ? T('Rejection', 'अस्वीकृति') : /: deferment/.test(r.action) ? T('Wait for more information', 'और जानकारी की प्रतीक्षा') : T('Approval', 'अनुमोदन')) : T('Scrutiny completed', 'जांच पूरी');
      const at = (r || s || {}).at; return `${w}${at ? `<span class="ks-sm">${day(at)}</span>` : ''}`;
    };
    box.innerHTML = `<h2 class="ks-h1" id="agendaTitle">${T('Agenda of the meeting', 'बैठक की कार्यसूची')}</h2>
      <p class="ks-ag">${T('Department of Sports: Decision', 'खेल विभाग: निर्णय')}${T('.', '।')} ${T(`As on ${fmtDay(Date.now())}, ${n} ${n === 1 ? 'application' : 'applications'}.`, `${fmtDay(Date.now())} की स्थिति, ${n} आवेदन।`)}</p>
      ${n ? `<div class="ks-box"><table class="ks-t ks-t--ag"><caption class="v3-sr">${T('Applications waiting for a decision, oldest first', 'निर्णय की प्रतीक्षा में आवेदन, सबसे पुराना पहले')}</caption><thead><tr>${[T('No.', 'क्र.सं.'), H.who(), H.sub(), T('Recommendation', 'अनुशंसा')].map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${l.map((a, i) => `<tr><td>${i + 1}</td>${whoCell(a)}${subCell(a, amountOf(a))}<td data-l="${T('Recommendation', 'अनुशंसा')}">${advice(a)}</td></tr>`).join('')}</tbody></table></div>` : none(T('No application is waiting for a decision.', 'कोई आवेदन निर्णय की प्रतीक्षा में नहीं है।'))}
      <div class="agenda__actions">${n ? `<button type="button" class="ks-btn ks-btn--solid" data-ksdo="agendaprint">${T('Print agenda', 'कार्यसूची प्रिंट करें')}</button>` : ''}<button type="button" class="ks-btn" data-ksdo="agendaclose">${T('Close', 'बंद करें')}</button></div>`;
    m.classList.add('open');
  };

  /* an applicant sees one row of three steps and nothing else, in Track, in My Applications and on the page of an application
     (the owner, 28 December 2026): submitted, under process with the date of the last action, approved or rejected. Approved
     stands there with the day its letter was uploaded: until then the server sends the application as under process
     (applicant-view.ts). */
    const three = (a, track) => {
    const h = (a.history || []).filter(x => x.at), shut = a.stage === 'rejected', yes = a.stage === 'sanctioned', first = ((a.life || {}).letters || [])[0] || {}, dec = yes ? (first.file || {}).at || first.at || (stagesOf(a).find(s => s.k === 'dec') || {}).at || '' : shut ? lastAt(a) : '';
    const work = h.slice(1).filter(x => !dec || new Date(x.at) < new Date(dec)).pop(), lap = (a.life || {}).lapsed;
    const reopenedNow = !yes && !shut && !!a.reopened;
    return [
      { s: 'done', n: T('Application Submitted', 'आवेदन जमा किया गया'), d: fmtDay(a.submittedAt) },
      { s: yes || shut ? 'done' : 'now', tone: a.deficiency ? 'back' : '', n: T('Application Under Process', 'आवेदन प्रक्रिया में'),
        sub: reopenedNow ? T('Reopened', 'पुनः खोला गया') : '',
        d: yes || shut ? fmtDay(work ? work.at : a.submittedAt) : a.deficiency ? T(`Returned to you on ${fmtDay(lastAt(a))}`, `${fmtDay(lastAt(a))} को आपको लौटाया गया`) + (track ? T('. Correct it in My Applications.', '। मेरे आवेदन में सुधार करें।') : '')
          : reopenedNow ? T(`Since ${fmtDay(a.reopenedAt || lastAt(a))}`, `${fmtDay(a.reopenedAt || lastAt(a))} से`)
          : work ? T(`Updated on ${fmtDay(work.at)}`, `${fmtDay(work.at)} को अद्यतन`) : T(`Since ${fmtDay(a.submittedAt)}`, `${fmtDay(a.submittedAt)} से`) },
      { s: yes ? 'done' : shut ? 'now' : '', tone: shut ? 'stop' : '', n: yes ? T('Application Approved', 'आवेदन अनुमोदित') : shut ? T('Application Rejected', 'आवेदन अस्वीकृत') : T('Application Approved / Rejected', 'आवेदन अनुमोदित / अस्वीकृत'),
        d: yes && lap ? T(`${fmtDay(dec)}. The approval lapsed on ${fmtDay(lap.at)}.`, `${fmtDay(dec)}। अनुमोदन ${fmtDay(lap.at)} को व्यपगत हुआ।`) : dec ? fmtDay(dec) : '' }
    ];
  };
  const threeList = (a, track) => `<ol class="ks-tl ks-tl--three" aria-label="${T('Status of this application', 'इस आवेदन की स्थिति')}">${three(a, track).map((s, n) => `<li class="${s.s ? 'is-' + s.s : 'is-next'}${s.tone ? ' is-' + s.tone : ''}"${s.s === 'now' ? ' aria-current="step"' : ''}><i class="ks-dot" aria-hidden="true">${DOT[s.tone || s.s] || n + 1}</i><b>${s.n}</b>${s.sub ? `<span class="ks-reopened">${s.sub}</span>` : ''}${s.d ? `<span class="ks-when">${s.d}</span>` : ''}</li>`).join('')}</ol>`;
  const tracked = () => {
    const c = $('#trackResult .track-card'), i = c && $('.track-card__id', c), a = i && K.apps().find(x => x.id === idOf(i.textContent.trim())); if (!a) return;
    c.className = 'track-card ks-trk';
    c.innerHTML = `<h2 class="ks-trk__h">${nameOf(a.code)}</h2><p class="ks-trk__n">${esc(refOf(a.id))}<span>${typed(a.entityName)}</span></p>
      ${threeList(a, true)}`;
  };

  /* ================= clicks and fields ================= */
  document.addEventListener('click', e => {
    const t = s => e.target.closest && e.target.closest(s); let b;
    const shut = () => { if (t('#bellPanel') && window.toggleBell) window.toggleBell(false); };
    if ((b = t('[data-ksopen]'))) { shut(); openApp(b.dataset.ksopen, b.dataset.ksdesk, b.hasAttribute('data-ksact'), b.dataset.kssec); }
    else if ((b = t('[data-kstask]'))) { const [sec, i, desk] = b.dataset.kstask.split('|'), s = partIn(el('appDetailAction'), sec); if (desk && desk !== (window.v3Desk() || {}).id && !(s && formOf(s, i))) openApp(openId(), desk, true, sec, i); else toForm(openId(), sec, i); }
    else if ((b = t('[data-ksgo]'))) { shut(); if (openId()) window.closeAppDetail(); show(b.dataset.ksgo); }
    else if (t('[data-ksback]')) window.closeAppDetail();
    else if ((b = t('[data-kspicklife]'))) { const lr = $('#appDetailAction .r36-life'); if (lr) { ksSelLife = b.dataset.kspicklife; ksSelLifeApp = openId(); syncLifeSplit(lr); const secEl = $(`details[data-sec="${CSS.escape(ksSelLife)}"]`, lr); if (secEl) secEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }
    else if ((b = t('[data-kspickrule]'))) { const rp = $('#appDetailModal [data-cwp="rules"]'); if (rp) { ksSelRule = b.dataset.kspickrule; ksSelApp = openId(); dressRules(rp); const sel = $('li.is-ks-sel', rp); if (sel) sel.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }
    else if ((b = t('[data-ksrnav]'))) {
      const rp = $('#appDetailModal [data-cwp="rules"]');
      if (rp) {
        const ids = $$('ul.r36-rules > li[data-rid]', rp).map(x => x.dataset.rid);
        const i = ids.indexOf(ksSelRule), n = b.dataset.ksrnav === 'next' ? i + 1 : i - 1;
        if (n >= 0 && n < ids.length) { ksSelRule = ids[n]; ksSelApp = openId(); dressRules(rp); const btn = $(`[data-kspickrule="${CSS.escape(ksSelRule)}"]`, rp); if (btn) btn.scrollIntoView({ block: 'nearest' }); }
      }
    }
    else if ((b = t('[data-kssort]'))) {
      const [tbl, col] = b.dataset.kssort.split(':');
      if (st[tbl]) {
        const cur = st[tbl].sort || { k: '', d: 'asc' };
        st[tbl].sort = { k: col, d: cur.k === col ? (cur.d === 'asc' ? 'desc' : 'asc') : (col === 'date' ? 'desc' : 'asc') };
        if ('p' in st[tbl]) st[tbl].p = 0;
        if (tbl === 'regs') decorateRegsSort(); else draw();
      }
    }
    else if ((b = t('[data-ksmis]'))) {
      const [target, code, k] = b.dataset.ksmis.split('|');
      if (st[target]) { st[target].code = code || ''; st[target].q = ''; if ('p' in st[target]) st[target].p = 0; if ('k' in st[target]) st[target].k = k || ''; }
      show(target);
    }
    else if ((b = t('[data-ksreopenask]'))) { const id = b.dataset.ksreopenask; st.rejected.ask = st.rejected.ask === id ? '' : id; st.rejected.err = ''; draw(); const ta = id && el('ksReopenTxt-' + id); if (ta) ta.focus(); }
    else if ((b = t('[data-ksreopengo]'))) { const id = b.dataset.ksreopengo, ta = el('ksReopenTxt-' + id); reopenApp(id, ta ? ta.value : '', 'list'); }
    else if ((b = t('[data-kscasereopen]'))) { const id = b.dataset.kscasereopen, ta = el('ksCaseReopenTxt'); reopenApp(id, ta ? ta.value : '', 'case'); }
    else if ((b = t('[data-ksnyes]'))) ntDrop(b.dataset.ksnyes);
    else if ((b = t('[data-ksnx]'))) ntAsk(b.dataset.ksnx);
    else if ((b = t('[data-ksguide]'))) { const g = (window.V3_LATEST || {})[b.dataset.ksguide]; if (g) window.open('/' + g.pdf, '_blank', 'noopener'); }
    else if ((b = t('[data-kscopy]'))) { const n = b.dataset.kscopy, ok = () => K.say(T(`Copied: ${n}`, `कॉपी किया गया: ${n}`)); if (navigator.clipboard) navigator.clipboard.writeText(n).then(ok, () => K.say(n)); else K.say(n); }
    else if (t('#ksFold')) { fold = !fold; draw(); }
    else if (t('#ksWay')) { wayOpen = !wayOpen; window.ksCase(); }
    else if (t('[data-kstobox]')) { const r = $('.v3-cw-right', CASE()), h = r && $('.v3-cw-rhead h2', r); if (r) r.scrollIntoView({ block: 'start' }); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
    else if ((b = t('[data-ksrow]'))) { const id = b.dataset.ksrow; if (my.rows.has(id)) my.rows.delete(id); else my.rows.add(id); drawMine(); }
    else if ((b = t('[data-ksturn]'))) { const [k, p] = b.dataset.ksturn.split(':'); if (k === 'my') my.p = +p; else st[k].p = +p; draw(); const v = $('.view.active'), h = v && $('.ks-h2', v); toTop(v); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
    else if ((b = t('[data-ksdo]'))) { if (b.dataset.ksdo === 'csv') csv(); else if (b.dataset.ksdo === 'print') window.print(); else if (b.dataset.ksdo === 'agendaprint') window.printAgenda(); else if (b.dataset.ksdo === 'agendaclose') el('agendaModal').classList.remove('open'); else agenda(); }
    else if (t('#v3nav-dashboard') && who()) { page = 'home'; setTimeout(draw, 0); }
    else if (t('#v3nav-myapps') && sess() && !who()) { my.page = 'all'; my.p = 0; setTimeout(draw, 0); }
    else if ((b = t('#appDetailModal a[href="#"]'))) e.preventDefault();
  });
  document.addEventListener('keydown', e => { const p = el('bellPanel'); if (e.key !== 'Escape' || !p || p.hidden || !window.toggleBell) return; const b = p.contains(document.activeElement); window.toggleBell(false); if (b) el('bellBtn').focus(); });
  document.addEventListener('submit', e => { if (e.target.id === 'ksNotice') { e.preventDefault(); ntAdd(); } });
  document.addEventListener('change', e => {
    const i = e.target.id;
    if (i === 'ksNFile') { nt.files = [...e.target.files]; nt.no = []; }
    if (i === 'ksPlace') { st.all.k = e.target.value; st.all.p = 0; draw(); }
    else if (i === 'ksCode') { st.all.code = e.target.value; st.all.p = 0; draw(); }
    else if (i === 'ksCodeRej') { st.rejected.code = e.target.value; st.rejected.p = 0; draw(); }
    else if (/^ksCode-(home|scrutiny|appraisal|decision|upload)$/.test(i)) { const k = i.slice(7); st[k].code = e.target.value; st[k].p = 0; draw(); }
  });
  document.addEventListener('input', e => {
    const id = e.target.id;
    if (id === 'ksNTitle') { nt.title = e.target.value; return; }
    const oldMap = { 'ksQ-regs': 'regs', 'ksQ-inc': 'inc' };
    if (oldMap[id]) { st[oldMap[id]].q = e.target.value; applyOldSearch(); return; }
    const map = { ksQ: 'all', 'ksQ-home': 'home', 'ksQ-scrutiny': 'scrutiny', 'ksQ-appraisal': 'appraisal', 'ksQ-decision': 'decision', 'ksQ-upload': 'upload', 'ksQ-rejected': 'rejected', 'ksQ-notices': 'notices' };
    const k = map[id]; if (!k) return;
    st[k].q = e.target.value; if ('p' in st[k]) st[k].p = 0; draw();
  });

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
  /* Rules to check: Sample #13 Master-Detail Split View (KPMG palette), keeping native li[data-rid] nodes live */
  let ksSelRule = '', ksSelApp = '';
  const RULE_SHORT = {
    /* 1.1 SGMZ */
    applicant_type: 'Eligible entity type', capacity: 'Technical & financial capacity', indian_entity: 'Indian entity & Lead Member',
    net_worth_15: 'Net worth >= 15% of cost', land_300: 'Land parcel >= 300 acres', earmark_60: '>= 60% principal mfg. area',
    add_land: 'Addl. zone >= 300 acres', add_rights: 'Clear land rights & title', phase_cap: 'Zone cap: max 4 (2 funded)',
    designation_first: 'SGMZ designated first', add_no_money: 'No grant for addl. zones', cap_60: 'GoI share <= 60% of cost',
    admissible_only: 'Admissible facilities only', ineligible_items: 'No excluded land / items', eei: 'EEI justified with AMC',
    testing_no_dup: 'Testing infra non-duplicate', shared_access: 'Shared transparent access', allied_facilities: 'Allied facilities AMC ok',
    eligibility_dispute: 'Disputes referred to AMC', cost_statement: 'DPR separates cost heads', dependency: 'Utility dependencies disclosed',
    lease_utility_cap: 'Lease/utility hike <= 5%/yr', pre_decision_changes: 'Post-DPR changes flagged', escalation: 'Overruns borne by applicant',
    period: 'Within FY 2026-34 window', funds: 'Subject to fund availability',
    /* 1.2 Anchor Investment */
    call: 'Against open Call only', approval_period: 'Within FY 2026-34 window', entity: 'Eligible legal entity',
    fdi: 'FDI & FEMA compliance', category: 'One category per proposal', category_effect: 'Category classification only',
    in_sgmz: 'Located in designated SGMZ', max4_sgmz: 'Max 4 anchors per SGMZ', threshold: 'Min ECI threshold met',
    threshold_route: 'Anchor + ancillary units', tier1_conditions: 'Tier-1 SGMZ link conditions', tier1_exclusive: 'Tier-1 exclusive tie-up',
    tier1_intimation: 'Prior Tier-1 PMA intimation', tier1_docs: 'Tier-1 contract copies', obligation_period: '3x ECI obligation in 4 yrs',
    continued_production: '3 yrs commercial production', no_double_benefit: 'No duplicate incentive', products: 'Eligible HS 9506 products',
    incremental_investment: 'Incremental post-cutoff only', ineligible_exp: 'Excluded land & admin costs', eligible_heads: 'Admissible factory heads',
    rd_cap: 'R&D / ToT cap check', software_cap: 'Software / ERP <= 5% ECI', used_machinery: 'Used/leased proof of pay',
    utilities_cpwd: 'Utilities capped at CPWD', related_party: 'Related-party pricing ok', capitalised: 'Heads capitalised in books',
    budget_allocation: 'Annual projection set', scrutiny_outcomes: 'Scrutiny outcome check', cutting_edge: 'Cutting-edge product check',
    no_extra_milestones: 'Projections non-binding', expansion_baseline: 'Expansion baseline verified', integrity: 'Integrity Part A signed',
    documents: 'Required Annexure docs', no_entitlement: 'Subject to outlay & funds',
    /* 1.3 Turnover Linked */
    applicant_category: 'Eligible legal entity', min_investment: 'Min Rs 10 Cr investment', investment_criterion: 'Rs 2 Cr/yr investment',
    investment_shortfall: 'Annual shortfall rule', year_plan_total: 'Year plan matches ECI', heads_total: 'Heads match committed ECI',
    digital_cap: 'Digital systems cap', rnd_cap: 'R&D / lab cap check', excluded_heads: 'Excluded land / admin costs',
    investment_terms: 'New capitalised assets only', related_party_assets: 'Related-party arm\'s-length', baseline_assets: 'Baseline assets excluded',
    other_subsidy: 'No duplicate subsidy', standing: 'Not bankrupt / defaulter', laws: 'Labour & env. compliance',
    product_outside: 'HS 9506 (outside SGMZ)', product_inside: 'Sports items (inside SGMZ)', product_to_amc: 'Ambiguous products to AMC',
    multi_category_records: 'Separate category records', brownfield_records: 'Separate brownfield records', trading_segregation: 'Segregated mfg. vs trading',
    first_year_window: 'Year 1 in FY 26-29', commence_window: 'Commence within 3 years', window_period: 'Open 3-yr window check',
    group_multi_apps: 'Group multi-app distinct', prelim_outcomes: 'Preliminary outcome check', pass_fail_screen: 'Pass/fail screen check',
    anti_abuse: 'Genuine manufacturing only', jobs_outcome: 'Jobs monitoring only', declarations: 'Declarations & Part A signed',
    /* 1.4 Existing Clusters */
    applicant_state_body: 'State Govt. body / agency', cluster_units: '>= 5 cluster enterprises', cluster_years: '>= 3 yrs sustained mfg.',
    cluster_output: 'Cluster output / jobs', relaxation_to_amc: 'Relaxation flag for AMC', spv_broad_based: 'Broad-based SPV members',
    oe_type_other: 'Other OE needs AMC ok', third_party_scope: 'Third-party scope check', facility_costed: 'Facility cost & capacity',
    facilities_total: 'Costs match Table 1', cfc_utilisation: '>= 60% CFC shared access', goi_cap: 'GoI share <= 50% of cost',
    goi_cap_recommend: 'Recommended <= 50% GoI', finance_balances: 'GoI + State = total cost', land_lease: 'Lease >= asset useful life',
    land_title: 'Clear land title & zoning', ineligible_costs: 'Excluded land & overheads', pm_costs_amc: 'PM / consultancy AMC ok',
    dpr_demand: 'DPR demand survey valid', dpr_changes: 'Post-DPR changes flagged', documents_5h: 'All required DPR docs',
    external_appraisal: 'Bank / agency appraisal', approval_cutoff: 'Within FY 2033-34 cutoff',
    /* 2.1 Testing & Certification */
    applicant_basis: 'Udyam / DPIIT manufacturer', msme_graduation: 'MSME graduation rule', no_insolvency: 'Not insolvent / defaulter',
    recognised_if: 'Recognised Int\'l Federation', eligible_product: 'Eligible sports product', cert_issued: 'Certificate already issued',
    cert_after_notification: 'Issued post-notification', claim_3_months: 'Claimed within 3 months', separate_heads: 'Separate Testing / Cert. heads',
    net_of_tax: 'Cost net of taxes & duties', rate_cap: '70% first / 50% renewal cap', renewal_max_3: 'Max 3 renewals per product',
    renewal_existing: 'Valid existing cert. copy', fx_rbi: 'RBI FX rate on pay date', no_other_scheme: 'No other Govt. scheme claim',
    no_duplicate_cert: 'No duplicate cert. claim', rate_by_cert_date: 'Rate as on cert. date', support_period: 'Within FY 2033-34 cutoff',
    funds_available: 'Subject to fund availability', additional_info: 'Info request deadline',
    /* 2.2 Research & Skill Dev */
    no_dup_2_1: 'No duplication with 2.1/other', call_per_strand: 'Open call for this strand',
    /* 2.3 Start-up Support */
    incubator_only: 'Empanelled Incubator', dpiit_valid: 'Valid DPIIT certificate', indian_51: '>= 51% Indian ownership',
    sector: 'Sports goods area linkage', not_split: 'Not split / no fraud', ineligible_projects: 'No ineligible project types',
    grant_cap: 'Grant cap <= Rs 20 lakh', manpower_40: 'Manpower <= 40% of grant', contingency_5: 'Contingency <= 5% of grant',
    budget_sum: 'Budget matches project cost', once_per_startup: 'Once per start-up check', one_proposal_per_call: '1 proposal in this call',
    duration_18: '<= 18 mo, >= 2 milestones', approval_window: 'Within FY 2033-34 window', ineligible_spend: 'No ineligible spend heads',
    gfr_procurement: 'GFR 2017 procurement', incubator_certifies: 'Incubator readiness cert.'
  };
  const briefTitle = (rid, fullText) => {
    if (document.documentElement.lang !== 'hi' && RULE_SHORT[rid]) return RULE_SHORT[rid];
    const clean = String(fullText || '').replace(/\s+/g, ' ').trim();
    if (clean.length <= 44) return clean;
    const cut = clean.slice(0, 42);
    const sp = cut.lastIndexOf(' ');
    return (sp > 20 ? cut.slice(0, sp) : cut) + '...';
  };
  const capStage = s => s.replace(/^\s*(at|पर)\s+/i, '').trim().split(/\s+or\s+/i).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' / ');
  const dressRules = root => {
    if (!root) return;
    const ul = $('ul.r36-rules', root); if (!ul) return;
    const host = ul.closest('.r36-block') || root;
    const items = $$(':scope > li[data-rid]', ul);
    if (!items.length) return;
    const curApp = openId();
    if (ksSelApp !== curApp) { ksSelApp = curApp; ksSelRule = ''; }
    let okCount = 0, badCount = 0, pendCount = 0, firstBad = '', firstPend = '';
    const meta = [];
    items.forEach((li, idx) => {
      const rid = li.dataset.rid || '';
      const hasTick = !!$('input[data-rule]', li);
      const isOk = li.classList.contains('is-ok') || (!hasTick && /Confirmed by|पुष्टि/.test(li.textContent));
      const isBad = li.classList.contains('is-bad');
      const hasExt = !!$('.v3-rh--out', li);
      if (isBad) { badCount++; if (!firstBad) firstBad = rid; }
      else if (isOk) okCount++;
      else { pendCount++; if (!firstPend) firstPend = rid; }
      li.classList.toggle('ks-rule--ok', isOk && !isBad);
      if (!li.dataset.ksRd) {
        li.dataset.ksRd = '1';
        const kids = $$(':scope > *', li);
        const body = kids[0] || null;
        const stat = kids[1] || null;
        const num = document.createElement('span');
        num.className = 'ks-rule-num';
        num.setAttribute('aria-hidden', 'true');
        num.textContent = String(idx + 1);
        li.prepend(num);
        if (body) {
          body.classList.add('ks-rule-body');
          const strong = $(':scope > strong', body);
          const stageSub = strong && strong.nextElementSibling && strong.nextElementSibling.matches('span.r36-sub') ? strong.nextElementSibling : null;
          if (stageSub && /^(at |पर )/i.test(stageSub.textContent.trim())) {
            stageSub.className = 'ks-rule-stage';
            const raw = stageSub.textContent.trim();
            if (/^at /i.test(raw)) stageSub.textContent = capStage(raw);
          }
          const head = document.createElement('div');
          head.className = 'ks-rule-head';
          const shortH = document.createElement('h6');
          shortH.className = 'ks-rd-title';
          shortH.textContent = briefTitle(rid, strong ? strong.textContent : '');
          head.appendChild(shortH);
          if (stageSub) head.appendChild(stageSub);
          if (strong) {
            body.insertBefore(head, strong);
            strong.classList.add('ks-rd-full');
          } else {
            body.prepend(head);
          }
        }
        if (stat) {
          stat.classList.add('ks-rule-stat');
          if (stat.matches('label.check')) stat.classList.add('ks-rule-stat--check');
          else if (/Confirmed by|पुष्टि/.test(stat.textContent)) stat.classList.add('ks-rule-stat--ok');
          else if (/Not yet|अभी पुष्टि नहीं/.test(stat.textContent)) stat.classList.add('ks-rule-stat--pend');
          const hd = $('.ks-rule-head', li);
          if (hd) hd.appendChild(stat);
        }
      }
      if (li.classList.contains('is-ok') && !$('.ks-rule-stat', li)) {
        const s = document.createElement('span');
        s.className = 'ks-rule-stat ks-rule-stat--ok';
        s.textContent = T('Met (portal)', 'पूरा (पोर्टल)');
        const hd = $('.ks-rule-head', li);
        (hd || li).appendChild(s);
      }
      const shortTxt = ($('.ks-rd-title', li) || {}).textContent || briefTitle(rid, ($('.ks-rd-full', li) || {}).textContent || '');
      const stTxt = ($('.ks-rule-stage', li) || {}).textContent || '';
      meta.push({ rid, idx, shortTxt, stTxt, isOk, isBad, hasExt });
    });
    if (!ksSelRule || !meta.some(m => m.rid === ksSelRule)) {
      ksSelRule = firstBad || firstPend || meta[0].rid;
    }
    let split = $('.ks-rules-split', host);
    if (!split) {
      split = document.createElement('div');
      split.className = 'ks-rules-split';
      const master = document.createElement('aside');
      master.className = 'ks-rmaster';
      master.setAttribute('aria-label', T('Rules list', 'नियम सूची'));
      const bar = document.createElement('div');
      bar.className = 'ks-rules-bar';
      const list = document.createElement('div');
      list.className = 'ks-rmaster__list';
      master.append(bar, list);
      const detailWrap = document.createElement('div');
      detailWrap.className = 'ks-rdetail';
      const nav = document.createElement('div');
      nav.className = 'ks-rnav';
      host.insertBefore(split, ul);
      detailWrap.append(ul, nav);
      split.append(master, detailWrap);
    }
    const bar = $('.ks-rules-bar', split);
    const barHtml = `<span class="ks-rules-chip ks-rules-chip--tot">${T(`${items.length} rules`, `${items.length} नियम`)}</span>`
      + (okCount ? `<span class="ks-rules-chip ks-rules-chip--ok">${T(`${okCount} confirmed`, `${okCount} पुष्ट`)}</span>` : '')
      + (badCount ? `<span class="ks-rules-chip ks-rules-chip--bad">${T(`${badCount} issue${badCount === 1 ? '' : 's'}`, `${badCount} समस्या`)}</span>` : '')
      + (pendCount ? `<span class="ks-rules-chip ks-rules-chip--pend">${T(`${pendCount} pending`, `${pendCount} लंबित`)}</span>` : '');
    if (bar.__t !== barHtml) { bar.__t = barHtml; bar.innerHTML = barHtml; }
    const list = $('.ks-rmaster__list', split);
    const listHtml = meta.map(m => {
      const cls = ['ks-rmaster__item', m.rid === ksSelRule ? 'is-ks-sel' : '', m.isBad ? 'is-bad' : m.isOk ? 'is-ok' : ''].filter(Boolean).join(' ');
      const dot = m.isBad ? '<span class="ks-rdot ks-rdot--bad" aria-hidden="true">!</span>'
        : m.isOk ? '<span class="ks-rdot ks-rdot--ok" aria-hidden="true">&#10003;</span>'
        : m.hasExt ? `<span class="ks-rdot ks-rdot--ext" title="${T('Check outside portal', 'पोर्टल के बाहर जांचें')}" aria-hidden="true"></span>`
        : '<span class="ks-rdot" aria-hidden="true"></span>';
      return `<button type="button" class="${cls}" data-kspickrule="${esc(m.rid)}"${m.rid === ksSelRule ? ' aria-current="true"' : ''}>`
        + `<span class="ks-rmaster__n">${m.idx + 1}</span>`
        + `<span class="ks-rmaster__t">${esc(m.shortTxt)}${m.stTxt ? `<small>${esc(m.stTxt)}</small>` : ''}</span>`
        + `${dot}</button>`;
    }).join('');
    if (list.__t !== listHtml) { list.__t = listHtml; list.innerHTML = listHtml; }
    let selIdx = 0;
    items.forEach((li, i) => {
      const on = li.dataset.rid === ksSelRule;
      if (on) selIdx = i;
      li.classList.toggle('is-ks-sel', on);
    });
    const nav = $('.ks-rnav', split);
    const navHtml = `<span class="ks-rnav__pos">${T(`Rule ${selIdx + 1} of ${items.length}`, `नियम ${items.length} में से ${selIdx + 1}`)}</span>`
      + `<div class="ks-rnav__btns">`
      + `<button type="button" class="btn btn--outline btn--sm" data-ksrnav="prev"${selIdx <= 0 ? ' disabled' : ''}>${T('Previous', 'पिछला')}</button>`
      + `<button type="button" class="btn btn--outline btn--sm" data-ksrnav="next"${selIdx >= items.length - 1 ? ' disabled' : ''}>${T('Next', 'अगला')}</button>`
      + `</div>`;
    if (nav.__t !== navHtml) { nav.__t = navHtml; nav.innerHTML = navHtml; }
  };

  /* the table of the calls stands as blocks on a phone: each part says what it is */
  const labels = () => $$('#v2CallsAdmin tbody tr:not(.v2-ca__edit)').forEach(r => { const h = $$('thead th', r.closest('table')); [...r.cells].forEach((c, i) => { const t = h[i] && !$('.sr-only', h[i]) ? h[i].textContent.trim() : ''; if (i && t && c.dataset.l !== t) c.dataset.l = t; }); });
  const watch = root => { if (!root) return; let on = 0; const run = () => { on = 0; try { dots(root); labels(); const rp = root.id === 'appDetailModal' || root.closest('#appDetailModal') ? $('#appDetailModal [data-cwp="rules"]') : null; if (rp) dressRules(rp); } catch (e) { console.error('ks', e); } }; new MutationObserver(() => { if (!on) on = requestAnimationFrame(run); }).observe(root, { childList: true, subtree: true, characterData: true }); run(); };

  /* after a sign-in the keyboard goes on at the heading of the first page; after a reload nothing is moved */
  const landed = () => { if (!(navigator.userActivation || { hasBeenActive: true }).hasBeenActive) return; setTimeout(() => { const v = $('.view.active.ks-on'), h = v && $('#ksH', v); if (h && !openId()) h.focus({ preventScroll: true }); }, 0); };
  /* nothing of an application stays in the page once the person has signed out */
  const emptied = () => { const m = CASE(); if (m && !openId()) { $$('.ks-top, .ks-note, .ks-again, .v3-recd, .r36-pre', m).forEach(x => x.remove()); seen = ''; } const g = el('agendaModal'); if (g) g.classList.remove('open'); ['agendaBody', 'trackOwnIds', 'dashAllBody', 'dashQueueBody', 'r36Tasks', 'v3Regs', 'roleWork', 'roleDesk', 'dashInsights', 'r41All', 'r36Rank'].forEach(i => { const x = el(i); if (x) x.innerHTML = ''; }); };

  /* ================= in step with the older screens ================= */
  const start = () => {
    const sl = window.setLang;
    if (sl) { const f = function () { ['trackResult', 'appDetailModal', 'view-dashboard'].forEach(i => dotsBack(el(i))); return sl.apply(this, arguments); }; Object.assign(f, sl); window.setLang = f; }
    const oa = window.openAppDetail;
    if (oa) { const f = function (id) { before(id); return oa.apply(this, arguments); }; Object.assign(f, oa); window.openAppDetail = f; }
    /* Track Application removed: redirect any old track route or call cleanly to My Applications / Dashboard / Home */
    const ntOrig = window.navigateTo;
    if (ntOrig) {
      window.navigateTo = function (view) {
        if (view === 'track') {
          const s = sess();
          return ntOrig.call(this, s ? (s.role ? 'dashboard' : 'myapps') : 'home');
        }
        return ntOrig.apply(this, arguments);
      };
    }
    if (typeof window.goTrack === 'function') {
      window.goTrack = function () {
        const s = sess();
        return window.navigateTo(s ? (s.role ? 'dashboard' : 'myapps') : 'home');
      };
    }
    window.addEventListener('focus', news); document.addEventListener('visibilitychange', () => { if (!document.hidden) news(); });
    watch(el('trackResult')); watch($('#appDetailModal .modal__box')); watch(el('view-dashboard'));
    const m = CASE(); if (m) new MutationObserver(turned).observe(m, { attributes: true, attributeFilter: ['class', 'data-app'] });
    window.openAgenda = agenda; after('renderTrack', tracked);
    after('closeAppDetail', () => { how = window.__caseLeft ? 'left' : 'own'; draw(); });
    ['renderMyApplications', 'renderDashboard'].forEach(n => after(n, draw));
    ['navigateTo', 'goHome'].forEach(n => after(n, draw));
    after('setLang', () => { draw(); again(); tracked(); if (((el('agendaModal') || {}).className || '').includes('open')) agenda(); });
    /* a new sign-in starts on the first page */
    ['startSession', 'logout'].forEach(n => after(n, () => { if (!moving) { page = 'home'; my.page = 'all'; my.p = 0; my.rows = null; fold = false; fresh(); if (n === 'logout') emptied(); else landed(); } draw(); }));
    draw();
  };
  [['beforeprint', true], ['afterprint', false]].forEach(([n, v]) => window.addEventListener(n, () => { whole = v; if (!openId()) draw(); }));
  ready(() => setTimeout(start, 0));
})();
