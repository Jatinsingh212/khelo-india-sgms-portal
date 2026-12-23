/* Brings the Version 3 page into this app (stage 1). Reads, never changes:
     ../html version of portal/index.html   (the live page, the same as newv3.html)
     ../html version of portal/assets, favicon.ico
     ../OG/...                              (the Guidelines, as _publish/stage_publish.py picks them)
   Writes:
     legacy/page.html                       the page, with its styles and scripts moved to files
     public/legacy/css, public/legacy/js    those files (named by their content, so browsers may keep them)
     public/assets, public/OG, public/favicon.ico, public/robots.txt

   The page is changed only where it must talk to the server, each change found exactly as written below (the import
   stops if a text is not found the expected number of times, so a later change to Version 3 cannot be missed).

     npm run import:v3 */
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './env.mjs';

const PORTAL = path.resolve(ROOT, '..');
const HTML_DIR = path.join(PORTAL, 'html version of portal');
const SRC = path.join(HTML_DIR, 'index.html');
const PUB = path.join(ROOT, 'public');

let page = readFileSync(SRC, 'utf8');
const sha = createHash('sha256').update(page).digest('hex');
console.log(`[import] ${path.relative(PORTAL, SRC)}  ${(page.length / 1048576).toFixed(1)} MB  sha256 ${sha.slice(0, 20)}`);

