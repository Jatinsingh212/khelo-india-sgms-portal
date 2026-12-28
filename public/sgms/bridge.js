/* Khelo India SGMS, Next.js version, stage 1: the bridge between the Version 3 screens and the server.
   The screens keep their records under a few names in the browser's storage (cipsApplications, cipsV3Regs, ...).
   Here those names are served from what the server sent for the person signed in (window.__SGMS_BOOT), and every
   change is sent to the server first: a change the server refuses is not kept, and the screen says why, in English
   and Hindi. Other settings (language, text size, display) stay in the browser as before.
   This file runs before every other script of the page. */
(function () {
  'use strict';
  var BOOT = window.__SGMS_BOOT || { demo: false, session: null, data: {}, versions: { apps: {}, regs: {} } };
  try { delete window.__SGMS_BOOT; } catch (e) { window.__SGMS_BOOT = undefined; }

  /* the records the server keeps; the first five are sent to it when they change */
  var SENT = { cipsApplications: 'applications', cipsV3Regs: 'registrations', cipsCalls: 'calls', cipsCallsLog: 'calllog', cipsIncubators: 'incubators' };
  var HELD = { cipsApplications: 1, cipsV3Regs: 1, cipsCalls: 1, cipsCallsLog: 1, cipsIncubators: 1, cipsOfficials: 1, cipsZones: 1, cipsNotices: 1, kv3FileIndex: 1 };
  var cache = {}, versions = { apps: {}, regs: {} }, current = null, appCount = 0;
  var turn = Promise.resolve();           /* the files of a visitor who has not signed in go one after the other */
  var confirmed = null, queued = false;   /* the applications as the server last accepted them; a step not yet sent */

  var P = Storage.prototype, rawGet = P.getItem, rawSet = P.setItem, rawRemove = P.removeItem;
  var local = null; try { local = window.localStorage; } catch (e) {}
  var isLocal = function (s) { return !!local && s === local; };

  var lang = function () { try { return rawGet.call(local, 'cipsLang') === 'hi' ? 'hi' : 'en'; } catch (e) { return 'en'; } };
  var T = function (en, hi) { return lang() === 'hi' ? (hi || en) : en; };
  var say = function (en, hi) {
    var m = T(en, hi);
    if (typeof window.toast === 'function') { try { window.toast(m); return; } catch (e) {} }
    var box = document.getElementById('sgmsSay');
    if (!box) { box = document.createElement('div'); box.id = 'sgmsSay'; box.className = 'sgms-say'; box.setAttribute('role', 'alert'); (document.body || document.documentElement).appendChild(box); }
    box.textContent = m;
  };

  /* the same order of keys every time, so a record read and written back unchanged is not sent */
  var canon = function (v) {
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().filter(function (k) { return v[k] !== undefined; }).map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}';
    return JSON.stringify(v === undefined ? null : v);
  };
  var parse = function (s, empty) { try { var x = s == null ? null : JSON.parse(s); return x == null ? empty : x; } catch (e) { return empty; } };
  var clean = function (x) { try { return window.v3Clean ? window.v3Clean(x) : x; } catch (e) { return x; } };

  /* own: asked while a step of this page waits. The same person stays at the desk of this page, also when another window has
     changed the desk since */
  function seed(b, own) {
    var d = b.data || {}, me = current;
    Object.keys(HELD).forEach(function (k) { cache[k] = d[k] == null ? null : JSON.stringify(d[k]); });
    confirmed = cache.cipsApplications; queued = false;
    versions = b.versions || { apps: {}, regs: {} };
    current = b.session || null; appCount = +b.appCount || 0;
    if (own && current && who(current) === who(me)) { current.desk = me.desk; current.role = me.role; }
    SGMS.demo = !!b.demo; SGMS.session = current;
    document.documentElement.classList.toggle('sgms-live', !b.demo);
  }

  /* ---------- talking to the server ---------- */
  var calls = 0;
  function call(method, url, body) {
    calls++;
    var x = new XMLHttpRequest();
    try {
      x.open(method, url, false);
      x.setRequestHeader('X-SGMS', '1');
      if (body !== undefined) x.setRequestHeader('Content-Type', 'application/json');
      x.send(body === undefined ? null : JSON.stringify(body));
    } catch (e) {
      return { ok: false, status: 0, en: 'The portal could not be reached. Check the connection and try again.', hi: 'पोर्टल से संपर्क नहीं हो सका। कनेक्शन जांचें और फिर से प्रयास करें।' };
    }
    var r = parse(x.responseText, null) || { ok: false, en: 'The portal could not complete this. Please try again.', hi: 'पोर्टल यह पूरा नहीं कर सका। कृपया फिर से प्रयास करें।' };
    r.status = x.status;
    return r;
  }
  function refused(r, stay) {
    window.v3LastRefusal = { en: r.en || '', hi: r.hi || '', at: Date.now(), files: !!r.files, status: r.status, unsure: !!r.unsure };
    if (r.status === 409 && r.conflict && !stay) {
      say(r.en, r.hi);
      setTimeout(function () { location.reload(); }, 1800);
      return;
    }
    if (!r.looked && (r.status === 401 || (stay && r.status === 403))) refresh();      /* who is signed in now: it can be somebody else, from another window */
    say(r.en || 'This change was not saved.', r.hi || 'यह परिवर्तन सहेजा नहीं गया।');
  }
  /* a file the portal did not take: { no: [the reason, in Hindi] }. The screens take it out of its box and show the reason there */
  var AWAY = { ok: false, status: 0, en: 'Check the connection and choose the file again.', hi: 'कनेक्शन जांचें और फ़ाइल फिर से चुनें।' };
  function notTaken(r) {
    if (r.status === 401) refresh(true);
    return { no: [r.en || 'Choose it again.', r.hi || 'इसे फिर से चुनें।'], away: !r.status || r.status >= 500 };
  }
  /* what the person now signed in may see. own: a step of this page waits for the answer; when the sign-in has ended, the page
     keeps its records, so that the step can be sent after signing in again ('out') */
  function refresh(own) {
    var r = call('GET', '/api/boot');
    if (!r || !r.ok) return false;
    if (own && current && !r.session) return 'out';
    seed(r, own);
    return true;
  }

  /* ---------- a change to one of the records ---------- */
  function byId(list) { var m = {}; (Array.isArray(list) ? list : []).forEach(function (x) { if (x && x.id) m[x.id] = x; }); return m; }
  /* the changes from "before" to "value", as the server takes them */
  function changes(key, before, value) {
    var ver = key === 'cipsApplications' ? versions.apps : versions.regs;
    var oldM = byId(parse(before, [])), now = parse(value, []), ups = [], dels = [], seen = {};
    (Array.isArray(now) ? now : []).forEach(function (rec) {
      if (!rec || !rec.id) return; seen[rec.id] = 1;
      var old = oldM[rec.id];
      if (!old || canon(clean(old)) !== canon(rec)) ups.push({ record: rec, version: ver[rec.id] == null ? null : ver[rec.id] });
    });
    Object.keys(oldM).forEach(function (id) { if (!seen[id]) dels.push({ id: id, version: ver[id] == null ? null : ver[id] }); });
    if (!ups.length && !dels.length) return null;
    var b = { upserts: ups, deletes: dels };
    if (current && current.desk) b.desk = current.desk;      /* the desk of this page: another window can stand at another one */
    return b;
  }
  function keepVersions(key, r) {
    if (!r.versions) return;
    var v = key === 'cipsApplications' ? versions.apps : versions.regs;
    Object.keys(r.versions).forEach(function (id) { if (r.versions[id] == null) delete v[id]; else v[id] = r.versions[id]; });
  }

  /* Applications: one step of the workflow is written by the screens in a few saves (the step, then its amount, marks
     or after-approval record). They are sent together, once the screens have finished the step, so the server checks
     the whole step at once. A new application is sent at once, so the screens can tell whether it was saved.
     stay: the screen that took the step waits for the answer (sendNow) and stays as it is when it is refused. */
  var who = function (s) { return s ? [s.kind, s.email, s.office].join(' ') : ''; };
  var doubts = [], stale = '', leaving = 0;      /* steps whose answer was lost on its way; the application whose form on the screen is older than its record; until when the page is about to load again */
  /* the server holds these records just as they were sent (it keeps every text in the form the screens read) */
  function holds(ups) {
    var has = byId(parse(cache.cipsApplications, []));
    return ups.every(function (u) { var a = has[u.record.id]; return !!a && canon(clean(a)) === canon(clean(parse(JSON.stringify(u.record), null))); });
  }
  var ids = function (ups) { return ups.map(function (u) { return u.record.id; }).sort().join(' '); };
  /* the same step with the same entries: equal but for the times and the numbers under which the files were kept */
  var bare = function (ups) { return ups.map(function (u) { return canon(clean(parse(JSON.stringify(u.record), null))).replace(/"\d{4}-\d\d-\d\dT[\d:.]+Z"/g, '0').replace(/"k":"[^"]*"/g, '"k":0'); }).join(); };
  /* pressed before on the same record, without an answer. Once the record has changed, it is known whether that step arrived */
  var inDoubt = function (ups) { return doubts.filter(function (d) { return ids(d) === ids(ups) && d[0].version === ups[0].version; }); };
  /* these applications are certain again; a doubt about another one stays */
  var settled = function (ups) { doubts = doubts.filter(function (d) { return ids(d) !== ids(ups); }); };
  var UNSURE = ['The portal could not be reached, so it is not certain that this was saved. Check the connection and press the button again: nothing is entered twice.', 'पोर्टल से संपर्क नहीं हो सका, इसलिए यह निश्चित नहीं है कि यह सहेजा गया। कनेक्शन जांचें और बटन फिर से दबाएं: कुछ भी दो बार दर्ज नहीं होगा।'];
  /* A step sent with sendNow was not taken. True when the server holds it after all (only the answer was lost). Otherwise the
     form stays, and r says what is known and what to do (unsure: it can have been saved). r.leave: the page is loaded again,
     because it no longer fits what the server holds */
  function lookAt(r, ups) {
    var me = who(current), id = ids(ups), before = inDoubt(ups), lost = !r.status || r.status >= 500, changed = r.status === 409 && r.conflict;
    var tell = function (en, hi, unsure, leave) { r.en = en; r.hi = hi; r.unsure = !!unsure; r.leave = !!leave; return false; };
    r.looked = true;
    if (r.status !== 401 && !lost && !changed && r.status !== 403 && !before.length) return false;
    if (lost) doubts.push(ups);            /* the server may still take it, or have it already */
    var doubt = lost || before.length > 0, seen = r.status === 401 ? 'out' : refresh(true);
    if (seen === 'out') return doubt
      ? tell('Your sign-in has ended, and it is not certain that what you sent before was saved. Sign in again in another window of this browser, then press the button here again: nothing is entered twice.', 'आपका साइन इन समाप्त हो गया है, और यह निश्चित नहीं है कि आपने पहले जो भेजा था, वह सहेजा गया। इसी ब्राउज़र की दूसरी विंडो में फिर से साइन इन करें, फिर यहां बटन दोबारा दबाएं: कुछ भी दो बार दर्ज नहीं होगा।', true)
      : tell('Your sign-in has ended. Sign in again in another window of this browser, then press the button here again. Your entries stay on this page.', 'आपका साइन इन समाप्त हो गया है। इसी ब्राउज़र की दूसरी विंडो में फिर से साइन इन करें, फिर यहां बटन दोबारा दबाएं। आपकी प्रविष्टियां इस पृष्ठ पर बनी रहेंगी।');
    if (!seen) return doubt ? tell(UNSURE[0], UNSURE[1], true)
      : changed ? tell('The portal could not be reached. Check the connection and press the button again. Your entries stay on this page.', 'पोर्टल से संपर्क नहीं हो सका। कनेक्शन जांचें और बटन फिर से दबाएं। आपकी प्रविष्टियां इस पृष्ठ पर बनी रहेंगी।') : false;
    var other = who(current) !== me, kept = holds(ups) ? ups : before.filter(holds)[0];
    if (kept) {
      settled(ups);
      if (bare(kept) !== bare(ups)) return tell('What you sent before was saved. What you entered now was not saved. The page will now load again.', 'आपने पहले जो भेजा था, वह सहेजा जा चुका है। अभी की प्रविष्टि सहेजी नहीं गई। पृष्ठ अब फिर से खुलेगा।', true, true);
      if (other) return tell('This was saved. Another person is now signed in, from another window of this browser. The page will now load again.', 'यह सहेजा जा चुका है। इस ब्राउज़र की दूसरी विंडो से अब कोई दूसरा व्यक्ति साइन इन है। पृष्ठ अब फिर से खुलेगा।', true, true);
      SGMS.earlier = kept !== ups;
      return true;
    }
    if (other) return doubt
      ? tell('Another person is now signed in, from another window of this browser. The page will now load again. After signing in again, check whether your entry has arrived.', 'इस ब्राउज़र की दूसरी विंडो से अब कोई दूसरा व्यक्ति साइन इन है। पृष्ठ अब फिर से खुलेगा। फिर से साइन इन करने के बाद देखें कि आपकी प्रविष्टि पहुंची है या नहीं।', true, true)
      : tell('Another person is now signed in, from another window of this browser, so this was not saved. The page will now load again.', 'इस ब्राउज़र की दूसरी विंडो से अब कोई दूसरा व्यक्ति साइन इन है, इसलिए यह सहेजा नहीं गया। पृष्ठ अब फिर से खुलेगा।', false, true);
    if (ups.some(function (u) { return versions.apps[u.record.id] !== u.version; })) {
      /* the record has changed. The form of an applicant can be sent again with the record as it is now; an officer sees the
         record as it is now before the step is taken again */
      if (doubt) return tell('This application was changed in the meantime. The page will now load the latest version: check there whether your entry has arrived.', 'इस बीच यह आवेदन बदल गया है। पृष्ठ अब नवीनतम संस्करण खोलेगा: वहां देखें कि आपकी प्रविष्टि पहुंची है या नहीं।', true, true);
      if (changed && current.kind === 'applicant') { stale = id; return tell('This application was changed in the meantime, by an office or in another window. Your entries stay on this page: press the button again to send them.', 'इस बीच किसी कार्यालय ने या दूसरी विंडो में यह आवेदन बदला गया है। आपकी प्रविष्टियां इस पृष्ठ पर बनी हैं: उन्हें भेजने के लिए बटन फिर से दबाएं।'); }
    } else if (lost) return tell('The portal did not answer, and so far this is not saved. Press the button again: nothing is entered twice.', 'पोर्टल से उत्तर नहीं मिला और अब तक यह सहेजा नहीं गया है। बटन फिर से दबाएं: कुछ भी दो बार दर्ज नहीं होगा।', true);
    if (changed || stale === id) r.leave = true;         /* the step does not fit the record any more */
    return false;
  }
  function flushApps(isNew, stay) {
    queued = false; SGMS.earlier = false;
    if (Date.now() < leaving) { cache.cipsApplications = confirmed; return false; }      /* the page is about to load again: what it shows no longer counts */
    var value = cache.cipsApplications, body = changes('cipsApplications', confirmed, value);
    if (!body) { confirmed = value; return true; }
    var r = call('POST', '/api/data/applications', body);
    if (!r.ok) {
      /* the answer to a new application can be lost on its way. The portal's own list then says whether it has arrived; for
         a number the portal gave out, a conflict can only mean that it had arrived already */
      if (isNew && (!r.status || r.status >= 500 || r.status === 409)) {
        var asked = refresh(), has = byId(parse(cache.cipsApplications, []));
        if (asked && body.upserts.every(function (u) { return has[u.record.id]; })) return true;
        r.unsure = !asked;
        if (r.unsure && r.status === 409) { r.en = 'The portal could not be reached. Check the connection and try again.'; r.hi = 'पोर्टल से संपर्क नहीं हो सका। कनेक्शन जांचें और फिर से प्रयास करें।'; }
      }
      if (!isNew && stay) { if (lookAt(r, body.upserts)) return true; stay = !r.leave; }
      cache.cipsApplications = confirmed;
      if (!isNew && !stay) leaving = Date.now() + 5000;
      refused(r, isNew || stay);
      /* the screens showed the step as taken: they are shown again as the server holds them. A new application, and a step
         sent with sendNow, stay on the page, which says that it was not saved: nothing entered there is lost, and it can
         be sent again */
      if (!isNew && !stay && !(r.status === 409 && r.conflict)) setTimeout(function () { location.reload(); }, 2500);
      return false;
    }
    keepVersions('cipsApplications', r);
    confirmed = value; settled(body.upserts);
    if (stale === ids(body.upserts)) stale = '';
    return true;
  }
  var flush = function () { if (queued) flushApps(); };
  function writeApps(value) {
    cache.cipsApplications = value;
    var had = byId(parse(confirmed, [])), isNew = (parse(value, []) || []).some(function (x) { return x && x.id && !had[x.id]; });
    if (isNew) { flushApps(true); return; }
    if (!queued) { queued = true; Promise.resolve().then(flush); }
  }

  function write(key, value) {
    if (!SENT[key]) { cache[key] = value; return; }
    if (key === 'cipsApplications') { writeApps(value); return; }
    var before = cache[key], body = null;
    if (key === 'cipsV3Regs') {
      body = changes(key, before, value);
      if (!body) { cache[key] = value; return; }
    } else {
      if (canon(clean(parse(before, null))) === canon(parse(value, null))) { cache[key] = value; return; }
      body = { value: parse(value, null) };
    }
    var r = call('POST', '/api/data/' + SENT[key], body);
    if (!r.ok) { refused(r); return; }
    keepVersions(key, r);
    cache[key] = value;
  }

  P.getItem = function (k) {
    k = String(k);
    if (HELD[k] && isLocal(this)) return Object.prototype.hasOwnProperty.call(cache, k) ? cache[k] : null;
    return rawGet.call(this, k);
  };
  P.setItem = function (k, v) {
    k = String(k); v = String(v);
    if (HELD[k] && isLocal(this)) { write(k, v); return; }
    rawSet.call(this, k, v);
    if (k === 'cipsLang' && isLocal(this)) document.cookie = 'sgms_lang=' + (v === 'hi' ? 'hi' : 'en') + '; path=/; max-age=31536000; samesite=lax';
  };
  P.removeItem = function (k) {
    k = String(k);
    if (HELD[k] && isLocal(this)) { write(k, null); return; }
    rawRemove.call(this, k);
  };
  /* records kept in this browser by an earlier copy of the portal are not used, and are removed */
  try { Object.keys(HELD).forEach(function (k) { rawRemove.call(local, k); }); } catch (e) {}

  /* ---------- signing in and out ---------- */
  var outTimer = 0;
  var same = function (a, b) { return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase(); };
  var matches = function (email, role) { var s = current; return !!s && (role ? s.kind === 'official' && s.role === role : s.kind === 'applicant' && same(s.email, email)); };

  var SGMS = window.SGMS = {
    demo: false, session: null,
    /* the screens start a session: only for the person the server has signed in (or the demonstration applicant) */
    assume: function (name, email, role) {
      flush();
      if (outTimer) { clearTimeout(outTimer); outTimer = 0; }
      if (matches(email, role)) return true;
      var r = call('POST', '/api/auth/assume', { name: name, email: email, role: role || null });
      if (!r.ok) { refused(r); return false; }
      if (r.changed || !matches(email, role)) refresh();
      return true;
    },
    /* the step just written goes to the server at once; false when it was refused: the reason is on the screen, and the
       form stays as it is, with its figures and files. earlier: the server had it already, from the time before */
    earlier: false,
    sendNow: function () { return queued ? flushApps(false, true) : true; },
    /* a step on this application was sent before without an answer: what to say while the portal cannot be reached */
    unsure: function (id) { return inDoubt([{ record: { id: id }, version: versions.apps[id] }]).length ? UNSURE : null; },
    /* the records as they stand on the server now, fetched while a list is read; the page does not wait. The answer is not
       used when something was saved or somebody signed in or out in the meantime, or when free() says no.
       changed() runs only when something is new */
    again: function (free, changed) {
      if (queued || outTimer || !current || typeof fetch !== 'function') return;
      var n = calls, who = current, apps = cache.cipsApplications, regs = cache.cipsV3Regs;
      fetch('/api/boot', { headers: { 'X-SGMS': '1' }, credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (r) {
        var s = r && r.ok && r.session;
        if (!s || n !== calls || queued || outTimer || current !== who || s.kind !== who.kind || s.role !== who.role || !same(s.email, who.email) || !free()) return;
        seed(r);
        if (cache.cipsApplications !== apps || cache.cipsV3Regs !== regs) changed();
      }).catch(function () {});
    },
    /* the screens signed out; a desk change signs in again at once, and then nothing is sent */
    loggedOut: function () {
      flush();
      if (outTimer) clearTimeout(outTimer);
      outTimer = setTimeout(function () { outTimer = 0; call('POST', '/api/auth/signout', {}); refresh(); }, 0);
    },
    desk: function (office, desk) {
      flush();
      var r = call('POST', '/api/auth/desk', { office: office, desk: desk });
      if (!r.ok) { refused(r); return null; }
      refresh();
      return { name: r.name, email: r.email };
    },
    officialSignIn: function (email, password) {
      var r = call('POST', '/api/auth/official', { email: email, password: password });
      if (r.ok) refresh();
      return r;
    },
    requestOtp: function (mobile) { return call('POST', '/api/auth/otp', { mobile: mobile }); },
    verifyOtp: function (mobile, otp) {
      var r = call('POST', '/api/auth/verify', { mobile: mobile, otp: otp });
      if (r.ok) refresh();
      return r;
    },
    submitRegistration: function (form) {
      var r = call('POST', '/api/registrations', form);
      if (r.ok && r.reg) {
        var list = parse(cache.cipsV3Regs, []), i = -1;
        list.forEach(function (x, j) { if (x && x.id === r.reg.id) i = j; });
        if (i >= 0) list[i] = r.reg; else list.push(r.reg);
        cache.cipsV3Regs = JSON.stringify(list); versions.regs[r.reg.id] = r.version || 1;
      }
      return r;
    },
    nextAppId: function (code) {
      var r = call('POST', '/api/applications/next-id', { code: code });
      if (!r.ok) { refused(r); return ''; }
      return r.id;
    },
    /* an uploaded file goes to the server; the answer is its entry in the list of files, or the reason why it was not taken */
    uploading: 0,
    upload: function (file) {
      SGMS.uploading++;
      var go = function () { return fetch('/api/files', {
        method: 'POST', body: file, credentials: 'same-origin',
        headers: { 'X-SGMS': '1', 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent(file.name || 'file'), 'X-Last-Modified': String(file.lastModified || '') }
      }).then(function (res) { return res.json().then(function (j) { j.status = res.status; return j; }); })
        .then(function (j) { return j.ok && j.file ? j.file : notTaken(j); }, function () { return notTaken(AWAY); }); };
      /* a visitor who has not signed in is known to the server from the first file on: the files go one after the other,
         so that all of them belong to the same visitor */
      return (current ? go() : (turn = turn.then(go)))
        .then(function (x) { SGMS.uploading--; return x; });
    },
    /* the after-approval screens take a file as they act (a condition's evidence, a report, an inspection report):
       it is sent at once, and what is kept on the record names it on the server */
    uploadNow: function (file) {
      var x = new XMLHttpRequest(), r;
      try {
        x.open('POST', '/api/files', false);
        x.setRequestHeader('X-SGMS', '1');
        x.setRequestHeader('Content-Type', 'application/octet-stream');
        x.setRequestHeader('X-File-Name', encodeURIComponent(file.name || 'file'));
        x.setRequestHeader('X-Last-Modified', String(file.lastModified || ''));
        x.send(file);
        r = parse(x.responseText, null) || {}; r.status = x.status;
      } catch (e) { r = AWAY; }
      if (!r.ok || !r.file) return notTaken(r);
      return { name: r.file.n, size: r.file.s, at: r.file.at, k: r.file.k };
    },
    /* the notices of the Department; adding one, and taking one off the page. The answer says whether the server took it */
    notices: function () { return parse(cache.cipsNotices, {}); },
    changeNotice: function (method, url, body) {
      var r = call(method, '/api/notices' + url, body);
      if (r.ok) cache.cipsNotices = JSON.stringify(r.notices); else if (r.status === 401 || r.status === 403) refresh(true);
      return r;
    },
    fileUrl: function (key) { return '/api/files/' + encodeURIComponent(key); },
    /* the reason the server last refused a change, if it was just now, to show with the screen's own message */
    lastReason: function () { var r = window.v3LastRefusal; return r && typeof r === 'object' && r.at && Date.now() - r.at < 10000 && (r.en || r.hi) ? T(r.en, r.hi) + ' ' : ''; },
    /* the demonstration's "Clear all applications": how many the server holds, and clearing them there */
    appCount: function () { return appCount; },
    clearAll: function () {
      flush();
      var r = call('POST', '/api/demo/clear', {});
      if (!r.ok) { refused(r); return 0; }
      cache.cipsApplications = '[]'; confirmed = '[]'; versions.apps = {}; appCount = 0;
      return r.n || 0;
    }
  };
  seed(BOOT);
  try { var lv = rawGet.call(local, 'cipsLang'); if (lv) document.cookie = 'sgms_lang=' + (lv === 'hi' ? 'hi' : 'en') + '; path=/; max-age=31536000; samesite=lax'; } catch (e) {}

  /* ---------- after a reload: the person signed in stays signed in ---------- */
  var asked = location.hash;          /* the page asked for, before the screens send a signed-out visitor home */
  var restore = function () {
    var s = current; if (!s) return;
    try {
      if (s.kind === 'official' && typeof window.v3SwitchDesk === 'function') window.v3SwitchDesk(s.office, s.desk, 'nofocus');
      else if (s.kind === 'applicant' && typeof window.startSession === 'function') { window.__v3RegId = s.regId || null; window.startSession(s.name, s.email, null); }
      /* the screens open My Applications and the Dashboard only for someone signed in, so they are opened here */
      var own = /^#\/(myapps|dashboard)$/.exec(asked || '');
      if (own && typeof window.navigateTo === 'function') window.navigateTo(s.kind === 'official' ? 'dashboard' : 'myapps');
      else if (asked && asked.length > 2 && location.hash !== asked) location.hash = asked;
    } catch (e) { if (window.console) console.error('SGMS restore', e); }
  };
  document.addEventListener('DOMContentLoaded', function () { setTimeout(restore, 0); });
})();
