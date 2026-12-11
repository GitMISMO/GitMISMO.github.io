/* AI Governance Certification, version 2: Actualize's design (Nina Fiore, Dec 3, 2026: Workflow and Requirements,
   Portal Questionnaire Spec v6, Accordion prototype v3), built in MISMO's portal look so it can be compared with the
   current version. The company picks an A-D practice description for each of the 10 control areas and answers the
   question groups the use case's characteristics switch on; the assessor reviews one control area at a time (applicant
   responses, evidence, recommendation, decision, criterion detail), then the use-case summary and the product decision.
   Rules from the Workflow and Requirements document: a use case is Pending until every applicable area is Reviewed, then
   takes its lowest area; the product is Eligible only when every use case is at least Foundational.
   From the Dec 8, 2026 call (Jonathan Kearns, Nina Fiore, Jonna): the company adds its own use cases (nothing is filled in or
   assigned for it), answers each use case separately, and adds its documents in their own step after the control areas,
   tagging each document with the control area(s) and use case(s) it covers.
   Jonathan Kearns's review (Dec 10, 2026): no scope attestation; a box to describe any "Other" choice; Operating context
   explained; three characteristics taken out (safe/effective use depends on customer action, material AI incident or
   failure, material change) with the follow-ups only they switched on; no Intended Use and Limitations section; and a
   Next Control Area button at the foot of each control area. */
(function(){
"use strict";
var D = window.AIG2_DATA, A = window.AIG2 = window.AIG2 || {};
var AREAS = [
  { code: "UD", mat: "MAT-DOC", name: "Use-Case Documentation", crit: "Use-case documentation" },
  { code: "OA", mat: "MAT-GOV", name: "Ownership and Accountability", crit: "Ownership and accountability" },
  { code: "RA", mat: "MAT-RISK", name: "Risk Assessment", crit: "Risk assessment" },
  { code: "DG", mat: "MAT-DATA", name: "Data Governance", crit: "Data governance" },
  { code: "TE", mat: "MAT-TEST", name: "Testing", crit: "Testing" },
  { code: "HO", mat: "MAT-HUM", name: "Human Oversight", crit: "Human oversight" },
  { code: "TP", mat: "MAT-TP", name: "Third-Party Oversight", crit: "Third-party oversight" },
  { code: "MO", mat: "MAT-MON", name: "Monitoring", crit: "Monitoring" },
  { code: "CM", mat: "MAT-CHG", name: "Change Management", crit: "Change management" },
  { code: "ER", mat: "MAT-REC", name: "Records and Evidence", crit: "Governance recordkeeping & evidence retention" }
];
var LV = { X: "Below Foundational", F: "Foundational", M: "Managed", V: "Validated" }, ORD = ["X", "F", "M", "V"];
var STAGE_LV = { "Below Foundational": "X", "Foundational": "F", "Managed": "M", "Validated": "V" };
var HIDE_CHAR = ["customer", "incident", "change"];
var CHAR = D.characteristics, Q = D.questions, QBY = {};
Q.forEach(function(q){ QBY[q.id] = q; });
if (QBY["UC-CHAR"]) QBY["UC-CHAR"].help = "Each item you tick switches on the follow-up questions that go with it. Tick None of the above only when none apply.";
/* Which characteristics a question's display rule names (the rule text is the spec's own wording). */
var FLAGWORDS = [["consumer", /consumer facing/i], ["consequential", /consequential/i], ["automation", /automated action/i], ["sensitive", /sensitive/i], ["genai", /generative/i],
  ["customer", /customer action/i], ["human", /human review/i], ["thirdparty", /third party/i], ["incident", /incident/i], ["change", /material change/i]];
function whenFlags(q){ if (!q.when || /^always$/i.test(q.when)) return null; return FLAGWORDS.filter(function(f){ return f[1].test(q.when); }).map(function(f){ return f[0]; }); }
/* Each question belongs to the control area whose practice question sits in the same section. */
var SEC_AREA = {};
Q.forEach(function(q){ AREAS.forEach(function(a){ if (q.id === a.mat && !SEC_AREA[q.section]) SEC_AREA[q.section] = a.code; }); });
function areaOfQ(q){ if (/^MAT-/.test(q.id)) return AREAS.filter(function(a){ return a.mat === q.id; })[0].code; return SEC_AREA[q.section] || null; }
function areaQs(code){ return Q.filter(function(q){ return areaOfQ(q) === code; }).sort(function(a, b){ return (/^MAT-/.test(a.id) ? 0 : 1) - (/^MAT-/.test(b.id) ? 0 : 1); }); }
var UCQ = Q.filter(function(q){ return /^2\./.test(q.section) && q.id !== "UC-USE"; });
function shared(q){ return /^product/i.test(q.scope || ""); }

/* ---------- state ---------- */
var S = null, O = {}, me = { name: "You" };
/* Document mentions become links that open the document beside the page (docview.js), where the page has one. */
function DV(){ return window.DocView && O.openDoc ? window.DocView : null; }
function L(t){ var v = DV(); return v ? v.link(esc(t)) : esc(t); }
function dname(d){
  /* live portal (Dec 11, 2026): the file is in the company's SharePoint folder; it opens through MISMO */
  if (O.openFile) return d.uploading ? esc(d.name) + ' <span class="muted">uploading\u2026</span>' : d.file ? '<button type="button" class="linkbtn" data-openfile="' + esc(d.id) + '">' + esc(d.name) + "</button>" : esc(d.name);
  var v = DV(); return v ? v.chip(d.id) : esc(d.name); }
function $(id){ return document.getElementById(id); }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function toast(m){ var t = $("toast"); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function(){ t.hidden = true; }, 2600); }
function fmtDay(iso){ if (!iso) return ""; var d = new Date(String(iso).length <= 10 ? iso + "T12:00:00" : iso); return isNaN(d) ? String(iso) : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); }
function uc(){ return S.ucs[S.ucSel] || S.ucs[0]; }
function flags(u){ return ((u && u.char) || []).filter(function(k){ return HIDE_CHAR.indexOf(k) < 0; }); }
/* A document covers control areas and use cases. Older documents name one area and one use case (area, uc); a document added
   here names any number (areas, ucs). No use case means it is shared by all of them; "OTHER" is the company's own wording. */
function dAreas(d){ return d.areas || (d.area ? [d.area] : []); }
function dUcs(d){ return d.ucs || (d.uc ? [d.uc] : []); }
function forUc(d, u){ var l = dUcs(d); return !l.length || l.indexOf(u.id) >= 0; }
function forArea(d, code){ return dAreas(d).indexOf(code) >= 0; }
function noUcs(){ return !S.ucs || !S.ucs.length; }
function qVisible(q, u){ var f = whenFlags(q); if (!f) return true; var have = flags(u); return f.some(function(k){ return have.indexOf(k) >= 0; }); }
function areaApplies(code, u){ return code !== "TP" || flags(u).indexOf("thirdparty") >= 0; }
function crits(code, u){ var a = AREAS.filter(function(x){ return x.code === code; })[0], have = flags(u);
  return D.criteria.filter(function(c){ return c.area === a.crit && (!c.triggers.length || c.triggers.some(function(t){ return have.indexOf(t) >= 0; })); }); }
/* answers live on each use case; questions the spec marks shared show it (the company can answer them the same way) */
function box(q, u){ return u || {}; }
function pick(q, u){ var b = box(q, u); return (b.picks && b.picks[q.id]) || []; }
function note(q, u){ var b = box(q, u); return (b.notes && b.notes[q.id]) || ""; }
function prof(q, u){ var b = box(q, u); return (b.profile && b.profile[q.id]) || ""; }
function otherOf(q, u){ var b = box(q, u); return (b.other && b.other[q.id]) || ""; }
function srcOf(q, u){ var b = box(q, u); return (b.src && b.src[q.id]) || ""; }
function answered(q, u){
  if (/^MAT-/.test(q.id)) return !!prof(q, u);
  if (q.id === "UC-BASIC") return !!(u.f && u.f.name && u.f.purpose) && pick(q, u).length > 0;
  if (q.id === "UC-USE") return !!(u.f && u.f.intended);
  if (q.id === "UC-CHAR") return (u.char && u.char.length) || u.charNone;
  return pick(q, u).length > 0 || !!note(q, u);
}
function save(){ if (O.save) O.save(S); }