/* ---------------------------------------------------------------- the changes */
const CHANGES = [
  /* --- application numbers come from the server, one after another, so two applicants never get the same number */
  ['application number', `function nextAppId(code) {
    const apps = loadApps();`, `function nextAppId(code) {
    if (window.SGMS) { const sid = SGMS.nextAppId(code); if (sid) return sid; }
    const apps = loadApps();`],

  /* --- a session starts only for the person the server signed in; signing out signs out on the server */
  ['start a session', `function startSession(name, email, role) {
    session = { name, email, role };`, `function startSession(name, email, role) {
    if (window.SGMS && !window.SGMS.assume(name, email, role)) return;
    session = { name, email, role };`],
  ['sign out', `function logout() {
    session = null;`, `function logout() {
    if (window.SGMS) window.SGMS.loggedOut();
    session = null;`],

  /* --- the OTP is made, sent and checked by the server (in the demonstration it is shown on the screen, as before) */
  ['new OTP', `const newOtp = () => { st.otp = String(Math.floor(100000 + Math.random() * 900000)); st.otpAt = Date.now(); st.tries = 0; };`,
    `const newOtp = () => { st.otp = ''; st.tries = 0; const r = window.SGMS ? SGMS.requestOtp(st.mobile) : { ok: false, en: 'The portal could not be reached.', hi: 'पोर्टल से संपर्क नहीं हो सका।' }; if (!r.ok) { st.otpErr = T(r.en, r.hi); return false; } st.otpAt = Date.now(); st.otp = r.shown || ''; st.otpErr = ''; return true; };`],
  ['request OTP', `newOtp(); st.step = 'otp'; render('#v3Otp');`,
    `if (!newOtp()) { st.errors.v3Mob = st.otpErr; return render('#v3ErrSum'); } st.step = 'otp'; render('#v3Otp');`],
  ['resend OTP', `else if (a === 'resend') { newOtp(); st.errors = {}; render('#v3Otp'); say(T('A new OTP has been sent.', 'नया ओटीपी भेजा गया है।')); }`,
    `else if (a === 'resend') { st.errors = {}; if (!newOtp()) { st.errors.v3Otp = st.otpErr; render('#v3ErrSum'); } else { render('#v3Otp'); say(T('A new OTP has been sent.', 'नया ओटीपी भेजा गया है।')); } }`],
  ['check OTP', `if (Date.now() - st.otpAt > 5 * 60 * 1000) st.errors.v3Otp = T('This OTP has expired. Request a new one.', 'यह ओटीपी समाप्त हो गया है। नया अनुरोध करें।');
      else if (v !== st.otp) { st.tries++; st.errors.v3Otp = st.tries >= 3 ? T('Too many wrong attempts. Request a new OTP.', 'बहुत अधिक गलत प्रयास। नया ओटीपी अनुरोध करें।') : T('The OTP is not correct. Check it and try again.', 'ओटीपी सही नहीं है। जांचकर फिर से प्रयास करें।'); if (st.tries >= 3) st.otp = '------'; }`,
    `const vr = window.SGMS ? SGMS.verifyOtp(st.mobile, v) : { ok: false, en: 'The portal could not be reached.', hi: 'पोर्टल से संपर्क नहीं हो सका।' };
      if (!vr.ok) { if (vr.field === 'v3Mob') { st.step = 'mobile'; st.otp = ''; } st.errors[vr.field || 'v3Otp'] = T(vr.en, vr.hi); }`],
  ['registration of the number', `const reg = load().filter(r => r.mobile === st.mobile).pop();`, `const reg = vr.reg || null;`],
  ['OTP shown in the demonstration', `<div class="v3-demo-note" role="note" id="v3OtpDemo"><b>\${T('Demonstration', 'प्रदर्शन')}</b>: \${T('no SMS is sent. The OTP for this request is', 'कोई एसएमएस नहीं भेजा जाता। इस अनुरोध का ओटीपी है')} <span class="v3-otp-show">\${st.otp}</span></div>`,
    `\${st.otp ? \`<div class="v3-demo-note" role="note" id="v3OtpDemo"><b>\${T('Demonstration', 'प्रदर्शन')}</b>: \${T('no SMS is sent. The OTP for this request is', 'कोई एसएमएस नहीं भेजा जाता। इस अनुरोध का ओटीपी है')} <span class="v3-otp-show">\${st.otp}</span></div>\` : ''}`],
  ['OTP field description', `aria-describedby="v3OtpSent v3OtpDemo"`, `aria-describedby="v3OtpSent\${st.otp ? ' v3OtpDemo' : ''}"`],

  /* --- a registration is checked again and kept by the server; its three PDFs are those sent to the server */
  ['registration files', `f.docs[d[0]] = { name: file.name, size: file.size, type: file.type,`, `f.docs[d[0]] = { fileKey: inp.dataset.v3key || '', name: file.name, size: file.size, type: file.type,`],
  ['submit a registration', `const list = load(); const now = new Date().toISOString();
    const docs = DOCS.map(d => ({ key: d[0], name: d[1], file: f.docs[d[0]].name, size: f.docs[d[0]].size }));
    let reg;
    if (st.reg) {
      reg = list.find(r => r.id === st.reg.id);
      Object.assign(reg, { entity: f.entity, type: f.type, pan: f.pan, cin: f.cin, state: f.state, nodal: f.nodal, desig: f.desig, email: f.email, mobile: f.mobile, docs, status: 'pending', remarks: '' });
      reg.history.push({ at: now, by: f.nodal, action: 'Resubmitted after correction' });
    } else {
      reg = { id: nextId(), entity: f.entity, type: f.type, pan: f.pan, cin: f.cin, state: f.state, nodal: f.nodal, desig: f.desig, email: f.email, mobile: f.mobile, docs, status: 'pending', remarks: '', submittedAt: now, history: [{ at: now, by: f.nodal, action: 'Registration submitted' }] };
      list.push(reg);
    }
    save(list);`, `const sr = SGMS.submitRegistration({ id: st.reg ? st.reg.id : null, entity: f.entity, type: f.type, pan: f.pan, cin: f.cin, state: f.state, nodal: f.nodal, desig: f.desig, email: f.email, mobile: f.mobile, decl: f.decl,
      docs: DOCS.map(d => ({ key: d[0], file: f.docs[d[0]].name, size: f.docs[d[0]].size, fileKey: f.docs[d[0]].fileKey || '' })) });
    if (!sr.ok) {
      st.errors = {}; Object.keys(sr.errors || {}).forEach(k => { const m = sr.errors[k]; st.errors[k] = T(m[0], m[1]); });
      if (!Object.keys(st.errors).length) st.errors.v3rEntity = T(sr.en || 'The registration was not saved.', sr.hi || 'पंजीकरण सहेजा नहीं गया।');
      return render('#v3ErrSum');
    }
    const reg = sr.reg;`],

  /* --- officials sign in with their own accounts when the demonstration is off */
  ['official sign-in form', 'const officialPanel = () => `<div class="v3-sform">',
    "const offForm = () => `<form class=\"v3-sform\" id=\"v3OffForm\" novalidate>\n" +
    "      <p class=\"v3-card-sub\">${T('Official Login', 'अधिकारी लॉगिन')}</p>\n" +
    "      <p>${T('Officers of the Project Management Agency (PMA) and of the Department of Sports sign in with their official accounts.', 'परियोजना प्रबंधन एजेंसी (पीएमए) और खेल विभाग के अधिकारी अपने आधिकारिक खातों से साइन इन करते हैं।')}</p>\n" +
    "      ${errSummary()}\n" +
    "      ${field('v3OffMail', T('Official email address', 'आधिकारिक ईमेल पता'), `<input id=\"v3OffMail\" name=\"email\" type=\"email\" autocomplete=\"username\" spellcheck=\"false\" value=\"${esc(st.offMail || '')}\" required>`, true)}\n" +
    "      ${field('v3OffPw', T('Password', 'पासवर्ड'), `<input id=\"v3OffPw\" name=\"password\" type=\"password\" autocomplete=\"current-password\" required>`, true)}\n" +
    "      <button class=\"btn btn--solid v3-wide\" type=\"submit\">${T('Sign in', 'साइन इन करें')}</button>\n" +
    "    </form>`;\n" +
    "  const officialPanel = () => window.SGMS && !SGMS.demo ? offForm() : `<div class=\"v3-sform\">"],
  ['official sign-in', `if (f.id === 'v3RegForm') return submitReg();`, `if (f.id === 'v3OffForm') {
      st.errors = {}; st.offMail = (($('#v3OffMail') || {}).value || '').trim(); const pw = ($('#v3OffPw') || {}).value || '';
      if (!st.offMail) st.errors.v3OffMail = T('Enter your official email address.', 'अपना आधिकारिक ईमेल पता दर्ज करें।');
      if (!pw) st.errors.v3OffPw = T('Enter your password.', 'अपना पासवर्ड दर्ज करें।');
      if (Object.keys(st.errors).length) return render('#v3ErrSum');
      const r = SGMS.officialSignIn(st.offMail, pw);
      if (!r.ok) { st.errors.v3OffPw = T(r.en, r.hi); return render('#v3ErrSum'); }
      if (window.v3SwitchDesk) window.v3SwitchDesk(r.office, r.desk);
      return;
    }
    if (f.id === 'v3RegForm') return submitReg();`],
  /* the demonstration box (one-click sign in) only when the demonstration is on */
  ['demonstration box', `$('#v3DemoWrap').innerHTML = demoBox();`, `$('#v3DemoWrap').innerHTML = window.SGMS && !SGMS.demo ? '' : demoBox();`, 2],

  /* --- desks: the server signs the official in to the desk, and gives their name */
  ['desk sign-in', `const d = o.desks.find(x => x.id === id) || o.desks[0];
    let acct = account(d.role);`, `const d = o.desks.find(x => x.id === id) || o.desks[0];
    const sv = window.SGMS ? SGMS.desk(who, d.id) : null; if (window.SGMS && !sv) return;
    if (sv) o.name = sv.name;
    let acct = sv ? { name: sv.name, email: sv.email, role: d.role } : account(d.role);`],
  ['desk from outside', `window.v3SignOfficial = who => switchDesk(who, OFFICES[who].desks[0].id);`,
    `window.v3SignOfficial = who => switchDesk(who, OFFICES[who].desks[0].id);
  window.v3SwitchDesk = switchDesk;`],

  /* --- uploaded files are sent to the server and opened from it */
  ['keep a file', `const key = 'kf' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    try { await tx('readwrite', s => s.put(file, key)); } catch (e) { return ''; }
    const list = loadIndex(), gone = [];
    list.push({ k: key, n: file.name, s: file.size, m: file.lastModified, t: file.type || '', at: new Date().toISOString() });`,
    `const up = window.SGMS ? await SGMS.upload(file) : null; if (!up) return '';
    const key = up.k;
    const list = loadIndex(), gone = [];
    list.push(up);`],
  ['no limit on the list of files', `const DB = 'kv3-files', STORE = 'files', INDEX = 'kv3FileIndex', MAX = 300;`, `const DB = 'kv3-files', STORE = 'files', INDEX = 'kv3FileIndex', MAX = 1e9;`],
  ['open a file', `const urlOf = async key => {
    if (urls.has(key)) return urls.get(key);`, `const urlOf = async key => {
    if (window.SGMS) return key ? SGMS.fileUrl(key) : '';
    if (urls.has(key)) return urls.get(key);`],
  ['link to a file', `a.href = urls.get(x.k) || '#';`, `a.href = window.SGMS ? SGMS.fileUrl(x.k) : (urls.get(x.k) || '#');`],
  ['document links in an application', `<a class="v3-fileopen" data-v3file="\${esc(f.k)}" href="#" target="_blank"`,
    `<a class="v3-fileopen" data-v3file="\${esc(f.k)}" href="\${window.SGMS ? esc(SGMS.fileUrl(f.k)) : '#'}" target="_blank"`],
  ['after-approval files go to the server', `const fileOf = el => el && el.files && el.files[0] ? { name: el.files[0].name, size: el.files[0].size, at: now() } : null;`,
    `const fileOf = el => el && el.files && el.files[0] ? (window.SGMS ? SGMS.uploadNow(el.files[0]) : { name: el.files[0].name, size: el.files[0].size, at: now() }) : null;`],
  ['after-approval files open from the server', "const files = list => (list || []).filter(Boolean).length ? `<ul class=\"r36-files\">${list.filter(Boolean).map(f => `<li>${esc(f.label ? f.label + ': ' : '')}${esc(f.name)}</li>`).join('')}</ul>` : '';",
    "const files = list => (list || []).filter(Boolean).length ? `<ul class=\"r36-files\">${list.filter(Boolean).map(f => `<li>${esc(f.label ? f.label + ': ' : '')}${f.k && window.SGMS ? `<a href=\"${esc(SGMS.fileUrl(f.k))}\" target=\"_blank\" rel=\"noopener\">${esc(f.name)}</a>` : esc(f.name)}</li>`).join('')}</ul>` : '';"],
  ['links open directly',`if (/^blob:/.test(a.getAttribute('href') || '')) return;`, `if (/^(blob:|\\/api\\/files\\/)/.test(a.getAttribute('href') || '')) return;`],

  /* --- no sample incubators */
  ['no sample incubators', `if (!loadInc().length && typeof localStorage !== 'undefined') saveInc(`, `if (false) saveInc(`],

  /* --- faults in Version 3 itself (approved 17 Dec 2026) */
  /* the 1.4 block uses three shared helpers it never took, so its Closure section and one refusal message failed */
  ['1.4 shared helpers', `const { $, $$, T, after, ready, sess, apps } = K;
  const CODE = '1.4';`, `const { $, $$, T, after, ready, sess, apps, esc, fmtDay, say } = K;
  const CODE = '1.4';`],
  /* the resend timer kept running after sign-in and announced "You can now request a new OTP." */
  ['OTP timer stops off screen', `if (!b) { clearInterval(resendTimer); return; }`, `if (!b || !b.offsetParent) { clearInterval(resendTimer); return; }`],

  /* --- "Clear all applications" (demonstration only) counts and clears on the server */
  ['count of applications', `const appCount = () => { try { return loadApps().length; } catch (e) { return 0; } };`,
    `const appCount = () => { if (window.SGMS) return SGMS.appCount(); try { return loadApps().length; } catch (e) { return 0; } };`],
  ['clear all applications', `try { saveApps([]); localStorage.removeItem('cipsDraft'); } catch (e) {}`,
    `try { if (window.SGMS) SGMS.clearAll(); else saveApps([]); localStorage.removeItem('cipsDraft'); } catch (e) {}`],

  /* --- a refused application says why, as well as asking to submit again */
  ['reason a submission was not saved', `st.errors = { v3ApSave: T('It could not be saved in this browser, so nothing has been sent.`,
    `st.errors = { v3ApSave: (window.SGMS ? SGMS.lastReason() : '') + T('It could not be saved, so nothing has been sent.`]
];

