/* The one-time form pass for MISMO's public forms that send straight to Power Automate (CN-173, approved by Jonna
   Dec 4, 2026; relay request 14). Those forms can carry up to 25 MB of files, more than the save relay can take, so
   the relay doesn't carry them: it checks the person with Cloudflare Turnstile and hands the page a pass (good once,
   for 30 minutes); the page puts it in the JSON it sends to its flow as relayPass, and the flow's first step asks the
   relay whether the pass is good.

   A page loads this file with <script src="/assets/form-pass.js"></script> and, before EACH post to a flow (every file
   post too; a pass works once):

     MismoFormPass.get("comment").then(function (pass) { if (pass) body.relayPass = pass; return fetch(FLOW, ...); })

   get() answers null when passes aren't switched on yet (the relay answers 404), so the form sends as it always has.
   It asks the relay first without a token; only if the relay wants the check (CHECK_NEEDED) does a small "One Quick
   Check" card open with the Turnstile widget, and the pass is asked for again with its token. When it can't get a
   pass, it rejects with an Error whose .check is a plain sentence to show the person (nothing was sent); call
   MismoFormPass.reset() after any send that didn't go. The site key is public and only works on resources.mismo.org.
   Pages that use it allow challenges.cloudflare.com in script-src, frame-src and connect-src and the relay in
   connect-src (_internal/page-safety.py). */