/* ---------- reference: the review stages ---------- */
function rateOf(u, code){ return ((S.rate || {})[u.id] || {})["area:" + code] || {}; }
function aiOf(u, code){ return ((S.ai || {})[u.id] || {})[code] || null; }
function ucResult(u){
  var areas = AREAS.filter(function(a){ return areaApplies(a.code, u); });
  var done = areas.filter(function(a){ var r = rateOf(u, a.code); return r.status === "reviewed" && r.lv; });
  if (done.length < areas.length) return { lv: null, done: done.length, of: areas.length };
  var low = done.reduce(function(m, a){ var l = rateOf(u, a.code).lv; return ORD.indexOf(l) < ORD.indexOf(m) ? l : m; }, "V");
  return { lv: low, done: done.length, of: areas.length };
}
function productChecks(){
  var p = S.prodReview || {};
  var all = S.ucs.map(function(u){ return ucResult(u); });
  return [
    { ok: p.status === "reviewed", t: "Product and shared evidence marked Reviewed" + (p.by ? " by " + p.by : "") },
    { ok: all.every(function(r){ return r.lv; }), t: "Every applicable control area reviewed for every use case (" + all.reduce(function(n, r){ return n + r.done; }, 0) + " of " + all.reduce(function(n, r){ return n + r.of; }, 0) + ")" },
    { ok: S.ucs.every(function(u){ return (S.signoff || {})[u.id]; }), t: "Each use-case summary confirmed by the assessor" },
    { ok: !S.ucs.some(function(u){ return AREAS.some(function(a){ return rateOf(u, a.code).status === "clarify"; }); }) && (S.prodReview || {}).status !== "clarify", t: "No clarification requests open" }
  ];
}
function productResult(){
  var ch = productChecks();
  if (!ch.every(function(c){ return c.ok; })) return { v: "Pending Review", cls: "pend" };
  return S.ucs.some(function(u){ return ucResult(u).lv === "X"; }) ? { v: "Not Eligible", cls: "no" } : { v: "Eligible for Certification", cls: "ok" };
}

/* ---------- hero and steps ---------- */
var CO_STEPS = [["Application and Product", "who you are and what is certified"], ["Use Cases", "each AI use case and its characteristics"], ["Control Areas", "practice and follow-ups"], ["Documents", "add files and tag them"], ["Review and Submit", "check and attest"]];
var AS_STEPS = [["Product and Shared Evidence", "completeness, shared files"], ["Control Reviews", "one area at a time"], ["Use-Case Summary", "lowest reviewed area"], ["Product Decision", "eligibility"]];
function paintHero(){
  var p = S.prod || {}, asr = S.view === "assessor", r = productResult();
  var counts = S.ucs.map(function(u){ var a = AREAS.filter(function(x){ return areaApplies(x.code, u); }); return a.filter(function(x){ return prof(QBY[x.mat], u); }).length + "/" + a.length; });
  $("hero").innerHTML = '<div class="wrap"><div style="min-width:0"><div class="kicker">' + (asr ? "Assessor View · Version 2" : O.mode === "live" && !O.readOnly ? "AI Governance Certification" : "AI Governance Certification · Version 2") + '</div>' +
    "<h1>" + (asr ? "Assess <span>" : esc(p.org || "Your company") + ": <span>") + esc(p.product || "the product") + "</span></h1>" +
    '<p class="sub">' + (asr ? "Review one control area at a time: what the company said, the evidence, the recommendation and your decision. A use case takes its lowest reviewed area; the product is eligible only if every use case is at least Foundational."
      : "Pick the description that best matches your current practice in each of the 10 control areas, answer the follow-ups your use case's characteristics switch on, and add your documents. MISMO decides the level; your answers do not award it.") + "</p>" +
    '<div class="meta"><span>Version <b>' + esc(p.version || "—") + "</b></span><span>Use cases <b>" + S.ucs.length + "</b></span>" + (asr ? "<span>Product <b>" + esc(r.v) + "</b></span>" : "<span>Practices chosen <b>" + counts.join(" · ") + "</b></span>") + "</div></div></div>";
}
function paintSteps(){
  var list = S.view === "assessor" ? AS_STEPS : CO_STEPS, cur = S.view === "assessor" ? S.astep : S.step;
  $("steps").style.setProperty("--n", list.length);
  $("steps").innerHTML = list.map(function(s, i){ return '<button type="button" class="stepbtn" data-step="' + (i + 1) + '"' + (cur === i + 1 ? ' aria-current="step"' : "") + '><span class="n">' + (i + 1) + '</span><span><span class="t">' + esc(s[0]) + '</span><span class="s">' + esc(s[1]) + "</span></span></button>"; }).join("");
}

/* ---------- company side ---------- */
function fld(key, label, val, o){ o = o || {}; var dis = O.readOnly ? " disabled" : "";
  var inp = o.area ? '<textarea class="in" rows="' + (o.rows || 3) + '" data-f="' + key + '"' + dis + ">" + esc(val) + "</textarea>"
    : o.opts ? '<select class="in" data-f="' + key + '"' + dis + '><option value=""></option>' + o.opts.map(function(x){ return "<option" + (x === val ? " selected" : "") + ">" + esc(x) + "</option>"; }).join("") + "</select>"
    : '<input class="in" data-f="' + key + '" value="' + esc(val) + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : "") + dis + ">";
  return '<div class="fld' + (o.wide ? " wide" : "") + '"><label>' + esc(label) + (o.req ? '<span class="req">*</span>' : "") + "</label>" + inp + (o.help ? '<div class="help">' + esc(o.help) + "</div>" : "") + "</div>";
}
function qShell(q, body, u){ var s = srcOf(q, u), c = whenFlags(q);
  return '<div class="q2' + (c ? " cond" : "") + '"><div class="qh"><span class="qid">' + esc(q.id) + '</span><span class="qt">' + esc(q.title) + "</span>" +
    (q.isShared ? '<span class="tag trig">Shared evidence reuse</span>' : "") + (c ? '<span class="tag trig">Because: ' + esc(c.map(function(k){ return CHAR.filter(function(x){ return x.key === k; })[0].label; }).join(" or ")) + "</span>" : "") + "</div>" +
    '<p class="qp">' + esc(q.prompt) + "</p>" + body + (s ? '<div class="src' + (/^Their /.test(s) ? " co" : "") + '">' + L(s) + "</div>" : "") + (q.help ? '<div class="qhelp">' + esc(q.help) + "</div>" : "") + "</div>"; }