for (const [name, find, put, times = 1] of CHANGES) {
  const n = page.split(find).length - 1;
  if (n !== times) { console.error(`[import] "${name}": found ${n} times, expected ${times}. Nothing written.`); process.exit(1); }
  page = page.split(find).join(put);
}
console.log(`[import] ${CHANGES.length} changes made`);

/* ---------------------------------------------------------------- words that are no longer true
   Version 3 kept everything in the browser and set no cookies. Approved by the owner on 17 Dec 2026.
   Each English text and its Hindi are changed wherever they appear, including the Hindi word lists. */
const WORDS = [
  ['Applications are kept only in this browser.', 'Applications are kept on the server.', 3],
  ['आवेदन केवल इसी ब्राउज़र में रखे जाते हैं।', 'आवेदन सर्वर पर रखे जाते हैं।', 2],
  ['Every application saved in this browser is deleted for every role', 'Every application saved on the server is deleted for every role', 1],
  ['इस ब्राउज़र में सहेजा हर आवेदन', 'सर्वर पर सहेजा हर आवेदन', 1],
  ['saved in this browser.`', 'saved on the server.`', 1],
  [`'इस ब्राउज़र में 1 आवेदन सहेजा गया है।'`, `'सर्वर पर 1 आवेदन सहेजा गया है।'`, 1],
  ['`इस ब्राउज़र में ${n} आवेदन सहेजे गए हैं।`', '`सर्वर पर ${n} आवेदन सहेजे गए हैं।`', 1],
  [`'No applications are saved in this browser.'`, `'No applications are saved on the server.'`, 1],
  [`'इस ब्राउज़र में कोई आवेदन सहेजा नहीं गया है।'`, `'सर्वर पर कोई आवेदन सहेजा नहीं गया है।'`, 1],
  ['deleted. This browser now has none.', 'deleted. The server now has none.', 1],
  ['। अब इस ब्राउज़र में कोई आवेदन नहीं है।', '। अब सर्वर पर कोई आवेदन नहीं है।', 1],
  [' The browser may be out of storage space, or may be blocking storage.', '', 1],
  ['यह इस ब्राउज़र में सहेजा नहीं जा सका,', 'यह सहेजा नहीं जा सका,', 1],
  [' संभव है कि ब्राउज़र में संग्रहण की जगह भर गई हो या संग्रहण अवरुद्ध हो।', '', 1],
  [`'This file is no longer kept in this browser.'`, `'This file could not be found.'`, 1],
  [`'यह फ़ाइल अब इस ब्राउज़र में नहीं रखी है।'`, `'यह फ़ाइल नहीं मिली।'`, 1],
  ["This portal does not set cookies. It remembers your language and text size choices in your browser's local storage, on your own device.",
    "This portal sets two cookies that it needs to work: one keeps you signed in, and the other remembers your language. It sets no other cookies. It remembers your text size choice in your browser's local storage, on your own device.", 5],
  ['यह पोर्टल कुकी सेट नहीं करता। यह आपकी भाषा और पाठ आकार के चयन को आपके ब्राउज़र के लोकल स्टोरेज में, आपके अपने डिवाइस पर, याद रखता है।',
    'यह पोर्टल काम करने के लिए आवश्यक दो कुकी सेट करता है: एक आपको साइन इन रखती है और दूसरी आपकी भाषा याद रखती है। यह कोई अन्य कुकी सेट नहीं करता। यह आपके पाठ आकार के चयन को आपके ब्राउज़र के लोकल स्टोरेज में, आपके अपने डिवाइस पर, याद रखता है।', 2]
];
for (const [find, put, times] of WORDS) {
  const n = page.split(find).length - 1;
  if (n !== times) { console.error(`[import] wording "${find.slice(0, 50)}": found ${n} times, expected ${times}. Nothing written.`); process.exit(1); }
  page = page.split(find).join(put);
}
console.log(`[import] ${WORDS.length} wordings changed`);

