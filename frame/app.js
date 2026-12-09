/* MISMO FRAME prototype (Dec 9, 2026). Jonathan Kearns's review of the mockup asked for: the Requirement Explorer to ask
   which requirements and which artifacts to compare, with check boxes (several at once, and All); every table sortable and
   filterable; a choice of how many rows to see instead of only "Show all"; and the same for the NIST alignment, where you
   can pick functions and artifacts (for example, only what the Governance Policy covers). Nothing here saves or sends. */
(function(){
"use strict";
var D = window.FRAME_DATA;
function $(id){ return document.getElementById(id); }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
var ART = {}; D.arts.forEach(function(a){ ART[a.id] = a; });
var FNLABEL = {}; D.fns.forEach(function(f){ FNLABEL[f.id] = f.label; });

/* ---------- How it fits ---------- */
(function(){
  var artifacts = D.arts.filter(function(a){ return a.kind === "ARTIFACT"; }), comp = D.arts.filter(function(a){ return a.kind === "COMPANION"; });
  $("fitgrid").innerHTML = '<div class="fitgrid">' +
    '<div><div class="colh">Requirements</div><div class="colt">The rules</div><div class="stack">' + D.fams.map(function(f){ return '<a class="rule" href="#requirements" data-fam="' + f.id + '" style="text-decoration:none">' + esc(f.label) + "</a>"; }).join("") + "</div></div>" +
    '<div class="arrow" aria-hidden="true">&rarr;</div>' +
    '<div><div class="colh">NIST AI RMF</div><div class="colt">The principles</div><div class="stack">' + D.fns.map(function(f){ return '<a class="fn ' + f.id + '" href="#nist" data-fn="' + f.id + '" style="text-decoration:none">' + esc(f.label) + "</a>"; }).join("") + "</div></div>" +
    '<div class="arrow" aria-hidden="true">&rarr;</div>' +
    '<div><div class="colh">MISMO FRAME</div><div class="colt">The practice</div><div class="stack">' + artifacts.map(function(a){ return '<a class="practice" href="#journey" data-step="' + a.step + '" style="text-decoration:none"><span>' + esc(a.name) + '</span><span class="chips">' + a.primary.map(function(p){ return '<span class="chip ' + p + '">' + esc(FNLABEL[p]) + "</span>"; }).join("") + "</span></a>"; }).join("") + "</div></div>" +
    "</div>" + '<div class="companions"><span class="colh">Companion resources</span>' + comp.map(function(a){ return '<span class="c">' + esc(a.name) + "</span>"; }).join("") + "</div>";
})();

/* ---------- Journey ---------- */
var STEP = 2;
function paintJourney(){
  $("steps").innerHTML = D.steps.map(function(s, i){ return '<button type="button" class="stepb" data-go="' + i + '"' + (i === STEP ? ' aria-current="step"' : "") + ' aria-label="Step ' + (i + 1) + ": " + esc(s.label) + '"><span class="n">' + (i + 1) + '</span><span class="l">' + esc(s.label) + "</span></button>"; }).join("");
  var s = D.steps[STEP], v = s.video || {};
  var ex = s.hideExample ? "" : '<div class="example"><div class="colh">See an example</div><div>Prairie Gate Mortgage, a fictional sample lender</div>' +
    (s.samples || []).map(function(x){ return '<div class="ex"><span aria-hidden="true">&#128196;</span><div><b>' + esc(x.t) + "</b><span>" + esc(x.d) + "</span></div></div>"; }).join("") +
    '<div class="hint" style="font-size:12.5px;color:var(--ink-3);margin-top:8px">Worked examples are coming soon.</div></div>';
  $("jpanel").innerHTML = '<div class="jpanel"><div>' +
    '<div class="kick">Step ' + (STEP + 1) + " of " + D.steps.length + " · " + esc(s.label) + ' <span class="t">' + esc(s.tier) + "</span></div>" +
    "<h3>" + esc(s.title) + '</h3><p class="what">' + esc(s.what) + "</p>" +
    '<div class="pw"><div><b>What it proves</b><p>' + esc(s.proves) + "</p></div><div><b>Watch out for</b><p>" + esc(s.watch) + "</p></div></div>" +
    '<div class="acts"><button class="btn soon" type="button" disabled title="Coming soon">Download ' + esc(s.format) + ": coming soon</button>" +
    '<button class="btn ghost" type="button" data-go="' + Math.max(0, STEP - 1) + '"' + (STEP === 0 ? " disabled" : "") + ">Previous step</button>" +
    '<button class="btn ghost" type="button" data-go="' + Math.min(D.steps.length - 1, STEP + 1) + '"' + (STEP === D.steps.length - 1 ? " disabled" : "") + ">Next step</button></div>" +
    "</div><div>" + '<div class="video" role="img" aria-label="Video: ' + esc(v.title) + ', coming soon"><span class="play" aria-hidden="true">&#9654;</span><b>' + esc(v.title) + "</b><small>" + esc(v.len) + " · " + esc(v.status === "Draft ready" ? "Draft ready, coming soon" : "Coming soon") + "</small></div>" + ex + "</div></div>";
}
document.addEventListener("click", function(e){
  var g = e.target.closest && e.target.closest("[data-go]");
  if (g && !g.disabled){ STEP = +g.getAttribute("data-go"); paintJourney(); var b = document.querySelector('.stepb[aria-current="step"]'); if (b) b.focus({ preventScroll: true }); return; }
  var st = e.target.closest && e.target.closest("[data-step]");
  if (st){ var n = +st.getAttribute("data-step"); if (n){ STEP = n - 1; paintJourney(); } return; }
  var fm = e.target.closest && e.target.closest("[data-fam]");
  if (fm){ RX.src = D.crosswalk.filter(function(r){ return r.f === fm.getAttribute("data-fam"); }).map(function(r){ return r.src; }).filter(uniq); RX.page = 1; paintRX(); return; }
  var fn = e.target.closest && e.target.closest("[data-fn]");
  if (fn){ NX.fn = [fn.getAttribute("data-fn")]; NX.page = 1; paintNX(); }
});
function uniq(x, i, a){ return a.indexOf(x) === i; }
paintJourney();

/* ---------- a sortable, pageable table ---------- */
function cmp(a, b){ return String(a).localeCompare(String(b), "en", { numeric: true, sensitivity: "base" }); }
function sortRows(rows, st, cols){
  if (!st.sort) return rows;
  var c = cols.filter(function(x){ return x.k === st.sort; })[0], dir = st.dir === "desc" ? -1 : 1;
  return rows.slice().sort(function(a, b){ return dir * cmp(c.v(a), c.v(b)); });
}
function tableHTML(id, rows, st, cols){
  var per = st.per === "all" ? rows.length || 1 : +st.per, pages = Math.max(1, Math.ceil(rows.length / per));
  if (st.page > pages) st.page = pages;
  var from = (st.page - 1) * per, slice = sortRows(rows, st, cols).slice(from, from + per);
  var head = "<tr>" + cols.map(function(c){ if (c.nosort) return '<th scope="col" class="nosort">' + c.th(slice) + "</th>"; var on = st.sort === c.k; return "<th" + (on ? ' aria-sort="' + (st.dir === "desc" ? "descending" : "ascending") + '"' : "") + ' scope="col"><button type="button" data-sort="' + id + "|" + c.k + '">' + esc(c.label) + '<span class="s" aria-hidden="true">' + (on ? (st.dir === "desc" ? "&#9660;" : "&#9650;") : "&#8645;") + "</span></button></th>"; }).join("") + "</tr>";
  var body = slice.map(function(r){ return "<tr>" + cols.map(function(c){ return "<td" + (c.cls ? ' class="' + c.cls + '"' : "") + ">" + c.h(r) + "</td>"; }).join("") + "</tr>"; }).join("");
  var pg = "";
  if (pages > 1){
    var btns = [], show = {};
    [1, pages, st.page - 1, st.page, st.page + 1].forEach(function(p){ if (p >= 1 && p <= pages) show[p] = 1; });
    var last = 0;
    Object.keys(show).map(Number).sort(function(a, b){ return a - b; }).forEach(function(p){ if (p - last > 1) btns.push('<span aria-hidden="true">&hellip;</span>'); btns.push('<button type="button" data-page="' + id + "|" + p + '"' + (p === st.page ? ' aria-current="page"' : "") + ' aria-label="Page ' + p + '">' + p + "</button>"); last = p; });
    pg = '<div class="pg"><button type="button" data-page="' + id + "|" + (st.page - 1) + '"' + (st.page === 1 ? " disabled" : "") + ">Previous</button>" + btns.join("") + '<button type="button" data-page="' + id + "|" + (st.page + 1) + '"' + (st.page === pages ? " disabled" : "") + ">Next</button></div>";
  }
  var shown = rows.length ? (from + 1) + "&ndash;" + Math.min(rows.length, from + per) : "0";
  return { table: rows.length ? '<div class="tblwrap"><table class="t">' + "<thead>" + head + "</thead><tbody>" + body + "</tbody></table></div>" : '<div class="empty"><b>Nothing matches.</b> Tick more boxes above, or clear the search.</div>',
    pager: '<div class="pager"><span>Showing <b>' + shown + "</b> of <b>" + rows.length + "</b></span>" + pg + "</div>" };
}
function perSelect(id, st){
  return '<label class="sel">Show <select data-per="' + id + '">' + ["10", "25", "50", "100", "all"].map(function(n){ return "<option value=\"" + n + "\"" + (String(st.per) === n ? " selected" : "") + ">" + (n === "all" ? "All" : n) + "</option>"; }).join("") + "</select> at a time</label>";
}
function ck(attr, val, label, on, count, cls, extra){
  return '<label class="ck' + (cls ? " " + cls : "") + '"><input type="checkbox" ' + attr + '="' + esc(val) + '"' + (on ? " checked" : "") + (extra || "") + "><span>" + label + "</span>" + (count != null ? '<span class="ct">' + count + "</span>" : "") + "</label>";
}

/* ---------- Requirement explorer ---------- */
D.crosswalk.forEach(function(r, i){ r.i = i; });
var ALLSRC = D.crosswalk.map(function(r){ return r.src; }).filter(uniq);
var FILTER_ARTS = D.arts.filter(function(a){ return D.crosswalk.some(function(r){ return r.arts.indexOf(a.id) >= 0; }); });
var RX = { src: ALLSRC.slice(), arts: FILTER_ARTS.map(function(a){ return a.id; }), cov: ["Strong", "Partial"], q: "", sort: null, dir: "asc", per: "25", page: 1, sel: {} };
/* FRAME References are links to the section they name (Erin Bittenbender's Dec 9 update): each opens a preview panel */
function refLink(r, key, text){ return '<button type="button" class="reflink" data-ref="' + r.i + "|" + esc(key) + '"><span aria-hidden="true" class="doc"></span>' + esc(text) + "</button>"; }
function whereHTML(r){
  if (!r.parts || !r.parts.length) return esc(r.where);
  return r.parts.map(function(p){
    var h = "";
    if (p.secs && p.secs.length) p.secs.forEach(function(x, j){ h += refLink(r, x.key, j === 0 ? p.name + " " + x.label : x.label) + esc(x.suf || "") + esc(x.sep || ""); });
    else h += refLink(r, p.key, p.name);
    return h + esc(p.note || "") + esc(p.sep || "");
  }).join("");
}
var RXCOLS = [
  { k: "_sel", nosort: true, cls: "sel", v: function(){ return ""; },
    th: function(slice){ var on = slice.length && slice.every(function(r){ return RX.sel[r.i]; }); return '<input type="checkbox" data-selpage="1"' + (on ? " checked" : "") + ' aria-label="Select every row on this page">'; },
    h: function(r){ return '<input type="checkbox" data-sel="' + r.i + '"' + (RX.sel[r.i] ? " checked" : "") + ' aria-label="Select ' + esc(r.src + " " + r.ref) + '">'; } },
  { k: "src", label: "Requirement", cls: "src", v: function(r){ return r.src; }, h: function(r){ return esc(r.src) + (r.url ? '<br><a href="' + esc(r.url) + '" target="_blank" rel="noopener">Source</a>' : ""); } },
  { k: "ref", label: "Reference", cls: "ref", v: function(r){ return r.ref; }, h: function(r){ return esc(r.ref); } },
  { k: "exp", label: "What it expects", v: function(r){ return r.exp; }, h: function(r){ return esc(r.exp); } },
  { k: "where", label: "FRAME Reference", v: function(r){ return r.where; }, h: function(r){ return '<span class="where">' + whereHTML(r) + "</span>"; } },
  { k: "cov", label: "Coverage", v: function(r){ return r.cov; }, h: function(r){ return '<span class="cv ' + esc(r.cov) + '">' + esc(r.cov) + "</span>" + (r.note ? '<span class="gap">' + esc(r.note) + "</span>" : ""); } }
];
function rxRows(){
  var q = RX.q.trim().toLowerCase();
  return D.crosswalk.filter(function(r){
    return RX.src.indexOf(r.src) >= 0 && r.arts.some(function(a){ return RX.arts.indexOf(a) >= 0; }) && RX.cov.indexOf(r.cov) >= 0 &&
      (!q || [r.src, r.ref, r.exp, r.where, r.note].join(" ").toLowerCase().indexOf(q) >= 0);
  });
}
function count(list, fn){ return list.filter(fn).length; }
function paintRX(keepFocus){
  var allSrc = RX.src.length === ALLSRC.length, allArt = RX.arts.length === FILTER_ARTS.length;
  var srcHTML = ck("data-rxall", "src", "All requirements", allSrc, D.crosswalk.length, "all", !allSrc && RX.src.length ? ' data-mixed="1"' : "") +
    D.fams.map(function(f){
      var mine = ALLSRC.filter(function(s){ return D.crosswalk.some(function(r){ return r.src === s && r.f === f.id; }); });
      if (!mine.length) return "";
      var on = mine.filter(function(s){ return RX.src.indexOf(s) >= 0; }).length;
      return '<div class="grp">' + ck("data-rxfam", f.id, esc(f.label), on === mine.length, count(D.crosswalk, function(r){ return r.f === f.id; }), "", on && on < mine.length ? ' data-mixed="1"' : "") +
        '<div class="kids">' + mine.map(function(s){ return ck("data-rxsrc", s, esc(s), RX.src.indexOf(s) >= 0, count(D.crosswalk, function(r){ return r.src === s; })); }).join("") + "</div></div>";
    }).join("");
  var artHTML = ck("data-rxall", "arts", "All artifacts", allArt, null, "all", !allArt && RX.arts.length ? ' data-mixed="1"' : "") +
    FILTER_ARTS.map(function(a){ return ck("data-rxart", a.id, esc(a.name), RX.arts.indexOf(a.id) >= 0, count(D.crosswalk, function(r){ return r.arts.indexOf(a.id) >= 0; })); }).join("");
  var rows = rxRows(), t = tableHTML("rx", rows, RX, RXCOLS), nSel = Object.keys(RX.sel).length;
  $("rx").innerHTML = '<div class="qs"><div class="q"><h3>1. Which requirements do you want to compare?</h3><p class="hint">Tick as many as you like.</p><div class="checks">' + srcHTML + "</div></div>" +
    '<div class="q"><h3>2. Which FRAME artifacts?</h3><p class="hint">Shows requirements that any ticked artifact answers.</p><div class="checks">' + artHTML + "</div>" +
    '<h3 style="margin-top:16px">3. How well FRAME covers it</h3><p class="hint">Strong: answered directly. Partial: in part, or it depends on your own organization\u2019s work.</p><div class="checks">' +
    ["Strong", "Partial"].map(function(c){ return ck("data-rxcov", c, c, RX.cov.indexOf(c) >= 0, count(D.crosswalk, function(r){ return r.cov === c; })); }).join("") + "</div></div></div>" +
    '<div class="bar"><div class="search"><input type="search" id="rxq" placeholder="Search the requirements, e.g. vendor, incident, fairness" aria-label="Search the requirements" value="' + esc(RX.q) + '"></div>' + perSelect("rx", RX) +
    '<span class="selbtns"><button type="button" class="btn sm" id="rxsel"' + (nSel ? "" : " disabled") + ">Export selected (" + nSel + ")</button>" +
    '<button type="button" class="btn ghost sm" id="rxcsv"' + (rows.length ? "" : " disabled") + ">Export all " + rows.length + "</button></span></div>" +
    t.table + t.pager;
  Array.prototype.forEach.call($("rx").querySelectorAll("[data-mixed]"), function(i){ i.indeterminate = true; });
  if (keepFocus){ var q = $("rxq"); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
}
function toggle(list, v, on){ var i = list.indexOf(v); if (on && i < 0) list.push(v); if (!on && i >= 0) list.splice(i, 1); }
$("rx").addEventListener("change", function(e){
  var t = e.target, d = t.dataset;
  if (d.rxall === "src") RX.src = t.checked ? ALLSRC.slice() : [];
  else if (d.rxall === "arts") RX.arts = t.checked ? FILTER_ARTS.map(function(a){ return a.id; }) : [];
  else if (d.rxfam) ALLSRC.forEach(function(s){ if (D.crosswalk.some(function(r){ return r.src === s && r.f === d.rxfam; })) toggle(RX.src, s, t.checked); });
  else if (d.rxsrc) toggle(RX.src, d.rxsrc, t.checked);
  else if (d.rxart) toggle(RX.arts, d.rxart, t.checked);
  else if (d.rxcov) toggle(RX.cov, d.rxcov, t.checked);
  else if (d.per === "rx") RX.per = t.value;
  else if (d.sel != null){ if (t.checked) RX.sel[d.sel] = 1; else delete RX.sel[d.sel]; paintRX(); return; }
  else if (d.selpage){ Array.prototype.forEach.call($("rx").querySelectorAll("[data-sel]"), function(b){ if (t.checked) RX.sel[b.getAttribute("data-sel")] = 1; else delete RX.sel[b.getAttribute("data-sel")]; }); paintRX(); return; }
  else return;
  RX.page = 1; paintRX();
});
$("rx").addEventListener("input", function(e){ if (e.target.id === "rxq"){ RX.q = e.target.value; RX.page = 1; paintRX(true); } });
$("rx").addEventListener("click", function(e){
  if (e.target.id === "rxcsv"){ csv(rxRows()); return; }
  if (e.target.id === "rxsel"){ csv(D.crosswalk.filter(function(r){ return RX.sel[r.i]; })); return; }
  var rl = e.target.closest("[data-ref]"); if (rl){ preview(rl); return; }
  tableClick(e, "rx", RX, paintRX);
});
function tableClick(e, id, st, paint){
  var s = e.target.closest("[data-sort]"), p = e.target.closest("[data-page]");
  if (s){ var k = s.getAttribute("data-sort").split("|")[1]; if (st.sort === k) st.dir = st.dir === "asc" ? "desc" : "asc"; else { st.sort = k; st.dir = "asc"; } paint();
    var nb = document.querySelector('[data-sort="' + id + "|" + k + '"]'); if (nb) nb.focus(); return; }
  if (p && !p.disabled){ st.page = +p.getAttribute("data-page").split("|")[1]; paint(); var host = $(id); if (host.getBoundingClientRect().top < 0) host.scrollIntoView({ block: "start" }); }
}
var PV = null;
function preview(btn){
  var p = btn.getAttribute("data-ref").split("|"), r = D.crosswalk[+p[0]], key = p.slice(1).join("|"), m = (D.sections || {})[key] || {};
  var box = $("refpanel");
  if (!box){ box = document.createElement("aside"); box.id = "refpanel"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "false"); box.setAttribute("aria-labelledby", "rp-t"); document.body.appendChild(box); }
  var fmt = m.fmt === "WORD" ? "Word" : m.fmt === "EXCEL" ? "Excel" : (m.fmt || "");
  box.innerHTML = '<div class="rp-h"><div><div class="rp-k">' + esc([m.art, fmt].filter(Boolean).join(" \u00b7 ")) + '</div><h3 id="rp-t">' + esc(m.crumb && m.title ? m.crumb + ": " + m.title : m.title || m.art || key) + '</h3></div><button type="button" class="rp-x" data-rpclose="1" aria-label="Close the preview">&times;</button></div>' +
    '<div class="rp-b"><div class="rp-snip"><b>Preview of this section</b><span>The picture of this section shows here once the FRAME 2.0 draft documents are added.</span></div>' +
    '<div class="rp-why"><div class="colh">Answers</div><b>' + esc(r.src) + " \u00b7 " + esc(r.ref) + "</b><p>" + esc(r.exp) + "</p></div></div>" +
    '<div class="rp-f"><button type="button" class="btn soon sm" disabled>Open in full document: coming soon</button></div>';
  box.hidden = false; PV = btn; box.querySelector(".rp-x").focus();
  Array.prototype.forEach.call(document.querySelectorAll(".reflink.on"), function(b){ b.classList.remove("on"); }); btn.classList.add("on");
}
function closePreview(){ var b = $("refpanel"); if (!b || b.hidden) return; b.hidden = true; if (PV && document.body.contains(PV)) PV.focus(); Array.prototype.forEach.call(document.querySelectorAll(".reflink.on"), function(x){ x.classList.remove("on"); }); }
document.addEventListener("click", function(e){ if (e.target.closest && e.target.closest("[data-rpclose]")) closePreview(); });
document.addEventListener("keydown", function(e){ if (e.key === "Escape") closePreview(); });
function csv(rows){
  var head = ["Requirement", "Reference", "What it expects", "Where FRAME answers it", "FRAME artifacts", "Coverage", "Notes / Gap", "Source"];
  var lines = [head].concat(sortRows(rows, RX, RXCOLS).map(function(r){ return [r.src, r.ref, r.exp, r.where, r.arts.map(function(a){ return (ART[a] || {}).name || a; }).join("; "), r.cov, r.note, r.url]; }));
  var text = "﻿" + lines.map(function(l){ return l.map(function(v){ v = String(v == null ? "" : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(","); }).join("\r\n");
  var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" })); a.download = "FRAME requirement crosswalk (" + rows.length + (rows.length === 1 ? " row" : " rows") + ").csv";
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(a.href); }, 30000);
}
paintRX();
(function(){
  var ov = D.overview || {};
  $("rxabout").innerHTML = '<div class="card"><h3>About this data</h3><dl>' +
    "<dt>Source</dt><dd>" + esc(D.version) + "</dd>" +
    ["Purpose", "Coverage ratings", "Applicability", "Section references"].filter(function(k){ return ov[k]; }).map(function(k){ return "<dt>" + esc(k) + "</dt><dd>" + esc(ov[k]).replace(/\n/g, "<br>") + "</dd>"; }).join("") + "</dl></div>" +
    '<div class="card"><h3>Requirements covered</h3><ul>' + D.sources.map(function(s){ return "<li>" + (s.url ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.name) + "</a>" : esc(s.name)) + "<br><span style=\"font-size:12.5px;color:var(--ink-3)\">" + esc(s.issuer) + " · " + esc(s.date) + "</span></li>"; }).join("") + "</ul></div>";
})();

/* ---------- NIST alignment ---------- */
var NIST_ARTS = D.arts.filter(function(a){ return D.nist.some(function(r){ return r.codes.indexOf(a.id) >= 0; }); });
var NX = { fn: D.fns.map(function(f){ return f.id; }), arts: NIST_ARTS.map(function(a){ return a.id; }), q: "", sort: null, dir: "asc", per: "25", page: 1 };
var NXCOLS = [
  { k: "sub", label: "NIST subcategory", cls: "ref", v: function(r){ return r.sub; }, h: function(r){ return esc(r.sub); } },
  { k: "fn", label: "Function", v: function(r){ return D.fns.map(function(f){ return f.id; }).indexOf(r.fn); }, h: function(r){ return '<span class="chip ' + r.fn + '">' + esc(FNLABEL[r.fn]) + "</span>"; } },
  { k: "concept", label: "What it asks for", v: function(r){ return r.concept; }, h: function(r){ return esc(r.concept); } },
  { k: "arts", label: "FRAME artifact", v: function(r){ return r.codes.map(function(c){ return (ART[c] || {}).name || c; }).join(", "); }, h: function(r){ return '<span class="artl" style="margin:0">' + r.codes.map(function(c){ return "<span>" + esc((ART[c] || {}).name || c) + "</span>"; }).join("") + "</span>"; } }
];
function nxRows(){
  var q = NX.q.trim().toLowerCase();
  return D.nist.filter(function(r){ return NX.fn.indexOf(r.fn) >= 0 && r.codes.some(function(c){ return NX.arts.indexOf(c) >= 0; }) && (!q || (r.sub + " " + r.concept).toLowerCase().indexOf(q) >= 0); });
}
function paintNX(keepFocus){
  var allFn = NX.fn.length === D.fns.length, allArt = NX.arts.length === NIST_ARTS.length;
  var fnHTML = ck("data-nxall", "fn", "All four functions", allFn, D.nist.length, "all", !allFn && NX.fn.length ? ' data-mixed="1"' : "") +
    D.fns.map(function(f){ return '<label class="ck fnck"><input type="checkbox" data-nxfn="' + f.id + '"' + (NX.fn.indexOf(f.id) >= 0 ? " checked" : "") + '><span class="sw ' + f.id + '" aria-hidden="true"></span><span><b>' + esc(f.label) + "</b> · " + esc(f.desc) + '</span><span class="ct">' + count(D.nist, function(r){ return r.fn === f.id; }) + "</span></label>"; }).join("");
  var artHTML = ck("data-nxall", "arts", "All artifacts", allArt, null, "all", !allArt && NX.arts.length ? ' data-mixed="1"' : "") +
    NIST_ARTS.map(function(a){ return ck("data-nxart", a.id, esc(a.name), NX.arts.indexOf(a.id) >= 0, count(D.nist, function(r){ return r.codes.indexOf(a.id) >= 0; })); }).join("");
  var rows = nxRows(), t = tableHTML("nx", rows, NX, NXCOLS);
  $("nx").innerHTML = '<div class="qs"><div class="q"><h3>1. Which NIST functions?</h3><p class="hint">Tick one or more.</p><div class="checks">' + fnHTML + "</div></div>" +
    '<div class="q"><h3>2. Which FRAME artifacts?</h3><p class="hint">For example, only what the Governance Policy covers.</p><div class="checks">' + artHTML + "</div></div></div>" +
    '<div class="bar"><div class="search"><input type="search" id="nxq" placeholder="Search the subcategories, e.g. vendor, bias, monitoring" aria-label="Search the NIST subcategories" value="' + esc(NX.q) + '"></div>' + perSelect("nx", NX) + "</div>" + t.table + t.pager;
  Array.prototype.forEach.call($("nx").querySelectorAll("[data-mixed]"), function(i){ i.indeterminate = true; });
  if (keepFocus){ var q = $("nxq"); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
}
$("nx").addEventListener("change", function(e){
  var t = e.target, d = t.dataset;
  if (d.nxall === "fn") NX.fn = t.checked ? D.fns.map(function(f){ return f.id; }) : [];
  else if (d.nxall === "arts") NX.arts = t.checked ? NIST_ARTS.map(function(a){ return a.id; }) : [];
  else if (d.nxfn) toggle(NX.fn, d.nxfn, t.checked);
  else if (d.nxart) toggle(NX.arts, d.nxart, t.checked);
  else if (d.per === "nx") NX.per = t.value;
  else return;
  NX.page = 1; paintNX();
});
$("nx").addEventListener("input", function(e){ if (e.target.id === "nxq"){ NX.q = e.target.value; NX.page = 1; paintNX(true); } });
$("nx").addEventListener("click", function(e){ tableClick(e, "nx", NX, paintNX); });
paintNX();

/* ---------- Downloads and videos (templates, worked examples and videos are coming soon) ---------- */
$("dlgrid").innerHTML = D.downloads.map(function(d){
  return '<div class="card dl"><div class="fm"><span class="fmt">' + esc(d.format) + '</span><span class="knd">' + esc(d.kind) + "</span></div><h3>" + esc(d.name) + "</h3><p>" + esc(d.desc) + '</p><div><button class="btn soon sm" type="button" disabled>Coming soon</button></div></div>';
}).join("");
$("vgrid").innerHTML = D.videos.map(function(v){
  return '<div class="card vid"><div class="poster"><span class="play" aria-hidden="true">&#9654;</span><span class="len">' + esc(v.len) + '</span></div><div class="vb"><div class="colh">' + esc(v.artifact) + "</div><b>" + esc(v.title) + '</b><span class="st' + (v.status === "Draft ready" ? " ready" : "") + '">' + esc(v.status === "Draft ready" ? "Draft ready · coming soon" : "Coming soon") + "</span></div></div>";
}).join("");
})();