function qBody(q, u){
  var dis = O.readOnly ? " disabled" : "";
  if (/^MAT-/.test(q.id)){
    var cur = prof(q, u), opts = D.profiles[q.id] || [];
    return '<div class="prof">' + opts.map(function(o){ var on = cur === o.key;
      return '<label class="' + (on ? "on" : "") + '"><input type="radio" name="p' + q.id + '" data-prof="' + q.id + '" value="' + o.key + '"' + (on ? " checked" : "") + dis + '><div><b>' + esc(o.label) + "</b><span>" + esc(o.description) + "</span>" + (on && o.evidence ? '<div class="ev">Evidence to add: ' + esc(o.evidence) + "</div>" : "") + "</div></label>"; }).join("") + "</div>";
  }
  var h = "";
  if (q.options && q.options.length){
    var sel = q.id === "UC-CHAR" ? (u.charNone ? ["None of the above"] : (u.char || []).map(function(k){ var i = CHAR.map(function(c){ return c.key; }).indexOf(k); return q.options[i]; })) : pick(q, u);
    var shownOpts = q.id === "UC-CHAR" ? q.options.filter(function(o, i){ return !CHAR[i] || HIDE_CHAR.indexOf(CHAR[i].key) < 0; }) : q.options;
    h += '<div class="multi">' + shownOpts.map(function(o){ return '<label><input type="checkbox" data-pick="' + q.id + '" value="' + esc(o) + '"' + (sel.indexOf(o) >= 0 ? " checked" : "") + dis + "><span>" + esc(o) + "</span></label>"; }).join("") + "</div>";
    var oth = sel.filter(function(o){ return /^Other\b/i.test(o); })[0];
    if (oth) h += '<input class="in other-in" style="margin-top:8px" data-otherq="' + q.id + '" placeholder="Describe the other ' + esc(/user/i.test(q.title + q.prompt) && q.id === "UC-BASIC" ? "user group" : "choice") + '" aria-label="Describe ' + esc(oth) + '" value="' + esc(otherOf(q, u)) + '"' + dis + ">";
  }
  if (/explanation|results|short|brief/i.test(q.type)) h += '<textarea class="in" rows="2" style="margin-top:10px" data-note="' + q.id + '" placeholder="Explain"' + dis + ">" + esc(note(q, u)) + "</textarea>";
  if (/upload/i.test(q.type) || q.evidence) h += '<div class="qhelp">Evidence: ' + esc(q.evidence || "Upload the records that show this.") + "</div>";
  return h;
}
function stepProduct(){
  var p = S.prod || {}, c = S.contacts || {};
  return '<section class="panel"><div class="pb"><h2>1. Application and Product</h2>' + (O.mode === "live" && !O.readOnly ? '<p class="v2note">Who you are and the product being certified. Everything saves to MISMO as you type.</p>' : '<p class="v2note">APP-01 to APP-03 of the questionnaire spec.</p>') + '' +
    qShell(QBY["APP-01"], '<div class="fgrid" style="--cols:2">' + fld("prod.org", "Organization", p.org, { req: 1 }) + fld("c.cert", "Certification contact (name, title, email, phone)", c.cert) + fld("c.tech", "Product / technical contact", c.tech) + fld("c.gov", "AI governance / risk contact", c.gov) + "</div>", null) +
    qShell(QBY["APP-02"], '<div class="fgrid" style="--cols:2">' + fld("prod.product", "Product", p.product, { req: 1 }) + fld("prod.version", "Version or release", p.version, { req: 1 }) + fld("prod.deploy", "Deployment model", p.deploy, { opts: ["Vendor-hosted SaaS", "Customer-hosted", "Hybrid", "Other"] }) + fld("prod.ga", "Production / GA date (MM/YY)", p.ga, { ph: "MM/YY" }) + fld("prod.desc", "Product description", p.desc, { area: 1, wide: 1 }) + "</div>", null) +
    qShell(QBY["APP-03"], '<div class="fgrid" style="--cols:3">' + fld("prod.count", "Number of AI use cases", p.count || String(S.ucs.length)) + "</div>", null) +
    '<div class="foot-actions"><span></span><button class="btn" type="button" data-step="2">Next: Use Cases</button></div></div></section>';
}
function ucTabs(){ var add = S.view !== "assessor" && !O.readOnly ? '<button type="button" class="ucadd" data-adduc="1"><b>+ Add a Use Case</b><span>one for each AI use case in the product</span></button>' : "";
  return '<div class="ucpick">' + S.ucs.map(function(u, i){ return '<button type="button" data-uc="' + i + '" aria-pressed="' + (i === S.ucSel) + '"><b>' + esc(u.id + " · " + ((u.f && u.f.name) || "Use case")) + "</b><span>" + esc(flags(u).length + " characteristics") + "</span></button>"; }).join("") + add + "</div>"; }
function noUcCallout(){ return '<div class="callout next"><div class="grow"><h4>No use cases yet</h4><p>Add each AI use case in the product with <b>+ Add a Use Case</b>. You answer the questions for each one separately.</p></div></div>'; }
function stepUseCases(){
  var head = '<section class="panel"><div class="pb"><h2>2. Use Cases</h2><p class="v2note">Add each AI use case in the product and answer for each one. The characteristics you tick decide which follow-up questions and requirements apply. They come from facts about the use case, not from a risk level.</p>' + ucTabs();
  if (noUcs()) return head + noUcCallout() + '<div class="foot-actions"><button class="btn ghost" type="button" data-step="1">Back</button><span></span></div></div></section>';
  var u = uc(), f = u.f || {};
  var h = head + (O.readOnly ? "" : '<div class="ucbar"><span>Answering for <b>' + esc(u.id + " · " + (f.name || "this use case")) + '</b></span><button class="linkbtn" type="button" data-rmuc="' + esc(u.id) + '">Remove This Use Case</button></div>');
  h += qShell(QBY["UC-BASIC"], '<div class="fgrid" style="--cols:2">' + fld("uf.name", "Use-case name", f.name, { req: 1 }) + fld("uf.capability", "AI capability / feature", f.capability) + fld("uf.purpose", "Business purpose", f.purpose, { area: 1, wide: 1, req: 1 }) + fld("uf.owner", "Accountable owner", f.owner) + fld("uf.context", "Operating context", f.context, { ph: "e.g. inside the lender's loan origination system", help: "Where and how the AI runs day to day: the system or channel it works in and who it works for. For example, inside a lender's loan origination system, on the borrower website, or in back-office document processing." }) + fld("uf.resp", "Responsibility model", f.resp, { opts: ["Applicant-controlled", "Customer-controlled", "Shared"] }) + '</div><div style="margin-top:10px"><div class="qhelp" style="margin:0 0 6px">Intended users</div>' + qBody(QBY["UC-BASIC"], u) + "</div>", u);
  UCQ.forEach(function(q){ if (q.id === "UC-BASIC" || q.id === "UC-USE") return; h += qShell(q, qBody(q, u), u); });
  return h + '<div class="foot-actions"><button class="btn ghost" type="button" data-step="1">Back</button><button class="btn" type="button" data-step="3">Next: Control Areas</button></div></div></section>';
}
function areaTabs(u, mode){
  return '<div class="tabs" role="group" aria-label="Control areas">' + AREAS.map(function(a){
    var ap = areaApplies(a.code, u), dot = !ap ? "na" : mode === "a" ? (rateOf(u, a.code).status === "reviewed" ? "ok" : rateOf(u, a.code).status === "clarify" ? "wait" : "") : (prof(QBY[a.mat], u) ? "ok" : "");
    return '<button type="button" data-area="' + a.code + '" aria-pressed="' + (S.areaSel === a.code) + '"' + (ap ? "" : ' title="Not triggered for this use case"') + '><span class="dot ' + dot + '"></span>' + esc(a.name) + "</button>"; }).join("") + "</div>";
}
function stepAreas(){
  var head = '<section class="panel"><div class="pb"><h2>3. Control Areas</h2><p class="v2note">For each use case and each area, choose the description that best fits your current practice, then answer the follow-ups. You add the documents in the next step.</p>' + ucTabs();
  if (noUcs()) return head + noUcCallout() + '<div class="foot-actions"><button class="btn ghost" type="button" data-step="2">Back</button><span></span></div></div></section>';
  var u = uc(), a = AREAS.filter(function(x){ return x.code === S.areaSel; })[0];
  var h = head + areaTabs(u, "c");
  if (!areaApplies(a.code, u)) h += '<div class="callout"><div class="grow"><h4>Not triggered for this use case</h4><p>Third-Party Oversight applies only when the use case materially relies on a third party (Use Cases step).</p></div></div>';
  else areaQs(a.code).forEach(function(q){ if (qVisible(q, u)) h += qShell(q, qBody(q, u), u); });
  var docs = (S.docs || []).filter(function(d){ return forArea(d, a.code) && forUc(d, u); });
  h += '<div class="q2"><div class="qh"><span class="qt">Documents for ' + esc(a.name) + "</span></div>" + (docs.length ? docs.map(docLine).join("") : '<p class="qp">None tagged to this area yet.</p>') +
    (O.readOnly ? "" : '<p class="qp"><button class="linkbtn" type="button" data-step="4">Add or tag documents (step 4)</button></p>') + "</div>";
  var ai = AREAS.indexOf(a), nextA = AREAS[ai + 1], nextU = !nextA && S.ucSel < S.ucs.length - 1 ? S.ucs[S.ucSel + 1] : null;
  var fwd = nextA ? '<button class="btn" type="button" data-nextarea="' + nextA.code + '">Next Control Area: ' + esc(nextA.name) + "</button>"
    : nextU ? '<button class="btn" type="button" data-nextuc="' + (S.ucSel + 1) + '">Next Use Case: ' + esc(nextU.id + ((nextU.f && nextU.f.name) ? " " + nextU.f.name : "")) + "</button>"
    : '<button class="btn" type="button" data-step="4">Next: Documents</button>';
  var back = ai > 0 ? '<button class="btn ghost" type="button" data-nextarea="' + AREAS[ai - 1].code + '">Previous Control Area</button>' : '<button class="btn ghost" type="button" data-step="2">Back</button>';
  return h + '<div class="foot-actions">' + back + '<span class="ca-count">Control area ' + (ai + 1) + " of " + AREAS.length + "</span>" + fwd + "</div></div></section>";
}
function areaName(c){ if (c === "OTHER") return "Other"; var a = AREAS.filter(function(x){ return x.code === c; })[0]; return a ? a.name : c; }
function ucName(id){ if (id === "OTHER") return "Other"; var u = (S.ucs || []).filter(function(x){ return x.id === id; })[0]; return u ? id + ((u.f && u.f.name) ? " " + u.f.name : "") : id; }
function docLine(d){ var us = dUcs(d);
  return '<div class="evd"><div class="n">' + dname(d) + "</div><div class=\"m\">" + esc([d.category, d.updated ? "updated " + fmtDay(d.updated) : "", us.length ? (us.length === 1 && d.uc ? "this use case" : us.map(ucName).join(", ")) : "shared", d.received === false ? "listed, not received" : ""].filter(Boolean).join(" · ")) + "</div></div>"; }

