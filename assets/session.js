/* ============================================================================
   MISMO Resources — shared sign-in
   ----------------------------------------------------------------------------
   One file, loaded by every tool on resources.mismo.org:

       <script src="/assets/session.js"></script>
       <div id="rs-account"></div>          (where the indicator should appear)

   Every tool is served from the same origin, so a session stored here is visible
   to all of them. That is what makes one sign-in carry across tools: sign in on
   the Hub and the Glossary already knows who you are.

   What it stores, in localStorage under 'resources:session':
       { token, name, email, access: {hub:'admin', ...}, platformAdmin, expiresAt }
   localStorage rather than sessionStorage because sessionStorage is private to
   one tab, and a sign-in that did not follow you into a new tab would not feel
   like one sign-in. The token expires after eight hours regardless (four before relay request 10), and signing
   out removes it everywhere at once.

   The token proves who someone is. It is not what decides what they may do: the
   relay looks that up afresh on every request. The access map kept here is only
   for showing the right controls — a stale one can show a button the relay will
   then refuse, never the other way round.

   Public API — window.ResourcesSession:
       current()            the session, or null
       token()              the bearer token, or null
       refreshAccess(list)  ask the relay about several tools; correct the saved copy
       requireAccess(p,o)   gate a page: resolves with the role, or shows the refusal.
                            o.toolName names it on screen ("the Sponsorship Portal");
                            o.gated (default true) sends Cancel/Close back to the home
                            page, since a gated page has nothing to show without it.
                            A gated screen covers the WHOLE page (layout C, Sept 2026):
                            navy panel with the logo and the tool's name, the sign-in on
                            the right, nothing of the tool visible behind it.
                            o.title / o.eyebrow: the panel's heading and the small line
                            above it (default: the tool name, and the page's masthead
                            eyebrow). <html data-rs-gate> on a page hides it until
                            requireAccess has decided, so nothing flashes first.
       role(project)        'admin' | 'staff' | 'view' | null for this person
       canEdit(project)     true if they may save changes there (admin or staff)
       isAdmin()            admin on any tool
       isPlatformAdmin()    may edit who has access, across every tool
       signIn(opts)         opens the sign-in screen; resolves with the session
                            opts.reason: 'expired' | 'no-access' | undefined
       signOut()
       onChange(fn)         called whenever the session starts, ends or changes
       mount(el)            renders the account indicator into el
   ========================================================================== */
