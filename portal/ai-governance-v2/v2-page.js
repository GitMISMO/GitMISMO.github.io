/* AI Governance Certification portal, version 2: the page around the app (v2-app.js).
   Three ways in:
     plain                 the example, with the made-up sample company (kept only in this browser)
     ?start=blank          the test run, starting empty as a company would (kept only in this browser)
     ?p=<32-character code> LIVE (Jonna, 11 Dec 2026: "we're going with the latest version"): one company's own portal.
       It goes through the same "MISMO Company Portal - Serve" flow as the other certification portals (address in
       /portal/engine/endpoint.js): sign-in by a six-digit code emailed to an address MISMO has for the company (or a
       colleague at the same company email domain), their work saved to MISMO as they go (data/db-portal-<row>.json in
       cms-data, two people's changes merged), their files sent to the company's SharePoint folder, and Send to MISMO.
   Nothing on this page sends an email except the sign-in code the flow sends when asked. */
(function () {
"use strict";
function $(id) { return document.getElementById(id); }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

/* ---------- theme ---------- */
(function () {
  var btn = $("theme-btn"); if (!btn) return;
  function cur() { var t = document.documentElement.getAttribute("data-theme"); if (t) return t; return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"; }
  function paint() { btn.textContent = cur() === "dark" ? "Light" : "Dark"; }
  btn.addEventListener("click", function () { document.documentElement.setAttribute("data-theme", cur() === "dark" ? "light" : "dark"); paint(); try { localStorage.setItem("mismo.portal.theme", cur()); } catch (e) {} });
  try { var s = localStorage.getItem("mismo.portal.theme"); if (s) document.documentElement.setAttribute("data-theme", s); } catch (e) {}
  paint();
})();

var QS = new URLSearchParams(location.search), TOKEN = (QS.get("p") || "").trim().toLowerCase();
var LIVE = /^[0-9a-f]{32}$/.test(TOKEN);

/* ---------- the example and the test run (unchanged from Dec 8) ---------- */
if (!LIVE) {
  var BLANK = /[?&]start=blank\b/.test(location.search), KEY = "resources:ai-governance-v2:" + (BLANK ? "test" : "draft"), st = null, FILES = {};
  try { st = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {}
  var fresh = function () { return BLANK ? { v: 1, prod: {}, contacts: {}, ucs: [], docs: [] } : JSON.parse(JSON.stringify(window.AIG2_SAMPLE)); };
  if (BLANK) {
    $("bandtag").textContent = "Test Run";
    $("bandtext").textContent = "Version 2, starting blank as a company would. What you type is kept only in this browser; nothing is sent to MISMO.";
    $("reset2").textContent = "Start Over";
    var ml = $("modelink"); ml.textContent = "See the Sample"; ml.href = location.pathname;
  }
  var docs = function () { return (AIG2.state().docs || []); };
  var b64 = function (f) { return new Promise(function (ok, bad) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(",")[1] || ""); }; r.onerror = bad; r.readAsDataURL(f); }); };
  if (window.DocView) DocView.init({
    docs: function () { return docs().map(function (d) { return { id: d.id, name: d.name, aka: d.aka, received: d.received !== false,
      stored: BLANK ? !!(FILES[d.id] && /^(text|image)\//.test(FILES[d.id].type)) : !!d.text,
      missing: BLANK ? "In a test run the file stays on your computer (text files and images open here)" : "Sample file with no text" }; }); },
    load: function (id) { var d = docs().filter(function (x) { return x.id === id; })[0]; if (BLANK && FILES[id]) { var f = FILES[id]; return b64(f).then(function (data) { return { name: f.name, type: f.type, data: data }; }); } return Promise.resolve(d ? { name: d.name, text: d.text } : null); }
  });
  var go = function (s) {
    AIG2.start(s, { mode: BLANK ? "test" : "example", me: { name: "You" }, openDoc: function (id) { if (window.DocView) DocView.open(id); },
      keepFile: function (id, f) { FILES[id] = f; }, dropFile: function (id) { delete FILES[id]; },
      save: function (S) { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} } });
  };
  go(st && st.v === 1 ? st : fresh());
  $("reset2").addEventListener("click", function () {
    if (BLANK && !window.confirm("Start over? Everything typed in this test run is cleared.")) return;
    try { localStorage.removeItem(KEY); } catch (e) {}
    FILES = {}; var v = AIG2.state().view; var s = fresh(); s.view = v; go(s);
  });
  return;
}

/* ---------- LIVE ---------- */
var FLOW = window.MISMO_PORTAL_FLOW || "";
var SESS_KEY = "resources:company-portal:session:" + TOKEN, LOCAL = "resources:ai-governance-v2:" + TOKEN;
var PAGE = null, S = null, SRV = { savedAt: null, submittedAt: null }, LAST = null, saveTimer = null, saving = false, again = false, SIGNIN_UP = false;
var SI = { step: "email", email: "", err: "", note: "", busy: false };
document.body.classList.add("live");
document.querySelector(".pname").textContent = "AI Governance Certification";
/* the band: no example controls, no assessor preview */
(function () {
  var band = document.querySelector(".band .wrap");
  band.innerHTML = '<div class="draftnote"><b class="live">Private</b><span>Your company’s own portal. Share the link only with your team; everyone’s work is saved to MISMO.</span></div>'
    + '<span class="savestate" id="savestate" aria-live="polite"></span>'
    + '<label class="whoami">Working as <input class="in" id="whoami" placeholder="Your name" value="' + esc(who()) + '"></label>';
})();
function who() { try { return localStorage.getItem("resources:company-portal:me") || ""; } catch (e) { return ""; } }
document.addEventListener("change", function (e) { if (e.target && e.target.id === "whoami") { try { localStorage.setItem("resources:company-portal:me", e.target.value.trim()); } catch (x) {} } });
function say(t) { var s = $("savestate"); if (s) s.textContent = t; }
function toast(m) { var t = $("toast"); if (!t) return; t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 3200); }
function sess() { try { var o = JSON.parse(localStorage.getItem(SESS_KEY) || "null"); return o && o.session && o.until && new Date(o.until) > new Date() ? o : null; } catch (e) { return null; } }
function setSess(o) { try { if (o) localStorage.setItem(SESS_KEY, JSON.stringify(o)); else localStorage.removeItem(SESS_KEY); } catch (e) {} }
function call(body) {
  if (!FLOW) return Promise.reject(new Error("This portal is not connected yet."));
  body.formKey = "mismo-company-portal"; body.token = TOKEN; body.session = (sess() || {}).session || "";
  return fetch(FLOW, { method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: JSON.stringify(body) }).then(function (r) {
    var ct = r.headers.get("Content-Type") || "";
    if (r.status === 401 && PAGE && !SIGNIN_UP) { setSess(null); SIGNIN_UP = true; setTimeout(function () { SI.step = "email"; signIn("Please sign in again to keep working. Anything you typed is kept on this device."); }, 0); }
    if (/json/.test(ct)) return r.json().then(function (j) { j.__status = r.status; return j; });
    return r.blob().then(function (b) { return { __status: r.status, blob: b, type: ct }; });
  });
}
function screen(title, html, retry) {
  $("hero").innerHTML = '<div class="wrap"><div style="min-width:0"><div class="kicker">AI Governance Certification</div><h1>' + esc(title) + '</h1><p class="sub">' + html + "</p>"
    + (retry ? '<p style="margin-top:14px"><button type="button" class="btn" id="lv-retry">Try Again</button></p>' : "") + "</div></div>";
  $("steps").innerHTML = ""; $("main").innerHTML = "";
}
function signIn(msg) {
  SIGNIN_UP = true; clearTimeout(saveTimer);
  if (msg) SI.err = msg;
  var org = PAGE && PAGE.org || "";
  $("hero").innerHTML = '<div class="wrap"><div style="min-width:0"><div class="kicker">AI Governance Certification</div><h1>Sign in to your <span>portal</span></h1><p class="sub">' + (org ? esc(String(org).replace(/\.$/, "")) + ". " : "") + "We email a six-digit code to confirm it is you.</p></div></div>";
  $("steps").innerHTML = "";
  var h = '<section class="panel signbox"><div class="pb">';
  if (SI.step === "email") h += '<h2>Your work email</h2><p class="v2note">Use the email MISMO has for your company, or your own work email at the same company. We send the code there.</p>'
    + '<label class="sr" for="si-email">Your work email</label><input class="in" id="si-email" type="email" autocomplete="email" placeholder="you@yourcompany.com" value="' + esc(SI.email) + '">'
    + '<div class="foot-actions"><span></span><button class="btn" type="button" id="si-send"' + (SI.busy ? " disabled" : "") + ">" + (SI.busy ? "Sending…" : "Email Me a Code") + "</button></div>";
  else h += '<h2>Enter your code</h2><p class="v2note">We sent a six-digit code to <b>' + esc(SI.email) + "</b>. It works once and lasts 10 minutes.</p>"
    + '<label class="sr" for="si-code">Six-digit code</label><input class="in codein" id="si-code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="000 000">'
    + '<div class="foot-actions"><button class="btn ghost" type="button" id="si-other">Use a Different Email</button><span style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn ghost" type="button" id="si-again"' + (SI.busy ? " disabled" : "") + '>Send a New Code</button><button class="btn" type="button" id="si-go"' + (SI.busy ? " disabled" : "") + ">" + (SI.busy ? "Checking…" : "Sign In") + "</button></span></div>";
  h += (SI.err ? '<p role="alert" class="si-err">' + esc(SI.err) + "</p>" : "") + (SI.note ? '<p class="v2note" style="margin-top:12px">' + esc(SI.note) + "</p>" : "")
    + '<p class="v2note" style="margin-top:16px">You stay signed in on this device for 30 days. Trouble signing in? Email certifications@mismo.org.</p></div></section>';
  $("main").innerHTML = h;
  var f = $(SI.step === "email" ? "si-email" : "si-code"); if (f && !SI.busy) f.focus();
}
function siSend() {
  var e = SI.step === "email" ? (($("si-email") || {}).value || "").trim() : SI.email;
  if (!/^[^@\s,;<>"]+@[^@\s,;<>"]+\.[^@\s,;<>"]+$/.test(e)) { SI.err = "Enter your work email address."; signIn(); return; }
  SI.email = e; SI.busy = true; SI.err = ""; SI.note = ""; signIn();
  call({ mode: "code", email: e }).then(function (r) {
    SI.busy = false;
    if (r.sent) { SI.step = "code"; SI.note = "Can't find it? Check your junk folder; it comes from certifications@mismo.org."; }
    else SI.err = r.error === "not-on-file" ? "We can't send a code to that address. Use the email MISMO has for your company, or a work email at the same company. Need a hand? Email certifications@mismo.org."
      : r.error === "too-soon" ? "We just sent a code. Please wait a minute before asking for another." : "We couldn't send a code just now. Please try again in a minute.";
    signIn();
  }, function () { SI.busy = false; SI.err = "We couldn't reach MISMO just now. Check your connection and try again."; signIn(); });
}
function siGo() {
  var c = (($("si-code") || {}).value || "").replace(/\D/g, "");
  if (c.length !== 6) { SI.err = "Enter the six-digit code from the email."; signIn(); return; }
  SI.busy = true; SI.err = ""; signIn();
  call({ mode: "verify", code: c }).then(function (r) {
    SI.busy = false;
    if (r.session) { setSess({ session: r.session, until: r.until, by: r.by }); SI = { step: "email", email: "", err: "", note: "", busy: false }; start(); toast("Signed in"); return; }
    SI.err = r.error === "expired" ? "That code has run out. Press Send a New Code." : r.error === "too-many" ? "Too many tries. Press Send a New Code for a fresh one."
      : r.error === "no-code" ? "Press Send a New Code first." : r.error === "bad-code" ? "That code doesn't match. Check the email and try again." : "We couldn't sign you in just now. Please try again.";
    signIn();
  }, function () { SI.busy = false; SI.err = "We couldn't reach MISMO just now. Check your connection and try again."; signIn(); });
}
document.addEventListener("click", function (e) {
  var t = e.target.closest && e.target.closest("#si-send,#si-go,#si-again,#si-other,#lv-retry"); if (!t) return;
  if (t.id === "lv-retry") { start(); return; }
  if (SI.busy) return;
  if (t.id === "si-send" || t.id === "si-again") siSend(); else if (t.id === "si-go") siGo(); else { SI.step = "email"; SI.err = ""; SI.note = ""; signIn(); }
});
document.addEventListener("keydown", function (e) {
  if (e.key !== "Enter" || SI.busy) return;
  if (e.target.id === "si-email") { e.preventDefault(); siSend(); } else if (e.target.id === "si-code") { e.preventDefault(); siGo(); }
});

/* ---------- saving ---------- */
function clone(x) { return JSON.parse(JSON.stringify(x)); }
function forSave(s) { var d = clone(s); ["view", "step", "astep", "ucSel", "areaSel"].forEach(function (k) { delete d[k]; }); delete d.rate; delete d.signoff; delete d.prodReview; delete d.outcome; delete d.ai; return d; }
/* Two people at once: what I changed since my last sync wins; use cases and documents are kept from both by their ids. */
function merged(base, mine, theirs) {
  var out = clone(theirs || {}), b = base || {};
  ["prod", "contacts"].forEach(function (k) {
    var bo = b[k] || {}, mo = mine[k] || {}, o = out[k] = out[k] || {};
    Object.keys(Object.assign({}, bo, mo)).forEach(function (x) { if (JSON.stringify(mo[x]) !== JSON.stringify(bo[x])) o[x] = mo[x]; });
  });
  ["attScope", "attest"].forEach(function (k) { if (JSON.stringify(mine[k]) !== JSON.stringify(b[k])) out[k] = mine[k]; });
  ["ucs", "docs"].forEach(function (k) {
    var bl = (b[k] || []).map(function (x) { return x.id; }), ml = mine[k] || [], list = (out[k] || []).filter(function (x) { return !(bl.indexOf(x.id) >= 0 && !ml.some(function (m) { return m.id === x.id; })); });
    ml.forEach(function (m) {
      var bi = (b[k] || []).filter(function (x) { return x.id === m.id; })[0], i = list.map(function (x) { return x.id; }).indexOf(m.id);
      if (i < 0) list.push(m); else if (!bi || JSON.stringify(bi) !== JSON.stringify(m)) list[i] = m;
    });
    out[k] = list;
  });
  out.v = 1;
  return out;
}
function serverSave(submit) {
  if (saving) { again = true; return Promise.resolve(false); }
  saving = true; say(submit ? "Sending…" : "Saving…");
  var mine = forSave(S);
  return call({ mode: submit ? "submit" : "save", draft: mine, base: SRV.savedAt || "", by: who() || (PAGE && PAGE.contact && PAGE.contact.name) || "the company" }).then(function (r) {
    saving = false;
    if (r.__status === 409 && r.conflict) {
      var theirs = (r.draft && r.draft.draft) || {};
      var m = merged(LAST || {}, mine, theirs);
      ["view", "step", "ucSel", "areaSel"].forEach(function (k) { m[k] = S[k]; });
      Object.keys(S).forEach(function (k) { delete S[k]; }); Object.assign(S, m);
      SRV.savedAt = r.draft.savedAt || null; LAST = forSave(S);
      toast("Someone on your team saved changes too. Theirs and yours are both kept.");
      AIG2.start(S, OPTS); return serverSave(submit);
    }
    if (r.__status === 401) return false;
    if (r.__status === 429) { clearTimeout(saveTimer); saveTimer = setTimeout(serverSave, 3000); return false; }
    if (r.__status === 413) { say("This is more than the portal can save in one go. Email certifications@mismo.org and we will help."); return false; }
    if (!r.saved) { say("Not saved yet. Check your connection; it will try again."); clearTimeout(saveTimer); saveTimer = setTimeout(serverSave, 15000); return false; }
    SRV.savedAt = r.savedAt; LAST = mine;
    if (submit) { SRV.submittedAt = r.submittedAt || new Date().toISOString(); S.submittedAt = SRV.submittedAt; S.submittedNote = "Sent to MISMO. Thank you. You can still add to it; MISMO sees every change."; }
    say("Saved to MISMO " + new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
    try { localStorage.setItem(LOCAL, JSON.stringify(S)); } catch (e) {}
    if (again) { again = false; serverSave(); }
    return true;
  }, function () { saving = false; say("Not saved yet. Check your connection; it will try again."); clearTimeout(saveTimer); saveTimer = setTimeout(serverSave, 15000); return false; });
}
function save() {
  try { localStorage.setItem(LOCAL, JSON.stringify(S)); } catch (e) {}
  say("Saving…"); clearTimeout(saveTimer); saveTimer = setTimeout(function () { saveTimer = null; serverSave(); }, 1500);
}
document.addEventListener("visibilitychange", function () { if (PAGE && document.visibilityState === "hidden" && saveTimer) { clearTimeout(saveTimer); saveTimer = null; serverSave(); } });

/* ---------- files ---------- */
var SMALL = 20 * 1024 * 1024, BIG_MAX = 2 * 1024 * 1024 * 1024;
function b64file(file) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(",")[1] || ""); }; r.onerror = function () { no(r.error); }; r.readAsDataURL(file); }); }
function sendParts(url, file, onp) {
  var PART = 10 * 1024 * 1024, at = 0;
  function next(tries) {
    if (at >= file.size) return Promise.resolve(true);
    var end = Math.min(at + PART, file.size);
    return fetch(url, { method: "PUT", headers: { "Content-Range": "bytes " + at + "-" + (end - 1) + "/" + file.size }, body: file.slice(at, end) }).then(function (r) {
      if (r.status === 200 || r.status === 201 || r.status === 202) { at = end; onp(at / file.size); return next(0); }
      if ((r.status >= 500 || r.status === 429) && tries < 4) return new Promise(function (w) { setTimeout(w, 2000 * (tries + 1)); }).then(function () { return next(tries + 1); });
      throw new Error("The upload stopped (" + r.status + ").");
    }, function (e) { if (tries < 4) return new Promise(function (w) { setTimeout(w, 2000 * (tries + 1)); }).then(function () { return next(tries + 1); }); throw e; });
  }
  return next(0);
}
/* one file to the company's SharePoint folder; resolves to the name it was saved under */
function upload(f) {
  if (f.size > BIG_MAX) return Promise.reject(new Error(f.name + " is too big to upload here. Email certifications@mismo.org and we will help."));
  say("Uploading " + f.name + "…");
  var p = f.size <= SMALL
    ? b64file(f).then(function (c) { return call({ mode: "upload", name: f.name, content: c }); })
    : call({ mode: "big", name: f.name, size: f.size }).then(function (r) { if (!r.uploadUrl) return r; return sendParts(r.uploadUrl, f, function (x) { say("Uploading " + f.name + " … " + Math.round(x * 100) + "%"); }).then(function () { return { saved: true, name: r.name || f.name }; }); });
  return p.then(function (r) {
    if (!r || !r.saved) throw new Error(r && r.error === "too-big" ? f.name + " is too large to upload here. Email certifications@mismo.org and we will help." : (r && r.error) || ("We could not upload " + f.name + "."));
    return r.name || f.name;
  });
}
function openBlob(r, name) {
  if (!r || !r.blob || r.__status !== 200) { toast("That file could not be opened just now."); return; }
  /* only a PDF or a plain picture opens in a tab, typed from its own extension; anything else downloads */
  var ext = (String(name).split(".").pop() || "").toLowerCase();
  var safe = { pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp" }[ext];
  var u = URL.createObjectURL(safe ? new Blob([r.blob], { type: safe }) : new Blob([r.blob], { type: "application/octet-stream" }));
  if (safe) window.open(u, "_blank", "noopener"); else { var a = document.createElement("a"); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
}
function openFile(name) { toast("Opening " + name + "…"); call({ mode: "open", name: name }).then(function (r) { openBlob(r, name); }, function () { toast("That file could not be opened just now."); }); }

/* ---------- start ---------- */
var OPTS = null;
/* A new portal starts with what the application already told MISMO (Jonna, 11 Dec 2026: "make sure as much of whatever
   they gave us in the application autopopulated"): the company and product, the product description, the size they
   applied at, and the contacts they named (page.intake, from the Renewal pages job), so they check it rather than retype it. */
function fresh(pg) {
  var k = pg.contact || {}, I = pg.intake || {}, people = (I.contacts || []).slice();
  function line(c) { return c ? [c.name, c.title, c.email, c.phone].filter(Boolean).join(", ") : ""; }
  function lc(x) { return String(x || "").toLowerCase(); }
  var cert = people.filter(function (c) { return k.email && lc(c.email) === lc(k.email); })[0]
    || people.filter(function (c) { return /applicant|point of contact|certification/i.test(c.role || ""); })[0]
    || (k.name || k.email ? { name: k.name, email: k.email } : null);
  var sg = pg.signer || {};
  if (cert && !cert.title && sg.title && ((sg.email && lc(sg.email) === lc(cert.email)) || (sg.name && sg.name === cert.name))) cert = Object.assign({}, cert, { title: sg.title });
  var tech = people.filter(function (c) { return /technical|product|engineering|\bcto\b/i.test((c.role || "") + " " + (c.title || "")); })[0];
  var gov = people.filter(function (c) { return /governance|risk|compliance|ciso|security/i.test((c.role || "") + " " + (c.title || "")); })[0];
  var size = String(I.size || ""), n = size.match(/^\s*(\d+)\s+uses? case/i);
  return { v: 1,
    prod: { org: pg.org || (pg.company && pg.company.name) || "", product: pg.product || "", desc: I.description || "",
      count: n ? n[1] : /uses? case/i.test(size) ? size.replace(/\buses case/i, "Use Case") : "" },
    contacts: { cert: line(cert), tech: tech && tech !== cert ? line(tech) : "", gov: gov && gov !== cert ? line(gov) : "" },
    ucs: [], docs: [] };
}
function start() {
  screen("Opening your portal…", "One moment while we load your certification.");
  if (!FLOW) { screen("This portal opens shortly", "It is being connected. Please use the link in your email again later today, or write to certifications@mismo.org."); return; }
  call({ mode: "load" }).then(function (r) {
    if (r.signin) { PAGE = r.page || { org: r.org }; signIn(); return; }
    SIGNIN_UP = false;
    if (r.__status === 404 || r.error === "no-token" || !r.page) { screen("This portal is not open yet", "It opens when MISMO sends your portal invitation. If you have just received it, please try again in a few minutes, and open the link exactly as it appears in the email. Questions: certifications@mismo.org."); return; }
    PAGE = r.page;
    if (PAGE.closed) { screen("This portal is closed", "This certification is complete, so its portal is closed. Questions: certifications@mismo.org."); return; }
    var local = null; try { local = JSON.parse(localStorage.getItem(LOCAL) || "null"); } catch (e) {}
    if (r.draft && r.draft.draft && r.draft.draft.v === 1) {
      S = Object.assign(fresh(PAGE), r.draft.draft);
      SRV = { savedAt: r.draft.savedAt || null, submittedAt: r.draft.submittedAt || null };
      if (SRV.submittedAt) { S.submittedAt = SRV.submittedAt; S.submittedNote = "Sent to MISMO. You can still add to it; MISMO sees every change."; }
      LAST = forSave(S);
      say("Saved to MISMO " + new Date(SRV.savedAt).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }));
    } else {
      S = fresh(PAGE); LAST = null;
      if (local && local.v === 1) S = Object.assign(S, local);   /* typed here before a save reached MISMO */
      say("Nothing saved yet");
    }
    if (local) ["step", "ucSel", "areaSel"].forEach(function (k) { if (local[k] != null) S[k] = local[k]; });
    S.view = "company";
    OPTS = { mode: "live", me: { name: who() || "You" }, save: save, upload: upload, openFile: openFile,
      submit: function waitThen() { clearTimeout(saveTimer); if (saving) return new Promise(function (w) { setTimeout(w, 400); }).then(waitThen); return serverSave(true); } };
    document.querySelector(".pname").textContent = "AI Governance Certification";
    document.title = (PAGE.org ? PAGE.org + " · " : "") + "AI Governance Certification Portal";
    AIG2.start(S, OPTS);
  }, function () { screen("We could not open your portal just now", "Please check your connection and try again. If it keeps happening, write to certifications@mismo.org.", true); });
}
start();
})();