/* ---------- step 4: documents (Dec 8, 2026) ---------- */
var OPEN = null;   /* the tag list that is open: "<doc id>|areas" or "<doc id>|ucs" */
function fileSize(n){ n = +n || 0; return n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : n >= 1024 ? Math.round(n / 1024) + " KB" : n ? n + " bytes" : ""; }
function ddOpts(kind){ return kind === "areas" ? AREAS.map(function(a){ return [a.code, a.name]; }).concat([["OTHER", "Other"]]) : S.ucs.map(function(u){ return [u.id, ucName(u.id)]; }).concat([["OTHER", "Other"]]); }
function ddList(d, kind){ return kind === "areas" ? dAreas(d) : dUcs(d); }
function ddLabel(d, kind){ var l = ddList(d, kind), all = ddOpts(kind);
  if (!l.length) return kind === "areas" ? "Choose control areas" : "All use cases (shared)";
  if (l.length === all.length) return kind === "areas" ? "All control areas" : "All use cases";
  var nm = l.map(function(v){ return v === "OTHER" ? "Other" + ((kind === "areas" ? d.areaOther : d.ucOther) ? ": " + (kind === "areas" ? d.areaOther : d.ucOther) : "") : kind === "areas" ? areaName(v) : ucName(v); });
  return nm.length > 2 ? nm.slice(0, 2).join(", ") + " +" + (nm.length - 2) : nm.join(", "); }
/* The tag lists work like an Excel filter: a search box, Select All, a box for each choice. */
function dd(d, kind){
  var key = d.id + "|" + kind, open = OPEN === key, l = ddList(d, kind), opts = ddOpts(kind), allOn = l.length === opts.length;
  var h = '<div class="dd' + (open ? " open" : "") + '"><button type="button" class="ddbtn' + (l.length || kind === "ucs" ? "" : " empty") + '" data-dd="' + esc(key) + '" aria-expanded="' + open + '"><span>' + esc(ddLabel(d, kind)) + '</span><span class="car" aria-hidden="true">&#9662;</span></button>';
  if (open) h += '<div class="ddpanel" role="group" aria-label="' + (kind === "areas" ? "Control areas" : "Use cases") + '"><input class="in ddsearch" type="search" placeholder="Search" data-ddsearch="1" aria-label="Search">' +
    '<label class="ddall"><input type="checkbox" data-ddv="' + esc(key + "|*") + '"' + (allOn ? " checked" : "") + "><span>(Select All)</span></label>" +
    opts.map(function(o){ return '<label data-ddtext="' + esc(o[1].toLowerCase()) + '"><input type="checkbox" data-ddv="' + esc(key + "|" + o[0]) + '"' + (l.indexOf(o[0]) >= 0 ? " checked" : "") + "><span>" + esc(o[1]) + "</span></label>"; }).join("") +
    (kind === "ucs" ? '<p class="ddhint">Leave all unticked for a document that covers every use case.</p>' : "") +
    '<div class="ddfoot"><button type="button" class="btn sm" data-ddclose="1">Done</button></div></div>';
  h += "</div>";
  if (l.indexOf("OTHER") >= 0) h += '<input class="in ddother" data-other="' + esc(key) + '" placeholder="' + (kind === "areas" ? "Other area: describe" : "Other use case: describe") + '" value="' + esc(kind === "areas" ? d.areaOther || "" : d.ucOther || "") + '">';
  return '<div class="ddwrap">' + h + "</div>"; }