(function () {
  'use strict';
  if (window.ResourcesSession) return;           // loaded twice: keep the first

  var RELAY_URL = 'https://rgvdi67cg27o5kcmiytcqbqnrm0hmztx.lambda-url.us-east-1.on.aws';
  /* Wake the relay the moment a page starts (Perry, 7 Oct 2026). It is a Lambda function: after a quiet spell its
     first answer pays a cold start, and every page's first data read waits on it. This request costs nothing to the
     page (no answer is read, so no CORS is needed) and has the relay warming while the page and its fonts load. */
  try { fetch(RELAY_URL + '/version', { mode: 'no-cors', cache: 'no-store', keepalive: true }).catch(function () {}); } catch (e) {}

  /* The MISMO logo leads home, on every page that loads this file (Perry, 7 Oct 2026). Each tool draws its logo in a
     plate (.logoplate or .plate); the plate becomes a link to the home page, keeping its classes so it looks exactly
     the same, and grows a little on hover to show it can be clicked. A plate already inside a link is left alone. */
  (function () {
    var css = '[data-rs-home]{text-decoration:none;color:inherit;cursor:pointer;transition:transform .15s ease;transform-origin:left center}' +
      '[data-rs-home]:hover,[data-rs-home]:focus-visible{transform:scale(1.06)}[data-rs-home]:focus-visible{outline:2px solid #50a4db;outline-offset:3px}';
    function link() {
      var plate = Array.prototype.find.call(document.querySelectorAll('.logoplate, .plate'), function (e) {
        return e.querySelector('svg[aria-label^="MISMO"], img[alt^="MISMO"]'); });
      if (!plate) return false;
      if (plate.hasAttribute('data-rs-home')) return true;
      if (plate.tagName === 'A' || plate.closest('a')) { (plate.tagName === 'A' ? plate : plate.closest('a')).setAttribute('data-rs-home', ''); return true; }
      var a = document.createElement('a');
      for (var i = 0; i < plate.attributes.length; i++) a.setAttribute(plate.attributes[i].name, plate.attributes[i].value);
      a.href = '/'; a.setAttribute('data-rs-home', ''); a.setAttribute('aria-label', 'MISMO Resources home'); a.title = 'MISMO Resources home';
      while (plate.firstChild) a.appendChild(plate.firstChild);
      plate.parentNode.replaceChild(a, plate);
      return true;
    }
    function go() {
      if (!document.getElementById('rs-home-css')) { var st = document.createElement('style'); st.id = 'rs-home-css'; st.textContent = css; (document.head || document.documentElement).appendChild(st); }
      if (link()) return;
      /* a few tools draw their header after loading: watch briefly for the plate */
      var mo = new MutationObserver(function () { if (link()) mo.disconnect(); });
      mo.observe(document.documentElement, { childList: true, subtree: true });
      setTimeout(function () { mo.disconnect(); }, 8000);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  })();
  var LOGIN_PROJECT = 'hub';                     // sign-in is global; any project path works
  /* Where "Ask for access" writes to. A person who has been refused cannot be shown the
     administrator list — they cannot read it — so the address is named here instead. */
  var ACCESS_CONTACT = 'info@mismo.org';
  var KEY = 'resources:session';

  /* Every tool the menu lists. A tool someone cannot use is still shown, as "No
     access", so a read-only page has an explanation rather than looking broken. */
  /* Only tools registered in _internal/projects.json belong here. A tool listed before
     the relay knows it shows a permission that governs nothing. Files (hub-files) is
     left out on purpose: it is storage behind the Hub, not somewhere you go. */
  /* Every tool with its own access. The real list is /assets/tools.json, which the admin
     panel's People & Access reads too, so a tool added there appears in both (Perry, 1 Oct
     2026). This copy is only the fallback for a page that can't read that file. */
  var TOOLS = [
    { key: "hub", name: "Initiative Hub", path: "/initiative-hub/", group: "Standards & Tools" },
    { key: "glossary", name: "Business Glossary Console", path: "/glossary/console/", group: "Standards & Tools" },
    { key: "hub-requests", name: "Work Requests", path: "/initiative-hub/work-requests.html", group: "Standards & Tools" },
    { key: "qr", name: "QR Code Manager", path: "/qr/", group: "Standards & Tools" },
    { key: "summit-hq", name: "Summit HQ", path: "/summit-hq/", group: "Planning" },
    { key: "website-migration", name: "Website Migration HQ", path: "/website-migration/", group: "Planning" },
    { key: "iif-hq", name: "IIF Planning HQ", path: "/iif-hq/", group: "Planning" },
    { key: "member-360", name: "Member 360", path: "/member-360/", group: "Planning" },
    { key: "cms", name: "Certification Management System", path: "/cms/", group: "Certification" },
    { key: "sponsorship", name: "Sponsorship Portal", path: "/sponsorship/", group: "Sponsorship" },
    { key: "so-phoenix", name: "Phoenix Oversight Group LLC", path: "/contractor-hq/", group: "Contractor HQ" },
    { key: "so-actualize", name: "Actualize Consulting LLC", path: "/contractor-hq/", group: "Contractor HQ" },
    { key: "so-trex", name: "Tidgewell Results eXperience LLC", path: "/contractor-hq/", group: "Contractor HQ" },
    { key: "so-falcon", name: "Falcon Capital Advisors LLC", path: "/contractor-hq/", group: "Contractor HQ" },
    { key: "so-trudigital", name: "TruDigital Mortgage Solutions LLC", path: "/contractor-hq/", group: "Contractor HQ" },
    { key: "so-vianteye", name: "Viant Eye LLC", path: "/contractor-hq/", group: "Contractor HQ" }
  ];
  function useToolList(list) {
    var ok = (list || []).filter(function (t) { return t && /^[a-z0-9-]{1,40}$/.test(t.key) && t.label && t.group && !t.archived; });   /* an archived tool keeps its access on record but is left out of the menu (CN-414, Dec 8, 2026) */
    if (!ok.length) return;
    TOOLS = ok.map(function (t) { return { key: t.key, name: t.menu || t.label, path: t.path || '', group: t.group }; });
    renderAll();
  }
  try {
    fetch('/assets/tools.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j && j.tools) useToolList(j.tools); }, function () {});
  } catch (e) {}

  /* The MISMO wordmark, for the whole-page sign-in. Inline so the screen draws at once. */
  var LOGO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 708 108" role="img" aria-label="MISMO"><g transform="translate(0.000000,108.000000) scale(0.100000,-0.100000)" fill="#0f314c"><path d="M5917 1065 c-169 -46 -279 -153 -335 -323 -21 -65 -25 -96 -25 -197 0 -101 4 -132 25 -197 57 -172 168 -280 335 -323 84 -22 723 -22 808 0 222 58 355 253 355 520 0 270 -132 459 -361 520 -74 20 -730 20 -802 0z m692 -320 c57 -33 76 -84 76 -200 0 -116 -19 -167 -76 -200 -32 -19 -52 -20 -294 -20 -297 0 -307 2 -346 83 -30 61 -31 198 -2 262 41 93 68 100 368 97 219 -2 243 -4 274 -22z M0 545 l0 -515 225 0 225 0 2 296 3 296 116 -294 116 -293 197 0 198 0 119 295 118 295 1 -297 0 -298 225 0 225 0 0 515 0 515 -337 -2 -338 -3 -104 -264 c-80 -204 -107 -260 -113 -245 -5 10 -52 129 -106 264 l-98 245 -337 3 -337 2 0 -515z M1892 1044 l-22 -15 0 -483 c0 -455 1 -484 18 -499 16 -15 48 -17 246 -17 128 0 235 4 246 10 32 17 34 57 4 95 -33 44 -64 143 -64 206 l0 49 203 0 c191 0 205 -1 222 -20 10 -11 34 -24 54 -30 49 -13 586 -13 612 0 22 12 26 62 7 78 -8 6 -174 15 -413 21 -502 15 -549 23 -628 110 -43 48 -57 93 -57 187 0 82 19 156 55 208 30 44 32 77 7 99 -27 25 -456 25 -490 1z M3716 1044 c-23 -22 -20 -31 19 -77 43 -49 78 -155 73 -218 l-3 -44 -204 -3 c-194 -2 -205 -1 -218 17 -24 35 -78 41 -355 41 -255 0 -269 -1 -288 -20 -27 -27 -26 -58 3 -70 12 -5 202 -14 422 -19 421 -12 476 -18 555 -62 92 -51 132 -159 111 -299 -12 -77 -34 -129 -77 -179 -23 -28 -25 -36 -16 -57 l12 -24 215 0 215 0 2 306 3 306 120 -303 120 -304 197 -3 196 -2 118 296 119 297 3 -296 2 -297 225 0 225 0 0 515 0 515 -338 0 -337 0 -104 -265 c-58 -146 -106 -263 -108 -261 -2 2 -50 120 -107 262 l-104 259 -340 3 c-300 2 -342 0 -356 -14z"/></g><g transform="translate(0.000000,108.000000) scale(0.100000,-0.100000)" fill="#50a4db"><path d="M2485 1046 c-44 -20 -111 -94 -136 -151 -27 -60 -37 -198 -20 -263 13 -48 68 -115 114 -138 64 -34 162 -43 562 -55 239 -6 405 -15 413 -21 19 -16 15 -66 -7 -78 -26 -13 -563 -13 -612 0 -20 6 -44 19 -54 30 -17 19 -31 20 -222 20 l-203 0 0 -49 c0 -81 34 -172 86 -230 78 -87 31 -81 672 -81 l568 0 46 29 c79 50 122 121 139 231 21 140 -19 248 -111 299 -79 44 -134 50 -555 62 -220 5 -410 14 -422 19 -29 12 -30 43 -3 70 19 19 33 20 288 20 277 0 331 -6 355 -41 13 -18 24 -19 218 -17 l204 3 3 44 c4 60 -31 168 -70 215 -17 21 -52 52 -77 67 l-45 29 -550 0 c-440 -1 -557 -3 -581 -14z"/></g></svg>';

  /* A page that shows nothing without access marks itself <html data-rs-gate>; it is
     kept hidden until requireAccess has decided, so the tool never flashes before the
     sign-in or the refusal covers it. The timer is only a backstop for a page that
     forgets to call requireAccess: the whole-page screen is opaque anyway. */
  var root = document.documentElement;
  if (root.hasAttribute('data-rs-gate')) {
    root.classList.add('rs-wait');
    setTimeout(function () { root.classList.remove('rs-wait'); }, 8000);
  }
  function unwait() { root.classList.remove('rs-wait'); }

  var listeners = [];
  var expiryTimer = null;

  /* ---------- storage ---------- */
  /* Who was signed in on this page most recently, kept in memory only. An expired session
     is deleted from storage the moment it is read, and without this the "Your session
     expired while you were working" window opened with an empty email field, asking the
     person to type who they are to finish a save they had just started. */
  var lastKnown = null;
  function read() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!s || !s.token || !s.expiresAt) return null;
      lastKnown = { name: s.name, email: s.email };
      if (Date.parse(s.expiresAt) <= Date.now()) {
        if (s.viewAs && localStorage.getItem(OWN)) { restoreOwn(); return read(); }   /* View as ran out: your own session again */
        localStorage.removeItem(KEY); return null;
      }
      return s;
    } catch (e) { return null; }
  }
  function write(s) {
    if (!s) { try { var cur = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (cur && cur.viewAs && localStorage.getItem(OWN)) { restoreOwn(); location.reload(); return; } } catch (e) {} }
    try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY); } catch (e) {}
    changed();
  }
  /* ---------- View as (relay request 9; Perry, 9 Oct 2026) ----------
     An administrator sees the site as someone else: read-only (the relay refuses every save), 30 minutes, recorded in
     Activity. Their own session is set aside under OWN and comes back on Stop, when the 30 minutes end, or if the
     relay refuses the viewing token. A banner along the bottom of every page says who is being viewed. */
  var OWN = KEY + ':own';
  /* Remembered browsers (two-step sign-in, relay request 10; Perry, 16 Oct 2026). After a sign-in code, the relay hands
     back a token that lets this browser skip the code for 30 days. Kept per email beside the session, and kept on
     signing out, since that is the point of remembering. The relay decides whether one is still good; this only
     carries it. At most eight people per browser. */
  var DEVICES = 'resources:devices';
  function devices() { try { var d = JSON.parse(localStorage.getItem(DEVICES) || '{}'); return d && typeof d === 'object' ? d : {}; } catch (e) { return {}; } }
  function deviceFor(email) { var t = devices()[String(email || '').toLowerCase()]; return typeof t === 'string' ? t : ''; }
  function rememberDevice(email, token) {
    if (!email || typeof token !== 'string' || !token) return;
    try { var d = devices(), k = String(email).toLowerCase(); delete d[k]; d[k] = token;
      var keys = Object.keys(d); keys.slice(0, Math.max(0, keys.length - 8)).forEach(function (x) { delete d[x]; });
      localStorage.setItem(DEVICES, JSON.stringify(d)); } catch (e) {}
  }
  function restoreOwn() { try { var own = localStorage.getItem(OWN); localStorage.removeItem(OWN); if (own) localStorage.setItem(KEY, own); else localStorage.removeItem(KEY); } catch (e) {} }
  function viewAsBar() {
    if (!document.body) return;
    var s = read(), bar = document.getElementById('rs-viewas');
    if (!s || !s.viewAs) { if (bar) bar.parentNode.removeChild(bar); document.documentElement.classList.remove('rs-viewing'); return; }
    if (!bar) { bar = document.createElement('div'); bar.id = 'rs-viewas'; bar.setAttribute('role', 'status'); document.body.appendChild(bar); }
    bar.innerHTML = '<span>Viewing as <b>' + esc(s.name || s.email) + '</b>, read-only, until ' + esc(timeOf(s.expiresAt)) + '. Nothing can be saved.</span>' +
      '<button type="button" id="rs-viewas-stop">Stop viewing</button>';
    document.documentElement.classList.add('rs-viewing');
    bar.querySelector('#rs-viewas-stop').onclick = function () { restoreOwn(); location.reload(); };
  }
  /* A gated page locks again the moment its session ends (Perry, 6 Oct 2026). Signing out from the account bubble,
     a session expiring, or signing out in another tab cleared the session but left what was already on screen (the
     admin console's accounts, say) readable until the page was reloaded. Saving was already refused; now nothing
     stays on show: the page reloads, and its gate shows the full sign-in screen. A page the back button restores
     from the browser's memory after signing out is reloaded the same way. */
  var gatedPage = false, hadSession = !!read();
  function relockIfSignedOut() { if (gatedPage && !read()) { location.reload(); return true; } return false; }
  window.addEventListener('pageshow', function (e) { if (e.persisted) relockIfSignedOut(); });
  function changed() {
    scheduleExpiry();
    var s = read();
    if (hadSession && !s && relockIfSignedOut()) return;
    hadSession = !!s;
    listeners.forEach(function (fn) { try { fn(s); } catch (e) {} });
    renderAll();
    viewAsBar();
  }
  /* Signing in or out in another tab updates this one too; starting or stopping View as there reloads this one, so
     nothing seen as someone else stays on screen (or the other way round). */
  window.addEventListener('storage', function (e) {
    if (e.key !== KEY) return;
    if (/"viewAs"/.test(e.oldValue || '') !== /"viewAs"/.test(e.newValue || '')) { location.reload(); return; }
    changed();
  });

  function scheduleExpiry() {
    if (expiryTimer) clearTimeout(expiryTimer);
    var s = read();
    if (!s) return;
    var ms = Date.parse(s.expiresAt) - Date.now();
    if (ms > 0 && ms < 2147483647) expiryTimer = setTimeout(function () { write(null); }, ms + 500);
  }

  function currentTool() {
    var t = currentEntry(); return t ? t.key : null;
  }
  function currentEntry() {
    var p = location.pathname.toLowerCase(), best = null;   // /QR/ and /qr/ are the same page
    for (var i = 0; i < TOOLS.length; i++) {
      var tp = String(TOOLS[i].path || '').toLowerCase();
      if (tp && p.indexOf(tp) === 0 && (!best || tp.length > best.path.length)) best = TOOLS[i];
    }
    return best;
  }

  /* ---------- what does the relay say this person may do on this tool? ----------
     'edit', 'view', 'no', 'signed-out' or 'unknown'. It attempts a save to a reserved
     name on the tool's /data/ route, and the relay turns it away before anything is
     read or written: no access is refused at sign-in, View is refused by the view-only
     guard, and Edit gets past both and is refused for the name. So one request gives the
     person's CURRENT level, whatever the browser's copy says. Admin cannot be told from
     staff this way; both are Edit, and 'staff' is recorded until the next sign-in.
     The relay's tests pin all of this ("the access check session.js relies on"). If they
     ever fail, this needs a proper route instead. */
  function checkAccess(project) {
    var s = read();
    if (!s || !s.token) return Promise.resolve('signed-out');
    return fetch(RELAY_URL + '/' + encodeURIComponent(project) + '/data/facilitators', {
      method: 'PUT', cache: 'no-store', headers: { 'Authorization': 'Bearer ' + s.token }
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (b) {
        if (r.status === 400 && b.error === 'BAD_ID') return 'edit';
        if (r.status === 403 && b.error === 'VIEW_ONLY') return 'view';
        if (r.status === 403 && b.error === 'NO_ACCESS') return 'no';
        if (r.status === 401) return 'signed-out';
        return 'unknown';
      });
    }, function () { return 'unknown'; });
  }

  /* ---------- API ---------- */
  var api = {
    current: function () { return read(); },
    token: function () { var s = read(); return s ? s.token : null; },
    /* Three levels, and anything unrecognised is null. Falling back to null rather
       than to the lowest level matters: a role this file does not know about must
       show as no access, so a page cannot offer something the relay will refuse. */
    role: function (project) {
      var s = read(); if (!s) return null;
      if (s.platformAdmin === true) return 'admin';           // administrators have every tool, new ones too (relay request 9)
      if (!s.access) return null;
      var r = s.access[project];
      if (r === 'facilitator') return 'staff';              // renamed Sept 2026
      return r === 'admin' || r === 'staff' || r === 'view' ? r : null;
    },
    /* The one question a page actually asks: may this person save? Asking it here
       rather than comparing role strings in each tool means adding a level later
       changes one line. It decides what to SHOW; the relay decides what happens. */
    canEdit: function (project) {
      var r = api.role(project);
      return r === 'admin' || r === 'staff';
    },
    isAdmin: function () {
      var s = read(); if (!s || !s.access) return false;
      return Object.keys(s.access).some(function (k) { return s.access[k] === 'admin'; });
    },
    /* Editing who has access is its own permission, not "admin of something", so it
       comes from the session rather than being inferred from the access map. */
    isPlatformAdmin: function () {
      var s = read(); return !!(s && s.platformAdmin === true);
    },
    signIn: function (opts) { return openModal(opts || {}); },
    /* What a gated page calls once, at the top. Resolves with the role once the person
       holds one, having shown the sign-in screen or the refusal along the way.
       It gates what the page OFFERS. It is not the gate: every file this page fetches
       comes back through the relay, which checks the same thing server-side on every
       request. A page that only hid its controls would still be handing out its data. */
    /* For a page that is not a tool, such as the home page: anyone signed in may see it.
       Shows the full-page sign-in otherwise, and resolves once there is a session. */
    requireSignIn: function (opts) {
      gatedPage = true;
      opts = opts || {};
      function again() { return api.requireSignIn(opts); }
      if (!read()) return openModal({ toolName: opts.toolName || 'MISMO Resources', title: opts.title, eyebrow: opts.eyebrow, gated: true }).then(again);
      unwait(); return Promise.resolve(read());
    },
    requireAccess: function (project, opts) {
      gatedPage = true;
      opts = opts || {};
      var shown = { toolName: opts.toolName, title: opts.title, eyebrow: opts.eyebrow, project: project, gated: opts.gated !== false };
      function again() { return api.requireAccess(project, opts); }

      if (!read()) return openModal(shown).then(again);
      var r = api.role(project);
      if (r) { unwait(); return Promise.resolve(r); }

      /* The access list in the browser is a copy taken at sign-in. Someone granted this
         tool since then would be refused by it while the relay would let them in, so the
         relay is asked before anyone is turned away. If it says yes, the copy is corrected
         on the spot and the page opens: no second sign-in for a grant made since. */
      return checkAccess(project).then(function (answer) {
        if (answer === 'edit' || answer === 'view') {
          var cur = read();
          cur.access = cur.access || {};
          cur.access[project] = answer === 'edit' ? 'staff' : 'view';
          write(cur);
          unwait();
          return cur.access[project];
        }
        if (answer === 'signed-out') { write(null); return openModal(shown).then(again); }
        if (answer === 'no') {
          return openModal({ reason: 'no-access', toolName: opts.toolName, title: opts.title, eyebrow: opts.eyebrow, project: project, gated: shown.gated }).then(again);
        }
        /* The relay could not be reached. That is not a refusal, and saying "you do not
           have access" to someone who does would be wrong, so the page is told instead. */
        unwait();
        var e = new Error('The sign-in service could not be reached.'); e.code = 'OFFLINE';
        return Promise.reject(e);
      });
    },
    /* For a tool spanning several keys (Contractor HQ has one per contracting company):
       ask the relay about each and correct the browser's copy for any it says this person
       holds. Shows nothing; resolves with the corrected session, or null if signed out.
       A page calls this before deciding someone has no access, never after refusing. */
    refreshAccess: function (projects) {
      var list = (projects || []).slice();
      return Promise.all(list.map(function (p) {
        return checkAccess(p).then(function (a) { return { p: p, a: a }; });
      })).then(function (answers) {
        /* Not one answer came back: the relay was unreachable. That is not "no access",
           and a page must not refuse someone on the strength of it. */
        if (answers.length && answers.every(function (x) { return x.a === 'unknown'; })) {
          var e = new Error('The sign-in service could not be reached.'); e.code = 'OFFLINE'; throw e;
        }
        var cur = read();
        if (!cur) return null;
        cur.access = cur.access || {};
        var changed = false;
        answers.forEach(function (x) {
          var level = x.a === 'edit' ? 'staff' : x.a === 'view' ? 'view' : null;
          if (level && !cur.access[x.p]) { cur.access[x.p] = level; changed = true; }
        });
        if (changed) write(cur);
        return cur;
      });
    },
    signOut: function () { write(null); },
    /* View as: start (administrators; the relay records it), stop, and who is being viewed. */
    viewAs: function (email) {
      var s = read();
      if (!s || s.platformAdmin !== true) return Promise.reject(new Error('Only an administrator can view the site as someone else.'));
      if (s.viewAs) return Promise.reject(new Error('Stop viewing first.'));
      return fetch(RELAY_URL + '/hub/auth/view-as', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + s.token }, body: JSON.stringify({ email: email }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (b) {
          if (!r.ok || !b.token) { var e = new Error(b.message || b.error || ('HTTP ' + r.status)); e.code = b.error; throw e; }
          try { localStorage.setItem(OWN, JSON.stringify(s)); } catch (e) {}
          var until = new Date(typeof b.expiresAt === 'number' ? b.expiresAt : Date.parse(b.expiresAt)).toISOString();   /* the relay sends milliseconds */
          write({ token: b.token, name: b.name || b.email, email: b.email, access: b.access || {}, platformAdmin: false, expiresAt: until, viewAs: b.viewAs || { by: s.email, until: until } });
          return b; }); });
    },
    stopViewAs: function () { restoreOwn(); changed(); },
    viewingAs: function () { var s = read(); return s && s.viewAs ? { name: s.name, email: s.email, until: s.expiresAt, by: s.viewAs.by } : null; },
    onChange: function (fn) { listeners.push(fn); },
    mount: function (el) { if (el) { el.setAttribute('data-rs-mount', ''); renderInto(el); } }
  };
  window.ResourcesSession = api;

  /* ---------- styles, scoped under .rs- so nothing leaks into a host page ---------- */
  var css = [
    ':root{--rs-card:#fff;--rs-paper:#F1F3F9;--rs-ink:#101B33;--rs-soft:#4B5670;--rs-line:#E1E4EC;',
    '--rs-brand:#2A4DFF;--rs-brand-soft:#EAF0FF;--rs-brand-text:#1E3ACC;',
    /* The account colour is deliberately NOT a theme token: it is the same in light and
       dark, on every tool. The name needs a deeper shade on a white card, where #94c8e9
       measures 1.8:1 and all but disappears. */
    '--rs-acct:#94c8e9;--rs-acct-name:#2C74A6;',
    '--rs-err-bg:#FDECEC;--rs-err:#8A2A2A;--rs-warn-bg:#E7E1F4;--rs-warn:#514080;',
    '--rs-admin-bg:#E3EBFF;--rs-admin:#1B34B8;--rs-admin-bd:#C9D8FB;--rs-staff-bg:#E7EAF1;--rs-staff:#4C5468;--rs-staff-bd:#D3D8E3;',
    /* View is an outline rather than a third fill, so the three levels read as a
       ladder at a glance instead of as three interchangeable badges. */
    '--rs-view:#5A6478;--rs-view-bd:#D3D8E3;',
    '--rs-shadow:0 12px 32px rgba(16,27,51,.14);--rs-scrim:rgba(16,27,51,.42);--rs-ground:#F1F6FA}',
    'html[data-theme="dark"]{--rs-card:#112336;--rs-paper:#0B1826;--rs-ink:#EEF3F8;--rs-soft:#B9C8D6;--rs-line:#243E5A;',
    '--rs-brand:#50A4DB;--rs-brand-soft:#173A57;--rs-brand-text:#A3CDE7;',
    '--rs-acct:#94c8e9;--rs-acct-name:#94c8e9;',
    '--rs-err-bg:#3A1D1D;--rs-err:#F5A9A9;--rs-warn-bg:#251E3D;--rs-warn:#C4A9F5;',
    '--rs-admin-bg:#173A57;--rs-admin:#A3CDE7;--rs-admin-bd:transparent;--rs-staff-bg:#172D44;--rs-staff:#B9C8D6;--rs-staff-bd:transparent;',
    '--rs-view:#8C9FB1;--rs-view-bd:#3A5A7C;',
    '--rs-shadow:0 12px 32px rgba(0,0,0,.5);--rs-scrim:rgba(0,0,0,.6);--rs-ground:#0B1826}',

    '.rs-wrap{position:relative;display:inline-flex;font-family:"Libre Franklin",system-ui,-apple-system,"Segoe UI",Arial,sans-serif}',
    '.rs-signin{height:40px;padding:0 16px;border-radius:4px;border:1px solid var(--rs-brand);background:var(--rs-brand);color:#fff;',
    'font:inherit;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap}',
    '.rs-signin:hover{filter:brightness(1.07)}',
    '.rs-who{display:inline-flex;align-items:center;gap:8px;height:40px;box-sizing:border-box;padding:0 12px 0 7px;border-radius:4px;',
    'border:1px solid var(--rs-line);background:var(--rs-card);color:var(--rs-ink);font:inherit;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap}',
    '.rs-who:hover{border-color:var(--rs-acct);background:rgba(148,200,233,.22)}',
    'html[data-theme="dark"] .rs-who:hover{background:rgba(148,200,233,.18)}',
    '.rs-who .rs-first{color:var(--rs-acct-name)}',
    /* White initials on this blue measure 1.8:1, which no weight can change. The circle
       deepens toward the bottom so the letters sit on a darker tone, and a soft shadow
       holds their edges — the colour still reads as #94c8e9. */
    '.rs-av{width:26px;height:26px;border-radius:50%;flex:0 0 auto;display:flex;align-items:center;justify-content:center;',
    'font-size:11px;font-weight:800;color:#fff;letter-spacing:.02em;',
    'background:linear-gradient(160deg,#a8d4ef 0%,#94c8e9 45%,#6fb2dc 100%);',
    'text-shadow:0 1px 1.5px rgba(10,45,70,.45)}',
    '.rs-chev{color:var(--rs-soft);font-size:10px}',
    /* Option A: on a narrow screen the first name drops away and the initials remain */
    '@media (max-width:560px){.rs-who .rs-first,.rs-who .rs-chev{display:none}.rs-who{width:40px;padding:0;justify-content:center}}',

    '.rs-menu{position:absolute;right:0;top:calc(100% + 8px);width:340px;max-width:calc(100vw - 16px);z-index:9000;background:var(--rs-card);',
    'border:1px solid var(--rs-line);border-radius:14px;overflow:hidden auto;max-height:calc(100vh - 90px);box-shadow:var(--rs-shadow);text-align:left;',
    'font-family:"IBM Plex Sans","Libre Franklin",system-ui,-apple-system,"Segoe UI",Arial,sans-serif}',
    '.rs-mhead{display:flex;gap:11px;align-items:center;padding:15px 16px;border-bottom:1px solid var(--rs-line)}',
    '.rs-mhead .rs-av{width:38px;height:38px;font-size:13px}',
    '.rs-mname{font-size:14px;font-weight:700;color:var(--rs-ink)}',
    '.rs-mmail{font-size:12px;color:var(--rs-soft);margin-top:1px;word-break:break-all}',
    '.rs-msec{padding:12px 16px;border-bottom:1px solid var(--rs-line)}',
    '.rs-mlab{font-size:9.5px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--rs-soft);margin-bottom:8px}',
    '.rs-mrow{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:4px 0;font-size:13px;color:var(--rs-ink)}',
    '.rs-mlinkrow{text-decoration:none;border-radius:6px;margin:0 -6px;padding:4px 6px}',
    '.rs-mlinkrow:hover{background:var(--rs-brand-soft)}',
    '.rs-mgroup{font-size:11.5px;font-weight:600;color:var(--rs-soft);margin:10px 0 2px;padding-top:8px;border-top:1px solid var(--rs-line)}',
    '.rs-mlab + .rs-mgroup{border-top:0;padding-top:0;margin-top:0}',
    '.rs-mnone{color:var(--rs-soft)}',
    /* Bookmarks and All Tools (Jonna's request, 28 Nov 2026): squared corners, no pills; the same 13px for every row */
    '.rs-bhead{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px}.rs-bhead .rs-mlab{margin:0}',
    '.rs-same{display:flex;align-items:center;gap:7px;font-size:12px;color:var(--rs-soft);cursor:pointer}',
    '.rs-sw{width:30px;height:18px;border-radius:4px;border:0;padding:0;background:var(--rs-line);position:relative;cursor:pointer;flex:0 0 auto}',
    '.rs-sw span{position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:2px;background:#fff;transition:left .12s}',
    '.rs-sw.on{background:var(--rs-brand)}.rs-sw.on span{left:14px}',
    '.rs-brow,.rs-trow,.rs-frow{display:flex;align-items:center;gap:6px;min-height:32px;font-size:13px;color:var(--rs-ink);border-radius:4px}',
    '.rs-kid{padding-left:22px}',
    '.rs-bname{flex:1 1 auto;min-width:0;color:var(--rs-ink);text-decoration:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    'a.rs-bname:hover{color:var(--rs-brand-text);text-decoration:underline}',
    '.rs-ib{width:28px;height:28px;flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:4px;background:transparent;color:var(--rs-soft);padding:0;cursor:pointer}',
    '.rs-ib:hover{background:var(--rs-brand-soft);color:var(--rs-ink)}.rs-ib svg{width:15px;height:15px}',
    '.rs-pin.on{color:var(--rs-brand)}.rs-grip{cursor:grab}.rs-grip svg{width:13px;height:13px}',
    '.rs-caret svg{transition:transform .12s}.rs-caret.shut svg{transform:rotate(-90deg)}',
    '.rs-ficon{display:inline-flex;color:var(--rs-soft)}.rs-ficon svg{width:15px;height:15px}',
    '.rs-fname{flex:1 1 auto;min-width:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rs-fcount{font-size:12px;color:var(--rs-soft)}',
    '.rs-fname-in{flex:1 1 auto;min-width:0;font:inherit;font-size:13px;font-weight:600;color:var(--rs-ink);background:var(--rs-card);border:1px solid var(--rs-brand);border-radius:4px;padding:3px 6px}',
    '.rs-bempty{margin:6px 0 2px;font-size:13px;color:var(--rs-soft)}',
    '.rs-bnew{margin-top:6px;display:inline-flex;align-items:center;gap:6px;font:inherit;font-size:12.5px;font-weight:600;color:var(--rs-ink);background:var(--rs-card);border:1px solid var(--rs-line);border-radius:4px;padding:5px 10px;cursor:pointer;white-space:nowrap}',
    '.rs-bnew:hover{border-color:var(--rs-brand);color:var(--rs-brand-text)}.rs-bnew svg{width:13px;height:13px}',
    '.rs-drop-before{box-shadow:inset 0 2px 0 var(--rs-brand)}.rs-drop-after{box-shadow:inset 0 -2px 0 var(--rs-brand)}.rs-drop-into{background:var(--rs-brand-soft);outline:1px solid var(--rs-brand)}',
    '.rs-dragging{opacity:.5}',
    '.rs-find{display:flex;align-items:center;gap:7px;height:32px;border:1px solid var(--rs-line);border-radius:4px;padding:0 9px;margin-bottom:6px;color:var(--rs-soft)}',
    '.rs-find svg{width:14px;height:14px;flex:0 0 auto}.rs-find input{border:0;outline:0;background:transparent;font:inherit;font-size:13px;color:var(--rs-ink);width:100%;min-width:0}',
    '.rs-tlist{max-height:min(40vh,300px);overflow:auto}.rs-tnone{margin:6px 0 0;font-size:12.5px;color:var(--rs-soft)}',
    '.rs-menu .rs-mlink{font-family:inherit;font-size:13px;font-weight:500;line-height:inherit;color:var(--rs-ink);width:100%;box-sizing:border-box;background:transparent;border-left:0;border-right:0;border-top:0;text-align:left;cursor:pointer}',
    '.rs-ib:focus-visible,.rs-sw:focus-visible,.rs-bnew:focus-visible,.rs-mlink:focus-visible,a.rs-bname:focus-visible{outline:2px solid var(--rs-brand);outline-offset:1px}',
    '.rs-here{font-size:10px;font-weight:700;color:var(--rs-brand-text);margin-left:6px}',
    '.rs-role{font-size:11px;font-weight:600;padding:2px 7px;border-radius:4px;border:1px solid transparent;white-space:nowrap;flex:0 0 auto}',
    '.rs-r-admin{background:var(--rs-admin-bg);color:var(--rs-admin);border-color:var(--rs-admin-bd)}',
    '.rs-r-staff{background:var(--rs-staff-bg);color:var(--rs-staff);border-color:var(--rs-staff-bd)}',
    '.rs-r-view{background:transparent;color:var(--rs-view);border-color:var(--rs-view-bd)}',
    '.rs-r-none{color:var(--rs-soft);font-style:italic;font-weight:500}',
    '.rs-mlink{display:flex;align-items:center;gap:9px;padding:11px 16px;font-size:13px;color:var(--rs-ink);border-bottom:1px solid var(--rs-line);text-decoration:none}',
    '.rs-mlink:hover{background:var(--rs-brand-soft)}',
    '.rs-mlink svg{width:16px;height:16px;color:var(--rs-soft)}',
    '.rs-mfoot{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 16px}',
    '.rs-mexp{font-size:11.5px;color:var(--rs-soft)}',
    '.rs-mout{font:inherit;font-size:12.5px;font-weight:600;color:var(--rs-ink);background:var(--rs-card);border:1px solid var(--rs-line);',
    'border-radius:4px;padding:6px 12px;cursor:pointer}',
    '.rs-mout:hover{border-color:var(--rs-brand);color:var(--rs-brand-text)}',

    /* the sign-in screen — Direction 1, a card over a dimmed page */
    '.rs-scrim{position:fixed;inset:0;z-index:9500;background:var(--rs-scrim);display:flex;align-items:center;justify-content:center;padding:18px;',
    'font-family:"Libre Franklin",system-ui,-apple-system,"Segoe UI",Arial,sans-serif}',
    '.rs-card{background:var(--rs-card);border:1px solid var(--rs-line);border-radius:14px;box-shadow:var(--rs-shadow);width:100%;max-width:380px;overflow:hidden}',
    '.rs-chead{padding:18px 22px 0}',
    '.rs-ctitle{font-size:17px;font-weight:700;color:var(--rs-ink);letter-spacing:-.01em}',
    '.rs-csub{font-size:12.5px;color:var(--rs-soft);line-height:1.5;margin-top:5px}',
    '.rs-cbody{padding:16px 22px 20px}',
    '.rs-fld{margin-bottom:12px}',
    '.rs-fld label{display:block;font-size:10.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--rs-soft);margin-bottom:5px}',
    '.rs-fld input{width:100%;box-sizing:border-box;font:inherit;font-size:13.5px;padding:9px 11px;border:1px solid var(--rs-line);',
    'border-radius:9px;background:var(--rs-paper);color:var(--rs-ink)}',
    '.rs-fld input:focus{outline:none;border-color:var(--rs-brand);background:var(--rs-card)}',
    /* Show-password eye (Perry, 6 Oct 2026): one reliable button in every password box, on the
       sign-in screen, Change password and /reset-password.html. Edge's own reveal is hidden: it
       appears only once typing starts and vanishes on blur, which read as glitchy. */
    '.rs-pw{position:relative;display:block}',
    '.rs-pw input{padding-right:42px !important}',
    '.rs-pw input::-ms-reveal,.rs-pw input::-ms-clear{display:none}',
    '.rs-eye{position:absolute;right:5px;top:50%;transform:translateY(-50%);width:32px;height:32px;padding:0;border:0;border-radius:4px;',
    'background:transparent;color:var(--rs-soft,#546F88);cursor:pointer;display:inline-flex;align-items:center;justify-content:center}',
    '.rs-eye:hover{color:var(--rs-ink,#0F314C);background:rgba(127,127,127,.13)}',
    '.rs-eye:focus-visible{outline:2px solid var(--rs-brand,#2C74A6);outline-offset:1px}',
    '.rs-eye svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}',
    '.rs-go{width:100%;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer;padding:10px 14px;border-radius:4px;',
    'border:1px solid var(--rs-brand);background:var(--rs-brand);color:#fff}',
    '.rs-go[disabled]{opacity:.6;cursor:default}',
    '.rs-quiet{width:100%;margin-top:8px;font:inherit;font-size:12.5px;font-weight:600;cursor:pointer;padding:9px 14px;border-radius:4px;',
    'border:1px solid var(--rs-line);background:var(--rs-card);color:var(--rs-soft)}',
    '.rs-note{font-size:11.5px;color:var(--rs-soft);line-height:1.5;margin-top:12px}',
    '.rs-golink{display:block;text-align:center;text-decoration:none;box-sizing:border-box}',
    '.rs-whoami{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid var(--rs-line);',
    'border-radius:10px;background:var(--rs-paper);margin-bottom:14px}',
    '.rs-wname{font-size:13px;font-weight:600;color:var(--rs-ink);display:block}',
    '.rs-wmail{font-size:11.5px;color:var(--rs-soft);display:block}',
    '.rs-banner{display:none;gap:9px;align-items:flex-start;padding:10px 12px;border-radius:9px;font-size:12.5px;line-height:1.5;margin-bottom:14px}',
    '.rs-banner.on{display:flex}',
    '.rs-b-ok{background:var(--rs-brand-soft);color:var(--rs-brand-text)}',
    '.rs-forgot{display:block;margin:-4px 0 12px auto;background:none;border:0;padding:2px 0;font:inherit;font-size:12.5px;font-weight:600;color:var(--rs-brand-text);cursor:pointer;text-align:right}',
    '.rs-forgot:hover{text-decoration:underline}',
    '.rs-checks{list-style:none;margin:-4px 0 12px;padding:0;font-size:12.5px;line-height:1.5}',
    '.rs-checks li{display:flex;gap:8px;align-items:flex-start;color:var(--rs-soft)}',
    '.rs-checks li::before{content:"";flex:0 0 auto;width:12px;height:12px;margin-top:3px;border-radius:50%;border:2px solid var(--rs-line)}',
    '.rs-checks li.ok{color:var(--rs-ink)}',
    '.rs-checks li.ok::before{background:var(--rs-brand);border-color:var(--rs-brand)}',
    '.rs-mpw{width:100%;background:none;border:0;border-bottom:1px solid var(--rs-line);font:inherit;cursor:pointer;text-align:left}',
    '.rs-b-err{background:var(--rs-err-bg);color:var(--rs-err)}',
    '.rs-b-warn{background:var(--rs-warn-bg);color:var(--rs-warn)}',
    '.rs-b-info{background:var(--rs-brand-soft);color:var(--rs-brand-text)}',

    /* The whole-page version, for a page that shows nothing without access (layout C,
       chosen Sept 28, 2026). Opaque: someone signed out, or without access, sees the
       MISMO panel and the sign-in and nothing of the tool behind them. */
    'html.rs-locked,html.rs-locked body{overflow:hidden}',
    'html.rs-wait body>*:not(.rs-scrim){visibility:hidden!important}',
    'html.rs-wait body{background:var(--rs-ground)!important}',
    '.rs-scrim.rs-full{background:var(--rs-ground);padding:0;display:grid;grid-template-columns:clamp(320px,39vw,500px) minmax(0,1fr);',
    'align-items:stretch;justify-content:stretch;overflow:auto}',
    '.rs-side{background:#0f314c;color:#fff;box-sizing:border-box;padding:44px 48px;display:flex;flex-direction:column;justify-content:space-between;gap:32px;',
    'box-shadow:1px 0 0 rgba(80,164,219,.22);font-family:"IBM Plex Sans","Libre Franklin",system-ui,-apple-system,"Segoe UI",Arial,sans-serif}',
    '.rs-plate{align-self:flex-start;background:#fff;border-radius:5px;padding:9px 13px;display:flex;line-height:0;box-shadow:0 1px 0 rgba(80,164,219,.35)}',
    '.rs-plate svg{height:24px;width:auto;display:block}',
    '.rs-brand{display:flex;flex-direction:column;gap:14px}',
    '.rs-bar{width:44px;height:3px;border-radius:2px;background:#50a4db}',
    '.rs-eyebrow{font-size:11px;letter-spacing:.11em;text-transform:uppercase;font-weight:600;color:rgba(255,255,255,.62)}',
    '.rs-tool{margin:0;font-size:40px;line-height:1.05;font-weight:700;letter-spacing:-.02em;color:#fff;text-wrap:balance}',
    '.rs-part{font-size:14px;line-height:1.5;color:rgba(255,255,255,.72)}',
    '.rs-main{display:flex;align-items:center;justify-content:center;padding:24px;min-width:0}',
    '@media (max-width:760px){',
    '.rs-scrim.rs-full{grid-template-columns:minmax(0,1fr);grid-template-rows:auto 1fr}',
    '.rs-side{padding:24px 22px 26px;gap:18px;justify-content:flex-start}',
    '.rs-plate{padding:7px 10px}.rs-plate svg{height:18px}',
    '.rs-brand{gap:8px}.rs-bar{width:36px}.rs-eyebrow{font-size:10.5px}.rs-tool{font-size:28px;line-height:1.1}.rs-part{display:none}',
    '.rs-main{align-items:flex-start;padding:24px 18px}}',
    '#rs-viewas{position:fixed;left:0;right:0;bottom:0;z-index:9200;display:flex;gap:14px;align-items:center;justify-content:center;flex-wrap:wrap;padding:10px 16px;background:#5B3FA6;color:#fff;font:500 14px "Libre Franklin",system-ui,sans-serif;box-shadow:0 -4px 16px rgba(0,0,0,.18)}',
    '#rs-viewas b{font-weight:800}',
    '#rs-viewas button{border:0;border-radius:4px;background:#fff;color:#3F2A7A;font:700 13.5px "Libre Franklin",system-ui,sans-serif;padding:7px 14px;cursor:pointer}',
    'html.rs-viewing body{padding-bottom:56px}'
  ].join('\n');
  var styleEl = document.createElement('style');
  styleEl.setAttribute('data-rs', '');
  styleEl.textContent = css;
  (document.head || document.documentElement).appendChild(styleEl);

  /* ---------- helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function initials(name) {
    var p = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!p.length) return '?';
    return (p.length === 1 ? p[0][0] : p[0][0] + p[p.length - 1][0]).toUpperCase();
  }
  function firstName(name) { return String(name || '').trim().split(/\s+/)[0] || ''; }
  function timeOf(iso) {
    try { return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; }
  }
  var GEAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
  var KEY_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="15" r="4"/><path d="M10.8 12.2L20 3M16 7l3 3M14 9l2 2"/></svg>';

  /* ---------- the indicator (Option A) and its menu ---------- */
  function renderAll() {
    var els = document.querySelectorAll('[data-rs-mount]');
    for (var i = 0; i < els.length; i++) {
      var old = els[i].querySelector('.rs-menu'), open = old && !old.hidden;
      var keep = open ? { menu: old.scrollTop, list: (old.querySelector('.rs-tlist') || {}).scrollTop || 0, find: (old.querySelector('[data-bm-find]') || {}).value || '' } : null;
      renderInto(els[i]);
      if (open) { var m = els[i].querySelector('.rs-menu'), w = els[i].querySelector('.rs-who');
        if (m) { m.hidden = false;
          var fd = m.querySelector('[data-bm-find]'); if (fd && keep.find) { fd.value = keep.find; fd.dispatchEvent(new Event('input', { bubbles: true })); }
          var tl = m.querySelector('.rs-tlist'); if (tl) tl.scrollTop = keep.list; m.scrollTop = keep.menu;
          bmRestoreFocus(m); }
        if (w) w.setAttribute('aria-expanded', 'true'); }
    }
  }
  /* What this person may reach, as it is now. The menu otherwise shows what they had when
     they signed in, so a change made in the admin panel would wait for their next sign-in.
     Asked when a page loads (at most every two minutes) and when the menu is opened (at most
     every thirty seconds). Stored and re-drawn only if something changed, and without telling
     the page, which goes on as it was. A session ended by a password change signs out. */
  var ME_AT = 'resources:me-at';
  function refreshMe(minAgeMs) {
    var s = read(); if (!s) return;
    var last = 0; try { last = +sessionStorage.getItem(ME_AT) || 0; } catch (e) {}
    if (Date.now() - last < minAgeMs) return;
    try { sessionStorage.setItem(ME_AT, String(Date.now())); } catch (e) {}
    fetch(RELAY_URL + '/' + LOGIN_PROJECT + '/auth/me', { cache: 'no-store', headers: { 'Authorization': 'Bearer ' + s.token } })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (b) { return { r: r, b: b }; }); })
      .then(function (x) {
        var cur = read(); if (!cur || cur.token !== s.token) return;
        if (x.r.status === 401 && /^(TOKEN_STALE|TOKEN_BAD|NO_ACCOUNT)$/.test(x.b.error || '')) { write(null); return; }
        if (!x.r.ok || !x.b || typeof x.b.access !== 'object') return;   // an older relay: keep what sign-in gave
        var next = JSON.parse(JSON.stringify(cur));
        next.access = x.b.access || {}; next.platformAdmin = x.b.platformAdmin === true;
        if (x.b.name) next.name = x.b.name;
        if (typeof x.b.passwords === 'boolean') next.passwords = x.b.passwords;
        if (JSON.stringify(next) === JSON.stringify(cur)) return;
        try { localStorage.setItem(KEY, JSON.stringify(next)); } catch (e) {}
        renderAll();
        /* Pages that show things by access (the home page) redraw on this. */
        try { document.dispatchEvent(new CustomEvent('rs:access')); } catch (e) {}
      }, function () {});
  }
  api.refreshMe = function () { try { sessionStorage.removeItem(ME_AT); } catch (e) {} refreshMe(0); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { refreshMe(120000); });
  else refreshMe(120000);

  /* ---------- Bookmarks and All Tools in the sign-in menu (Jonna's request, 28 Nov 2026; Perry, 30 Nov) ----------
     Bookmarks: the tools a person pinned, in their own order and folders. All Tools: every tool they can use, A to Z.
     Saved with the account through the relay's prefs route (beside the home page's pins) once the relay keeps
     bookmarks; until then, in this browser, and carried to the account the first time it can be. "Same as My Home
     Page" makes Bookmarks and the home page's Pinned one list (tools only; folders wait while it is on). */
  var BM_LOCAL = 'resources:menu:bookmarks:', HOME_PINS = 'resources:home:pins:';
  var bm = { email: '', acct: 'unknown', pins: 'unknown', pinObjs: {}, at: 0, saveT: null, pinT: null, focus: null, rename: null, drag: null };
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function bmKey(s) { return BM_LOCAL + String(s.email || '').toLowerCase(); }
  function bmGet() { var s = read(); var b = s ? lsGet(bmKey(s), null) : null;
    return b && Array.isArray(b.items) ? { same: b.same === true, items: b.items } : { same: false, items: [] }; }
  function toolOf(k) { for (var i = 0; i < TOOLS.length; i++) if (TOOLS[i].key === k) return TOOLS[i]; return null; }
  function homeIds() { var s = read(); var v = s ? lsGet(HOME_PINS + s.email, null) : null; return Array.isArray(v) ? v : []; }
  function sharedKeys() { return homeIds().filter(function (id) { return /^tool:/.test(id); }).map(function (id) { return id.slice(5); }); }
  function bmTools(b) { var out = []; b.items.forEach(function (x) { if (x.kind === 'tool') out.push(x.key); else if (x.kind === 'folder') (x.items || []).forEach(function (y) { out.push(y.key); }); }); return out; }
  function bmHas(b, k) { return bmTools(b).indexOf(k) >= 0; }
  function bmPut(b) { var s = read(); if (!s) return; lsSet(bmKey(s), b); bmSave(); renderAll(); }

  /* The shared list writes the home page's pins: tool pins take the new order, every other pin stays where it was. */
  function setShared(keys) {
    var s = read(); if (!s) return;
    var q = keys.slice(), out = [];
    homeIds().forEach(function (id) { if (/^tool:/.test(id)) { if (q.length) out.push('tool:' + q.shift()); } else out.push(id); });
    q.forEach(function (k) { out.push('tool:' + k); });
    lsSet(HOME_PINS + s.email, out); pinsSave(out); renderAll();
  }
  function pinsSave(ids) {
    var s = read(); if (!s || !s.token || s.viewAs || bm.pins !== 'on') return;
    var pins = [], ok = true;
    ids.forEach(function (id) {
      if (/^tool:/.test(id)) { var t = toolOf(id.slice(5)); if (t && t.path) pins.push({ kind: 'tool', key: t.key, id: id, title: 'Open ' + t.name, page: '', href: t.path }); }
      else if (bm.pinObjs[id]) pins.push(bm.pinObjs[id]); else ok = false;
    });
    if (!ok) return;   // a pin this menu can't describe: the home page saves the list itself next time it opens
    clearTimeout(bm.pinT);
    bm.pinT = setTimeout(function () { relayPrefs('PUT', { pins: pins }).then(function (r) { if (r && r.status === 429) bm.pinT = setTimeout(function () { pinsSave(ids); }, 300000); }, function () {}); }, 700);
  }
  function relayPrefs(method, prefs) {
    var s = read(); if (!s || !s.token) return Promise.reject(new Error('signed out'));
    return fetch(RELAY_URL + '/hub/auth/prefs', method === 'GET' ? { cache: 'no-store', headers: { 'Authorization': 'Bearer ' + s.token } }
      : { method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + s.token }, body: JSON.stringify({ prefs: prefs }) });
  }
  function bmSave() {
    var s = read(); if (!s || s.viewAs || bm.acct !== 'on') return;
    clearTimeout(bm.saveT);
    bm.saveT = setTimeout(function () { relayPrefs('PUT', { bookmarks: bmGet() }).then(function (r) { if (r && r.status === 429) bm.saveT = setTimeout(bmSave, 300000); }, function () {}); }, 700);
  }
  /* Read the account's pins and bookmarks (at most once a minute; when the menu opens). An older relay answers without
     a bookmarks field: bookmarks then stay in this browser, and move to the account the first time it can keep them. */
  function bmSync(force) {
    var s = read(); if (!s || !s.token) return;
    if (!force && bm.email === s.email && Date.now() - bm.at < 60000) return;
    bm.email = s.email; bm.at = Date.now();
    relayPrefs('GET').then(function (r) { if (r.status === 404) { bm.pins = bm.acct = 'off'; return null; } return r.ok ? r.json() : null; })
      .then(function (b) {
        var cur = read(); if (!b || !b.prefs || !cur || cur.email !== s.email) return;
        bm.pins = 'on';
        (b.prefs.pins || []).forEach(function (p) { if (p && p.id) bm.pinObjs[p.id] = p; });
        if (b.known && Array.isArray(b.prefs.pins)) lsSet(HOME_PINS + s.email, b.prefs.pins.map(function (p) { return p.id; }));
        if (!Object.prototype.hasOwnProperty.call(b.prefs, 'bookmarks')) { bm.acct = 'off'; renderAll(); return; }
        bm.acct = 'on';
        var local = lsGet(bmKey(s), null);
        if (b.prefs.bookmarks && Array.isArray(b.prefs.bookmarks.items)) lsSet(bmKey(s), b.prefs.bookmarks);
        else if (local && Array.isArray(local.items) && (local.items.length || local.same)) bmSave();
        renderAll();
      }, function () {});
  }

  /* Moving things: a tool can go anywhere (loose or into a folder); a folder only among the loose items. */
  function bmFind(b, id) {
    for (var i = 0; i < b.items.length; i++) {
      var x = b.items[i];
      if ((x.kind === 'tool' && 'tool:' + x.key === id) || (x.kind === 'folder' && 'folder:' + x.id === id)) return { list: b.items, i: i, folder: null };
      if (x.kind === 'folder') for (var j = 0; j < (x.items || []).length; j++) if ('tool:' + x.items[j].key === id) return { list: x.items, i: j, folder: x };
    }
    return null;
  }
  function bmTake(b, id) { var f = bmFind(b, id); if (!f) return null; return f.list.splice(f.i, 1)[0]; }
  function bmSlots(b) {   /* every place a tool could go, top to bottom */
    var out = [];
    b.items.forEach(function (x, i) {
      out.push({ folder: null, i: i });
      if (x.kind === 'folder' && x.open !== false) { (x.items || []).forEach(function (y, j) { out.push({ folder: x, i: j }); }); out.push({ folder: x, i: (x.items || []).length }); }
    });
    out.push({ folder: null, i: b.items.length });
    return out;
  }
  function bmMoveKey(id, dir) {
    var b = bmGet(), f = bmFind(b, id); if (!f) return;
    if (/^folder:/.test(id)) {   /* a folder swaps with the loose item next to it */
      var to = f.i + dir; if (to < 0 || to >= b.items.length) return;
      var it = b.items.splice(f.i, 1)[0]; b.items.splice(to, 0, it);
    } else {
      var here = { folder: f.folder, i: f.i }, item = bmTake(b, id), slots = bmSlots(b), at = -1;
      for (var k = 0; k < slots.length; k++) if (slots[k].folder === here.folder && slots[k].i === here.i) { at = k; break; }
      var n = slots[Math.max(0, Math.min(slots.length - 1, at + dir))];
      (n.folder ? n.folder.items : b.items).splice(n.i, 0, item);
    }
    bm.focus = id; bmPut(b);
  }
  function bmDrop(id, targetId, where) {   /* where: before, after or into */
    if (id === targetId) return;
    var b = bmGet(), item = bmTake(b, id); if (!item) return;
    var t = bmFind(b, targetId); if (!t) return;
    if (item.kind === 'folder' && t.folder) t = bmFind(b, 'folder:' + t.folder.id);
    if (where === 'into' && item.kind === 'tool' && t.list[t.i].kind === 'folder') { var fo = t.list[t.i]; fo.items = fo.items || []; fo.items.push(item); fo.open = true; }
    else t.list.splice(where === 'after' ? t.i + 1 : t.i, 0, item);
    bm.focus = id; bmPut(b);
  }

  var PIN_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="FILL" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.8a2 2 0 0 1-1.1 1.8l-1.8.9A2 2 0 0 0 5 15.2V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.8a2 2 0 0 0-1.1-1.8l-1.8-.9A2 2 0 0 1 15 10.8V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>';
  var GRIP = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="9" cy="6" r="1.3"/><circle cx="15" cy="6" r="1.3"/><circle cx="9" cy="12" r="1.3"/><circle cx="15" cy="12" r="1.3"/><circle cx="9" cy="18" r="1.3"/><circle cx="15" cy="18" r="1.3"/></svg>';
  var FOLDER = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.7-.9L9.6 3.9A2 2 0 0 0 7.9 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>';
  var CARET = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg>';
  var PENCIL = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/></svg>';
  var TRASH = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>';
  var HOME = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>';
  var PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
  var SEARCH = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
  function roleTag(r) { return r === 'admin' ? '<span class="rs-role rs-r-admin">Admin</span>' : r === 'staff' ? '<span class="rs-role rs-r-staff">Edit</span>' : '<span class="rs-role rs-r-view">View</span>'; }
  function hereMark(t, herePath) { return herePath && String(t.path || '').toLowerCase() === herePath ? '<span class="rs-here">&bull; you are here</span>' : ''; }
  function nameLink(t, herePath) { return (t.path ? '<a class="rs-bname" href="' + esc(t.path) + '">' : '<span class="rs-bname">') + esc(t.name) + hereMark(t, herePath) + (t.path ? '</a>' : '</span>'); }
  function pinBtn(t, on) { return '<button type="button" class="rs-ib rs-pin' + (on ? ' on' : '') + '" data-bm-pin="' + esc(t.key) + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Unpin ' : 'Pin ') + esc(t.name) + '" title="' + (on ? 'Unpin' : 'Pin') + '">' + PIN_SVG.replace('FILL', on ? 'currentColor' : 'none') + '</button>'; }
  function handle(id, label, pos, n) { return '<button type="button" class="rs-ib rs-grip" data-bm-handle="' + esc(id) + '" aria-label="Move ' + esc(label) + ': drag, or use the arrow keys. Position ' + pos + ' of ' + n + '." title="Drag, or use the arrow keys">' + GRIP + '</button>'; }

  function bookmarksHTML(herePath) {
    var b = bmGet(), same = b.same, rows = '', n = 0;
    if (same) {
      var keys = sharedKeys().filter(function (k) { var t = toolOf(k); return t && api.role(k); });
      keys.forEach(function (k, i) { var t = toolOf(k);
        rows += '<div class="rs-brow" draggable="true" data-bm-item="tool:' + esc(k) + '">' + handle('tool:' + k, t.name, i + 1, keys.length) + nameLink(t, herePath) + roleTag(api.role(k)) + pinBtn(t, true) + '</div>'; });
      n = keys.length;
    } else {
      var top = b.items.filter(function (x) { return x.kind === 'folder' || (toolOf(x.key) && api.role(x.key)); });
      top.forEach(function (x, i) {
        if (x.kind === 'tool') { var t = toolOf(x.key); n++;
          rows += '<div class="rs-brow" draggable="true" data-bm-item="tool:' + esc(x.key) + '">' + handle('tool:' + x.key, t.name, i + 1, top.length) + nameLink(t, herePath) + roleTag(api.role(x.key)) + pinBtn(t, true) + '</div>';
          return; }
        var kids = (x.items || []).filter(function (y) { return toolOf(y.key) && api.role(y.key); }), open = x.open !== false, fid = 'folder:' + x.id;
        var nameHTML = bm.rename === x.id
          ? '<input class="rs-fname-in" data-bm-rename="' + esc(x.id) + '" value="' + esc(x.name) + '" maxlength="40" aria-label="Folder name">'
          : '<span class="rs-fname">' + esc(x.name) + '</span>' + (open ? '' : '<span class="rs-fcount">' + kids.length + '</span>');
        rows += '<div class="rs-fold" data-bm-item="' + esc(fid) + '"><div class="rs-frow" draggable="true" data-bm-folder="' + esc(x.id) + '">' + handle(fid, x.name + ' folder', i + 1, top.length) +
          '<button type="button" class="rs-ib rs-caret' + (open ? '' : ' shut') + '" data-bm-toggle="' + esc(x.id) + '" aria-expanded="' + open + '" aria-label="' + (open ? 'Close ' : 'Open ') + esc(x.name) + '">' + CARET + '</button>' +
          '<span class="rs-ficon">' + FOLDER + '</span>' + nameHTML +
          '<button type="button" class="rs-ib" data-bm-ren="' + esc(x.id) + '" aria-label="Rename ' + esc(x.name) + '" title="Rename">' + PENCIL + '</button>' +
          '<button type="button" class="rs-ib" data-bm-del="' + esc(x.id) + '" aria-label="Delete the ' + esc(x.name) + ' folder; its tools move back to loose bookmarks" title="Delete folder">' + TRASH + '</button></div>';
        if (open) kids.forEach(function (y, j) { var t = toolOf(y.key); n++;
          rows += '<div class="rs-brow rs-kid" draggable="true" data-bm-item="tool:' + esc(y.key) + '">' + handle('tool:' + y.key, t.name, j + 1, kids.length) + nameLink(t, herePath) + roleTag(api.role(y.key)) + pinBtn(t, true) + '</div>'; });
        else n += kids.length;
        rows += '</div>';
      });
    }
    if (!rows) rows = '<p class="rs-bempty">Pin tools from the list below to keep them here.</p>';
    return '<div class="rs-msec rs-bsec"><div class="rs-bhead"><span class="rs-mlab">Bookmarks</span>' +
      '<label class="rs-same"><span>Same as My Home Page</span><button type="button" class="rs-sw' + (same ? ' on' : '') + '" role="switch" aria-checked="' + same + '" data-bm-same aria-label="Same as My Home Page"><span></span></button></label></div>' +
      '<div class="rs-blist" data-bm-list>' + rows + '</div>' +
      (same ? '' : '<button type="button" class="rs-bnew" data-bm-new>' + PLUS + 'New Folder</button>') + '</div>';
  }
  function allToolsHTML(herePath) {
    var b = bmGet(), pinned = b.same ? sharedKeys() : bmTools(b);
    /* A pinned tool lives in Bookmarks only; unpin it there and it comes back here (Jonna, Nov 30, 2026). */
    var all = TOOLS.filter(function (t) { return api.role(t.key); });
    var mine = all.filter(function (t) { return pinned.indexOf(t.key) < 0; }).sort(function (a, c) { return a.name.localeCompare(c.name, 'en', { sensitivity: 'base' }); });
    var rows = mine.map(function (t) { return '<div class="rs-trow" data-bm-name="' + esc(t.name.toLowerCase()) + '">' + nameLink(t, herePath) + roleTag(api.role(t.key)) + pinBtn(t, pinned.indexOf(t.key) >= 0) + '</div>'; }).join('');
    if (!rows) rows = '<div class="rs-mrow rs-mnone">' + (all.length ? 'Every tool you can use is in Bookmarks.' : 'No tools yet. A MISMO administrator can add them.') + '</div>';
    var find = mine.length > 10 ? '<label class="rs-find">' + SEARCH + '<input type="search" data-bm-find placeholder="Find a Tool" aria-label="Find a tool" autocomplete="off"></label>' : '';
    return '<div class="rs-msec"><div class="rs-mlab">All Tools</div>' + find + '<div class="rs-tlist">' + rows + '</div><p class="rs-tnone" hidden>No tools match.</p></div>';
  }
  function togglePin(k) {
    var b = bmGet();
    if (b.same) { var ks = sharedKeys(), at = ks.indexOf(k); if (at >= 0) ks.splice(at, 1); else ks.push(k); setShared(ks); return; }
    if (bmHas(b, k)) bmTake(b, 'tool:' + k); else b.items.push({ kind: 'tool', key: k });
    bmPut(b);
  }
  function wireMenu(menu) {
    menu.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target : null; if (!t) return;
      var x;
      if ((x = t.closest('[data-bm-pin]'))) { e.stopPropagation();
        /* Stay put: after pinning (or unpinning), the next pin button in the same list takes focus, and the menu doesn't scroll (Jonna, Nov 30, 2026). */
        var inT = !!x.closest('.rs-tlist'), sib = menu.querySelectorAll(inT ? '.rs-tlist .rs-trow:not([hidden]) [data-bm-pin]' : '[data-bm-list] [data-bm-pin]');
        bm.focus = (inT ? 'tl:' : 'bk:') + Array.prototype.indexOf.call(sib, x); togglePin(x.getAttribute('data-bm-pin')); return; }
      if ((x = t.closest('[data-bm-same]'))) { e.stopPropagation(); var b = bmGet();
        if (!b.same) b.same = true;
        else { b.same = false; sharedKeys().forEach(function (k) { if (!bmHas(b, k)) b.items.push({ kind: 'tool', key: k }); }); }   /* turning it off keeps everything */
        bm.focus = 'same'; bmPut(b); return; }
      if ((x = t.closest('[data-bm-new]'))) { e.stopPropagation(); var b2 = bmGet(), id = 'f' + Date.now().toString(36);
        b2.items.push({ kind: 'folder', id: id, name: 'New Folder', open: true, items: [] }); bm.rename = id; bmPut(b2); return; }
      if ((x = t.closest('[data-bm-toggle]'))) { e.stopPropagation(); var b3 = bmGet(), f3 = bmFind(b3, 'folder:' + x.getAttribute('data-bm-toggle'));
        if (f3) { f3.list[f3.i].open = f3.list[f3.i].open === false; bm.focus = 'toggle:' + x.getAttribute('data-bm-toggle'); bmPut(b3); } return; }
      if ((x = t.closest('[data-bm-ren]'))) { e.stopPropagation(); bm.rename = x.getAttribute('data-bm-ren'); renderAll(); return; }
      if ((x = t.closest('[data-bm-del]'))) { e.stopPropagation(); var b4 = bmGet(), f4 = bmFind(b4, 'folder:' + x.getAttribute('data-bm-del'));
        if (f4) { var gone = b4.items.splice(f4.i, 1)[0]; Array.prototype.splice.apply(b4.items, [f4.i, 0].concat(gone.items || [])); bmPut(b4); } return; }
      if (t.closest('[data-bm-handle]') || t.closest('[data-bm-rename]') || t.closest('[data-bm-find]')) e.stopPropagation();
    });
    menu.addEventListener('keydown', function (e) {
      var h = e.target.closest && e.target.closest('[data-bm-handle]');
      if (h && /^Arrow(Up|Down|Left|Right)$/.test(e.key)) { e.preventDefault(); e.stopPropagation();
        var id = h.getAttribute('data-bm-handle'), dir = (e.key === 'ArrowUp' || e.key === 'ArrowLeft') ? -1 : 1;
        if (bmGet().same) { var ks = sharedKeys(), k = id.slice(5), at = ks.indexOf(k), to = at + dir;
          if (at >= 0 && to >= 0 && to < ks.length) { ks.splice(at, 1); ks.splice(to, 0, k); bm.focus = id; setShared(ks); } }
        else bmMoveKey(id, dir);
        return; }
      var r = e.target.closest && e.target.closest('[data-bm-rename]');
      if (r) { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); r.blur(); } else if (e.key === 'Escape') { e.preventDefault(); bm.rename = null; renderAll(); } }
    });
    menu.addEventListener('focusout', function (e) {
      var r = e.target.closest && e.target.closest('[data-bm-rename]'); if (!r || bm.rename !== r.getAttribute('data-bm-rename')) return;
      var b = bmGet(), f = bmFind(b, 'folder:' + bm.rename), v = String(r.value || '').replace(/\s+/g, ' ').trim().slice(0, 40);
      bm.focus = 'ren:' + bm.rename; bm.rename = null;
      if (f && v) { f.list[f.i].name = v; bmPut(b); } else renderAll();
    });
    menu.addEventListener('input', function (e) {
      if (!e.target.matches || !e.target.matches('[data-bm-find]')) return;
      var q = e.target.value.trim().toLowerCase(), rows = menu.querySelectorAll('.rs-trow'), shown = 0;
      for (var i = 0; i < rows.length; i++) { var hit = !q || rows[i].getAttribute('data-bm-name').indexOf(q) >= 0; rows[i].hidden = !hit; if (hit) shown++; }
      var none = menu.querySelector('.rs-tnone'); if (none) none.hidden = shown > 0;
    });
    /* Drag and drop: a line shows where it will land; a tool dropped on a folder's name goes into it. */
    function clearDrop() { var d = menu.querySelectorAll('.rs-drop-before,.rs-drop-after,.rs-drop-into'); for (var i = 0; i < d.length; i++) d[i].classList.remove('rs-drop-before', 'rs-drop-after', 'rs-drop-into'); }
    function target(e) {
      var el = e.target.closest && (e.target.closest('.rs-frow') || e.target.closest('.rs-brow')); if (!el || !bm.drag) return null;
      var id = el.classList.contains('rs-frow') ? 'folder:' + el.getAttribute('data-bm-folder') : el.getAttribute('data-bm-item');
      var r = el.getBoundingClientRect(), y = e.clientY - r.top;
      var where = el.classList.contains('rs-frow') && /^tool:/.test(bm.drag) && y > r.height * 0.3 && y < r.height * 0.7 ? 'into' : (y < r.height / 2 ? 'before' : 'after');
      return { el: el, id: id, where: where };
    }
    menu.addEventListener('dragstart', function (e) {
      var it = e.target.closest && (e.target.closest('.rs-frow') || e.target.closest('.rs-brow')); if (!it) return;
      bm.drag = it.classList.contains('rs-frow') ? 'folder:' + it.getAttribute('data-bm-folder') : it.getAttribute('data-bm-item');
      try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', bm.drag); } catch (x) {}
      it.classList.add('rs-dragging');
    });
    menu.addEventListener('dragover', function (e) { var t = target(e); if (!t) return; e.preventDefault(); clearDrop(); t.el.classList.add('rs-drop-' + t.where); });
    menu.addEventListener('dragleave', function (e) { if (e.target === menu) clearDrop(); });
    menu.addEventListener('drop', function (e) { var t = target(e); clearDrop(); if (!t) return; e.preventDefault(); e.stopPropagation();
      var id = bm.drag; bm.drag = null;
      if (bmGet().same) { var ks = sharedKeys(), k = id.slice(5), tk = t.id.slice(5), a = ks.indexOf(k); if (a < 0) return; ks.splice(a, 1);
        var at = ks.indexOf(tk); if (at < 0) at = ks.length; ks.splice(t.where === 'after' ? at + 1 : at, 0, k); bm.focus = id; setShared(ks); }
      else bmDrop(id, t.id, t.where); });
    menu.addEventListener('dragend', function () { bm.drag = null; clearDrop(); var d = menu.querySelector('.rs-dragging'); if (d) d.classList.remove('rs-dragging'); });
  }
  function bmRestoreFocus(menu) {
    if (bm.rename) { var inp = menu.querySelector('[data-bm-rename]'); if (inp) { inp.focus(); inp.select(); } return; }
    var f = bm.focus; bm.focus = null; if (!f) return;
    var sel = f === 'same' ? '[data-bm-same]' : /^pin:/.test(f) ? '[data-bm-pin="' + f.slice(4) + '"]' : /^toggle:/.test(f) ? '[data-bm-toggle="' + f.slice(7) + '"]'
      : /^ren:/.test(f) ? '[data-bm-ren="' + f.slice(4) + '"]' : '[data-bm-handle="' + f + '"]';
    if (/^(tl|bk):/.test(f)) {
      var list = menu.querySelectorAll(/^tl:/.test(f) ? '.rs-tlist .rs-trow:not([hidden]) [data-bm-pin]' : '[data-bm-list] [data-bm-pin]'), n = +f.slice(3);
      var to = list[Math.min(n, list.length - 1)]; if (to) to.focus({ preventScroll: true }); return;
    }
    var el = null; try { el = menu.querySelector(sel); } catch (e) {}
    if (el) el.focus();
  }

  function renderInto(el) {
    var s = read();
    if (!s) {
      el.innerHTML = '<span class="rs-wrap"><button type="button" class="rs-signin">Sign in</button></span>';
      el.querySelector('.rs-signin').addEventListener('click', function () { openModal({}); });
      return;
    }
    /* Bookmarks first, then every tool this person has access to, A to Z (Jonna's request, 28 Nov 2026). */
    var hereT = currentEntry(), herePath = hereT ? String(hereT.path).toLowerCase() : null;
    /* Shown only to admins. Anyone else never sees a way into it, rather than seeing a
       gear that leads to a sign-in they cannot pass. */
    var homeLink = '<a class="rs-mlink" href="https://resources.mismo.org/">' + HOME + 'MISMO Resources Home</a>';
    var pwLink = s.passwords ? '<button type="button" class="rs-mlink rs-mpw">' + KEY_ICON + 'Change Password</button>' : '';
    var adminLink = api.isAdmin()
      ? '<a class="rs-mlink" href="/initiative-hub/admin.html">' + GEAR + 'Admin Panel</a>' : '';

    el.innerHTML =
      '<span class="rs-wrap">' +
        '<button type="button" class="rs-who" aria-haspopup="true" aria-expanded="false" title="' + esc(s.name) + '">' +
          '<span class="rs-av">' + esc(initials(s.name)) + '</span>' +
          '<span class="rs-first">' + esc(firstName(s.name)) + '</span><span class="rs-chev">&#9662;</span>' +
        '</button>' +
        '<div class="rs-menu" role="menu" hidden>' +
          '<div class="rs-mhead"><span class="rs-av">' + esc(initials(s.name)) + '</span>' +
            '<div><div class="rs-mname">' + esc(s.name) + '</div><div class="rs-mmail">' + esc(s.email) + '</div></div></div>' +
          bookmarksHTML(herePath) + allToolsHTML(herePath) +
          homeLink + pwLink + adminLink +
          '<div class="rs-mfoot"><span class="rs-mexp">Signed in until ' + esc(timeOf(s.expiresAt)) + '</span>' +
            '<button type="button" class="rs-mout">Sign Out</button></div>' +
        '</div>' +
      '</span>';

    var btn = el.querySelector('.rs-who'), menu = el.querySelector('.rs-menu');
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = menu.hidden;
      closeMenus();
      menu.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      if (open) { refreshMe(30000); bmSync(false); }
    });
    wireMenu(menu);
    el.querySelector('.rs-mout').addEventListener('click', function () { api.signOut(); });
    var mpw = el.querySelector('.rs-mpw'); if (mpw) mpw.addEventListener('click', function () { closeMenus(); openChangePassword(); });
  }
  function closeMenus() {
    var ms = document.querySelectorAll('.rs-menu');
    for (var i = 0; i < ms.length; i++) ms[i].hidden = true;
    var bs = document.querySelectorAll('.rs-who');
    for (var j = 0; j < bs.length; j++) bs[j].setAttribute('aria-expanded', 'false');
  }
  document.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('.rs-wrap')) closeMenus(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenus(); });

  /* ---------- your own password ----------
     The rules mirror the relay's (which is what actually decides): at least PW_MIN characters,
     and not containing your name, your email or "MISMO". Breached passwords are caught by the
     relay when you save. */
  var PW_MIN = 13;
  function pwChecks(pw, s, confirm) {
    var low = String(pw || '').toLowerCase();
    var parts = [String((s && s.email) || '').split('@')[0]].concat(String((s && s.name) || '').split(/\s+/)).concat(['mismo'])
      .map(function (t) { return t.toLowerCase(); }).filter(function (t) { return t.length >= 3; });
    var clean = low.length > 0 && !parts.some(function (t) { return low.indexOf(t) >= 0; });
    return [
      { ok: String(pw || '').length >= PW_MIN, text: 'At least ' + PW_MIN + ' characters. A few unrelated words make a strong password that\u2019s easy to remember.' },
      { ok: clean, text: 'Doesn\u2019t include your name, your email or \u201cMISMO\u201d' },
      { ok: confirm !== undefined && String(pw || '').length > 0 && confirm === pw, text: 'Both entries match' }
    ];
  }
  function checksHTML(list) { return list.map(function (c) { return '<li class="' + (c.ok ? 'ok' : '') + '">' + esc(c.text) + '</li>'; }).join(''); }
  function openChangePassword() {
    var s = read(); if (!s) return openModal({});
    var scrim = document.createElement('div');
    scrim.className = 'rs-scrim'; scrim.setAttribute('role', 'dialog'); scrim.setAttribute('aria-modal', 'true'); scrim.setAttribute('aria-label', 'Change your password');
    scrim.innerHTML = '<div class="rs-card"><div class="rs-chead"><div class="rs-ctitle">Change your password</div><div class="rs-csub">For ' + esc(s.email) + '</div></div>' +
      '<div class="rs-cbody"><div class="rs-banner rs-b-err" data-rs-err><span>!</span><span data-rs-errtext></span></div>' +
      '<div class="rs-fld"><label for="rs-pcur">Current password</label><input id="rs-pcur" type="password" autocomplete="current-password"></div>' +
      '<div class="rs-fld"><label for="rs-pnew">New password</label><input id="rs-pnew" type="password" autocomplete="new-password"></div>' +
      '<div class="rs-fld"><label for="rs-pnew2">New password again</label><input id="rs-pnew2" type="password" autocomplete="new-password"></div>' +
      '<ul class="rs-checks" aria-live="polite"></ul>' +
      '<button type="button" class="rs-go" data-rs-pgo>Change password</button><button type="button" class="rs-quiet" data-rs-pcancel>Cancel</button>' +
      '<div class="rs-note">Changing it signs you out everywhere else.</div></div></div>';
    document.body.appendChild(scrim);
    passwordEyes(scrim);
    var cur = scrim.querySelector('#rs-pcur'), nw = scrim.querySelector('#rs-pnew'), nw2 = scrim.querySelector('#rs-pnew2'), checks = scrim.querySelector('.rs-checks');
    var go = scrim.querySelector('[data-rs-pgo]'), err = scrim.querySelector('[data-rs-err]'), errText = scrim.querySelector('[data-rs-errtext]');
    function paint() { checks.innerHTML = checksHTML(pwChecks(nw.value, s, nw2.value)); }
    function say(msg, good) { errText.textContent = msg; err.className = 'rs-banner ' + (good ? 'rs-b-ok' : 'rs-b-err') + ' on'; }
    function close() { if (scrim.parentNode) scrim.parentNode.removeChild(scrim); }
    nw.addEventListener('input', paint); nw2.addEventListener('input', paint); paint();
    scrim.querySelector('[data-rs-pcancel]').addEventListener('click', close);
    scrim.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    go.addEventListener('click', function () {
      if (!cur.value) return say('Enter your current password.');
      if (!pwChecks(nw.value, s, nw2.value).every(function (c) { return c.ok; })) return say('The new password doesn\u2019t meet the checks yet.');
      go.disabled = true; go.textContent = 'Changing\u2026';
      fetch(RELAY_URL + '/' + LOGIN_PROJECT + '/auth/password', { method: 'POST', cache: 'no-store',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + s.token }, body: JSON.stringify({ current: cur.value, password: nw.value }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (b) { return { r: r, b: b }; }); })
        .then(function (x) {
          if (x.r.ok && x.b.token) {
            write({ token: x.b.token, name: x.b.name || s.name, email: x.b.email || s.email, access: x.b.access || s.access, platformAdmin: x.b.platformAdmin === true, passwords: true, expiresAt: x.b.expiresAt });
            rememberDevice(x.b.email || s.email, x.b.device);   /* this browser stays remembered; the relay forgets the others */
            say('Password changed. A confirmation is on its way to your email.', true); go.hidden = true;
            setTimeout(close, 2200); return;
          }
          if (x.r.status === 400 && x.b.problems) return say(x.b.problems.join(' '));
          if (x.r.status === 401) return say('Your session has ended. Sign in again, then change your password.');
          if (x.r.status === 503 || x.r.status === 404) return say('Changing your own password isn\u2019t switched on yet. Ask a MISMO administrator to reset it.');
          say(x.b.message || ('That didn\u2019t work (' + x.r.status + ').'));
        }, function () { say('Could not reach the sign-in service. Check your connection and try again.'); })
        .then(function () { if (go.isConnected){ go.disabled = false; go.textContent = 'Change password'; } });
    });
    setTimeout(function () { cur.focus(); }, 30);
  }
  api.pwChecks = pwChecks; api.checksHTML = checksHTML;   // for /reset-password.html

  /* The show-password eye. Wraps each password box under root once; the button keeps the cursor
     where it was (and the focus in the box), and spell-check stays off while it shows. */
  var EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var EYE_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.6 5.1A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2 M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.9 9.9 0 0 0 5.4-1.6 M9.9 9.9a3 3 0 0 0 4.2 4.2 M3 3l18 18"/></svg>';
  function passwordEyes(root) {
    var boxes = (root || document).querySelectorAll('input[type="password"]:not([data-rs-eye])');
    Array.prototype.forEach.call(boxes, function (box) {
      box.setAttribute('data-rs-eye', ''); box.spellcheck = false; box.setAttribute('autocapitalize', 'off'); box.setAttribute('autocorrect', 'off');
      var wrap = document.createElement('span'); wrap.className = 'rs-pw';
      var mb = window.getComputedStyle(box).marginBottom;                 /* the box's own spacing moves to the wrapper, so the eye centres on the box */
      if (mb && mb !== '0px') { wrap.style.marginBottom = mb; box.style.marginBottom = '0'; }
      box.parentNode.insertBefore(wrap, box); wrap.appendChild(box);
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'rs-eye'; if (box.id) btn.setAttribute('aria-controls', box.id);
      function show(on) { btn.innerHTML = on ? EYE_OFF : EYE; btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.setAttribute('aria-label', on ? 'Hide password' : 'Show password'); btn.title = on ? 'Hide password' : 'Show password'; }
      show(false);
      btn.addEventListener('mousedown', function (e) { if (document.activeElement === box) e.preventDefault(); });   /* keep typing where you were */
      btn.addEventListener('click', function () {
        var focused = document.activeElement === box, a = box.selectionStart, z = box.selectionEnd, on = box.type === 'password';
        box.type = on ? 'text' : 'password'; show(on);
        /* switching the type resets the cursor to the start once the browser has redrawn the box, so it is put back then too */
        if (focused) { box.focus(); var put = function () { try { box.setSelectionRange(a, z); } catch (e) {} }; put(); setTimeout(put, 0); }
      });
      wrap.appendChild(btn);
    });
  }
  api.passwordEyes = passwordEyes;   // for /reset-password.html
  /* The reset page signs the person in with what the relay returned. */
  api.adopt = function (b) { rememberDevice(b.email, b.device); write({ token: b.token, name: b.name || b.email, email: b.email, access: b.access || {}, platformAdmin: b.platformAdmin === true, passwords: true, expiresAt: b.expiresAt }); };

  /* ---------- the sign-in screen ---------- */
  /* The navy panel of the whole-page screen: the logo, the tool's name, and the line the
     page's own masthead carries above it. */
  function toolTitle(opts) {
    if (opts.title) return opts.title;
    var n = String(opts.toolName || '').replace(/^the\s+/i, '');
    if (n) return n.charAt(0).toUpperCase() + n.slice(1);
    var hq = document.querySelector('.hqname');
    if (hq && hq.textContent.trim()) return hq.textContent.trim();
    var key = opts.project || currentTool();
    for (var i = 0; i < TOOLS.length; i++) if (TOOLS[i].key === key) return TOOLS[i].name;
    return 'MISMO Resources';
  }
  function sideHTML(opts) {
    var eb = opts.eyebrow;
    if (eb == null) { var m = document.querySelector('.eyebrow-m'); eb = m ? m.textContent.trim() : ''; }
    return '<div class="rs-side"><span class="rs-plate">' + LOGO + '</span>' +
      '<div class="rs-brand"><span class="rs-bar"></span>' +
        (eb ? '<div class="rs-eyebrow">' + esc(eb) + '</div>' : '') +
        '<h1 class="rs-tool">' + esc(toolTitle(opts)) + '</h1>' +
        '<div class="rs-part">Part of MISMO Resources</div></div></div>';
  }

  var pending = null;   // one screen at a time; a second request joins the first

  function openModal(opts) {
    if (pending) return pending.promise;
    var resolveFn, rejectFn;
    var promise = new Promise(function (res, rej) { resolveFn = res; rejectFn = rej; });
    pending = { promise: promise };

    var prev = read();
    var expired = opts.reason === 'expired';
    var noAccess = opts.reason === 'no-access';
    /* On a page that shows nothing without signing in, dismissing the window would leave
       a blank screen, so the way out goes back to the home page instead. */
    var leave = opts.gated ? 'Back to MISMO Resources' : (noAccess ? 'Close' : 'Cancel');
    var title = expired ? 'Sign in to finish saving'
      : noAccess ? (opts.toolName ? 'You do not have access to ' + opts.toolName : 'You do not have access to this')
      : 'Sign in to MISMO Resources';
    var sub = expired ? ''
      : noAccess ? 'Ask an administrator to add it to your account, or sign in with a different one.'
      : 'One sign-in covers every tool you have access to.';
    /* Named rather than described, because the usual cause of this screen is being
       signed in as the wrong account, and that is only obvious once you see which one. */
    var whoami = (noAccess && prev)
      ? '<div class="rs-whoami"><span class="rs-av">' + esc(initials(prev.name || prev.email)) + '</span>' +
        '<span><span class="rs-wname">' + esc(prev.name || prev.email) + '</span>' +
        '<span class="rs-wmail">' + esc(prev.email) + '</span></span></div>'
      : '';
    var askHref = 'mailto:' + ACCESS_CONTACT +
      '?subject=' + encodeURIComponent('Access request: ' + (opts.toolName || document.title || 'MISMO Resources')) +
      '&body=' + encodeURIComponent(
        'Hello,\n\nCould I be given access to ' + (opts.toolName || document.title || 'this application') + '?\n\n' +
        (prev ? 'My account: ' + prev.email + '\n' : '') +
        'Page: ' + location.href + '\n\nThank you.');

    /* Whole page when the page has nothing to show without access; the smaller window
       over the page when someone is mid-task (a save that needs signing in again) or the
       page is public anyway. */
    var full = !!opts.gated && !expired;
    var scrim = document.createElement('div');
    scrim.className = 'rs-scrim' + (full ? ' rs-full' : '');
    scrim.setAttribute('role', 'dialog');
    scrim.setAttribute('aria-modal', 'true');
    scrim.setAttribute('aria-label', title);
    scrim.innerHTML = (full ? sideHTML(opts) + '<div class="rs-main">' : '') +
      '<div class="rs-card">' +
        '<div class="rs-chead"><div class="rs-ctitle">' + esc(title) + '</div>' + (sub ? '<div class="rs-csub">' + esc(sub) + '</div>' : '') + '</div>' +
        '<div class="rs-cbody">' +
          '<div class="rs-banner rs-b-warn' + (expired ? ' on' : '') + '"><span>&#9201;</span><span>Your session expired while you were working. Nothing has been lost. Sign in and your save will go through.</span></div>' +
          (noAccess ? whoami : '') +
          '<div class="rs-banner rs-b-info' + (noAccess && !prev ? ' on' : '') + '"><span>i</span><span>' +
            'You are not signed in, and this application is not open to everyone.' +
          '</span></div>' +
          '<div class="rs-banner rs-b-err" data-rs-err><span>!</span><span data-rs-errtext></span></div>' +
          '<div' + (noAccess ? ' hidden' : '') + '>' +
            '<div class="rs-fld"><label for="rs-email">Email</label><input id="rs-email" type="email" autocomplete="username" placeholder="name@company.com"></div>' +
            '<div class="rs-fld"><label for="rs-pass">Password</label><input id="rs-pass" type="password" autocomplete="current-password"></div>' +
            '<button type="button" class="rs-forgot" data-rs-forgot>Forgot your password?</button>' +
            '<button type="button" class="rs-go" data-rs-go>' + (expired ? 'Sign in and save' : 'Sign in') + '</button>' +
          '</div>' +
          '<div data-rs-fview hidden>' +
            '<p class="rs-note" style="margin:0 0 12px;text-align:left">Enter your email and we\u2019ll send a link to set a new password. It works once, for one hour.</p>' +
            '<div class="rs-fld"><label for="rs-femail">Email</label><input id="rs-femail" type="email" autocomplete="username" placeholder="name@company.com"></div>' +
            '<button type="button" class="rs-go" data-rs-fgo>Send reset link</button>' +
            '<button type="button" class="rs-quiet" data-rs-fback>Back to sign in</button>' +
          '</div>' +
          '<div data-rs-cview hidden>' +
            '<p class="rs-note" style="margin:0 0 12px;text-align:left" data-rs-cnote></p>' +
            '<div class="rs-fld"><label for="rs-code">Sign-in code</label><input id="rs-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="9" spellcheck="false" placeholder="123456"></div>' +
            '<button type="button" class="rs-go" data-rs-cgo>' + (expired ? 'Sign in and save' : 'Sign in') + '</button>' +
            '<button type="button" class="rs-quiet" data-rs-cnew>Send a new code</button>' +
            '<button type="button" class="rs-quiet" data-rs-cback>Back to sign in</button>' +
          '</div>' +
          (noAccess ? '<a class="rs-go rs-golink" href="' + esc(askHref) + '">Ask for access</a>' +
                      '<button type="button" class="rs-quiet" data-rs-switch>Sign in as someone else</button>' : '') +
          '<button type="button" class="rs-quiet" data-rs-cancel>' + esc(leave) + '</button>' +
          '<div class="rs-note">' + (noAccess
            ? 'Accounts and what each one can reach are managed by a MISMO administrator.'
            : 'Accounts are created by a MISMO administrator.') + '</div>' +
        '</div>' +
      '</div>' + (full ? '</div>' : '');
    document.body.appendChild(scrim);
    if (full) { root.classList.add('rs-locked'); unwait(); }

    passwordEyes(scrim);
    var email = scrim.querySelector('#rs-email'), pass = scrim.querySelector('#rs-pass');
    var go = scrim.querySelector('[data-rs-go]'), err = scrim.querySelector('[data-rs-err]'), errText = scrim.querySelector('[data-rs-errtext]');
    var known = prev || lastKnown;
    if (known && known.email && email) email.value = known.email;
    setTimeout(function () { (email && !email.value ? email : pass || go).focus(); }, 30);

    function showErr(msg) { errText.textContent = msg; err.className = 'rs-banner rs-b-err on'; }
    function close(result, error) {
      if (scrim.parentNode) scrim.parentNode.removeChild(scrim);
      root.classList.remove('rs-locked');
      pending = null;
      error ? rejectFn(error) : resolveFn(result);
    }

    function submit() {
      var e = (email.value || '').trim().toLowerCase(), p = pass.value || '';
      if (!e || e.indexOf('@') < 0) return showErr('Enter your email.');
      if (!p) return showErr('Enter your password.');
      go.disabled = true; go.textContent = 'Signing in\u2026'; err.classList.remove('on');
      fetch(RELAY_URL + '/' + LOGIN_PROJECT + '/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
        body: JSON.stringify({ email: e, password: p, device: deviceFor(e) || undefined })
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (b) { return { r: r, b: b }; });
      }).then(function (x) {
        if (x.r.ok && x.b.token) return signedIn(x.b, e);
        if (x.r.ok && x.b.codeRequired && x.b.ticket) return showCode(e, p, x.b.ticket);   /* two-step sign-in (relay request 10) */
        /* One message for a wrong password, an unknown email and an expired account —
           the relay deliberately does not say which, and neither does this. A relay with
           self-service passwords adds how many tries are left, and 423 once locked. */
        if (x.r.status === 423) { showErr(x.b.message || 'This account is locked. Reset your password to unlock it.'); showForgot(true); }
        else if (x.r.status === 401) showErr(x.b.message || 'That email and password do not match an account.');
        else if (x.r.status === 502) showErr(x.b.error === 'CODE_NOT_SENT' && x.b.message ? x.b.message : 'Sign-in is briefly unavailable. Your work is safe. Try again in a minute.');
        else showErr(x.b.message || ('Sign-in failed (' + x.r.status + ').'));
      }).catch(function () {
        showErr('Could not reach the sign-in service. Check your connection and try again.');
      }).then(function () {
        if (go.isConnected) { go.disabled = false; go.textContent = expired ? 'Sign in and save' : 'Sign in'; }
      });
    }

    /* "Forgot your password?": the same card, switched to asking for an email. The answer is
       the same whether or not there is an account, so it reveals nothing. */
    var fview = scrim.querySelector('[data-rs-fview]'), fgo = scrim.querySelector('[data-rs-fgo]'), femail = scrim.querySelector('#rs-femail');
    var signinView = go ? go.parentNode : null;
    function showForgot(locked) {
      if (!fview || !signinView) return;
      if (locked) { var fl = scrim.querySelector('[data-rs-forgot]'); if (fl) { fl.textContent = 'Reset your password'; fl.classList.add('rs-go'); fl.classList.remove('rs-forgot'); } return; }
      signinView.hidden = true; fview.hidden = false; err.classList.remove('on');
      femail.value = (email.value || '').trim(); setTimeout(function () { (femail.value ? fgo : femail).focus(); }, 20);
    }
    var flink = scrim.querySelector('[data-rs-forgot]');
    if (flink) flink.addEventListener('click', function () { showForgot(false); });
    var fback = scrim.querySelector('[data-rs-fback]');
    if (fback) fback.addEventListener('click', function () { fview.hidden = true; signinView.hidden = false; err.classList.remove('on'); (pass || email).focus(); });
    function sendReset() {
      var e = (femail.value || '').trim().toLowerCase();
      if (!e || e.indexOf('@') < 0) return showErr('Enter your email.');
      fgo.disabled = true; fgo.textContent = 'Sending\u2026'; err.classList.remove('on');
      fetch(RELAY_URL + '/' + LOGIN_PROJECT + '/auth/forgot', { method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store', body: JSON.stringify({ email: e }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (b) { return { r: r, b: b }; }); })
        .then(function (x) {
          if (x.r.ok) { errText.textContent = 'If there\u2019s an account for ' + e + ', a reset link is on its way. Check your email; it works once, for one hour.'; err.className = 'rs-banner rs-b-ok on'; fgo.hidden = true; return; }
          if (x.r.status === 503 || x.r.status === 404) return showErr('Resetting your own password isn\u2019t switched on yet. Ask a MISMO administrator to reset it.');
          showErr(x.b.message || ('That didn\u2019t work (' + x.r.status + '). Try again.'));
        }, function () { showErr('Could not reach the sign-in service. Check your connection and try again.'); })
        .then(function () { if (fgo.isConnected){ fgo.disabled = false; fgo.textContent = 'Send reset link'; } });
    }
    if (fgo) fgo.addEventListener('click', sendReset);
    if (femail) femail.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') sendReset(); });
    function signedIn(b, e) {
      var s = { token: b.token, name: b.name || e, email: b.email || e,
                access: b.access || {}, platformAdmin: b.platformAdmin === true,
                passwords: b.passwords === true, expiresAt: b.expiresAt };
      write(s);
      rememberDevice(s.email, b.device);
      close(s);
    }

    /* The code step (two-step sign-in, relay request 10). After the right password the relay may email a six-digit code
       instead of signing in. It is entered here; it never submits itself, because two wrong codes lock the account.
       "Send a new code" repeats the password step with what was typed (kept only while this card is open). */
    var cview = scrim.querySelector('[data-rs-cview]'), cgo = scrim.querySelector('[data-rs-cgo]'), ccode = scrim.querySelector('#rs-code');
    var cnote = scrim.querySelector('[data-rs-cnote]'), cnew = scrim.querySelector('[data-rs-cnew]'), cback = scrim.querySelector('[data-rs-cback]');
    var codeFor = { ticket: null, email: '', password: '' };
    function showCode(e, p, ticket) {
      codeFor = { ticket: ticket, email: e, password: p };
      if (signinView) signinView.hidden = true; if (fview) fview.hidden = true; cview.hidden = false; err.classList.remove('on');
      cnote.innerHTML = 'We emailed a six-digit code to <b>' + esc(e) + '</b>. It works once, for 10 minutes, and this browser will be remembered for 30 days.';
      ccode.value = ''; ccode.disabled = false; cgo.disabled = false; cgo.hidden = false; cnew.hidden = false; cnote.hidden = false; ccode.parentNode.style.display = '';
      setTimeout(function () { ccode.focus(); }, 20);
    }
    function sendCode() {
      var c = (ccode.value || '').replace(/\D/g, '');
      if (c.length !== 6) return showErr('Enter the six-digit code from your email.');
      cgo.disabled = true; cgo.textContent = 'Checking\u2026'; err.classList.remove('on');
      fetch(RELAY_URL + '/' + LOGIN_PROJECT + '/auth/code', { method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
        body: JSON.stringify({ ticket: codeFor.ticket, code: c }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (b) { return { r: r, b: b }; }); })
        .then(function (x) {
          if (x.r.ok && x.b.token) { var em = codeFor.email; codeFor = { ticket: null, email: '', password: '' }; return signedIn(x.b, x.b.email || em); }
          if (x.r.status === 423) { showErr(x.b.message || 'This account is locked. Check your email for a link to set a new password.');
            ccode.value = ''; ccode.disabled = true; ccode.parentNode.style.display = 'none'; cnote.hidden = true; cgo.hidden = true; cnew.hidden = true; return; }
          if (x.b.error === 'OLD_CODE') { showErr(x.b.message); ccode.select(); return; }
          if (x.b.error === 'WRONG_CODE' || x.b.error === 'CODE_EXPIRED') { showErr(x.b.message || 'That code didn\u2019t work.'); ccode.value = ''; ccode.focus(); return; }
          showErr(x.b.message || ('That didn\u2019t work (' + x.r.status + '). Try again.'));
        }, function () { showErr('Could not reach the sign-in service. Check your connection and try again.'); })
        .then(function () { if (cgo.isConnected) { cgo.disabled = false; cgo.textContent = expired ? 'Sign in and save' : 'Sign in'; } });
    }
    function newCode() {
      cnew.disabled = true; err.classList.remove('on');
      fetch(RELAY_URL + '/' + LOGIN_PROJECT + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
        body: JSON.stringify({ email: codeFor.email, password: codeFor.password }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (b) { return { r: r, b: b }; }); })
        .then(function (x) {
          if (x.r.ok && x.b.token) return signedIn(x.b, codeFor.email);
          if (x.r.ok && x.b.ticket) { codeFor.ticket = x.b.ticket; ccode.value = ''; ccode.focus();
            errText.textContent = 'A new code is on its way. Use the one in your newest email.'; err.className = 'rs-banner rs-b-ok on'; return; }
          showErr(x.b.message || ('A new code couldn\u2019t be sent (' + x.r.status + '). Try again in a minute.'));
        }, function () { showErr('Could not reach the sign-in service. Check your connection and try again.'); })
        .then(function () { if (cnew.isConnected) cnew.disabled = false; });
    }
    if (cgo) cgo.addEventListener('click', sendCode);
    if (ccode) ccode.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') sendCode(); });
    if (cnew) cnew.addEventListener('click', newCode);
    if (cback) cback.addEventListener('click', function () { codeFor = { ticket: null, email: '', password: '' }; cview.hidden = true; if (signinView) signinView.hidden = false; err.classList.remove('on'); (pass || email).focus(); });

    if (go) go.addEventListener('click', submit);
    if (pass) pass.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
    if (email) email.addEventListener('keydown', function (e) { if (e.key === 'Enter') pass.focus(); });
    var sw = scrim.querySelector('[data-rs-switch]');
    /* Chained, not fired and forgotten. The caller is awaiting THIS promise; opening a
       second screen underneath it would sign the person in with nobody listening. */
    if (sw) sw.addEventListener('click', function () {
      write(null);
      if (scrim.parentNode) scrim.parentNode.removeChild(scrim);
      root.classList.remove('rs-locked');
      pending = null;
      openModal({ gated: opts.gated, toolName: opts.toolName, title: opts.title, eyebrow: opts.eyebrow, project: opts.project }).then(resolveFn, rejectFn);
    });
    function dismiss() {
      if (opts.gated) { location.href = '/'; return; }
      close(null, new Error('cancelled'));
    }
    scrim.querySelector('[data-rs-cancel]').addEventListener('click', dismiss);
    scrim.addEventListener('keydown', function (e) { if (e.key === 'Escape') dismiss(); });
    return promise;
  }

  /* ---------- start ---------- */
  /* ---------- Open a view from the address (Perry, 13 Oct 2026) ----------
     <tool>/#open=<view> presses the tool's own button for that view ([data-hq], [data-view] or [data-page] = <view>)
     once it is on screen, so the home page can pin any view. Several tools restore their last view when their data
     arrives, so it presses again over the next few seconds (choosing the same view twice changes nothing), and stops
     the moment the person clicks or types anything. Does nothing if the tool has no such view, or it isn't shown. */
  function openFromAddress() {
    var m = /^#open=([A-Za-z0-9_-]{1,40})$/.exec(location.hash || ''); if (!m) return;
    var id = m[1], sel = '[data-hq="' + id + '"],[data-view="' + id + '"],[data-page="' + id + '"]', tries = 0, presses = 0, stop = false;
    function quit() { stop = true; }
    ['pointerdown', 'keydown'].forEach(function (ev) { window.addEventListener(ev, function (e) { if (e.isTrusted) quit(); }, { capture: true, once: true }); });
    function find() { var els = document.querySelectorAll(sel); for (var i = 0; i < els.length; i++) { if (els[i].offsetParent !== null && !els[i].disabled) return els[i]; } return null; }
    function press() { var el = find(); if (el && !stop) { el.click(); presses++; } return !!el; }
    var t = setInterval(function () {
      if (stop || ++tries > 80) { clearInterval(t); return; }
      if (press()) { clearInterval(t);
        /* leave the plain #<view>: tools that read the address themselves (Website Migration HQ, QR) open it too */
        try { history.replaceState(null, '', location.pathname + location.search + '#' + id); } catch (e) {}
        setTimeout(press, 1500); setTimeout(press, 4000); setTimeout(press, 8000); }
    }, 250);
  }
  function start() {
    scheduleExpiry();
    viewAsBar();
    openFromAddress();
    window.addEventListener('hashchange', openFromAddress);   /* a #open= link followed from within the same tool */
    var auto = document.getElementById('rs-account');
    if (auto) api.mount(auto);
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
})();

