/* Digital Mortgage Resource Center (www.mismo.org/standards-resources/digital-mortgage-resource-center): draws the MERS
 * Registration Statistics block and the View the Bill Tracking Report link from resources.mismo.org/dmrc/dmrc.json,
 * which the DMRC Upkeep job writes (GitMISMO/mismo-connections, Higher Logic Jobs, signed in as systems@mismo.org).
 * Jonna, Nov 27 and 29, 2026: kept up to date automatically, so nobody edits the page for new numbers again.
 * The block's wording and look are the ones Jonna approved on Nov 18, 2026 (the mismo-mers-stats-update builder); its
 * CSS stays in the page. If the feed can't be read, or has fewer than 13 months, the page keeps what it has. MERS
 * requires the attribution "ICE Mortgage Technology and MERSCORP Holdings, Inc.", which the source line keeps. */
(function () {
  window.__dmrcBuild = function (rows) { return build(rows); };   // the DMRC Upkeep job draws the saved copy with this too
  var FEED = 'https://resources.mismo.org/dmrc/dmrc.json';
  var FULL = { Jan: 'January', Feb: 'February', Mar: 'March', Apr: 'April', May: 'May', Jun: 'June', Jul: 'July', Aug: 'August', Sep: 'September', Oct: 'October', Nov: 'November', Dec: 'December' };
  if (!/digital-mortgage-resource-center/i.test(location.pathname)) return;   // draws only on the DMRC page

  function build(D) {
    var P = D[0], M = D.slice(1), L = M[M.length - 1];
    function f(n) { return n.toLocaleString('en-US'); }
    function plot(idx, fmt, label) {
      var max = Math.max.apply(null, M.map(function (r) { return r[idx]; }));
      var step = idx == 4 ? 1 : (idx == 2 ? 10000 : 100000); var top = Math.ceil(max / step) * step; if (max / top > 0.95) top += step;
      var cols = M.map(function (r, i) { var h = Math.max(4, Math.round(r[idx] / top * 170)); var last = i == M.length - 1;
        return '<div class="mrs-col' + (last ? ' mrs-last' : '') + '" title="' + r[0] + ' ' + r[1] + ': ' + fmt(r[idx]) + ' ' + label + '"><span class="mrs-val">' + fmt(r[idx]) + '</span><div class="mrs-bar" style="height: ' + h + 'px;"></div></div>'; }).join('');
      var grid = [0.25, 0.5, 0.75, 1].map(function (g) { var v = top * g;
        return '<div class="mrs-grid" style="bottom: ' + Math.round(g * 170) + 'px;"><span>' + (idx == 4 ? v.toFixed(0) + '%' : (v >= 1000 ? (Math.round(v / 100) / 10) + 'K' : v)) + '</span></div>'; }).join('');
      return '<div class="mrs-plot">' + grid + cols + '</div>';
    }
    var months = '<div class="mrs-months">' + M.map(function (r, i) { return '<span>' + r[0] + (r[0] == 'Jan' || i == 0 ? '<br><b>&rsquo;' + r[1].slice(2) + '</b>' : '<br>&nbsp;') + '</span>'; }).join('') + '</div>';
    var yoyN = (L[2] / P[2] - 1) * 100, yoy = Math.abs(yoyN).toFixed(1); var LM = L[0] + ' ' + L[1], PM = P[0] + ' ' + P[1];
    var CHIP = function (v, l, sub) { return '<div class="mrs-chip" style="flex: 1 1 150px; min-width: 0; box-sizing: border-box; padding: 14px 14px 12px; background: #f6f9fc; border: 1px solid #dbe8f3; border-radius: 7px;"><span style="display: block; font-family: inherit; font-size: 12.5px; font-weight: bold; line-height: 1.3; color: #5b7690;">' + l + '</span><span style="display: block; margin-top: 6px; font-family: inherit; font-size: 26px; font-weight: bold; line-height: 1.1; color: #0d314c; font-variant-numeric: tabular-nums;">' + v + '</span>' + (sub ? '<span style="display: block; margin-top: 5px; font-family: inherit; font-size: 12.5px; font-weight: 600; line-height: 1.3; color: #1a8fe3;">' + sub + '</span>' : '') + '</div>'; };
    var rows = M.slice().reverse().concat([P]).map(function (r) { return '<tr><td>' + r[0] + ' ' + r[1] + '</td><td>' + f(r[2]) + '</td><td>' + f(r[3]) + '</td><td>' + r[4].toFixed(2) + '%</td></tr>'; }).join('');
    var ICON = '<div style="flex: 0 0 auto; width: 56px; height: 56px; border-radius: 50%; background: linear-gradient(140deg,#e2f2fd 0%,#b7dbf6 100%); box-shadow: 0 3px 10px rgba(26,143,227,.24),inset 0 1px 0 rgba(255,255,255,.75); line-height: 54px; text-align: center;"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#1a8fe3" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: middle;" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M21 20H3"></path></svg></div>';
    return '<div style="display: flex; gap: 16px; align-items: center; margin: 0 0 18px;">' + ICON + '<div style="min-width: 0;"><h3 style="margin: 0 0 4px; font-family: inherit; font-size: 19px; font-weight: bold; line-height: 1.3; color: #0d314c;">MERS&reg; Registration Statistics</h3><p style="margin: 0; font-family: inherit; font-size: 14.5px; line-height: 1.55; color: #44607a;">MERSCORP Holdings provides monthly MERS&reg; System and eRegistry registration data to MISMO&rsquo;s eMortgage Community of Practice. Explore the most recent trends below.</p><p class="mrs-range" style="margin: 4px 0 0; font-family: inherit; font-size: 13px; line-height: 1.5; color: #7f97ad;">Monthly registrations, ' + FULL[M[0][0]] + ' ' + M[0][1] + ' to ' + FULL[L[0]] + ' ' + L[1] + '.</p></div></div>' +
      '<div style="display: flex; flex-wrap: wrap; gap: 12px;">' + CHIP(f(L[2]), 'eNote Registrations, ' + LM, (yoyN >= 0 ? 'Up ' : 'Down ') + yoy + '% from ' + PM) + CHIP(f(L[3]), 'MERS&reg; System Registrations, ' + LM, '') + CHIP(L[4].toFixed(2) + '%', 'Share That Are eNotes, ' + LM, (L[4] >= P[4] ? 'Up' : 'Down') + ' from ' + P[4].toFixed(2) + '% in ' + PM) + '</div>' +
      '<input type="radio" name="mrs" id="mrs-r1" class="mrs-r" checked="checked"><input type="radio" name="mrs" id="mrs-r2" class="mrs-r"><input type="radio" name="mrs" id="mrs-r3" class="mrs-r">' +
      '<div class="mrs-tabs"><label for="mrs-r1">eNote Registrations</label><label for="mrs-r2">MERS&reg; System Registrations</label><label for="mrs-r3">% eNotes</label></div>' +
      '<div class="mrs-panels"><div class="mrs-p mrs-p1">' + plot(2, f, 'eNote registrations') + months + '</div><div class="mrs-p mrs-p2">' + plot(3, f, 'MERS System registrations') + months + '</div><div class="mrs-p mrs-p3">' + plot(4, function (v) { return v.toFixed(2) + '%'; }, 'eNotes') + months + '</div></div>' +
      '<p style="margin: 10px 0 0; font-family: inherit; font-size: 12.5px; line-height: 1.5; color: #7f97ad;">Hover over (or tap) a bar to see its value. The darker bar is the latest month.</p>' +
      '<details style="margin-top: 16px; border-top: 1px solid #e6eef6; padding-top: 12px;"><summary style="font-family: inherit; font-size: 14px; font-weight: 600; color: #1a8fe3;">Show the Monthly Table&nbsp;&rarr;</summary><div style="overflow-x: auto; margin-top: 10px;"><table><thead><tr><th>Month</th><th>eNote Registrations</th><th>MERS&reg; System Registrations</th><th>% eNotes</th></tr></thead><tbody>' + rows + '</tbody></table></div></details>' +
      '<p style="margin: 14px 0 0; font-family: inherit; font-size: 12.5px; line-height: 1.55; color: #5b7690;">Data source: MERS&reg; System, ICE Mortgage Technology and MERSCORP Holdings, Inc.</p>';
  }

  function ok(rows) {
    return Array.isArray(rows) && rows.length === 13 && rows.every(function (r) {
      return Array.isArray(r) && FULL[r[0]] && /^20\d\d$/.test(r[1]) && r[2] > 0 && r[3] > r[2] && r[4] > 0 && r[4] < 100;
    });
  }

  function apply(d) {
    var box = document.getElementById('mers-stats');
    if (box && d && d.mers && ok(d.mers.rows)) {
      try { box.innerHTML = build(d.mers.rows); box.setAttribute('data-feed', d.updated || ''); } catch (e) { /* keep what the page has */ }
    }
    if (d && d.billTracking && /^https:\/\/www\.mismo\.org\//.test(d.billTracking.url || '')) {
      [].forEach.call(document.querySelectorAll('a'), function (a) {
        if (/bill tracking report/i.test(a.textContent)) a.setAttribute('href', d.billTracking.url);
      });
    }
  }

  function go() {
    fetch(FEED, { cache: 'no-store', credentials: 'omit' }).then(function (r) { return r.ok ? r.json() : null; }).then(apply).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