function stepDocs(){
  var docs = S.docs || [], ro = O.readOnly;
  var h = '<section class="panel"><div class="pb"><h2>4. Documents</h2><p class="v2note">Add the documents that show your practices: policies, procedures, test results, monitoring reports, contracts. For each one, choose the control area(s) and use case(s) it covers.</p>';
  if (!ro) h += '<div class="drop" id="drop"><div><b>Drag and drop files here</b><span>or choose them</span></div><button type="button" class="btn" data-adddocs="1">Add Documents</button><input type="file" id="docfiles" multiple hidden><p class="ddhint">PDF, Word, Excel, PowerPoint, text or images. You can add several at once.</p></div>';
  if (!docs.length) h += '<p class="qp" style="margin-top:14px">No documents yet.</p>';
  else {
    var untagged = docs.filter(function(d){ return !dAreas(d).length; }).length;
    h += '<div class="doctbl"><div class="dhead"><span>Document</span><span>Control Areas</span><span>Use Cases</span><span></span></div>' + docs.map(function(d){
      return '<div class="drow"><div class="dn">' + dname(d) + '<span class="m">' + esc([fileSize(d.size), d.added ? "added " + fmtDay(d.added) : d.updated ? "updated " + fmtDay(d.updated) : "", d.received === false ? "listed, not received" : ""].filter(Boolean).join(" · ")) + "</span></div>" +
        (ro ? '<div class="dtags">' + esc(ddLabel(d, "areas")) + '</div><div class="dtags">' + esc(ddLabel(d, "ucs")) + "</div><div></div>"
          : '<div data-lbl="Control Areas">' + dd(d, "areas") + '</div><div data-lbl="Use Cases">' + (noUcs() ? '<span class="muted">Add a use case first</span>' : dd(d, "ucs")) + '</div><div><button type="button" class="linkbtn" data-rmdoc="' + esc(d.id) + '" aria-label="Remove ' + esc(d.name) + '">Remove</button></div>') + "</div>"; }).join("") + "</div>";
    if (untagged && !ro) h += '<p class="qhelp" style="color:var(--warn)">' + untagged + (untagged === 1 ? " document has" : " documents have") + " no control area chosen yet.</p>";
  }
  return h + '<div class="foot-actions"><button class="btn ghost" type="button" data-step="3">Back</button><button class="btn" type="button" data-step="5">Next: Review and Submit</button></div></div></section>';
}
function addFiles(list){
  var files = Array.prototype.slice.call(list || []); if (!files.length || O.readOnly) return;
  S.docs = S.docs || []; var added = 0, now = new Date().toISOString(), queue = UPQ;
  files.forEach(function(f){
    if (S.docs.some(function(d){ return d.name === f.name && +d.size === f.size; })) return;
    var n = 1; while (S.docs.some(function(d){ return d.id === "DOC-" + String(n).padStart(3, "0"); })) n++;
    S.docs.push({ id: "DOC-" + String(n).padStart(3, "0"), name: f.name, size: f.size, type: f.type || "", added: now, areas: [], ucs: [] }); added++;
    if (O.keepFile) O.keepFile("DOC-" + String(n).padStart(3, "0"), f);
    if (O.upload){ S.docs[S.docs.length - 1].uploading = true; queue.push([S.docs[S.docs.length - 1].id, f]); }
  });
  keep(function(){}); if (!O.upload) save();
  if (O.upload && queue.length) sendQueue();
  toast(added ? added + (added === 1 ? " document added. Choose what it covers." : " documents added. Choose what each covers.") : "Those files are already here.");
}
/* live portal: one file at a time to the company's SharePoint folder; the list is saved to MISMO once each file is there */
var UPQ = [], UPBUSY = false;
function sendQueue(){
  if (UPBUSY || !UPQ.length) return; UPBUSY = true;
  var job = UPQ.shift(), id = job[0], f = job[1];
  O.upload(f).then(function(saved){
    var d = (S.docs || []).filter(function(x){ return x.id === id; })[0];
    if (d){ delete d.uploading; d.file = saved; d.received = true; }
    keep(function(){}); save();
  }, function(err){
    S.docs = (S.docs || []).filter(function(x){ return x.id !== id; }); keep(function(){});
    toast((err && err.message) || ("We could not upload " + f.name + ". Please try again."));
  }).then(function(){ UPBUSY = false; sendQueue(); });
}
function completeness(){
  var out = [];
  var p = S.prod || {};
  out.push({ ok: !!(p.org && p.product && p.version), t: "Product, version and contacts" });
  out.push({ ok: !noUcs(), t: "At least one use case added" + (noUcs() ? "" : " (" + S.ucs.length + ")") });
  out.push({ ok: !noUcs() && S.ucs.every(function(u){ return UCQ.every(function(q){ return answered(q, u); }); }), t: "Every use-case profile complete" });
  S.ucs.forEach(function(u){
    var miss = [];
    AREAS.forEach(function(a){ if (!areaApplies(a.code, u)) return; areaQs(a.code).forEach(function(q){ if (qVisible(q, u) && !answered(q, u)) miss.push(q.id); }); });
    out.push({ ok: !miss.length, t: u.id + ": every applicable question answered" + (miss.length ? " (open: " + miss.slice(0, 6).join(", ") + (miss.length > 6 ? " +" + (miss.length - 6) : "") + ")" : "") });
  });
  out.push({ ok: (S.docs || []).some(function(d){ return d.received !== false; }), t: "Documents added" });
  var untag = (S.docs || []).filter(function(d){ return !dAreas(d).length; }).length;
  if ((S.docs || []).length) out.push({ ok: !untag, t: "Every document tagged with a control area" + (untag ? " (" + untag + " not yet)" : "") });
  return out;
}
function stepSubmit(){
  var c = completeness();
  return '<section class="panel"><div class="pb"><h2>5. Review and Submit</h2>' + qShell(QBY["SUB-01"], '<ul class="checks">' + c.map(function(x){ return '<li><span class="ic' + (x.ok ? " ok" : "") + '">' + (x.ok ? "&#10003;" : "!") + "</span><span>" + esc(x.t) + "</span></li>"; }).join("") + "</ul>", null) +
    qShell(QBY["SUB-02"], '<label class="opt"><input type="checkbox" data-att="submit"' + (S.attest ? " checked" : "") + (O.readOnly ? " disabled" : "") + "><span>The responses and evidence are complete and accurate to the best of our knowledge.</span></label>", null) +
    (S.submittedAt ? '<div class="callout"><div class="grow"><h4>Submitted ' + esc(fmtDay(S.submittedAt)) + "</h4><p>" + esc(S.submittedNote || "") + "</p></div></div>" : (O.readOnly ? "" : '<div class="foot-actions"><button class="btn ghost" type="button" data-step="4">Back</button><button class="btn good" type="button" id="submit2"' + (c.every(function(x){ return x.ok; }) && S.attest ? "" : " disabled") + ">Send to MISMO</button></div>")) + "</div></section>";
}