/* ============================================================================
   December — the santa hat on the O and a little snow (/assets/holiday.js)
   ----------------------------------------------------------------------------
   Jonna, Nov 26, 2026: every internal tool wears the hat from December 1 to 31.
   It loads only on internal tool pages (they carry the sign-in chip, #rs-account)
   for people signed in with a MISMO or MBA address. The website, forms,
   applications and anything assessors, contractors, sponsors or the public see
   stay as they are (MyMISMO loads it with its own line). Since Nov 27, 2026
   it also carries the other holidays (see holiday.js); on an ordinary day it
   does nothing. Preview with ?holiday=preview, or ?holiday=<holiday name>.
   ============================================================================ */
(function () {
  try {
    /* holiday.js works out the day itself (December, and the other holidays in its calendar) and does
       nothing on an ordinary day, so it loads on every internal page (Jonna, Nov 27, 2026) */
    var tries = 0;
    (function go() {
      var s = null;
      try { s = JSON.parse(localStorage.getItem('resources:session') || 'null'); } catch (e) {}
      var email = s && s.email ? String(s.email).toLowerCase() : '';
      /* internal tool pages only: they show the sign-in chip (#rs-account). Public forms, applications,
         work-product downloads and anything reached from the website never get it. */
      var publicPage = /^\/(forms|work-products|apply|join|renew|application)s?(\/|$)/i.test(location.pathname) ||
        /\/(apply|application|join|renew|renewal|sign|beta|setup|form)[^\/]*(\/|\.html)?$/i.test(location.pathname);
      if (publicPage) return;
      if (/@(mismo|mba)\.org$/.test(email) && document.getElementById('rs-account')) {
        if (!document.querySelector('script[src*="/assets/holiday.js"]')) {
          var t = document.createElement('script');
          t.src = '/assets/holiday.js'; t.defer = true;
          (document.head || document.documentElement).appendChild(t);
        }
        return;
      }
      if (tries++ < 180) setTimeout(go, 1000);   /* signing in on the page: keep watching for 3 minutes */
    })();
  } catch (e) {}
})();