(function () {
  "use strict";
  if (window.MismoFormPass) return;
  var RELAY_URL = "https://rgvdi67cg27o5kcmiytcqbqnrm0hmztx.lambda-url.us-east-1.on.aws";   /* as in assets/session.js */
  var PASS_URL = RELAY_URL + "/forms/forms/pass";
  var KEY = "0x4AAAAAAGZ04dm-MXsV7nnC", SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  var SAY = {
    CHECK_NEEDED: "Please finish the “I’m not a robot” check, then send again. Your answers are still here.",
    CHECK_FAILED: "The “I’m not a robot” check didn’t go through. Please do the check again, then send again. Your answers are still here.",
    CHECK_UNAVAILABLE: "We couldn’t check the form just now, so nothing was sent. Please try again in a minute. Your answers are still here.",
    RATE_LIMITED: "Too many tries just now, so nothing was sent. Please try again in a minute. Your answers are still here.",
    OFFLINE: "We couldn’t reach MISMO just now, so nothing was sent. Check your connection and try again in a minute. Your answers are still here.",
    NO_WIDGET: "The “I’m not a robot” check couldn’t load, so nothing was sent. Please reload the page and try again in a minute. Your answers are still here.",
    CANCELLED: "Nothing was sent. Your answers are still here."
  };
  var IN_CARD = {
    CHECK_NEEDED: "Please finish the check below.",
    CHECK_FAILED: "That didn’t go through. Please do the check again."
  };

  /* Cloudflare's script, loaded once as the page opens so the check is ready when needed. */
  var tsReady = new Promise(function (ok) {
    if (window.turnstile && window.turnstile.render) return ok(window.turnstile);
    var done = false, finish = function () { if (!done) { done = true; ok(window.turnstile && window.turnstile.render ? window.turnstile : null); } };
    var s = document.createElement("script"); s.src = SRC; s.async = true; s.defer = true;
    s.addEventListener("load", finish); s.addEventListener("error", finish);
    (document.head || document.documentElement).appendChild(s);
    setTimeout(finish, 15000);
  });

  function fail(code) { var e = new Error(SAY[code] || SAY.CHECK_UNAVAILABLE); e.check = e.message; e.code = code; if (code === "CANCELLED") e.cancelled = true; return e; }

  /* One ask of the relay. Answers {pass} | {off: true} | {code}. */
  function ask(form, token) {
    var h = { "Content-Type": "text/plain;charset=UTF-8" }; if (token) h["X-Turnstile-Token"] = token;
    return fetch(PASS_URL, { method: "POST", headers: h, body: JSON.stringify({ form: form }) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.ok && j && typeof j.pass === "string" && j.pass) return { pass: j.pass };
        if (r.status === 404 || (r.status === 400 && j && j.error === "FORM")) return { off: true };   /* passes not on (yet) for this form */
        if (j && SAY[j.error]) return { code: j.error };
        return { code: r.status === 429 ? "RATE_LIMITED" : "CHECK_UNAVAILABLE" };
      });
    }, function () { return { code: "OFFLINE" }; });
  }

  /* ---- the "One Quick Check" card ---- */
  var card = null, wid = null, waiting = null, cancelCard = null;
  function css() {
    var st = document.createElement("style");
    st.textContent =
      ".mfp-back{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(13,49,76,.45)}" +
      ".mfp-back[hidden]{display:none}" +
      ".mfp-card{background:#fff;color:#0d314c;border:1px solid #c9d6e2;border-radius:8px;box-shadow:0 18px 48px -12px rgba(13,49,76,.45);padding:22px 24px;max-width:380px;width:100%;font-family:'IBM Plex Sans',system-ui,sans-serif}" +
      ".mfp-card h2{margin:0 0 6px;font-size:18px;font-weight:600}" +
      ".mfp-card p{margin:0 0 12px;font-size:14px;line-height:1.45;color:#3b5368}" +
      ".mfp-card .mfp-err{color:#a4262c;font-weight:500}.mfp-card .mfp-err:empty{display:none}" +
      ".mfp-w{min-height:65px;margin:4px 0 12px}" +
      ".mfp-x{font:inherit;font-size:13px;padding:6px 12px;border-radius:5px;border:1px solid #c9d6e2;background:#fff;color:#0d314c;cursor:pointer;white-space:nowrap}" +
      ".mfp-x:hover{border-color:#74bfeb}";
    document.head.appendChild(st);
  }
  function build() {
    if (card) return card;
    css();
    card = document.createElement("div"); card.className = "mfp-back"; card.hidden = true;
    card.innerHTML = '<div class="mfp-card" role="dialog" aria-modal="true" aria-labelledby="mfp-t">' +
      '<h2 id="mfp-t">One Quick Check</h2><p>Before your form goes to MISMO, please confirm you’re not a robot. It usually takes a second.</p>' +
      '<p class="mfp-err" role="alert"></p><div class="mfp-w"></div><button type="button" class="mfp-x">Cancel</button></div>';
    document.body.appendChild(card);
    card.querySelector(".mfp-x").addEventListener("click", function () { if (cancelCard) cancelCard(); });
    card.addEventListener("keydown", function (e) { if (e.key === "Escape" && cancelCard) cancelCard(); });
    return card;
  }
  function show(msg) { build(); card.querySelector(".mfp-err").textContent = msg || ""; card.hidden = false; try { card.querySelector(".mfp-x").focus(); } catch (e) {} }
  function hide() { if (card) card.hidden = true; }
  function reset() { try { if (wid !== null && window.turnstile) window.turnstile.reset(wid); } catch (e) {} }
  /* A fresh token from the widget in the card (each token works once). */
  function token(ts) {
    return new Promise(function (ok) {
      waiting = ok;
      if (wid === null) {
        wid = ts.render(card.querySelector(".mfp-w"), { sitekey: KEY, theme: "light", action: "form-pass", "refresh-expired": "auto", "response-field": false,
          callback: function (t) { var w = waiting; waiting = null; if (w) w(t); },
          "error-callback": function () { return true; } });
      } else {
        var t = ""; try { t = ts.getResponse(wid) || ""; } catch (e) {}
        if (t) { waiting = null; ok(t); }
      }
    });
  }

  var queue = Promise.resolve();
  /* The pass for one post to the flow named form: a string, or null while passes aren't switched on. */
  function get(form) {
    var run = function () {
      return ask(form, "").then(function (a) {
        if (a.pass) return a.pass;
        if (a.off) return null;
        if (a.code !== "CHECK_NEEDED" && a.code !== "CHECK_FAILED") throw fail(a.code);
        return withCheck(form, a.code);
      });
    };
    var p = queue.then(run, run); queue = p.catch(function () {}); return p;
  }
  function withCheck(form, first) {
    return tsReady.then(function (ts) {
      if (!ts) throw fail("NO_WIDGET");
      show(first === "CHECK_FAILED" ? IN_CARD.CHECK_FAILED : "");
      return new Promise(function (ok, no) {
        var over = false;
        cancelCard = function () { if (over) return; over = true; waiting = null; cancelCard = null; reset(); hide(); no(fail("CANCELLED")); };
        (function round() {
          token(ts).then(function (t) {
            if (over) return null;
            return ask(form, t).then(function (a) {
              if (over) return;
              reset();                                            /* the token is spent either way */
              if (a.pass || a.off) { over = true; cancelCard = null; hide(); return ok(a.pass || null); }
              if (IN_CARD[a.code]) { card.querySelector(".mfp-err").textContent = IN_CARD[a.code]; return round(); }
              over = true; cancelCard = null; hide(); no(fail(a.code));
            });
          });
        })();
      });
    });
  }

  window.MismoFormPass = { get: get, reset: reset, messages: SAY, url: PASS_URL };
})();