/* ---------- assessor side ---------- */
function canDecide(){ return !O.readOnlyAssessor; }
function aStage1(){
  var p = S.prod || {}, pr = S.prodReview || {}, c = completeness();
  var shared = (S.docs || []).filter(function(d){ return !dUcs(d).length; });
  return '<section class="panel"><div class="pb"><h2>1. Product and Shared Evidence</h2><p class="v2note">Checked once for the product. Approved shared evidence carries into each use case’s control reviews.</p>' +
    '<div class="q2"><div class="qh"><span class="qt">Completeness</span></div><ul class="checks" style="margin-top:8px">' + c.map(function(x){ return '<li><span class="ic' + (x.ok ? " ok" : "") + '">' + (x.ok ? "&#10003;" : "!") + "</span><span>" + esc(x.t) + "</span></li>"; }).join("") + "</ul></div>" +
    '<div class="q2"><div class="qh"><span class="qt">Applicant and product</span></div><dl class="kv" style="margin-top:8px"><dt>Organization</dt><dd>' + esc(p.org) + "</dd><dt>Product and version</dt><dd>" + esc((p.product || "") + " " + (p.version || "")) + "</dd><dt>Deployment</dt><dd>" + esc(p.deploy || "—") + "</dd><dt>Use cases</dt><dd>" + S.ucs.map(function(u){ return esc(u.id + " " + ((u.f && u.f.name) || "")); }).join("<br>") + "</dd><dt>Description</dt><dd>" + esc(p.desc || "—") + "</dd></dl></div>" +
    '<div class="q2"><div class="qh"><span class="qt">Shared evidence (' + shared.length + ")</span></div>" + (shared.map(docLine).join("") || '<p class="qp">None.</p>') + "</div>" +
    '<div class="callout' + (pr.status === "reviewed" ? "" : " next") + '"><div class="grow"><h4>' + (pr.status === "reviewed" ? "Reviewed by " + esc(pr.by) + " on " + esc(fmtDay(pr.at)) : pr.status === "clarify" ? "Clarification requested" : "Not reviewed yet") + "</h4><p>Mark the product reviewed once the scope and shared evidence are right, or ask the company to clarify.</p></div>" +
    (canDecide() ? '<button class="btn ghost sm" type="button" data-pr="clarify">Request Clarification</button><button class="btn sm" type="button" data-pr="reviewed">Mark Reviewed</button>' : "") + "</div></div></section>";
}
function respSummary(u, a){
  var h = "";
  areaQs(a.code).forEach(function(q){ if (!qVisible(q, u)) return;
    var v;
    if (/^MAT-/.test(q.id)){ var k = prof(q, u), o = (D.profiles[q.id] || []).filter(function(x){ return x.key === k; })[0]; v = o ? "<b>" + esc(o.label) + "</b><br>" + esc(o.description) : '<span class="muted">Not answered</span>'; if (note(q, u)) v += "<br><i>" + L(note(q, u)) + "</i>"; }
    else { var p = pick(q, u).map(function(x){ return /^Other\b/i.test(x) && otherOf(q, u) ? "Other: " + otherOf(q, u) : x; }), n = note(q, u); v = (p.length ? esc(p.join("; ")) : "") + (n ? (p.length ? "<br>" : "") + "<i>" + L(n) + "</i>" : "") || '<span class="muted">Not answered</span>'; }
    var s = srcOf(q, u);
    h += "<dt>" + esc(q.id + " " + q.title) + (whenFlags(q) ? " (conditional)" : "") + "</dt><dd>" + v + (s ? '<div class="src" style="font-size:12px;color:var(--warn)">' + L(s) + "</div>" : "") + "</dd>";
  });
  return '<dl class="kv">' + h + "</dl>";
}
function basedOn(ai){
  var ids = (ai.src || []).filter(function(id){ return (S.docs || []).some(function(d){ return d.id === id; }); });
  if (!ids.length) return "";
  return '<p class="v2note" style="margin-top:6px">Based on: ' + ids.map(function(id){ return dname((S.docs || []).filter(function(d){ return d.id === id; })[0]); }).join("; ") + "</p>";
}
function noUcPanel(n, t){ return '<section class="panel"><div class="pb"><h2>' + n + ". " + t + '</h2><div class="callout"><div class="grow"><h4>No use cases yet</h4><p>The company has not added a use case.</p></div></div></div></section>'; }
function aStage2(){
  if (noUcs()) return noUcPanel(2, "Control Reviews");
  var u = uc(), a = AREAS.filter(function(x){ return x.code === S.areaSel; })[0], ai = aiOf(u, a.code), r = rateOf(u, a.code);
  var h = '<section class="panel"><div class="pb"><h2>2. Control Reviews</h2>' + ucTabs() + areaTabs(u, "a");
  if (!areaApplies(a.code, u)) return h + '<div class="callout"><div class="grow"><h4>Not triggered</h4><p>This use case does not rely materially on a third party, so Third-Party Oversight is not part of its result.</p></div></div></div></section>';
  var docs = (S.docs || []).filter(function(d){ return forUc(d, u) && (forArea(d, a.code) || (ai && (ai.src || []).indexOf(d.id) >= 0)); });
  var cs = crits(a.code, u);
  h += '<details class="acc" open><summary><span class="L">A</span>Applicant Responses<span class="s">' + areaQs(a.code).filter(function(q){ return qVisible(q, u); }).length + " questions</span></summary><div class=\"ab\">" + respSummary(u, a) + "</div></details>";
  h += '<details class="acc" open><summary><span class="L">B</span>Evidence<span class="s">' + docs.length + " files</span></summary><div class=\"ab\">" + (docs.map(function(d){ return '<div class="evd"><div class="n">' + dname(d) + '</div><div class="m">' + esc([d.category, dUcs(d).length ? "use case" : "shared", d.received === false ? "listed, not received" : ""].filter(Boolean).join(" · ")) + "</div>" + (d.text ? "<details><summary class=\"m\" style=\"cursor:pointer\">Show the text</summary><pre>" + esc(d.text) + "</pre></details>" : d.note ? '<div class="m" style="margin-top:4px">' + esc(d.note) + "</div>" : "") + "</div>"; }).join("") || '<p class="qp">No evidence linked to this area.</p>') + "</div></details>";
  h += '<details class="acc" open><summary><span class="L">C</span>Recommendation<span class="s">' + (ai ? (ai.illustrative ? "illustrative sample" : esc(ai.basis || "from the documents")) : "none yet") + "</span></summary><div class=\"ab ins\">" +
    (ai ? (ai.illustrative ? '<p style="margin-bottom:8px"><span class="ill">Illustrative</span> Sample text, not a reading of real documents.</p>' : "") +
      "<h5>1. What the evidence shows</h5><p>" + L(ai.summary) + "</p>" + basedOn(ai) + "<h5>2. Rubric assessment</h5><p>Recommended <span class=\"lvc " + ai.lv + '">' + esc(LV[ai.lv]) + "</span> — the highest stage where every applicable requirement is shown (" + cs.length + " applicable criteria in this area).</p><h5>3. What it takes to reach the next level</h5><p>" + (ai.gap ? L(ai.gap) : "—") + "</p>"
      : "<p>No recommendation for this area yet. In production it is written from the company’s answers and the evidence text, against the applicable criteria.</p>") + "</div></details>";
  var over = r.lv && ai && ORD.indexOf(r.lv) > ORD.indexOf(ai.lv);
  h += '<details class="acc" open><summary><span class="L">D</span>Assessor Decision<span class="s">' + (r.status === "reviewed" ? "Reviewed" + (r.by ? " by " + esc(r.by) : "") : r.status === "clarify" ? "Clarification requested" : "Open") + "</span></summary><div class=\"ab\"><div class=\"dec\"><div><div class=\"qhelp\" style=\"margin:0 0 6px\">Final area maturity</div><div class=\"lvset\">" +
    ORD.map(function(l){ return '<button type="button" class="' + l + '" data-lv="' + l + '" aria-pressed="' + (r.lv === l) + '"' + (canDecide() ? "" : " disabled") + ">" + esc(LV[l]) + (ai && ai.lv === l ? '<span class="rec">REC</span>' : "") + "</button>"; }).join("") + "</div>" +
    (ai && canDecide() ? '<p style="margin:10px 0 0"><button class="linkbtn" type="button" data-accept="1">Accept the recommendation (' + esc(LV[ai.lv]) + ")</button></p>" : "") + "</div><div>" +
    '<div class="qhelp" style="margin:0 0 6px">Comments</div><textarea class="in" rows="3" data-rnote="1"' + (canDecide() ? "" : " disabled") + ">" + esc(r.note || "") + "</textarea>" +
    (over ? '<div class="qhelp" style="margin:8px 0 6px;color:var(--bad)">Higher than the recommendation: say why (required)</div><textarea class="in" rows="2" data-rwhy="1"' + (canDecide() ? "" : " disabled") + ">" + esc(r.why || "") + "</textarea>" : "") + "</div></div>" +
    (canDecide() ? '<div class="foot-actions" style="margin-top:12px"><button class="btn ghost sm" type="button" data-rst="clarify">Request Clarification</button><button class="btn sm" type="button" data-rst="reviewed"' + (r.lv ? "" : " disabled") + ">Mark Reviewed</button></div>" : "") + "</div></details>";
  h += '<details class="acc"><summary><span class="L">E</span>Detailed Criteria<span class="s">' + cs.length + " applicable</span></summary><div class=\"ab\"><table class=\"crit\"><thead><tr><th>ID</th><th>Stage</th><th>Requirement</th><th>Assessor verifies</th></tr></thead><tbody>" +
    cs.map(function(c){ return '<tr><td class="id">' + esc(c.id) + "</td><td>" + esc(c.stage) + (c.triggers.length ? "<br><span class=\"muted\" style=\"font-size:11.5px\">conditional</span>" : "") + "</td><td>" + esc(c.requirement) + "</td><td>" + esc(c.verify) + "</td></tr>"; }).join("") + "</tbody></table></div></details>";
  return h + "</div></section>";
}
function aStage3(){
  if (noUcs()) return noUcPanel(3, "Use-Case Summary");
  var u = uc(), res = ucResult(u), so = (S.signoff || {})[u.id];
  var head = "<tr><th>Use case</th>" + AREAS.map(function(a){ return '<th title="' + esc(a.name) + '">' + a.code + "</th>"; }).join("") + "<th>Result</th></tr>";
  var rows = S.ucs.map(function(x){ var rr = ucResult(x); return '<tr><td class="uc">' + esc(x.id + " " + ((x.f && x.f.name) || "")) + "</td>" + AREAS.map(function(a){ if (!areaApplies(a.code, x)) return '<td><span class="lvc NA">n/a</span></td>'; var r = rateOf(x, a.code); return "<td>" + (r.status === "reviewed" && r.lv ? '<span class="lvc ' + r.lv + '">' + r.lv + "</span>" : r.status === "clarify" ? '<span class="lvc P">Clarify</span>' : '<span class="lvc P">Open</span>') + "</td>"; }).join("") + "<td>" + (rr.lv ? '<span class="lvc ' + rr.lv + '">' + esc(LV[rr.lv]) + "</span>" : '<span class="lvc P">Pending (' + rr.done + "/" + rr.of + ")</span>") + "</td></tr>"; }).join("");
  return '<section class="panel"><div class="pb"><h2>3. Use-Case Summary</h2><p class="v2note">X = Below Foundational, F = Foundational, M = Managed, V = Validated. A use case stays Pending until every applicable area is Reviewed, then takes its lowest area. No averaging.</p><div class="tblwrap"><table class="mtx2">' + head + rows + "</table></div>" +
    '<div style="margin-top:14px">' + ucTabs() + "</div>" + '<div class="callout' + (so ? "" : " next") + '"><div class="grow"><h4>' + esc(u.id) + ": " + (res.lv ? esc(LV[res.lv]) : "Pending") + "</h4><p>" + (so ? "Confirmed by " + esc(so.by) + " on " + esc(fmtDay(so.at)) + "." : res.lv ? "Confirm this use case’s result." : "Review the remaining areas first (" + res.done + " of " + res.of + ").") + "</p></div>" +
    (canDecide() && res.lv ? '<button class="btn sm" type="button" data-signoff="' + esc(u.id) + '">' + (so ? "Undo Confirmation" : "Confirm Result") + "</button>" : "") + "</div></div></section>";
}
function aStage4(){
  var ch = productChecks(), r = productResult(), oc = S.outcome || {};
  return '<section class="panel"><div class="pb"><h2>4. Product Decision</h2><ul class="checks">' + ch.map(function(x){ return '<li><span class="ic' + (x.ok ? " ok" : "") + '">' + (x.ok ? "&#10003;" : "!") + "</span><span>" + esc(x.t) + "</span></li>"; }).join("") + "</ul>" +
    '<div style="margin:16px 0 6px" class="outcome ' + r.cls + '">' + esc(r.v) + "</div><p class=\"v2note\">" + (r.cls === "no" ? "At least one use case is Below Foundational. The stronger use cases do not lift it." : r.cls === "ok" ? "Every use case is at least Foundational. The certificate carries each use case’s own level." : "Shown once every check above is met.") + "</p>" +
    '<div class="mtx2wrap"><table class="mtx2"><tr><th>Use case</th><th>Result</th><th>Confirmed</th></tr>' + S.ucs.map(function(u){ var rr = ucResult(u), so = (S.signoff || {})[u.id]; return '<tr><td class="uc">' + esc(u.id + " " + ((u.f && u.f.name) || "")) + "</td><td>" + (rr.lv ? '<span class="lvc ' + rr.lv + '">' + esc(LV[rr.lv]) + "</span>" : '<span class="lvc P">Pending</span>') + "</td><td>" + (so ? esc(so.by) : "—") + "</td></tr>"; }).join("") + "</table></div>" +
    (canDecide() ? '<div class="callout" style="margin-top:14px"><div class="grow"><h4>Record the outcome</h4><p>' + (oc.value ? "Recorded: " + esc(oc.value) + " by " + esc(oc.by) + " on " + esc(fmtDay(oc.at)) + "." : "Nothing recorded yet.") + "</p></div>" + '<button class="btn sm" type="button" data-outcome="' + esc(r.v) + '"' + (r.cls === "pend" ? " disabled" : "") + ">Record " + esc(r.v) + "</button></div>" : "") + "</div></section>";
}

