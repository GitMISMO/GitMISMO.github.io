/* MMS Robot: runs the MMS's automatic steps on a schedule, so they happen even when nobody on staff has the MMS open
   (reminders, retrying emails, bringing in approved Initiative Hub requests, IM and AWG hand-offs, the System Health
   check, and its report for the Failure Watcher, data/health-report.json). It opens the real MMS page in a headless browser, signed in as "MMS Robot", with the save relay replaced
   by GitHub: reads and saves go straight to each system's data repository, with the same conflict checks.
   It never writes to another system's repository: the Initiative Hub, Leadership HQ (formerly Elections HQ; repo elections-hq-data) and Meeting Trackers are read only.
   This repository is public: the log shows counts only, never record contents.
   Secrets: MMS_ROBOT_TOKEN (read and write: mms-data, im-review-data, awg-review-data),
            MMS_DATA_TOKEN (read only: meeting-trackers-data, elections-hq-data, GitMISMO-initiative-hub-requests, so-*-data),
            MMS_MAIL_KEY (lets the MMS email flow accept the robot's emails),
            MMS_HL_SIGNAL_TOKEN (optional, CN-130: contents write on GitMISMO/mismo-connections, for the "hl-queue" signal;
            without it the robot tries MMS_ROBOT_TOKEN). */
