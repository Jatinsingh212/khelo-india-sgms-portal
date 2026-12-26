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
  var HELD = { cipsApplications: 1, cipsV3Regs: 1, cipsCalls: 1, cipsCallsLog: 1, cipsIncubators: 1, cipsOfficials: 1, kv3FileIndex: 1 };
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

  function seed(b) {
    var d = b.data || {};
    Object.keys(HELD).forEach(function (k) { cache[k] = d[k] == null ? null : JSON.stringify(d[k]); });
    confirmed = cache.cipsApplications; queued = false;
    versions = b.versions || { apps: {}, regs: {} };
    current = b.session || null; appCount = +b.appCount || 0;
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
    if (r.status === 401 || (stay && r.status === 403)) refresh();      /* who is signed in now: it can be somebody else, from another window */
    say(r.en || 'This change was not saved.', r.hi || 'यह परिवर्तन सहेजा नहीं गया।');
  }
  /* a file the portal did not take: { no: [the reason, in Hindi] }. The screens take it out of its box and show the reason there */
  var AWAY = { ok: false, status: 0, en: 'Check the connection and choose the file again.', hi: 'कनेक्शन जांचें और फ़ाइल फिर से चुनें।' };
  function notTaken(r) {
    if (r.status === 401) refresh();
    return { no: [r.en || 'Choose it again.', r.hi || 'इसे फिर से चुनें।'] };
  }
  /* what the person now signed in may see */
  function refresh() {
    var r = call('GET', '/api/boot');
    if (r && r.ok) seed(r);
    return r && r.ok;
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
    return ups.length || dels.length ? { upserts: ups, deletes: dels } : null;
  }
  function keepVersions(key, r) {
    if (!r.versions) return;
    var v = key === 'cipsApplications' ? versions.apps : versions.regs;
    Object.keys(r.versions).forEach(function (id) { if (r.versions[id] == null) delete v[id]; else v[id] = r.versions[id]; });
  }

  /* Applications: one step of the workflow is written by the screens in a few saves (the step, then its amount, marks
     or after-approval record). They are sent together, once the screens have finished the step, so the server checks
     the whole step at once. A new application is sent at once, so the screens can tell whether it was saved. */
  function flushApps(isNew) {
    queued = false;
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
      cache.cipsApplications = confirmed;
      refused(r, isNew);
      /* the screens showed the step as taken: they are shown again as the server holds them. A new application stays on
         its page, which says that it was not saved: nothing entered there is lost, and it can be sent again */
      if (!isNew && !(r.status === 409 && r.conflict)) setTimeout(function () { location.reload(); }, 2500);
      return false;
    }
    keepVersions('cipsApplications', r);
    confirmed = value;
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