/* ---------------------------------------------------------------- styles and scripts to files */
const LEG = path.join(PUB, 'legacy');
rmSync(LEG, { recursive: true, force: true });
mkdirSync(path.join(LEG, 'css'), { recursive: true });
mkdirSync(path.join(LEG, 'js'), { recursive: true });
const hash = s => createHash('sha256').update(s).digest('hex').slice(0, 12);
let nCss = 0, nJs = 0, emd = 0;
page = page.replace(/<(script|style)((?:\s+id="[^"]*")?)>([\s\S]*?)<\/\1>/g, (all, tag, idAttr, body) => {
  const id = (idAttr.match(/id="([^"]*)"/) || [])[1] || '';
  if (tag === 'style') {
    /* the long dashes in the comments of the style sheets become short ones (no change to the look) */
    body = body.replace(/\/\*[\s\S]*?\*\//g, c => c.replace(/\u2014/g, () => (emd++, '-')));
    if (/\u2014/.test(body)) throw new Error('a long dash outside a comment in a style sheet');
    const name = `${id || 'page'}-${hash(body)}.css`;
    writeFileSync(path.join(LEG, 'css', name), body);
    nCss++;
    return `<link rel="stylesheet" href="/legacy/css/${name}"${idAttr}>`;
  }
  /* a long dash in a script is written as its code (the same character when the script runs) */
  body = body.replace(/\u2014/g, () => (emd++, '\\u2014'));
  const name = `${id || 'page'}-${hash(body)}.js`;
  writeFileSync(path.join(LEG, 'js', name), body);
  nJs++;
  return `<script src="/legacy/js/${name}"${idAttr}></script>`;
});
if (nCss !== 4 || nJs !== 14) { console.error(`[import] expected 4 style sheets and 14 scripts, found ${nCss} and ${nJs}.`); process.exit(1); }
if (/<script(?![^>]*\bsrc=)[^>]*>/.test(page) || /<style[\s>]/.test(page)) { console.error('[import] a style or script was left in the page.'); process.exit(1); }
if (/\u2014/.test(page)) { console.error('[import] a long dash was left in the page.'); process.exit(1); }

/* the bridge to the server runs first of all */
const bridge = readFileSync(path.join(PUB, 'sgms', 'bridge.js'));
const sgmsCss = readFileSync(path.join(PUB, 'sgms', 'sgms.css'));
const HEAD = '<meta charset="UTF-8">';
if (page.split(HEAD).length !== 2) { console.error('[import] <meta charset="UTF-8"> not found once.'); process.exit(1); }
page = page.replace(HEAD, `${HEAD}\n<!--SGMS_BOOT-->\n<script src="/sgms/bridge.js?v=${hash(bridge)}"></script>\n<link rel="stylesheet" href="/sgms/sgms.css?v=${hash(sgmsCss)}">`);

mkdirSync(path.join(ROOT, 'legacy'), { recursive: true });
writeFileSync(path.join(ROOT, 'legacy', 'page.html'), page);
writeFileSync(path.join(ROOT, 'src', 'lib', 'page-html.generated.ts'), '/* made by scripts/embed-page.mjs from legacy/page.html: do not edit */\nexport default ' + JSON.stringify(page) + ';\n');

/* ---------------------------------------------------------------- the rules, for the server
   The server checks each step with the same data the screens use: each Sub-component's rules, evaluation matrix and
   after-approval steps (CIPS_SPEC), and which kinds of applicant may apply (WHO, TY). Kept outside public/. */
const objectAt = (from, start) => {
  /* the object literal that starts at "start" (a "{"), read to its matching "}" */
  let depth = 0, q = '', i = start;
  for (; i < from.length; i++) {
    const ch = from[i];
    if (q) { if (ch === '\\') i++; else if (ch === q) q = ''; continue; }
    if (ch === "'" || ch === '"' || ch === '`') q = ch;
    else if (ch === '{') depth++;
    else if (ch === '}' && --depth === 0) break;
  }
  return vm.runInNewContext('(' + from.slice(start, i + 1) + ')');
};
const SRC_TEXT = readFileSync(SRC, 'utf8');
/* the object after "marker"; "after" names a unique text it follows, where the marker appears more than once */
const take = (name, marker, after = '') => {
  const from = after ? SRC_TEXT.indexOf(after) : 0, at = from < 0 ? -1 : SRC_TEXT.indexOf(marker, from);
  if (at < 0 || (!after && SRC_TEXT.indexOf(marker, at + 1) >= 0) || (after && SRC_TEXT.indexOf(after, from + 1) >= 0)) { console.error(`[import] ${name}: not found once in Version 3. Stopped.`); process.exit(1); }
  return objectAt(SRC_TEXT, SRC_TEXT.indexOf('{', at));
};
const RULES = {
  from: sha.slice(0, 20),
  spec: take('CIPS_SPEC', 'window.CIPS_SPEC = '),
  who: take('WHO', '  const WHO = {', '  const TY = {'),   /* the WHO of the short forms, after the kinds of entity */
  types: take('TY', '  const TY = {'),
  legacy: take('LEGACY', "  const LEGACY = { 'State Government body or agency'")
};
for (const c of ['1.1', '1.2', '1.3', '1.4', '2.1', '2.2', '2.3']) if (!RULES.spec[c] || !RULES.who[c]) { console.error(`[import] the rules of ${c} are missing. Stopped.`); process.exit(1); }
writeFileSync(path.join(ROOT, 'legacy', 'rules.json'), JSON.stringify(RULES));
console.log(`[import] legacy/rules.json: rules of ${Object.keys(RULES.spec).length - 1} Sub-components for the server`);
console.log(`[import] legacy/page.html ${(page.length / 1024).toFixed(0)} KB; ${nCss} style sheets and ${nJs} scripts in public/legacy (${emd} long dashes written another way)`);

/* ---------------------------------------------------------------- pictures, icon and the Guidelines */
const copy = (from, to) => { mkdirSync(path.dirname(to), { recursive: true }); copyFileSync(from, to); };
const walk = dir => existsSync(dir) ? readdirSync(dir).flatMap(f => { const p = path.join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; }) : [];
rmSync(path.join(PUB, 'assets'), { recursive: true, force: true });
rmSync(path.join(PUB, 'OG'), { recursive: true, force: true });
walk(path.join(HTML_DIR, 'assets')).forEach(f => copy(f, path.join(PUB, path.relative(HTML_DIR, f))));
copy(path.join(HTML_DIR, 'favicon.ico'), path.join(PUB, 'favicon.ico'));
writeFileSync(path.join(PUB, 'robots.txt'), 'User-agent: *\nAllow: /\n');

/* the Guidelines: on the publishing list (_publish/publish-list.txt) and linked from the page, as stage_publish.py does */
const rules = readFileSync(path.join(PORTAL, '_publish', 'publish-list.txt'), 'utf8').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'));
const glob = r => new RegExp('^' + r.split('*').map(s => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*') + '$');
const listed = rel => rules.some(r => (r.includes('*') ? glob(r).test(rel) : r === rel));
const text = readFileSync(SRC, 'utf8').replace(/window\.KV3_SIZES = \{.*?\};/s, '');
const linked = rel => [rel, rel.replace(/ /g, '%20'), encodeURI(rel)].some(f => text.includes(f));
let nOg = 0, ogBytes = 0;
for (const f of walk(path.join(PORTAL, 'OG'))) {
  const rel = path.relative(PORTAL, f).split(path.sep).join('/');
  if (!listed(rel) || !linked(rel)) continue;
  copy(f, path.join(PUB, rel)); nOg++; ogBytes += statSync(f).size;
}
console.log(`[import] ${nOg} Guidelines and Annexures (${(ogBytes / 1048576).toFixed(1)} MB), pictures and icon copied to public/`);