import fs from 'fs'; import { createRequire } from 'module';
const { chromium } = createRequire(process.cwd() + '/')('playwright');
const RW = process.env.MMS_ROBOT_TOKEN, RO = process.env.MMS_DATA_TOKEN || RW, KEY = process.env.MMS_MAIL_KEY || '';
const GH = process.env.GH_API || 'https://api.github.com', ORG = 'GitMISMO', RUN_MS = +(process.env.RUN_MS || 120000);
const FLOW_OVERRIDE = process.env.FLOW_OVERRIDE || '';   /* tests only */
if (!RW) { console.log('Not switched on yet: add the MMS_ROBOT_TOKEN secret.'); process.exit(0); }
const RELAY = 'https://rgvdi67cg27o5kcmiytcqbqnrm0hmztx.lambda-url.us-east-1.on.aws';
const REPO = { mms: 'mms-data', 'im-review': 'im-review-data', 'awg-review': 'awg-review-data', 'meeting-trackers': 'meeting-trackers-data', 'elections-hq': 'elections-hq-data', 'hub-requests': 'GitMISMO-initiative-hub-requests' };
const WRITE = new Set(['mms', 'im-review', 'awg-review']);
const stat = { reads: 0, writes: 0, conflicts: 0, denied: 0, mail: 0, mailFailed: 0 };
const PAGE = process.env.PAGE_DIR || 'mms';
const json = (status, body) => ({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
const ghHead = tok => ({ Authorization: `Bearer ${tok}`, Accept: 'application/vnd.github+json', 'User-Agent': 'mms-robot', 'X-GitHub-Api-Version': '2022-11-28' });
async function ghGet(repo, path, tok) {
  const r = await fetch(`${GH}/repos/${ORG}/${repo}/contents/${path}`, { headers: ghHead(tok) });
  if (r.status === 404) return null; if (!r.ok) throw Object.assign(new Error('GitHub ' + r.status), { status: r.status });
  const b = await r.json(); let text = b.content ? Buffer.from(b.content, 'base64').toString('utf8') : '';
  if (!b.content && b.git_url) { const g = await fetch(b.git_url, { headers: ghHead(tok) }).then(x => x.json()); text = Buffer.from(g.content, 'base64').toString('utf8'); }
  return { data: JSON.parse(text), sha: b.sha };
}
async function ghPut(repo, path, content, sha, tok, who) {
  const body = { message: `MMS Robot: ${path}`, content: Buffer.from(JSON.stringify(content, null, 2)).toString('base64'), committer: { name: 'MMS Robot', email: 'workrequests@mismo.org' } }; if (sha) body.sha = sha;
  const r = await fetch(`${GH}/repos/${ORG}/${repo}/contents/${path}`, { method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, ghHead(tok)), body: JSON.stringify(body) });
  if (r.ok) { const b = await r.json(); return { ok: true, sha: b.content && b.content.sha }; }
  return { ok: false, status: (r.status === 409 || r.status === 422) ? 409 : r.status };
}
async function relay(route) {
  const req = route.request(), u = new URL(req.url()), m = req.method(); const seg = u.pathname.split('/').filter(Boolean); const project = seg[0], kind = seg[1], rest = decodeURIComponent(seg.slice(2).join('/'));
  if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
  if (kind === 'ask') return route.fulfill(json(503, { error: 'UNAVAILABLE', message: 'AI review runs only from a person’s MMS' }));
  if (kind === 'file' && /^so-/.test(project)) { try { const f = await ghGet(project + '-data', rest, RO); stat.reads++; return f ? route.fulfill(json(200, f.data)) : route.fulfill(json(404, { error: 'NOT_FOUND' })); } catch (e) { return route.fulfill(json(e.status || 502, { error: 'GITHUB' })); } }
  /* the website's comment-period list: the robot publishes it too, so a period that ends drops off the website with nobody's MMS open */
  if (project === 'mms-feed' && kind === 'commit' && m === 'POST') { try { const b = JSON.parse(req.postData() || '{}'); const out = [];
      for (const f of (b.files || []).filter(f => /^docs\/[a-z0-9._-]+\.json$/i.test(f.path || ''))) {
        const h = await fetch(`${GH}/repos/${ORG}/mismo-standards/contents/${f.path}`, { headers: ghHead(RW) }); if (h.status !== 200 && h.status !== 404) return route.fulfill(json(h.status === 403 ? 403 : 404, { error: 'UNKNOWN_PROJECT' }));
        const sha = h.status === 200 ? (await h.json()).sha : undefined; const text = typeof f.content === 'string' ? f.content : JSON.stringify(f.content, null, 2);
        const r = await fetch(`${GH}/repos/${ORG}/mismo-standards/contents/${f.path}`, { method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, ghHead(RW)), body: JSON.stringify(Object.assign({ message: b.message || 'MMS Robot: ' + f.path, content: Buffer.from(text).toString('base64'), committer: { name: 'MMS Robot', email: 'workrequests@mismo.org' } }, sha ? { sha } : {})) });
        if (!r.ok) return route.fulfill(json(r.status === 404 ? 404 : r.status, { error: r.status === 404 ? 'UNKNOWN_PROJECT' : 'GITHUB' })); out.push(f.path); stat.writes++; }
      return route.fulfill(json(200, { ok: true, files: out })); } catch (e) { return route.fulfill(json(502, { error: 'GITHUB' })); } }
  const repo = REPO[project]; if (!repo || kind !== 'data') return route.fulfill(json(404, { error: 'UNKNOWN_PROJECT' }));
  const path = `data/${rest}.json`, tok = WRITE.has(project) ? RW : RO;
  try {
    if (m === 'GET') { const f = await ghGet(repo, path, tok); stat.reads++; return f ? route.fulfill(json(200, { data: f.data, sha: f.sha })) : route.fulfill(json(404, { error: 'NOT_FOUND' })); }
    if (m === 'PUT') { if (!WRITE.has(project)) { stat.denied++; return route.fulfill(json(403, { error: 'VIEW_ONLY', message: 'The robot only reads ' + project })); }
      const b = JSON.parse(req.postData() || '{}'); const r = await ghPut(repo, path, b.content, b.sha, tok);
      if (r.ok) { stat.writes++; return route.fulfill(json(200, { sha: r.sha })); } if (r.status === 409) { stat.conflicts++; return route.fulfill(json(409, { error: 'CONFLICT', message: 'sha mismatch' })); }
      return route.fulfill(json(r.status, { error: 'GITHUB', status: r.status })); }
    return route.fulfill(json(405, { error: 'METHOD' }));
  } catch (e) { return route.fulfill(json(e.status || 502, { error: 'GITHUB', status: e.status || 502 })); }
}
async function flow(route) {
  const req = route.request(); let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (e) {}
  body.key = KEY; delete body.token;   /* the flow accepts the robot by its key, not a sign-in */
  try { const r = await fetch(FLOW_OVERRIDE || req.url(), { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-mms-key': KEY }, body: JSON.stringify(body) });
    stat.mail++; if (!r.ok) stat.mailFailed++; return route.fulfill({ status: r.status, contentType: 'text/plain', headers: { 'access-control-allow-origin': '*' }, body: await r.text() }); }
  catch (e) { stat.mail++; stat.mailFailed++; return route.fulfill({ status: 502, body: '' }); }
}
const browser = await chromium.launch(); const ctx = await browser.newContext({ timezoneId: 'America/New_York' }); const page = await ctx.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
await page.route('**/*', async route => { const u = new URL(route.request().url());
  if (u.origin === RELAY) return relay(route);
  if (/\.environment\.api\.powerplatform\.com$|\.logic\.azure\.com$/.test(u.host)) return flow(route);
  if (u.host === 'resources.mismo.org') {
    if (u.pathname === '/mms/' || u.pathname === '/mms/index.html') return route.fulfill({ contentType: 'text/html', body: fs.readFileSync(`${PAGE}/index.html`, 'utf8') });
    /* the website's work products checks (public), so System Health and the Failure Watcher report see what a person's tab sees (CN-180) */
    if (u.pathname === '/work-products/checks.json') { try { const r = await fetch('https://resources.mismo.org/work-products/checks.json', { cache: 'no-store' }); return route.fulfill({ status: r.status, contentType: 'application/json', body: await r.text() }); } catch (e) { return route.fulfill({ status: 502, body: '' }); } }
    if (u.pathname === '/mms/mms-door.js') return route.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(`${PAGE}/mms-door.js`, 'utf8') });
    if (u.pathname === '/assets/session.js') return route.fulfill({ contentType: 'application/javascript', body:
      "(function(){var R={mms:'admin','im-review':'admin','awg-review':'admin','meeting-trackers':'view','elections-hq':'view','hub-requests':'view'};" +
      "window.ResourcesSession={token:function(){return 'mms-robot';},current:function(){return {name:'MMS Robot',email:'mms-robot@mismo.org'};},role:function(p){return R[p]||null;},canEdit:function(p){return R[p]==='admin';}," +
      "requireAccess:function(p){return R[p]?Promise.resolve(R[p]):Promise.reject(Object.assign(new Error('no access'),{code:'NO_ACCESS'}));},signIn:function(){return new Promise(function(){});},signOut:function(){},onChange:function(){}};})();" });
    return route.fulfill({ status: 404, body: '' }); }
  if (u.host === 'api.github.com') { try { const r = await fetch(u.href, { headers: { 'User-Agent': 'mms-robot', Accept: 'application/vnd.github+json' } }); return route.fulfill({ status: r.status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: await r.text() }); }
    catch (e) { return route.fulfill(json(502, {})); } }
  if (u.host === 'cdnjs.cloudflare.com') return route.continue();
  return route.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
await page.goto('https://resources.mismo.org/mms/');
let ready = false; for (let i = 0; i < 90 && !ready; i++) { ready = await page.evaluate(() => !!(window.__mms && window.__mms.ready && window.__mms.autoOn)).catch(() => false); if (!ready) await page.waitForTimeout(1000); }
if (!ready) { console.log('The MMS did not finish opening.', errs.slice(0, 3).join(' | ')); await browser.close(); process.exit(1); }
await page.waitForTimeout(RUN_MS);
for (let i = 0; i < 60; i++) { const busy = await page.evaluate(() => !!(window.__hqRelay && window.__hqRelay.pending())).catch(() => false); if (!busy) break; await page.waitForTimeout(1000); }
/* CN-282 (Dec 6, 2026, Jonna): the storage watch. Every data file the MMS and its portals save (mms-data, im-review-data
   and awg-review-data data/*.json) is measured from GitHub's file list (one read per repository) and checked against 70%
   of the relay's 1 MB limit (716,800 bytes). The result goes to the page (System Health's Storage line, red when a file is
   over, so the health report below hands it to the Failure Watcher) and to mms-data data/storage.json for staff tabs,
   rewritten only when what is over or the five biggest change, or once a day. */
const WATCH = 716800;
const store = await (async () => { const files = []; let read = 0;
  for (const repo of ['mms-data', 'im-review-data', 'awg-review-data']) {
    try { const r = await fetch(`${GH}/repos/${ORG}/${repo}/git/trees/HEAD?recursive=1`, { headers: ghHead(RW) }); if (!r.ok) continue; const b = await r.json(); read++;
      for (const t of b.tree || []) if (t.type === 'blob' && /^data\/[^/]+\.json$/.test(t.path) && !/^data\/wpup-/.test(t.path)) files.push({ repo, path: t.path, bytes: t.size }); } catch (e) {} }
  files.sort((a, b) => b.bytes - a.bytes);
  return read ? { checkedAt: new Date().toISOString(), limit: WATCH, repos: read, over: files.filter(f => f.bytes > WATCH), files: files.slice(0, 10) } : null; })();
if (store) {
  for (const f of store.over) console.log(`Storage: ${f.repo} ${f.path} is ${f.bytes.toLocaleString('en-US')} bytes, over the 716,800-byte line (70% of the 1 MB limit); it needs splitting or rolling into months.`);
  if (!store.over.length) console.log(`Storage: every data file is under 716,800 bytes (the biggest, ${store.files[0] ? store.files[0].repo + ' ' + store.files[0].path + ', ' + store.files[0].bytes.toLocaleString('en-US') + ' bytes' : 'none'}).`);
  await page.evaluate(s => { try { window.__mms.storeScan = s; } catch (e) {} }, store).catch(() => {});
  try { const prev = await ghGet('mms-data', 'data/storage.json', RW).catch(() => null), P = prev && prev.data;
    const sig = x => JSON.stringify([((x && x.over) || []).map(f => f.repo + f.path), ((x && x.files) || []).slice(0, 5).map(f => f.repo + f.path)]);
    if (!P || sig(P) !== sig(store) || Date.now() - Date.parse(P.checkedAt || 0) > 864e5) await ghPut('mms-data', 'data/storage.json', store, prev && prev.sha, RW); } catch (e) {}
}
const sum = await page.evaluate(() => { try { if (typeof hCheck === 'function') hCheck(); } catch (e) {}   /* a fresh check, after this run's steps */
  return { tickets: Object.keys(__mms.tickets || {}).length, health: __mms.health && __mms.health.level, red: __mms.health ? __mms.health.rows.filter(r => r.level === 'bad').map(r => r.label) : [], stale: !!__mms.stale,
    rows: __mms.health ? __mms.health.rows.map(r => ({ k: r.k, label: r.label, level: r.level, text: r.text, who: r.who || '' })) : null }; }).catch(() => ({}));
await browser.close();
console.log(`Opened the MMS (${sum.tickets} work requests). Reads ${stat.reads}, saves ${stat.writes}, conflicts retried ${stat.conflicts}, read-only refusals ${stat.denied}. Emails posted ${stat.mail}${stat.mailFailed ? ` (${stat.mailFailed} refused)` : ''}. Health: ${sum.health}${sum.red && sum.red.length ? ' (red: ' + sum.red.join(', ') + ')' : ''}.`);
/* CN-180 (Dec 5, 2026, Jonna): System Health's problems go to the Failure Watcher (GitMISMO/mismo-connections), which decides
   what reaches Jonna; the MMS no longer emails her about them. The report is mms-data data/health-report.json in the
   watcher's format: only what isn't fine (red = Problem, amber = Warning), one key per System Health line so the same
   problem keeps its key and its "since". "Errors on This Page" (this run's own page) is left out: a page error fails this run, and the watcher
   finds failed runs; people's own page errors come from errlog (CN-486). Rewritten when the problems change, or hourly so it never looks stale (the watcher allows 36 hours). */
if (sum.rows && !sum.stale) {
  try {
    const at = new Date().toISOString(), prev = await ghGet('mms-data', 'data/health-report.json', RW).catch(() => null);
    const old = {}; ((prev && prev.data && prev.data.problems) || []).forEach(p => { old[p.key] = p; });
    const problems = sum.rows.filter(r => (r.level === 'bad' || r.level === 'warn') && r.k !== 'errs').map(r => ({ key: 'mms-' + r.k, name: 'MMS System Health: ' + r.label, level: r.level === 'bad' ? 'red' : 'amber',
      note: r.text, details: r.who ? 'Who fixes it (System Health): ' + r.who + '. See Settings › System Health in the MMS: https://resources.mismo.org/mms/#health' : 'See Settings › System Health in the MMS: https://resources.mismo.org/mms/#health',
      since: (old['mms-' + r.k] && old['mms-' + r.k].since) || at }));
    /* CN-486 (mms-errs, Dec 12, 2026): errors on people's screens. Each signed-in tab already logs its page errors to mms-data
       data/errlog.json (one doc per person per day); the last 24 hours become one amber line, so the Failure Watcher sees them. */
    try { const el = await ghGet('mms-data', 'data/errlog.json', RW).catch(() => null), cut = Date.now() - 864e5, by = {};
      for (const d of Object.values((el && el.data && el.data.docs) || {})) for (const i of (d.items || [])) if (Date.parse(i.at) >= cut && !/Failed to fetch|NetworkError/.test(i.msg || '')) { const k = String(i.msg).slice(0, 160); (by[k] = by[k] || { n: 0, who: new Set(), view: i.view || '' }).n += i.n || 1; by[k].who.add(d.who || d.email || '?'); }
      const keys = Object.keys(by);
      if (keys.length) problems.push({ key: 'mms-page-errors', name: 'MMS page errors on people\u2019s screens', level: 'amber', note: keys.length + ' kind' + (keys.length === 1 ? '' : 's') + ' of page error in the last 24 hours, e.g. ' + keys[0].slice(0, 120),
        details: keys.slice(0, 5).map(k => `${k} (${by[k].n}x, ${[...by[k].who].join(', ')}, ${by[k].view})`).join(' | ') + '. See Settings \u203a System Health in the MMS: https://resources.mismo.org/mms/#health', since: (old['mms-page-errors'] && old['mms-page-errors'].since) || at }); } catch (e) {}
    const sig = x => JSON.stringify((x || []).map(p => [p.key, p.level, p.note]));
    const prevAt = prev && prev.data && Date.parse(prev.data.checkedAt);
    if (prev && sig(prev.data.problems) === sig(problems) && prevAt && Date.now() - prevAt < 3600000) console.log(`Health report: unchanged (${problems.length} problem${problems.length === 1 ? '' : 's'}), written ${prev.data.checkedAt}.`);
    else { const w = await ghPut('mms-data', 'data/health-report.json', { system: 'MMS', checkedAt: at, problems }, prev && prev.sha, RW);
      console.log(w.ok ? `Health report written for the Failure Watcher: ${problems.length} problem${problems.length === 1 ? '' : 's'}.` : `Health report not written (GitHub ${w.status}); the next run tries again.`); }
  } catch (e) { console.log('Health report not written (' + (e.status || e.message) + '); the next run tries again.'); }
}
try { const { publishWorkProducts } = await import('./publish-work-products.mjs'); const w = await publishWorkProducts({ RW, SIG: process.env.MMS_HL_SIGNAL_TOKEN || '', GH, ORG }); if (w.ready) console.log(`Work products: ${w.ready} to publish, ${w.files} file${w.files === 1 ? '' : 's'} saved${w.failed ? `, ${w.failed} could not be published` : ''}.`);
  if (w.signals || w.signalsFailed) console.log(`Higher Logic queue signal: ${w.signals} sent${w.signalsFailed ? `, ${w.signalsFailed} not sent (${w.signalWhy}; the queue jobs' schedule still picks the request up)` : ''}.`); }
catch (e) { console.log('Work products: not published (' + (e.status || e.message) + ')'); }
const real = errs.filter(m => !/Failed to fetch|NetworkError/.test(m));
if (real.length) { console.log('Page errors: ' + real.length + (process.env.SHOW_ERRORS ? ' ' + real.slice(0, 3).join(' | ') : '')); process.exit(1); }