/* ---------- render and events ---------- */
function render(){
  if (!S.areaSel) S.areaSel = "UD";
  paintHero(); paintSteps();
  document.body.classList.toggle("ro", !!O.readOnly && S.view !== "assessor");
  var m = $("main");
  if (S.view === "assessor") m.innerHTML = [aStage1, aStage2, aStage3, aStage4][(S.astep || 1) - 1]();
  else m.innerHTML = [stepProduct, stepUseCases, stepAreas, stepDocs, stepSubmit][Math.min(S.step || 1, 5) - 1]();
  ["company", "assessor"].forEach(function(v){ var b = $("v-" + v); if (b) b.setAttribute("aria-pressed", String(S.view === v)); });
  var tb = document.querySelector('.tabs button[aria-pressed="true"]'); if (tb) tb.parentNode.scrollLeft = Math.max(0, tb.offsetLeft - tb.parentNode.offsetLeft - 24);
}
function keep(fn){ var y = window.scrollY; fn(); render(); window.scrollTo(0, y); }
function stamp(o){ o.by = me.name; o.at = new Date().toISOString(); return o; }
document.addEventListener("click", function(e){
  var t = e.target.closest && e.target.closest("button,[data-step]"); if (!t || !S) return;
  var d = t.dataset;
  if (d.view){ S.view = d.view; render(); return; }
  if (d.step){ if (S.view === "assessor") S.astep = +d.step; else S.step = +d.step; render(); window.scrollTo({ top: 0 }); return; }
  if (d.uc != null){ keep(function(){ S.ucSel = +d.uc; }); return; }
  if (d.area){ keep(function(){ S.areaSel = d.area; }); return; }
  if (!canDecide()) return;
  var u = uc();
  function R(){ S.rate = S.rate || {}; S.rate[u.id] = S.rate[u.id] || {}; return (S.rate[u.id]["area:" + S.areaSel] = S.rate[u.id]["area:" + S.areaSel] || {}); }
  if (d.lv){ keep(function(){ var r = R(); r.lv = r.lv === d.lv ? null : d.lv; if (r.status === "reviewed") r.status = ""; stamp(r); }); save(); return; }
  if (d.accept){ var ai = aiOf(u, S.areaSel); if (ai) { keep(function(){ var r = R(); r.lv = ai.lv; r.accepted = true; stamp(r); }); save(); } return; }
  if (d.rst){
    var r0 = R(), ai2 = aiOf(u, S.areaSel);
    if (d.rst === "reviewed" && ai2 && r0.lv && ORD.indexOf(r0.lv) > ORD.indexOf(ai2.lv) && !(r0.why || "").trim()){ toast("Say why the level is higher than the recommendation first."); return; }
    keep(function(){ r0.status = r0.status === d.rst ? "" : d.rst; stamp(r0); }); save(); toast(d.rst === "reviewed" ? "Area marked Reviewed." : "Clarification noted."); return;
  }
  if (d.pr){ keep(function(){ S.prodReview = stamp({ status: (S.prodReview || {}).status === d.pr ? "" : d.pr }); }); save(); return; }
  if (d.signoff){ keep(function(){ S.signoff = S.signoff || {}; if (S.signoff[d.signoff]) delete S.signoff[d.signoff]; else S.signoff[d.signoff] = stamp({}); }); save(); return; }
  if (d.outcome){ keep(function(){ S.outcome = stamp({ value: d.outcome }); }); save(); toast("Outcome recorded."); return; }
});
document.addEventListener("change", function(e){
  var t = e.target; if (!S || O.readOnly) return; var d = t.dataset, u = uc();
  if (d.prof){ var q = QBY[d.prof], b = box(q, u); b.profile = b.profile || {}; b.profile[q.id] = t.value; if (b.src) delete b.src[q.id]; keep(function(){}); save(); return; }
  if (d.pick){
    var q2 = QBY[d.pick];
    if (q2.id === "UC-CHAR"){ var i = q2.options.indexOf(t.value);
      if (t.value === "None of the above"){ u.charNone = t.checked; if (t.checked) u.char = []; }
      else { u.char = u.char || []; var k = CHAR[i].key; if (t.checked){ if (u.char.indexOf(k) < 0) u.char.push(k); u.charNone = false; } else u.char = u.char.filter(function(x){ return x !== k; }); }
    } else { var b2 = box(q2, u); b2.picks = b2.picks || {}; var arr = b2.picks[q2.id] || []; if (t.checked){ if (arr.indexOf(t.value) < 0) arr.push(t.value); } else arr = arr.filter(function(x){ return x !== t.value; }); b2.picks[q2.id] = arr; if (b2.src) delete b2.src[q2.id]; }
    keep(function(){}); save(); return;
  }
  if (d.att){ if (d.att === "scope") S.attScope = t.checked; else S.attest = t.checked; keep(function(){}); save(); return; }
});
document.addEventListener("input", function(e){
  var t = e.target, d = t.dataset; if (!S) return; var u = uc();
  if (d.rnote || d.rwhy){ if (!canDecide()) return; S.rate = S.rate || {}; S.rate[u.id] = S.rate[u.id] || {}; var r = S.rate[u.id]["area:" + S.areaSel] = S.rate[u.id]["area:" + S.areaSel] || {}; if (d.rnote) r.note = t.value; else r.why = t.value; stamp(r); save(); return; }
  if (O.readOnly) return;
  if (d.note){ var q = QBY[d.note], b = box(q, u); b.notes = b.notes || {}; b.notes[q.id] = t.value; save(); return; }
  if (d.otherq){ var qo = QBY[d.otherq], bo = box(qo, u); bo.other = bo.other || {}; bo.other[qo.id] = t.value; save(); return; }
  if (d.f){ var p = d.f.split("."), tgt = p[0] === "prod" ? (S.prod = S.prod || {}) : p[0] === "c" ? (S.contacts = S.contacts || {}) : (u.f = u.f || {}); tgt[p[1]] = t.value; save(); return; }
});
/* company side: use cases, documents and the tag lists */
document.addEventListener("click", function(e){
  var na = e.target.closest && e.target.closest("[data-nextarea],[data-nextuc]");
  if (na && S){ if (na.hasAttribute("data-nextuc")){ S.ucSel = +na.getAttribute("data-nextuc"); S.areaSel = AREAS[0].code; } else S.areaSel = na.getAttribute("data-nextarea");
    render(); var st = $("steps"); if (st) st.scrollIntoView({ block: "start" }); return; }
});
document.addEventListener("click", function(e){
  if (!S || S.view === "assessor") return;
  var t = e.target.closest && e.target.closest("[data-adduc],[data-rmuc],[data-adddocs],[data-rmdoc],[data-dd],[data-ddclose]");
  if (!t){ if (OPEN && !(e.target.closest && e.target.closest(".dd"))){ OPEN = null; keep(function(){}); } return; }
  if (O.readOnly) return;
  var d = t.dataset;
  if (d.dd){ keep(function(){ OPEN = OPEN === d.dd ? null : d.dd; }); var sb = document.querySelector(".ddpanel .ddsearch"); if (sb) sb.focus(); return; }
  if (d.ddclose){ keep(function(){ OPEN = null; }); return; }
  if (d.adddocs){ var fi = $("docfiles"); if (fi) fi.click(); return; }
  if (d.adduc){
    var n = 1; while (S.ucs.some(function(u){ return u.id === "UC-" + String(n).padStart(3, "0"); })) n++;
    S.ucs.push({ id: "UC-" + String(n).padStart(3, "0"), f: {}, char: [] });
    S.ucSel = S.ucs.length - 1; if (S.step !== 2 && S.step !== 3) S.step = 2;
    render(); save(); toast("Use case added. Give it a name and answer for it."); return;
  }
  if (d.rmuc){
    var u = S.ucs.filter(function(x){ return x.id === d.rmuc; })[0]; if (!u) return;
    if (!window.confirm("Remove " + u.id + ((u.f && u.f.name) ? " (" + u.f.name + ")" : "") + " and its answers?")) return;
    S.ucs = S.ucs.filter(function(x){ return x !== u; });
    (S.docs || []).forEach(function(x){ if (x.ucs) x.ucs = x.ucs.filter(function(id){ return id !== u.id; }); });
    S.ucSel = Math.max(0, Math.min(S.ucSel, S.ucs.length - 1)); keep(function(){}); save(); toast(u.id + " removed."); return;
  }
  if (d.rmdoc){
    var doc = (S.docs || []).filter(function(x){ return x.id === d.rmdoc; })[0]; if (!doc) return;
    if (!window.confirm("Remove " + doc.name + "?")) return;
    S.docs = S.docs.filter(function(x){ return x !== doc; }); if (O.dropFile) O.dropFile(doc.id); keep(function(){}); save(); return;
  }
});
document.addEventListener("change", function(e){
  var t = e.target; if (!S || O.readOnly || S.view === "assessor") return;
  if (t.id === "docfiles"){ addFiles(t.files); t.value = ""; return; }
  if (t.dataset.ddv){
    var p = t.dataset.ddv.split("|"), doc = (S.docs || []).filter(function(x){ return x.id === p[0]; })[0], kind = p[1], v = p[2]; if (!doc) return;
    var cur = ddList(doc, kind).slice(), all = ddOpts(kind).map(function(o){ return o[0]; });
    if (v === "*") cur = t.checked ? all : [];
    else if (t.checked){ if (cur.indexOf(v) < 0) cur.push(v); } else cur = cur.filter(function(x){ return x !== v; });
    cur.sort(function(a, b){ return all.indexOf(a) - all.indexOf(b); });
    doc[kind] = cur; if (kind === "areas") delete doc.area; else delete doc.uc;
    keep(function(){}); save(); return;
  }
});
document.addEventListener("input", function(e){
  var t = e.target; if (!S || O.readOnly) return;
  if (t.dataset.ddsearch){ var q = t.value.trim().toLowerCase(); Array.prototype.forEach.call(t.parentNode.querySelectorAll("label[data-ddtext]"), function(l){ l.hidden = q && l.getAttribute("data-ddtext").indexOf(q) < 0; }); return; }
  if (t.dataset.f === "uf.name"){ var tb = document.querySelector('.ucpick button[aria-pressed="true"] b'), cu = uc(); if (tb && cu) tb.textContent = cu.id + " · " + (t.value || "Use case"); }
  if (t.dataset.other){ var p = t.dataset.other.split("|"), doc = (S.docs || []).filter(function(x){ return x.id === p[0]; })[0]; if (!doc) return; doc[p[1] === "areas" ? "areaOther" : "ucOther"] = t.value; save(); }
});
document.addEventListener("keydown", function(e){ if (e.key === "Escape" && OPEN){ OPEN = null; keep(function(){}); } });
["dragenter", "dragover"].forEach(function(ev){ document.addEventListener(ev, function(e){ var z = e.target.closest && e.target.closest("#drop"); if (!z || O.readOnly) return; e.preventDefault(); z.classList.add("over"); }); });
document.addEventListener("dragleave", function(e){ var z = e.target.closest && e.target.closest("#drop"); if (z && !z.contains(e.relatedTarget)) z.classList.remove("over"); });
document.addEventListener("drop", function(e){ var z = e.target.closest && e.target.closest("#drop"); if (!z || O.readOnly) return; e.preventDefault(); z.classList.remove("over"); addFiles(e.dataTransfer && e.dataTransfer.files); });
document.addEventListener("click", function(e){ var t = e.target.closest && e.target.closest("[data-openfile]"); if (!t || !S || !O.openFile) return; var d = (S.docs || []).filter(function(x){ return x.id === t.dataset.openfile; })[0]; if (d && d.file) O.openFile(d.file); });
document.addEventListener("click", function(e){ if (e.target && e.target.id === "submit2" && S && O.submit){
  if ((S.docs || []).some(function(d){ return d.uploading; })){ toast("Wait for the uploads to finish, then send."); return; }
  e.target.disabled = true; e.target.textContent = "Sending\u2026";
  O.submit().then(function(ok){ render(); toast(ok ? "Sent to MISMO. Thank you." : "Not sent yet. Check your connection and try again."); }); return; } });
document.addEventListener("click", function(e){ if (e.target && e.target.id === "submit2" && S && !O.submit){ S.submittedAt = new Date().toISOString(); S.submittedNote = O.mode === "test" ? "Test run: nothing was sent to MISMO." : "Sample only: nothing was sent."; save(); render(); toast(O.mode === "test" ? "Submitted (test run)." : "Submitted (sample)."); } });

A.start = function(state, opts){ S = state; O = opts || {}; OPEN = null; if (O.me) me = O.me; S.ucs = S.ucs || []; S.view = S.view || "company"; S.step = S.step || 1; S.astep = S.astep || 1; S.ucSel = S.ucSel || 0; render(); };
A.state = function(){ return S; };
A.LV = LV; A.AREAS = AREAS;
})();
