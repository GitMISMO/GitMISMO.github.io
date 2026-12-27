// Connected Systems browser checks: the browser's Back button (CN-033, Jonna, Nov 25, 2026), the sections (CN-194, Dec 5,
// 2026): Today, the three map views, Systems, old addresses and a 390px phone, and CN-200 (Dec 5, 2026): the hero on the
// Map, Safety's Readiness Scorecard and What Needs Doing, and History's timeline, each opening in the right rail; CN-208
// (the Safety Worker on Who Keeps the Systems Updated and its started items on Safety), CN-209 (the system page packs
// with no gaps) and CN-212 (Today is At a Glance, #at-a-glance, #today still works).
// Opens the page in a headless browser with a pretend sign-in and a pretend relay that hands over a small made-up map
// (sample-map.json; never the real one). The shared Back helper (/assets/back.js) and Team HQ's drawing code
// (/team-hq/src/systems.js) are loaded from their live copies on resources.mismo.org, as the real page loads them.
// MISMO_BACK can point at a local copy of back.js instead. Nothing here reaches MISMO's data.
// Run: npm install --no-save playwright && npx playwright install chromium && node connected-systems/tests/back.cjs
// (CHROME_PATH can name a browser already on the machine instead of installing one.)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

/* Date-proof (CN-271, Dec 6, 2026): CS_NOW (any date, e.g. 2026-12-31T22:00:00-07:00) runs every check as if it were
   that moment, here and inside the page, so a test can't depend on today's date. The clock still moves; only the day
   changes. The checks workflow runs the suite on today and on the last day of a month and Dec 31. */
const SHIFT = process.env.CS_NOW ? Date.parse(process.env.CS_NOW) - Date.now() : 0;
if (process.env.CS_NOW && !isFinite(SHIFT)) throw new Error('CS_NOW is not a date: ' + process.env.CS_NOW);
function shiftClock(shift) {
  const R = Date;
  class D extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + shift); } static now() { return R.now() + shift; } }
  globalThis.Date = D;
}
if (SHIFT) { shiftClock(SHIFT); console.log('Running as if it were ' + new Date().toString()); }

const ROOT = path.resolve(__dirname, '..');
const MAP = JSON.parse(fs.readFileSync(path.join(__dirname, 'sample-map.json'), 'utf8'));
const SESSION = `window.ResourcesSession={current:()=>({email:window.__TESTEMAIL||'tester@example.org',name:'Test Person'}),
  token:()=>'t',role:()=>'',requireAccess:()=>Promise.resolve(),signIn:()=>Promise.resolve(),onChange:()=>{},ready:Promise.resolve()};`;

const live = {};
async function fromLive(name, local) {
  if (live[name] != null) return live[name];
  if (local) return (live[name] = fs.readFileSync(local, 'utf8'));
  const r = await fetch('https://resources.mismo.org' + name, { cache: 'no-store' });
  if (!r.ok) throw new Error(name + ' could not be read from resources.mismo.org (HTTP ' + r.status + ')');
  return (live[name] = await r.text());
}

let bad = 0;
const ok = m => console.log('ok   ' + m);
const no = m => { bad++; console.log('::error::' + m); };
const expect = (c, m) => { if (!c) throw new Error(m); };
async function check(name, fn) { try { await fn(); ok(name); } catch (e) { no(name + ': ' + e.message); } }

async function open(browser, hash, opts) {
  opts = opts || {};
  const relay = { calls: 0, t0: Date.now() };
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  if (SHIFT) await page.addInitScript(shiftClock, SHIFT);
  if (opts.email) await page.addInitScript(e => { window.__TESTEMAIL = e; }, opts.email);
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.route('**/*', async r => {
    const u = r.request().url();
    if (u.startsWith('http://cs.test/connected-systems/')) return r.fulfill({ contentType: 'text/html', body: fs.readFileSync(path.join(ROOT, 'index.html')) });
    if (u.includes('/assets/session.js')) return r.fulfill({ contentType: 'application/javascript', body: SESSION });
    if (u.includes('/assets/back.js')) return r.fulfill({ contentType: 'application/javascript', body: await fromLive('/assets/back.js', process.env.MISMO_BACK) });
    if (u.includes('/team-hq/src/systems.js')) return r.fulfill({ contentType: 'application/javascript', body: await fromLive('/team-hq/src/systems.js') });
    if (u.includes('lambda-url')) {
      /* CN-299: the one save allowed is the page errors to data/health-report.json; anything else is recorded as a bad save */
      if (r.request().method() !== 'GET') {
        let b = null; try { b = JSON.parse(r.request().postData() || ''); } catch (e) {}
        const one = r.request().method() === 'POST' && /\/connected-systems\/commit$/.test(u) && b && Array.isArray(b.files) && b.files.length === 1 && b.files[0].path === 'data/health-report.json';
        if (one) { (relay.saves = relay.saves || []).push(JSON.parse(b.files[0].content)); return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, commit: 'pretend' }) }); }
        /* Mark as Sent (Dec 14, 2026): the one other save allowed */
        if (r.request().method() === 'POST' && /\/connected-systems\/commit$/.test(u) && b && Array.isArray(b.files) && b.files.length === 1 && b.files[0].path === 'data/relay-sent.json') { (relay.sent = relay.sent || []).push(JSON.parse(b.files[0].content)); return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, commit: 'pretend' }) }); }
        relay.badSaves = (relay.badSaves || 0) + 1; return r.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ error: 'NOT_WRITABLE' }) });
      }
      if (/data\/relay-sent\.json/.test(u)) { relay.sentReads = (relay.sentReads || 0) + 1; return opts.sent ? r.fulfill({ contentType: 'application/json', body: JSON.stringify({ content: Buffer.from(JSON.stringify(opts.sent)).toString('base64') }) }) : r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }); }
      if (/data\/health-report\.json/.test(u)) { relay.hrReads = (relay.hrReads || 0) + 1; return opts.hr ? r.fulfill({ contentType: 'application/json', body: JSON.stringify({ content: Buffer.from(JSON.stringify(opts.hr)).toString('base64') }) }) : r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }); }
      relay.calls++;
      /* opts.limit: answer the first N reads with GitHub's hourly limit (CN-117), resetting opts.resetMs from now */
      if (relay.calls <= (opts.limit || 0)) return r.fulfill({ status: 429, contentType: 'application/json',
        body: JSON.stringify({ error: 'RATE_LIMITED', message: 'API rate limit exceeded', resetAt: new Date(relay.t0 + (opts.resetMs || 4000)).toISOString() }) });
      if (u.includes('relay-requests') && /\.docx/.test(u)) return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ content: fs.readFileSync(process.env.CS_DOCX || path.join(__dirname, 'fixtures', 'made-up-request.docx')).toString('base64') }) });
      /* CN-326: the part files (csnotices, csfailures, cstodos, csstorage since Dec 7, 2026, and csusage since Dec 8, 2026, csteam since Dec 11, 2026); not there (404) unless a test gives them in opts.parts */
      const pm = u.match(/data\/(csnotices|csfailures|cstodos|csstorage|csusage|csteam)\.json/);
      if (pm) { relay.parts = (relay.parts || 0) + 1; const pj = (opts.parts || {})[pm[1]]; return pj ? r.fulfill({ contentType: 'application/json', body: JSON.stringify({ content: Buffer.from(JSON.stringify(pj)).toString('base64') }) }) : r.fulfill({ status: 404, contentType: 'application/json', body: '{"error":"NOT_FOUND"}' }); }
      if (u.includes('relay-requests')) { relay.rr = (relay.rr || 0) + 1; return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ content: Buffer.from(JSON.stringify({ requests: opts.rr || [] })).toString('base64') }) }); }
      relay.map = (relay.map || 0) + 1;
      return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ content: Buffer.from(JSON.stringify(opts.map || MAP)).toString('base64') }) });
    }
    if (u.startsWith('http://cs.test')) return r.fulfill({ status: 404, body: '' });
    return r.abort();
  });
  await page.goto('http://cs.test/connected-systems/' + (hash || ''));
  if (opts.noWait) return { page, errs, relay };
  await page.waitForSelector('html[data-cs-ready]', { timeout: 20000 });
  await page.waitForTimeout(900); // back.js settles on the opening page
  return { page, errs, relay };
}
/* CN-194, CN-200: a page is a key (map, map/focus, map/flows, today, systems/<id>, work, safety, history) */
const current = page => page.evaluate(() => window.__cs.page());
/* CN-419: a made-up csusage.json (Denver days around today; one day over the alert line; a Console reading 9 days old) */
const ugSample = () => { const d = n => new Date(Date.now() - n * 864e5).toLocaleDateString('en-CA', { timeZone: 'America/Denver' });
  const byDay = [6, 5, 4, 3, 2, 1, 0].map((n, i) => ({ day: d(n), usd: [1.2, 0.8, 7.5, 2, 1.1, 0.4, 0.9][i] }));
  return { docs: { current: { usageAt: new Date().toISOString(), usage: { alertUsd: 5, automatic: { todayUsd: 0.9, last7Usd: 13.9, monthUsd: 41.25, month: d(0).slice(0, 7), runsMonth: 120, byDay,
    bySystem: [{ name: 'Alpha Desk', usd: 30 }, { name: 'Beta HQ', usd: 11.25 }], byKind: [{ name: 'Change Notices', usd: 35 }, { name: 'Failure Watcher', usd: 6.25 }] },
    overDays: [{ day: d(4), usd: 7.5 }],
    console: { checkedAt: new Date(Date.now() - 9 * 864e5).toISOString(), checkedBy: 'Team Claude', period: { from: d(30), to: d(9) }, totalUsd: 210.5, creditsLeftUsd: 89.5,
      keys: [{ name: 'Pretend Automation Key', workspace: 'Default', usd: 150, lastUsed: d(9) }, { name: 'Pretend Desk Key', workspace: 'Default', usd: 60.5, lastUsed: d(10) }],
      byModel: [{ model: 'claude-pretend-1', usd: 200 }, { model: 'claude-pretend-2', usd: 10.5 }], note: 'Made up for the test.', daysOld: 9 }, note: '' } }, savedBy: 'Usage Watch', savedAt: new Date().toISOString() } };
};
const panelOpen = page => page.evaluate(() => { const p = document.querySelector('#csw .cs-panel'); return !!p && !p.classList.contains('is-intro') && !p.parentNode.classList.contains('solo'); });
const helpOpen = page => page.evaluate(() => !document.getElementById('hdrawer').hidden);
const go = async (page, k) => { await page.click('#nav button[data-hq="' + k + '"]'); await page.waitForTimeout(400); };
const railOpen = page => page.evaluate(() => !document.getElementById('xrail').hidden);
const railTitle = page => page.evaluate(() => document.getElementById('xr-h').textContent);
const view = async (page, v) => { await page.click('#mapbar button[data-mv="' + v + '"]'); await page.waitForTimeout(500); };
const back = async page => { await page.evaluate(() => history.back()); await page.waitForTimeout(700); };
const forward = async page => { await page.evaluate(() => history.forward()); await page.waitForTimeout(700); };
const pickSystem = async (page, name) => { await page.click('#csw .cs-n[aria-label^="' + name + ',"]'); await page.waitForTimeout(400); };
const teamPick = page => page.evaluate(() => { const p = document.querySelector('#csw .cs-panel'); if (!p || p.classList.contains('is-intro') || p.parentNode.classList.contains('solo')) return ''; const h = p.querySelector('.cs-ph h3'); return h ? h.textContent.trim() : ''; });
/* a made-up map with something waiting on Jonna in every kind Today lists */
function busyMap() {
  const map = JSON.parse(JSON.stringify(MAP)), c = map.docs.current;
  /* posted today, so the History order holds whatever day the tests run (Dec 6, 2026) */
  c.notices = [{ n: 'CN-901', posted: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), from: 'Alpha Desk', what: 'Approved by Jonna Dec 5, 2026: a pretend change.', for: 'Beta Hub', todo: 'Do the pretend part.', status: 'Needs Jonna: press the pretend button' },
    { n: 'CN-902', posted: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), from: 'Alpha Desk', what: 'Another pretend change.', for: 'Alpha Desk', todo: 'Nothing real.', status: 'Waiting' }];
  c.todos = [{ sys: 'alpha', items: [{ id: 'a1', t: 'Pretend task for you', d: 'Made up.', who: 'You', kind: 'Testing' }, { id: 'a2', t: 'Renew its pretend key before Jan 5, 2099', who: 'You', kind: 'Security' }, { id: 'a3', t: 'A task for its Claude', who: 'claude', kind: 'Safety net' }] }];
  c.failures = [{ at: new Date(Date.now() - 36e5).toISOString(), failed: new Date(Date.now() - 4e6).toISOString(), system: 'Beta Hub', repo: 'GitMISMO/x', workflow: 'Beta Hub Checks', url: '', times: 1, wf: 'GitMISMO/x|Beta Hub Checks|main', outcome: 'Needs Jonna', cause: 'Pretend.', done: 'Nothing.', forJonna: "What's wrong: pretend.", link: 'https://example.org/issue/1' },
    { at: new Date(Date.now() - 2 * 36e5).toISOString(), failed: new Date(Date.now() - 2 * 36e5).toISOString(), system: 'Alpha Desk', repo: 'GitMISMO/y', workflow: 'Alpha Desk Checks', url: '', times: 1, wf: 'GitMISMO/y|Alpha Desk Checks|main', outcome: 'Looked into', cause: 'Pretend.', done: 'Rerun.', forJonna: '', link: '' }];
  map.docs.requests = { items: [{ id: 'r1', t: 'A pretend relay request', d: 'Why: made up.', sys: 'relay', area: 'relay', on: '2026-11-08' }, { id: 'r2', t: 'A done one', sys: 'relay', done: true }] };
  return map;
}

/* CN-200: a made-up map for the scorecard and timeline: Alpha Desk has a missing safety list, a scan under way, a done
   guide and a key due within 60 days; Beta Hub has nothing open on its safety items but 12 tasks for its Claude */
function scoreMap() {
  const map = busyMap(), c = map.docs.current, soon = new Date(Date.now() + 20 * 864e5), fmt = d => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  c.todos = [{ sys: 'alpha', items: [{ id: 'a1', t: 'Pretend task for you', d: 'Made up.', who: 'You', kind: 'Testing' },
    { id: 'a2', t: 'Renew its pretend key before ' + fmt(soon), who: 'You', kind: 'Security' },
    { id: 'a3', t: 'Add a page safety list (Content-Security-Policy)', who: 'claude', kind: 'Safety net' },
    { id: 'a4', t: 'Add an automatic accessibility scan to its browser tests', d: 'Started; in progress.', who: 'claude', kind: 'Safety net' },
    { id: 'a5', t: 'Write a full how-it-works guide', who: 'claude', kind: 'Safety net', done: true },
    { id: 'a6', t: 'Renew its other pretend key before Jan 5, 2099', who: 'You', kind: 'Security' }] },
    { sys: 'beta', items: Array.from({ length: 12 }, (_, i) => ({ id: 'b' + i, t: 'Pretend chore ' + (i + 1), who: 'claude', kind: 'Speed' })) }];
  c.progress = [{ id: 'p1', sys: 'alpha', on: new Date(Date.now() - 35 * 864e5).toISOString().slice(0, 10), t: 'Alpha Desk did a pretend thing', src: 'Made up' }];
  return map;
}

(async () => {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  try {
    await check('Back returns to the last section, view and tab; Forward goes again; Help is its own page (CN-033, CN-194)', async () => {
      const { page, errs } = await open(browser);
      expect(await current(page) === 'map', 'it did not open on the Map but on ' + await current(page)); /* CN-196 */
      expect(await page.evaluate(() => document.querySelector('#nav button[data-hq]').dataset.hq) === 'map', 'Map is not first in the menu (CN-196)');
      expect(await page.evaluate(() => (document.querySelector('#mapbar button[aria-pressed="true"]') || {}).textContent) === 'Full Map', 'the Map did not open on the Full Map (CN-196)');
      await go(page, 'today'); await go(page, 'map'); await view(page, 'map/focus'); await go(page, 'safety'); await go(page, 'history');
      /* Help is its own page (Jonna, Dec 5, 2026) */
      await go(page, 'help'); expect(await helpOpen(page) && await current(page) === 'help', 'Help did not open as its own page: ' + await current(page));
      expect(await page.evaluate(() => document.querySelectorAll('#hdrawer .hp-secs > li .hp-go').length) === 9, 'Help does not have a card with an Open button for each of the nine sections');
      expect(await page.evaluate(() => getComputedStyle(document.getElementById('hdrawer')).position) === 'static', 'Help is still a panel over the page');
      await back(page); expect(!(await helpOpen(page)), 'Back did not leave Help'); expect(await current(page) === 'history', 'Back from Help went to ' + await current(page));
      await back(page); expect(await current(page) === 'safety', 'Back from History went to ' + await current(page));
      await back(page); expect(await current(page) === 'map/focus', 'Back went to ' + await current(page));
      await back(page); expect(await current(page) === 'map', 'Back went to ' + await current(page));
      await forward(page); expect(await current(page) === 'map/focus', 'Forward went to ' + await current(page));
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    await check('Back closes an open system panel on the Full Map first and stays on the page', async () => {
      const { page, errs } = await open(browser);
      await go(page, 'safety'); await go(page, 'map');
      await pickSystem(page, 'Alpha Desk'); expect(await panelOpen(page), 'selecting a system did not open its panel');
      await back(page);
      expect(!(await panelOpen(page)), 'Back did not close the panel');
      expect(await current(page) === 'map', 'Back left the map while closing the panel (went to ' + await current(page) + ')');
      await back(page); expect(await current(page) === 'safety', 'the next Back went to ' + await current(page));
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    await check('A panel closed with its × leaves no extra step: Back goes straight to the page before', async () => {
      const { page, errs } = await open(browser);
      await go(page, 'safety'); await go(page, 'map');
      await pickSystem(page, 'Alpha Desk'); expect(await panelOpen(page), 'selecting a system did not open its panel');
      await page.click('#csw .cs-panel .cs-ph > button.x'); await page.waitForTimeout(500);
      expect(!(await panelOpen(page)), 'the × did not close the panel');
      await back(page); expect(await current(page) === 'safety', 'Back after the × went to ' + await current(page));
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    await check('The hero tops the Map, above Full Map, Focus Map and Where Work Flows, and Back closes the list under a number (CN-200)', async () => {
      const { page, errs } = await open(browser);
      const order = await page.evaluate(() => { const h = document.querySelector('#csw .cs > .cs-hero'); return !!h && h.offsetHeight > 0 && h.nextElementSibling && h.nextElementSibling.id; });
      expect(order === 'mapbar', 'the view switch is not right under the hero (' + order + ')');
      await page.click('#csw .cs-stat[data-k="apps"]'); await page.waitForTimeout(400);
      const shown = () => page.evaluate(() => !document.querySelector('#csw .cs-drill').hidden);
      expect(await shown(), 'the headline number did not open its list');
      await back(page); expect(!(await shown()), 'Back did not close the list');
      expect(await current(page) === 'map', 'Back left the Map while closing the list');
      for (const v of ['map/focus', 'map/flows']) { await view(page, v);
        const st = await page.evaluate(() => ({ hero: document.querySelector('#csw .cs-hero').offsetHeight, bar: document.getElementById('mapbar').offsetHeight, grid: document.querySelector('#csw .cs-mapwrap').offsetHeight, focus: document.getElementById('v-focus').offsetHeight }));
        expect(st.hero > 0 && st.bar > 0 && st.grid === 0 && st.focus > 0, v + ': hero, switch and view not as expected ' + JSON.stringify(st)); }
      for (const k of ['work', 'safety', 'history']) { await page.evaluate(k => window.__cs.show(k), k); await page.waitForTimeout(200);
        expect(await page.evaluate(() => document.querySelector('#csw .cs-hero').offsetHeight) === 0, 'the hero shows on ' + k); }
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    await check('Old addresses open the section and tab they moved to (CN-194)', async () => {
      const want = [['', 'map'], ['#today', 'today'], ['#overview', 'map'], ['#Security', 'safety'], ['#Coverage', 'safety'], ['#To%20Rock%20Solid', 'safety'], ['#Follow%20the%20Work', 'work'], ['#On%20Its%20Own', 'safety'],
        ['#What%20Changed', 'history', 'chg'], ['#Change%20Notices', 'history', 'cn'], ['#safety/Failures', 'history', 'fail'], ['#Relay%20Requests', 'history', 'rr'], ['#Safety%20and%20History', 'safety'], ['#history', 'history', 'all'], ['#map/flows', 'map/flows'], ['#systems/beta', 'systems/beta']];
      for (const [h, k, kind] of want) { const { page, errs } = await open(browser, h);
        expect(await current(page) === k, h + ' opened ' + await current(page));
        if (kind) { const on = await page.evaluate(() => { const b = document.querySelector('#v-hist .tl-bar button[aria-pressed="true"]'); return b && b.dataset.k; }); expect(on === kind, h + ' shows ' + on + ' instead of ' + kind); }
        expect(!errs.length, 'page errors: ' + errs.join(' | ')); await page.close(); }
      for (const [h, t] of [['#help', 'help'], ['#who', 'who']]) { const { page } = await open(browser, h);
        expect(await helpOpen(page) && /^help/.test(await current(page)), h + ' did not open the Help page');
        expect(await page.evaluate(t => !document.getElementById('v-' + t).hidden, t), h + ' opened the wrong Help tab'); await page.close(); }
    });
    await check('Today lists what needs Jonna, each job once, and opens where she acts; one light per system', async () => {
      const { page, errs } = await open(browser, '#today', { map: busyMap() });
      const rows = await page.evaluate(() => [...document.querySelectorAll('#v-today .ny-row')].map(r => r.dataset.kind));
      expect(JSON.stringify(rows) === JSON.stringify(['cn', 'fail', 'todo']), 'Needs You lists ' + JSON.stringify(rows));
      const link = await page.evaluate(() => { const a = document.querySelector('#v-today .ny-row.fail a'); return a && a.href + '|' + a.target; });
      expect(link === 'https://example.org/issue/1|_blank', 'the failed job does not open its Needs You issue: ' + link);
      const lights = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#v-today .hs-l')].map(b => [b.dataset.id, b.className.split(' ')[1]])));
      expect(lights.beta === 'red' && lights.alpha === 'amber' && lights.relay === 'green', 'the lights say ' + JSON.stringify(lights));
      await page.click('#v-today .ny-row.cn .cs2-btn'); await page.waitForTimeout(500);
      expect(await current(page) === 'history', 'the notice opened ' + await current(page));
      expect(await railOpen(page) && /CN-901/.test(await railTitle(page)), 'the notice did not open in the right rail: ' + await railTitle(page));
      await back(page); expect(!(await railOpen(page)) && await current(page) === 'history', 'Back did not close the right rail first');
      await go(page, 'today'); await page.click('#v-today .ny-row.todo .cs2-btn'); await page.waitForTimeout(400);
      expect(await current(page) === 'safety' && await railTitle(page) === 'Pretend task for you', 'the To Rock Solid item opened ' + await current(page) + ' / ' + await railTitle(page));
      await back(page); await go(page, 'today'); await page.click('#v-today .hs-l[data-id="beta"]'); await page.waitForTimeout(300);
      expect(await current(page) === 'systems/beta', 'the light opened ' + await current(page));
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    await check('A reminder for Jonna is an amber Reminder, not a failed job, in plain words (CN-369)', async () => {
      const map = JSON.parse(JSON.stringify(MAP)), ago = h => new Date(Date.now() - h * 36e5).toISOString();
      map.docs.current.failures = [{ at: ago(1), failed: ago(2), system: 'Beta Hub', repo: 'Health Check', workflow: 'Invoice Pretend for November', url: '', times: 1,
        wf: 'Health|Beta Hub|pretend-11', outcome: 'Needs Jonna', cause: 'Jonna needs to invoice Pretend for November.', done: 'Sent to Jonna as a Needs You reminder.',
        forJonna: '1. Open **Beta Hub**.', link: 'https://example.org/issue/9', kind: 'reminder' }];
      const { page, errs } = await open(browser, '#today', { map }); await page.waitForTimeout(800);
      const r = await page.evaluate(() => { const row = document.querySelector('#v-today .ny-row'); const b = document.querySelector('#v-today .hs-l[data-id="beta"]');
        return row && { kind: row.dataset.kind, text: row.textContent, light: b ? b.className.split(' ')[1] : '' }; });
      expect(r && r.kind === 'rem' && /Reminder/.test(r.text) && !/Failed/.test(r.text) && !/\*\*/.test(r.text) && /Since /.test(r.text), 'reminder row: ' + JSON.stringify(r));
      expect(r.light === 'amber', 'a reminder lights its system amber, not red: ' + r.light);
      expect(!errs.length, 'page errors: ' + errs.join(' | ')); await page.close();
    });
    await check('System Health: a failure is amber only while it is not fixed (CN-202)', async () => {
      const ago = h => new Date(Date.now() - h * 36e5).toISOString();
      const F = (h, system, workflow, outcome, at) => ({ at: at || ago(h), failed: ago(h), system, repo: 'GitMISMO/x', workflow, url: '', times: 1, wf: 'GitMISMO/x|' + workflow + '|main', outcome, cause: 'c', done: 'd', forJonna: '', link: '' });
      const lightsOf = async failures => { const map = JSON.parse(JSON.stringify(MAP)); map.docs.current.failures = failures;
        map.docs.current.automations = [{ cadence: 'Every few minutes', items: [{ name: 'Pretend job', detail: 'runs on its own', sys: 'beta', lastRun: ago(1) }] }];
        const { page, errs } = await open(browser, '#today', { map }); await page.waitForTimeout(800);
        const L = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#v-today .hs-l')].map(b => [b.dataset.id, b.className.split(' ')[1]])));
        expect(!errs.length, 'page errors: ' + errs.join(' | ')); await page.close(); return L; };
      let L = await lightsOf([F(2, 'Alpha Desk', 'Alpha One', 'Resolved'), F(3, 'Alpha Desk', 'Alpha Two', 'Fixed Itself'), F(4, 'Alpha Desk', 'Alpha Three', 'Passed On'), F(5, 'Alpha Desk', 'Alpha Four', 'Not an Issue'),
        F(3, 'Beta Hub', 'Pretend job', 'Looked into'), F(2, 'Pretend Relay', 'Relay Checks', 'Looked into')]);
      expect(L.alpha === 'green' && L.beta === 'green' && L.relay === 'amber', 'fixed failures, or a job that has run fine since, still light: ' + JSON.stringify(L));
      L = await lightsOf([F(1, 'Pretend Relay', 'Relay Checks', 'Resolved'), F(2, 'Pretend Relay', 'Relay Checks', 'Looked into'), F(2, 'Beta Hub', 'Other Job', 'Looked into')]);
      expect(L.relay === 'green' && L.beta === 'amber', 'a job that has run fine since (a newer Resolved row) still lights, or an unfixed one does not: ' + JSON.stringify(L));
    });
    await check('Storage watch (CN-271): a file over 70% of the relay\'s 1 MB turns Connected Systems amber, naming the file and its size', async () => {
      const lights = async pad => { const map = JSON.parse(JSON.stringify(MAP)); map.docs.current.systems.push({ id: 'csys', name: 'Connected Systems', area: 'ops', zone: 'apps', status: 'Live', what: 'Made up.' });
        if (pad) map.pad = 'x'.repeat(pad);
        const { page, errs } = await open(browser, '#today', { map }); await page.waitForTimeout(600);
        const r = await page.evaluate(() => { const b = document.querySelector('#v-today .hs-l[data-id="csys"]'); return b ? [b.className.split(' ')[1], b.title] : null; });
        expect(!errs.length, 'page errors: ' + errs.join(' | ')); await page.close(); return r; };
      let r = await lights(0); expect(r && r[0] === 'green', 'a small file lights Connected Systems: ' + (r && r[0]));
      r = await lights(730000); expect(r && r[0] === 'amber' && /systemsmap\.json is 7\d\d KB \(7\d\d,\d{3} bytes\), over 70%/.test(r[1]), 'a file over 716,800 bytes is not amber with its name and size: ' + (r && r[0]));
    });
    await check('Focus Map: no lines until a system is picked, then all of its own, Engine Room ones included (CN-201); the pick carries to the Full Map and back', async () => {
      const { page, errs } = await open(browser, '#map/focus');
      const lines = () => page.evaluate(() => [...document.querySelectorAll('#v-focus .fm-wires path.fm-line')].map(p => p.getAttribute('class')));
      expect((await lines()).length === 0, 'lines are drawn before anything is picked');
      await page.click('#v-focus .fm-tile[data-id="beta"]'); await page.waitForTimeout(300);
      let L = await lines(); expect(L.length === 2 && L.some(x => /\bin\b/.test(x)) && L.some(x => /\bout\b/.test(x)), 'Beta Hub should show its receive line and its Engine Room send line, saw ' + JSON.stringify(L));
      const rail = await page.evaluate(() => document.querySelector('#v-focus .fm-rail h2').textContent); expect(rail === 'Beta Hub', 'the right rail shows ' + rail);
      const rt = await page.evaluate(() => document.querySelector('#v-focus .fm-rail').textContent);
      expect(!/hidden|Show Engine Room Lines/.test(rt), 'the right rail still says some hand-offs are hidden: ' + rt.slice(0, 200));
      expect(!(await page.$('#v-focus .fm-chk, #v-focus input[type="checkbox"]')), 'the Show Engine Room Lines box is still there');
      await view(page, 'map'); expect(await teamPick(page) === 'Beta Hub', 'the Full Map did not keep Beta Hub picked (' + await teamPick(page) + ')');
      await pickSystem(page, 'Alpha Desk'); await view(page, 'map/focus');
      const self = await page.evaluate(() => { const t = document.querySelector('#v-focus .fm-tile.self'); return t && t.dataset.id; });
      expect(self === 'alpha', 'the Focus Map did not keep Alpha Desk picked (' + self + ')');
      await page.fill('#v-focus .fm-q input', 'beta'); await page.waitForTimeout(150);
      expect(await page.evaluate(() => document.querySelector('#v-focus .fm-tile[data-id="beta"]').classList.contains('hit')), 'search did not find Beta Hub');
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    await check('The menu\'s Map, and reloading a map view, open the Full Map with nothing picked (Jonna, Dec 5, 2026)', async () => {
      const { page, errs } = await open(browser, '#map/focus');
      await page.click('#v-focus .fm-tile[data-id="beta"]'); await page.waitForTimeout(300);
      await go(page, 'safety'); await go(page, 'map');
      expect(await current(page) === 'map', 'the menu\'s Map opened ' + await current(page));
      expect(await teamPick(page) === '', 'the Full Map still has ' + await teamPick(page) + ' picked');
      await view(page, 'map/focus'); await page.reload(); await page.waitForSelector('html[data-cs-ready="1"]'); await page.waitForTimeout(400);
      expect(await current(page) === 'map', 'reloading the Focus Map opened ' + await current(page));
      expect(await teamPick(page) === '', 'after a reload the Full Map has ' + await teamPick(page) + ' picked');
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    await check('Full Map: a picked system opens in a right rail and the map takes the full width (Jonna, Dec 5, 2026)', async () => {
      const { page, errs } = await open(browser, '');
      const w0 = await page.evaluate(() => document.querySelector('#csw .cs-mapwrap').getBoundingClientRect().width);
      await pickSystem(page, 'Alpha Desk');
      const r = await page.evaluate(() => { const p = document.querySelector('#csw .cs-panel'); const b = p.getBoundingClientRect(); return { pos: getComputedStyle(p).position, right: Math.round(b.right), top: Math.round(b.top), w: Math.round(b.width), vw: innerWidth }; });
      expect(r.pos === 'fixed' && Math.abs(r.right - r.vw) <= 1 && r.top === 0 && r.w > 300, 'the panel is not a right rail: ' + JSON.stringify(r));
      expect(w0 > 1000, 'the map is not full width: ' + w0);
      expect(await teamPick(page) === 'Alpha Desk', 'the rail shows ' + await teamPick(page));
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    await check('The headline is not foggy after coming back to the Map: its background is redrawn at full size (Jonna, Dec 5, 2026)', async () => {
      const { page, errs } = await open(browser, '');
      await go(page, 'safety'); await page.evaluate(() => window.__hqSystems.redraw()); await go(page, 'map'); await page.waitForTimeout(300);
      const c = await page.evaluate(() => { const cv = document.querySelector('#csw .cs-hero canvas'); return { w: cv.width, cw: cv.clientWidth }; });
      expect(c.w > 100 && c.cw > 100, 'the headline background is ' + c.w + ' pixels wide for ' + c.cw + ' on screen');
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    await check('A right rail expands to the full width beside the menu and shrinks back; the choice is remembered (Jonna, Dec 5, 2026)', async () => {
      const { page, errs } = await open(browser, '');
      await pickSystem(page, 'Alpha Desk');
      const box = () => page.evaluate(() => { const p = document.querySelector('#csw .cs-panel'), r = document.getElementById('rail'); const b = p.getBoundingClientRect(); return { left: Math.round(b.left), w: Math.round(b.width), menu: Math.round(r.getBoundingClientRect().right) }; });
      const a = await box(); await page.click('#csw .cs-panel .rw-btn'); await page.waitForTimeout(200); const b = await box();
      expect(Math.abs(b.left - b.menu) <= 1 && b.w > a.w + 200, 'Expand did not widen the panel to the menu: ' + JSON.stringify([a, b]));
      expect(await page.evaluate(() => localStorage.getItem('cs.railWide')) === '1', 'the choice was not remembered');
      await page.click('#csw .cs-panel .rw-btn'); await page.waitForTimeout(200); const c = await box();
      expect(Math.abs(c.w - a.w) <= 1, 'Shrink did not put it back: ' + JSON.stringify([a, c]));
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    await check('Where Work Flows: an area-by-area grid whose squares list their hand-offs', async () => {
      const { page, errs } = await open(browser, '#map/flows');
      const n = await page.evaluate(() => document.querySelectorAll('#v-focus .fm-matrix td[role="button"]').length);
      expect(n === 2, 'expected 2 squares with hand-offs, saw ' + n);
      await page.click('#v-focus .fm-matrix td[role="button"]'); await page.waitForTimeout(200);
      const r = await page.evaluate(() => document.querySelector('#v-focus .fm-rail').textContent);
      expect(/hand-off/.test(r) && /Pretend/.test(r), 'the square did not list its hand-offs: ' + r.slice(0, 120));
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    await check('Systems (CN-209): a header band with six tiles, Needs Attention most urgent first, Connections as one table, the pair at the same height, compact History; no card empty', async () => {
      /* posted a day and two days before the test's own date (CN-271: no test assumes today's date) */
      const daysAgo = n => new Date(Date.now() - n * 864e5).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      const map = busyMap(); map.docs.current.notices.push({ n: 'CN-903', posted: daysAgo(1), from: 'Safety Worker', what: 'Approved by Jonna Dec 5, 2026: one To Rock Solid item for Alpha Desk: a3, A task for its Claude.', for: 'Alpha Desk', todo: '1. A task for its Claude (a3): made up.', status: 'Waiting' },
        { n: 'CN-904', posted: daysAgo(2), from: 'Alpha Desk', what: 'An older pretend change.', for: 'Alpha Desk', todo: 'Nothing.', status: 'Done ' + daysAgo(2) + ' (made up)' });
      const { page, errs } = await open(browser, '#systems/alpha', { map });
      const t = await page.evaluate(() => document.querySelector('#v-sys .sy-main').textContent);
      for (const w of ['Alpha Desk', 'Owner:', 'Connections', 'Beta Hub', 'Pretend hand-off', 'Automatic', 'Needs Attention', 'CN-902', 'Pretend task for you', 'Renew its pretend key', 'What It Does', 'Owner and Who Can Step In', 'History', 'Alpha Desk Checks', 'CN-904']) expect(t.indexOf(w) >= 0, 'the page is missing ' + w);
      const tiles = await page.evaluate(() => [...document.querySelectorAll('#sy-top .sy-tiles .cs2-fig')].map(b => b.querySelector('span').textContent + '=' + b.querySelector('b').textContent).join('|'));
      expect(tiles === 'Sends=1|Receives=0|Open Change Notices=2|Failures in the Last 30 Days=1|To Rock Solid=2|Keys=1', 'the tiles are ' + tiles);
      const meta = await page.evaluate(() => { const m = document.querySelector('#sy-top .sy-meta'); return [m.querySelectorAll('.sy-health, .sy-why').length, Math.round(m.getBoundingClientRect().height)]; });
      expect(meta[0] === 2 && meta[1] < 30, 'the status, owner, light and reason are not on one line: ' + meta);
      const na = await page.evaluate(() => [...document.querySelectorAll('#sy-na .na-row')].map(r => r.dataset.kind + (r.querySelector('.cs2-tag.sw') ? '+' + r.querySelector('.cs2-tag.sw').textContent : '')));
      expect(JSON.stringify(na) === JSON.stringify(['todo', 'cn', 'cn', 'todo+In Progress (Safety Worker, CN-903)', 'key']), 'Needs Attention is ' + JSON.stringify(na));
      const conn = await page.evaluate(() => [...document.querySelectorAll('#sy-conn tbody tr')].map(r => r.dataset.id + ':' + r.querySelector('.c-out').textContent + ':' + r.querySelector('.c-in').textContent));
      expect(JSON.stringify(conn) === JSON.stringify(['beta:Pretend handoffAutomatic:Nothing'.replace('handoff', 'hand-off')]), 'the connections table is ' + JSON.stringify(conn));
      expect(await page.evaluate(() => document.querySelector('#sy-conn .sy-cf button[data-f="in"]').disabled), 'Receives can be picked though it receives nothing');
      const pair = await page.evaluate(() => [document.getElementById('sy-what').getBoundingClientRect(), document.getElementById('sy-who').getBoundingClientRect()].map(r => [Math.round(r.top), Math.round(r.height)]));
      expect(pair[0][0] === pair[1][0] && Math.abs(pair[0][1] - pair[1][1]) <= 1, 'What It Does and Owner and Who Can Step In are not side by side at the same height: ' + JSON.stringify(pair));
      const emptyCards = () => page.evaluate(() => [...document.querySelectorAll('#v-sys .sy-main .cs2-card')].filter(c => { const k = [...c.children].filter(x => !x.classList.contains('cs2-ch')); return !k.length || !k.some(x => x.textContent.trim()); }).map(c => c.id));
      expect(!(await emptyCards()).length, 'empty cards: ' + (await emptyCards()).join(','));
      const hist = await page.evaluate(() => [...document.querySelectorAll('#sy-hist .sy-hrow')].map(r => r.dataset.kind).join(','));
      expect(hist === 'fail,cn', 'History is ' + hist);
      await page.click('#sy-na .na-row[data-kind="cn"]'); await page.waitForTimeout(300);
      expect(await railOpen(page) && /CN-90/.test(await railTitle(page)), 'the notice did not open in the right rail'); await back(page);
      await page.click('#v-sys .sy-it[data-id="beta"]'); await page.waitForTimeout(300);
      expect(await current(page) === 'systems/beta', 'the list opened ' + await current(page));
      const rowsOf = () => page.evaluate(() => [...document.querySelectorAll('#sy-conn tbody tr')].map(r => r.dataset.id).join(','));
      expect(await rowsOf() === 'alpha,relay', 'Beta Hub partners in area order: ' + await rowsOf());
      await page.click('#sy-conn .sy-cf button[data-f="out"]'); await page.waitForTimeout(150); expect(await rowsOf() === 'relay', 'Sends shows ' + await rowsOf());
      await page.click('#sy-top .sy-tiles .cs2-fig[data-k="in"]'); await page.waitForTimeout(300); expect(await rowsOf() === 'alpha', 'the Receives tile shows ' + await rowsOf());
      const na2 = await page.evaluate(() => [...document.querySelectorAll('#sy-na .na-row')].map(r => r.dataset.kind)[0]); expect(na2 === 'fail', 'a failure that needs Jonna is not first: ' + na2);
      await page.click('#sy-conn tbody tr[data-id="alpha"] .sy-pn'); await page.waitForTimeout(300); expect(await current(page) === 'systems/alpha', 'the partner name opened ' + await current(page));
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
      /* nothing open: one calm line, no Needs Attention card and no History card; History shows 5, Show More, then And N Older */
      const quiet = await open(browser, '#systems/alpha');
      const q = await quiet.page.evaluate(() => [!!document.querySelector('#sy-na.sy-calm'), !!document.querySelector('.sy-na'), !!document.getElementById('sy-hist'), document.querySelectorAll('#v-sys .sy-main .cs2-card').length]);
      expect(q.join(',') === 'true,false,false,3', 'a system with nothing open: ' + q);
      await quiet.page.close();
      const many = JSON.parse(JSON.stringify(MAP)); many.docs.current.failures = Array.from({ length: 23 }, (_, i) => ({ at: new Date(Date.now() - (i + 30) * 864e5).toISOString(), failed: new Date(Date.now() - (i + 30) * 864e5).toISOString(), system: 'Alpha Desk', workflow: 'Alpha Job ' + i, wf: 'x|' + i, outcome: 'Resolved', cause: 'c' }));
      const m = await open(browser, '#systems/alpha', { map: many });
      const hs = () => m.page.evaluate(() => [document.querySelectorAll('#sy-hist .sy-hrow').length, [...document.querySelectorAll('#sy-hist .sy-hft button')].map(b => b.textContent).join('|')]);
      let x = await hs(); expect(x[0] === 5 && x[1] === 'Show More|And 18 Older, in History', 'History first shows ' + x);
      for (let i = 0; i < 3; i++) { await m.page.click('#sy-hist .sy-hft button:has-text("Show More")'); await m.page.waitForTimeout(100); }
      x = await hs(); expect(x[0] === 20 && x[1] === 'And 3 Older, in History', 'after Show More, History shows ' + x);
      await m.page.click('#sy-hist .sy-hft button:has-text("Older")'); await m.page.waitForTimeout(400);
      expect(await current(m.page) === 'history' && await m.page.evaluate(() => document.querySelector('#v-hist .tl-bar select').value) === 'alpha', 'And N Older did not open History for the system');
      expect(!m.errs.length, 'page errors: ' + m.errs.join(' | ')); await m.page.close();
    });
    await check('Systems at 390px (CN-209): the connections table stacks per partner, nothing wider than the phone', async () => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const orig = browser.newPage; browser.newPage = o => ctx.newPage(o && o.viewport ? {} : o);
      const { page, errs } = await open(browser, '#systems/beta', { map: busyMap() }); browser.newPage = orig;
      const d = await page.evaluate(() => [getComputedStyle(document.querySelector('#sy-conn tbody tr')).display, getComputedStyle(document.querySelector('#sy-conn thead')).display, document.documentElement.scrollWidth]);
      expect(d[0] === 'block' && d[1] === 'none' && d[2] <= 392, 'the table does not stack: ' + d);
      expect(!errs.length, 'page errors: ' + errs.join(' | ')); await ctx.close();
    });
    await check('Safety (CN-208): an item the Safety Worker has started is In Progress (Safety Worker, CN-xxx) in What Needs Doing and on the scorecard', async () => {
      const map = scoreMap(), sw = (n, sys, id, title, status) => ({ n, posted: 'Dec 5, 2026', from: 'Safety Worker', what: 'Approved by Jonna Dec 5, 2026: one To Rock Solid item for ' + sys + ': ' + id + ', ' + title + '.', for: sys, todo: '1. ' + title + ' (' + id + '): made up.', status });
      map.docs.current.notices.push(sw('CN-903', 'Alpha Desk', 'a3', 'Add a page safety list (Content-Security-Policy)', 'Waiting'), sw('CN-904', 'Beta Hub', 'b2', 'Pretend chore 3', 'Done Dec 5, 2026 (made up)'), sw('CN-905', 'Beta Hub', 'b1', 'Pretend chore 2', 'Waiting'));
      const { page, errs } = await open(browser, '#safety', { map });
      const csp = await page.evaluate(() => { const c = document.querySelector('#v-safe .sc-c[data-k="alpha|csp"]'); return c.dataset.lv + ' ' + c.textContent; });
      expect(csp === 'amber In Progress', 'the scorecard cell is ' + csp);
      await page.click('#v-safe .sc-c[data-k="alpha|csp"]'); await page.waitForTimeout(300);
      expect(/In Progress \(Safety Worker, CN-903\)/.test(await page.evaluate(() => document.getElementById('xr-b').textContent)), 'the rail does not say the Safety Worker started it'); await back(page);
      await page.selectOption('#v-safe .wd-pg select', '20'); await page.waitForTimeout(200);
      const rows = await page.evaluate(() => [...document.querySelectorAll('#v-safe .wd-row[data-sw]')].map(r => r.querySelector('b').textContent + '=' + r.dataset.sw + '=' + r.querySelector('.cs2-tag.sw').textContent));
      expect(JSON.stringify(rows) === JSON.stringify(['Add a page safety list (Content-Security-Policy)=CN-903=In Progress (Safety Worker, CN-903)', 'Pretend chore 2=CN-905=In Progress (Safety Worker, CN-905)']), 'started items: ' + JSON.stringify(rows));
      expect(!errs.length, 'page errors: ' + errs.join(' | ')); await page.close();
    });
    await check('Safety: the scorecard says In Progress only while someone is working on it; otherwise who it waits on (Dec 6, 2026)', async () => {
      const map = scoreMap(), sw = (n, sys, id, title, status) => ({ n, posted: 'Dec 6, 2026', from: 'Safety Worker', what: 'Approved by Jonna Dec 6, 2026: one To Rock Solid item for ' + sys + ': ' + id + ', ' + title + '.', for: sys, todo: '1. ' + title + ' (' + id + '): made up.', status });
      map.docs.current.notices.push(sw('CN-906', 'Alpha Desk', 'a3', 'Add a page safety list (Content-Security-Policy)', 'Needs Jonna: please switch the made-up Pages setting.'));
      const { page, errs } = await open(browser, '#safety', { map });
      const csp = await page.evaluate(() => { const c = document.querySelector('#v-safe .sc-c[data-k="alpha|csp"]'); return c.dataset.lv + ' ' + c.textContent; });
      expect(csp === 'amber Waiting on You', 'the scorecard cell is ' + csp);
      const figs = await page.evaluate(() => [...document.querySelectorAll('#sc-figs .cs2-fig span')].map(x => x.textContent));
      expect(figs.includes('Waiting on Someone') && figs.includes('In Progress') && figs.includes('Partly In Place'), 'tiles: ' + figs);
      await page.click('#v-safe .sc-c[data-k="alpha|csp"]'); await page.waitForTimeout(300);
      expect(/did its part \(CN-906\)\. It waits on you: please switch/.test(await page.evaluate(() => document.getElementById('xr-b').textContent)), 'the rail does not say what it waits on'); await back(page);
      expect(!errs.length, 'page errors: ' + errs.join(' | ')); await page.close();
    });
    await check('Needs You: the Pages setting that turns on checks before publishing shows once, listing each repository (Dec 6, 2026)', async () => {
      const map = busyMap(), c = map.docs.current;
      const pg = (sys, repo) => 'Needs Jonna: the gate is built but takes over once GitMISMO/' + repo + ' Settings > Pages > Source is set to GitHub Actions.';
      c.notices.push({ n: 'CN-971', posted: 'Dec 6, 2026', from: 'Safety Worker', what: 'made up', for: 'Alpha Desk', todo: 'made up', status: pg('Alpha Desk', 'alpha') },
        { n: 'CN-972', posted: 'Dec 6, 2026', from: 'Safety Worker', what: 'made up', for: 'Beta Hub', todo: 'made up', status: pg('Beta Hub', 'beta') + ' Then merge https://github.com/GitMISMO/beta/pull/14.' },
        { n: 'CN-973', posted: 'Dec 6, 2026', from: 'Safety Worker', what: 'made up', for: 'Beta Hub', todo: 'made up', status: 'Needs Jonna: a different question.' },
        { n: 'CN-974', posted: 'Dec 6, 2026', from: 'Safety Worker', what: 'made up', for: 'Alpha Desk', todo: 'made up', status: 'Needs Jonna: set the Pages source to GitHub Actions on alpha (Settings, Pages).' });
      const g = c.todos.find(x => x.sys === 'alpha') || (c.todos.push({ sys: 'alpha', items: [] }), c.todos[c.todos.length - 1]);
      g.items.push({ id: 'alpha-gate', who: 'You', kind: 'Security', t: 'Publish only after its checks pass', d: 'Built; takes over once Jonna sets GitMISMO/alpha Settings > Pages > Source to GitHub Actions.', src: 'CN-971' });
      const { page, errs } = await open(browser, '#at-a-glance', { map });
      const r = await page.evaluate(() => { const rows = [...document.querySelectorAll('#v-today .ny-row')];
        const gs = rows.filter(x => /GitHub Setting/.test(x.querySelector('.ny-tag').textContent));
        return [gs.length, gs[0] && gs[0].querySelector('b').textContent, rows.some(x => /CN-97[12]/.test(x.textContent)), rows.some(x => /CN-973/.test(x.textContent)), rows.some(x => /Publish only after its checks pass/.test(x.textContent))]; });
      expect(JSON.stringify(r) === JSON.stringify([1, 'Turn On Checks Before Publishing in 2 Repositories', false, true, false]), 'Needs You shows ' + JSON.stringify(r));
      await page.click('#v-today .ny-row.todo .cs2-btn'); await page.waitForTimeout(300);
      const rail = await page.evaluate(() => document.getElementById('xr-b').textContent);
      expect(/GitMISMO\/alpha \(CN-971, CN-974\)/.test(rail) && /GitMISMO\/beta \(CN-972\)/.test(rail) && /pull request 14/.test(rail), 'the rail says ' + rail.slice(rail.indexOf('The Repositories'), rail.indexOf('The Repositories') + 300));
      expect(!errs.length, 'page errors: ' + errs.join(' | ')); await page.close();
    });
    await check('Relay and AWS: an ask that went in a request shows with that request, not under the next one, and is done once it is deployed (Dec 7, 2026)', async () => {
      const map = busyMap(); map.docs.requests = { items: [
        { id: 's1', area: 'relay', sys: 'alpha', t: 'A made-up ask sent in request 2', d: 'Made up.', on: '2026-12-01', sentIn: 2 },
        { id: 's2', area: 'relay', sys: 'alpha', t: 'A made-up ask sent in request 1', d: 'Made up.', on: '2026-11-01', sentIn: 1 },
        { id: 's3', area: 'relay', sys: 'alpha', t: 'A made-up ask for later', d: 'Made up.', on: '2026-12-02' }] };
      const rr = [{ id: '1', request: 1, date: 'November 1, 2026', deployed: '2026-11-02', status: 'Deployed by IT, Nov 2, 2026' }, { id: '2', request: 2, date: 'December 5, 2026', deployed: null, status: 'With MBA IT', file: 'IT-Relay-Request-2.docx' }];
      const { page, errs } = await open(browser, '#relay', { map, rr });
      await page.waitForTimeout(600);
      const r = await page.evaluate(() => [/A made-up ask sent in request 2/.test(document.querySelector('#rl-now').textContent), /sent in request/.test(document.querySelector('#rl-next').textContent),
        /A made-up ask for later/.test(document.querySelector('#rl-next').textContent), /A made-up ask sent in request 1/.test(document.getElementById('v-relay').textContent)]);
      expect(JSON.stringify(r) === JSON.stringify([true, false, true, true]), 'the page shows ' + JSON.stringify(r));
      expect(!errs.length, 'page errors: ' + errs.join(' | ')); await page.close();
    });
    await check('Relay and AWS: Mark as Sent, for Jonna only, asks once, saves data/relay-sent.json and shows the request as with MBA IT (Dec 14, 2026)', async () => {
      const map = busyMap(); map.docs.requests = { items: [{ id: 's1', area: 'relay', sys: 'alpha', t: 'A made-up ask', d: 'Made up.', on: '2026-12-01', sentIn: 3 }] };
      const rr = [{ id: '3', request: 3, date: 'December 13, 2026', deployed: null, status: 'Ready to Send', file: 'IT-Relay-Request-3.docx' }];
      const other = await open(browser, '#relay', { map, rr });
      await other.page.waitForTimeout(600);
      expect(!(await other.page.evaluate(() => [...document.querySelectorAll('#rl-now button')].some(b => /Mark as Sent/.test(b.textContent)))), 'someone other than Jonna sees Mark as Sent');
      await other.page.close();
      const { page, errs, relay } = await open(browser, '#relay', { map, rr, email: 'jcritchley@mismo.org' });
      await page.waitForTimeout(600);
      const btn = async () => page.evaluate(() => { const b = [...document.querySelectorAll('#rl-now button')].find(b => /Mark as Sent|Yes, I Sent/.test(b.textContent)); const was = b && b.textContent; if (b) b.click(); return was; });
      expect(/Ready to Send/.test(await page.evaluate(() => document.querySelector('#rl-now').textContent)), 'a ready request is not tagged Ready to Send');
      const b1 = await btn(); expect(b1 === 'Mark as Sent', 'no Mark as Sent button (' + b1 + '; buttons: ' + (await page.evaluate(() => [...document.querySelectorAll('#rl-now button')].map(b => b.textContent).join(' / '))) + '; who: ' + (await page.evaluate(() => window.__TESTEMAIL + ' ' + (window.ResourcesSession && window.ResourcesSession.current().email))) + '; errors: ' + errs.join(' | ') + ')');
      await page.waitForTimeout(200);
      expect(!relay.sent, 'one click saved without asking');
      expect(/Yes, I Sent Request 3/.test(await btn()), 'it does not ask to confirm');
      await page.waitForTimeout(500);
      expect(relay.sent && relay.sent.length === 1 && relay.sent[0].request === 3 && /^\d{4}-\d{2}-\d{2}$/.test(relay.sent[0].on), 'saved ' + JSON.stringify(relay.sent));
      const after = await page.evaluate(() => document.querySelector('#rl-now').textContent);
      expect(/With MBA IT/.test(after) && /Sent to MBA IT/.test(after) && !/Mark as Sent/.test(after), 'after marking, the card shows ' + after.slice(0, 300));
      expect(!relay.badSaves, 'a save was refused'); expect(!errs.length, 'page errors: ' + errs.join(' | ')); await page.close();
    });
    await check('Relay and AWS: its own page, with what is with MBA IT, what waits for the next request, on hold, every request sent and asks done (Dec 6, 2026)', async () => {
      const map = busyMap(); map.docs.requests = { items: [
        { id: 'r1', area: 'relay', sys: 'alpha', t: 'A made-up ask for the next request', d: 'Made up.', on: '2026-12-01' },
        { id: 'r2', area: 'aws', sys: 'alpha', t: 'A made-up ask on hold', d: 'Made up.', on: '2026-11-20', later: true },
        { id: 'r3', area: 'relay', sys: 'alpha', t: 'A made-up ask that is done', d: 'Made up.', on: '2026-11-01', done: true, doneOn: '2026-11-10' }] };
      const rr = [{ id: '1', request: 1, date: 'November 1, 2026', deployed: '2026-11-02', status: 'Deployed by IT, Nov 2, 2026' }, { id: '2', request: 2, date: 'December 5, 2026', deployed: null, status: 'With MBA IT: Monday', file: 'IT-Relay-Request-2.docx' }];
      const { page, errs } = await open(browser, '#relay', { map, rr });
      await page.waitForTimeout(600);
      const r = await page.evaluate(() => [location.hash, !document.getElementById('v-relay').hidden, document.querySelector('#nav [data-hq="relay"]').getAttribute('aria-current'),
        document.querySelector('#rl-now').textContent.includes('Request 2') && /Download Request 2’s Word Document/.test(document.querySelector('#rl-now .rl-dl').textContent) && /within half an hour of MBA IT deploying Request 2, Request 3/.test(document.querySelector('#rl-next .rl-how').textContent), document.querySelector('#rl-next').textContent.includes('A made-up ask for the next request') && document.querySelector('#rl-next h2').textContent === 'Going in Request 3',
        document.querySelector('#rl-held').textContent.includes('A made-up ask on hold'), document.querySelectorAll('#rl-sent tbody tr').length, document.querySelector('#rl-done').textContent.includes('A made-up ask that is done'),
        [...document.querySelectorAll('#v-safe .wd-row')].some(x => /made-up ask/.test(x.textContent))]);
      expect(JSON.stringify(r) === JSON.stringify(['#relay', true, 'page', true, true, true, 2, true, false]), 'the page shows ' + JSON.stringify(r));
      await page.click('#rl-now .rl-dl .cs2-btn:not(.pri)'); await page.waitForTimeout(800);
      const dx = await page.evaluate(() => { const pg = document.querySelector('#xr-b .dx-page'); return pg && [pg.querySelector('.dx-p').textContent, !!pg.querySelector('.dx-code'), pg.querySelectorAll('ol li').length, !!pg.querySelector('a[href="https://example.com/made-up"]'), pg.querySelectorAll('table td').length]; });
      expect(JSON.stringify(dx) === JSON.stringify(['A Made-Up Request', true, 2, true, 2]), 'View It shows ' + JSON.stringify(dx));
      await page.click('#xr-x'); await page.waitForTimeout(200);
      await page.click('#rl-next .wd-row'); await page.waitForTimeout(300);
      expect(/A made-up ask for the next request/.test(await page.evaluate(() => document.getElementById('xr-h').textContent)), 'the ask does not open in the right rail');
      expect(!errs.length, 'page errors: ' + errs.join(' | ')); await page.close();
    });
    await check('Safety: What Each Column Means lists every scorecard column with its meaning (Dec 6, 2026)', async () => {
      const { page, errs } = await open(browser, '#safety', { map: scoreMap() });
      const d = await page.evaluate(() => { const x = document.getElementById('sc-defs'); return x && [x.open, x.querySelectorAll('dt').length, document.querySelectorAll('#v-safe .sc-t thead th').length - 2, /Copy Outside GitHub/.test(x.textContent)]; });
      expect(d && d[0] === false && d[1] === d[2] && d[3], 'the definitions are ' + JSON.stringify(d));
      expect(!errs.length, 'page errors: ' + errs.join(' | ')); await page.close();
    });
    await check('Menu: two sections, Help at the foot just above As Of (Dec 6, 2026)', async () => {
      const { page, errs } = await open(browser, '');
      const m = await page.evaluate(() => { const nav = document.getElementById('nav'), h = nav.querySelector('[data-hq="help"]').getBoundingClientRect(),
        hist = nav.querySelector('[data-hq="history"]').getBoundingClientRect(), mr = document.querySelector('.hq .mast-right').getBoundingClientRect();
        return [[...nav.querySelectorAll('.navgrp')].map(g => g.textContent).join('|'), h.top - hist.bottom > 40, mr.top - h.bottom < 24]; });
      expect(JSON.stringify(m) === JSON.stringify(['How It Connects|How It’s Doing', true, true]), 'the menu is ' + JSON.stringify(m));
      expect(!errs.length, 'page errors: ' + errs.join(' | ')); await page.close();
    });
    await check('At a Glance: Working Now (moved from Safety, Dec 17, 2026) shows only what is being worked on, with each system\'s notices, and says so when nothing is running', async () => {
      const map = scoreMap(), now = new Date().toISOString();
      map.docs.live = { at: now, running: true, started: now, working: [{ name: 'Alpha Desk', since: now, notices: [{ n: 'CN-903', what: 'A made-up notice.' }] }],
        waiting: ['Beta Hub'], finished: [{ name: 'Gamma', ok: true, at: now }] };
      let { page, errs } = await open(browser, '#at-a-glance', { map });
      const card = await page.evaluate(() => { const c = document.getElementById('sf-live'); return c && [c.querySelectorAll('.sf-w').length, c.querySelector('.sf-w b').textContent, c.querySelector('.sf-w li').textContent, /Up Next|Finished/.test(c.textContent), !!c.querySelector('.sf-pulse')]; });
      expect(JSON.stringify(card) === JSON.stringify([1, 'Alpha Desk', 'CN-903 A made-up notice.', false, true]), 'the card shows ' + JSON.stringify(card));
      const order = await page.evaluate(() => { const v = document.getElementById('v-today'), c = document.getElementById('sf-live'), h = [...v.querySelectorAll('h2')].map(x => x.textContent); return [!!c && v.contains(c), h[0]]; });
      expect(JSON.stringify(order) === JSON.stringify([true, 'Working Now']), 'Working Now is not first on At a Glance: ' + JSON.stringify(order));
      await go(page, 'safety');
      const onSafety = await page.evaluate(() => !!document.querySelector('#v-safe #sf-live'));
      expect(!onSafety, 'Working Now is still on Safety');
      expect(!errs.length, 'page errors: ' + errs.join(' | ')); await page.close();
      map.docs.live = { at: now, running: false, working: [], waiting: [], finished: [] };
      ({ page, errs } = await open(browser, '#at-a-glance', { map }));
      const idle = await page.evaluate(() => { const c = document.getElementById('sf-live'); return c && [/Not working on anything right now/.test(c.textContent), c.querySelectorAll('.sf-w').length, !!c.querySelector('.sf-pulse')]; });
      expect(JSON.stringify(idle) === JSON.stringify([true, 0, false]), 'the idle card shows ' + JSON.stringify(idle));
      expect(!errs.length, 'page errors: ' + errs.join(' | ')); await page.close();
    });
    await check('Who Keeps the Systems Updated (CN-208, CN-211): the Safety Worker is the fifth part, MISMO Money by pull request, never the website or Jonna’s, Perry’s or MBA IT’s items', async () => {
      const { page, errs } = await open(browser, '#who');
      const w = await page.evaluate(() => document.getElementById('v-who').textContent.replace(/\s+/g, ' '));
      expect(/Five parts/.test(w) && /Safety Worker/.test(w) && /MISMO Money is covered too/.test(w) && /pull request/.test(w) && /check passes/.test(w) && /never touches the website/.test(w) && /Jonna, Perry or MBA IT/.test(w) && !/Morning Summary/.test(w), 'the page does not describe the Safety Worker: ' + w.slice(0, 200));
      expect(!errs.length, 'page errors: ' + errs.join(' | ')); await page.close();
    });
    await check('At a Glance (CN-212): the menu, kicker, phone tab and search say At a Glance; #at-a-glance is its address and #today still opens it', async () => {
      for (const h of ['#today', '#at-a-glance']) { const { page, errs } = await open(browser, h);
        expect(await current(page) === 'today' && await page.evaluate(() => location.hash) === '#at-a-glance', h + ' opened ' + await current(page) + ' at ' + await page.evaluate(() => location.hash));
        const words = await page.evaluate(() => [document.querySelector('#nav button[data-hq="today"]').textContent.trim(), document.querySelector('#v-today .cs2-k').textContent, document.getElementById('v-today').getAttribute('aria-label')].join('|'));
        expect(words === 'At a Glance|At a Glance|At a Glance', 'the names are ' + words);
        expect(!errs.length, 'page errors: ' + errs.join(' | ')); await page.close(); }
      const { page } = await open(browser);
      await go(page, 'today'); expect(await page.evaluate(() => location.hash) === '#at-a-glance', 'the menu button went to ' + await page.evaluate(() => location.hash));
      await page.fill('#rail-q', 'today'); await page.waitForTimeout(400);
      const hits = await page.evaluate(() => document.getElementById('rail-hits').textContent);
      expect(/At a Glance/.test(hits) && !/Today/.test(hits), 'searching today finds ' + hits);
      expect(!/\bToday\b/.test(await page.evaluate(() => document.getElementById('v-help').textContent.replace(/it was called Today, and old links to Today open it/, ''))), 'Help still calls it Today');
      await page.close();
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const orig = browser.newPage; browser.newPage = o => ctx.newPage(o && o.viewport ? {} : o);
      const ph = await open(browser, ''); browser.newPage = orig;
      const tabs = await ph.page.evaluate(() => [...document.querySelectorAll('#mtab button span')].map(s => s.textContent).join('|'));
      expect(tabs === 'Map|Work|At a Glance|Systems|Safety|More', 'the phone tabs are ' + tabs); await ctx.close();
    });
    await check('Safety: the Readiness Scorecard, a row per system and a cell per item, each opening in the right rail; What Needs Doing by who, 10 a page (CN-200)', async () => {
      const { page, errs } = await open(browser, '#safety', { map: scoreMap() });
      const cells = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#v-safe tr[data-id="alpha"] .sc-c')].map(c => [c.dataset.k.split('|')[1], c.dataset.lv + ' ' + c.textContent])));
      expect(cells.csp === 'red Missing' && cells.a11y === 'amber In Progress' && cells.guide === 'green In Place' && /^amber /.test(cells.keys) && Object.keys(cells).length === 10, 'Alpha Desk cells: ' + JSON.stringify(cells));
      const head = await page.evaluate(() => [...document.querySelectorAll('#v-safe .sc-t thead th')].map(t => t.textContent).join('|'));
      expect(head === 'System|Ready|Sign-In Roles|Safety List|Checks Before Live|Automatic Tests|Guide|Change Log|Accessibility Scan|Copy Outside GitHub|Keys Valid Until|Who Can Step In', 'the columns are ' + head);
      const pct = await page.evaluate(() => [document.querySelector('#v-safe tr[data-id="alpha"] .sc-pct').textContent, document.querySelector('#v-safe tr[data-id="beta"] .sc-pct').textContent, document.querySelector('#sc-figs .cs2-fig b').textContent]);
      expect(pct.join(' ') === '80% 100% 90%', 'the percentages are ' + pct.join(' '));
      const rowsOrder = await page.evaluate(() => [...document.querySelectorAll('#v-safe tbody tr[data-id]')].map(r => r.dataset.id).join(','));
      expect(rowsOrder === 'alpha,beta', 'the rows are ' + rowsOrder);
      await page.click('#v-safe .sc-c[data-k="alpha|csp"]'); await page.waitForTimeout(300);
      expect(await railOpen(page) && await railTitle(page) === 'Page Safety List', 'the cell did not open its item: ' + await railTitle(page));
      expect(/Add a page safety list/.test(await page.evaluate(() => document.getElementById('xr-b').textContent)), 'the rail does not show the open item');
      await back(page); expect(!(await railOpen(page)) && await current(page) === 'safety', 'Back did not close the rail and stay on Safety');
      const groups = await page.evaluate(() => [...document.querySelectorAll('#v-safe .wd-g')].map(g => g.firstChild.textContent));
      expect(groups.join('|') === 'Jonna|Safety Worker', 'What Needs Doing groups: ' + groups.join('|'));
      const n = () => page.evaluate(() => [document.querySelectorAll('#v-safe .wd-row').length, document.querySelector('#v-safe .wd-pn').textContent]);
      let x = await n(); expect(x[0] === 10 && x[1] === 'Page 1 of 2', 'first page: ' + x);
      await page.selectOption('#v-safe .wd-pg select', '5'); await page.waitForTimeout(200); x = await n(); expect(x[0] === 5 && x[1] === 'Page 1 of 4', 'five a page: ' + x);
      await page.click('#v-safe .wd-pg button:has-text("Next")'); await page.waitForTimeout(200); x = await n(); expect(x[1] === 'Page 2 of 4', 'Next: ' + x);
      const later = await page.evaluate(() => document.getElementById('sf-todo').textContent); expect(/1 more item is due more than 60 days/.test(later), 'the item due later is not mentioned');
      const job = await page.evaluate(() => document.querySelector('#sf-auto .ro-row') && document.querySelector('#sf-auto .ro-row').textContent); expect(/Pretend job/.test(job || ''), 'What Runs on Its Own does not list the job');
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    await check('History: one timeline, newest first, filtered by kind and system and searched; counts for 7 days; each entry opens in the right rail with its Word document (CN-200)', async () => {
      const today = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
      const { page, errs, relay } = await open(browser, '#history', { map: scoreMap(), rr: [{ id: '1', request: 1, title: 'A Pretend Request', date: today, deployed: new Date(Date.now() - 5 * 864e5).toISOString().slice(0, 10), status: 'Deployed by pretend IT', file: 'IT-Relay-Request-1.docx', intro: 'Made up.' }] });
      await page.waitForTimeout(600);
      const kinds = await page.evaluate(() => [...document.querySelectorAll('#v-hist .tl-row')].map(r => r.dataset.kind).join(','));
      expect(kinds === 'cn,cn,rr,fail,fail,chg', 'the timeline is ' + kinds);
      const figs = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#tl-figs .cs2-fig')].map(f => [f.dataset.k, f.querySelector('b').textContent])));
      expect(JSON.stringify(figs) === JSON.stringify({ all: '5', chg: '0', cn: '2', rr: '1', team: '0' }), 'the 7-day counts are ' + JSON.stringify(figs));
      await page.click('#v-hist .tl-bar button[data-k="cn"]'); await page.waitForTimeout(200);
      expect(await page.evaluate(() => document.querySelectorAll('#v-hist .tl-row').length) === 2, 'the Change Notices filter');
      await page.click('#v-hist .tl-bar button[data-k="all"]'); await page.selectOption('#v-hist .tl-bar select', 'alpha'); await page.waitForTimeout(200);
      const a = await page.evaluate(() => [...document.querySelectorAll('#v-hist .tl-row')].map(r => r.dataset.kind).join(','));
      expect(a === 'cn,fail,chg', 'Alpha Desk shows ' + a);
      await page.selectOption('#v-hist .tl-bar select', ''); await page.fill('#v-hist .tl-bar input', 'pretend request'); await page.waitForTimeout(400);
      expect(await page.evaluate(() => [...document.querySelectorAll('#v-hist .tl-row')].map(r => r.dataset.kind).join(',')) === 'rr', 'the search did not find the relay request');
      await page.click('#v-hist .tl-row'); await page.waitForTimeout(300);
      expect(await railOpen(page) && /A Pretend Request/.test(await railTitle(page)), 'the relay request did not open: ' + await railTitle(page));
      expect(await page.evaluate(() => [...document.querySelectorAll('#xr-b button')].some(b => b.textContent === 'Download the Word Document')), 'the Word document is missing');
      expect(relay.rr === 1, 'the relay requests were read ' + relay.rr + ' times (once, shared with Team HQ’s drawing)');
      await back(page); expect(!(await railOpen(page)) && await current(page) === 'history', 'Back did not close the rail');
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    await check('Every section fits a 390px phone, in light and dark', async () => {
      for (const scheme of ['light', 'dark']) {
        const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme });
        const orig = browser.newPage; browser.newPage = o => ctx.newPage(o && o.viewport ? {} : o);
        const { page, errs } = await open(browser, '', { map: scoreMap() }); browser.newPage = orig;
        for (const k of ['today', 'map', 'map/focus', 'map/flows', 'systems/alpha', 'work', 'safety', 'history']) {
          await page.evaluate(k => window.__cs.show(k), k); await page.waitForTimeout(300);
          const w = await page.evaluate(() => document.documentElement.scrollWidth); expect(w <= 392, scheme + ' ' + k + ' is ' + w + 'px wide'); }
        expect(!errs.length, 'page errors: ' + errs.join(' | ')); await ctx.close(); }
    });
    await check("GitHub's hourly limit: a forced 429 pauses reads, says it is waiting, then the page loads on its own (CN-117)", async () => {
      const { page, errs, relay } = await open(browser, '', { limit: 1, resetMs: 4000, noWait: true });
      await page.waitForTimeout(1500);
      const say = await page.evaluate(() => (document.querySelector('.msg') || {}).textContent || '');
      expect(/few minutes/.test(say) && /on its own/.test(say) && !/GitHub|relay|limit|HTTP/i.test(say), 'no calm waiting line: ' + say);
      expect(relay.calls === 1, 'it read the relay ' + relay.calls + ' times during the pause');
      await page.waitForSelector('html[data-cs-ready]', { timeout: 15000 });
      expect(relay.map === 1 && relay.calls === 2 + (relay.parts || 0), 'expected one map read after the pause, saw ' + relay.map);
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    await check('Reads the map once per open: nothing more on focus, on showing the tab or soon after (CN-117)', async () => {
      const { page, errs, relay } = await open(browser);
      await page.evaluate(() => { window.dispatchEvent(new Event('focus')); document.dispatchEvent(new Event('visibilitychange')); });
      await page.waitForTimeout(1500);
      expect(relay.map === 1 && (relay.parts || 0) <= 6, 'it read the map ' + relay.map + ' times and the part files ' + relay.parts + ' times');
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    await check('Reads notices, failures and todos from their own files when live, else from systemsmap.json (CN-326)', async () => {
      const wf = { docs: { current: { failures: [{ at: '2026-12-05T18:00:00Z', failed: '2026-12-05T17:46:00Z', system: 'S', repo: 'GitMISMO/x', workflow: 'From Its Own File', url: '', times: 1, wf: 'GitMISMO/x|From Its Own File|main', outcome: 'Needs Jonna', cause: 'c', done: 'd', forJonna: 'f', link: '' }], at: '2026-12-05T18:00:00Z', by: 'Failure Watcher' } } };
      const seed = { docs: { current: { notices: [{ n: 'CN-999', what: 'seed only' }], at: '2026-12-05T18:00:00Z', by: 'Team HQ', seed: true } } };
      const { page, errs, relay } = await open(browser, '', { parts: { csfailures: wf, csnotices: seed } });
      const got = await page.evaluate(() => { const c = window.__cs && window.__cs.data ? window.__cs.data() : null; return c ? { f: (c.failures || []).map(x => x.workflow), n: (c.notices || []).length } : null; });
      expect(got && got.f.length === 1 && got.f[0] === 'From Its Own File', 'failures did not come from csfailures.json: ' + JSON.stringify(got && got.f));
      expect(got && got.n === (MAP.docs.current.notices || []).length, 'a seed csnotices.json replaced the notices');
      expect(relay.parts === 6 && relay.map === 1, 'expected the map once and each part file once, saw ' + relay.map + ' and ' + relay.parts);
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    await check('Needs You counts each job once and leaves out a closed one (CN-193)', async () => {
      const map = JSON.parse(JSON.stringify(MAP)), F = (at, failed, wf, outcome) => ({ at, failed, system: 'S', repo: 'GitMISMO/x', workflow: wf.split('|')[1], url: '', times: 1, wf, outcome, cause: 'c', done: 'd', forJonna: 'f', link: '' });
      map.docs.current.failures = [
        F('2026-12-05T18:00:00Z', '2026-12-05T17:46:00Z', 'GitMISMO/x|Closed Job|main', 'Resolved'),
        F('2026-12-05T17:02:00Z', '2026-12-05T16:54:00Z', 'GitMISMO/x|Page Checks|main', 'Needs Jonna'),
        F('2026-12-05T16:49:00Z', '2026-12-05T16:19:00Z', 'GitMISMO/x|Page Checks|main', 'Needs Jonna'),
        F('2026-12-05T16:49:00Z', '2026-12-05T15:38:00Z', 'Health|M|storage', 'Needs Jonna'),
        F('2026-12-05T16:00:00Z', '2026-12-05T15:00:00Z', 'GitMISMO/x|Closed Job|main', 'Needs Jonna'),
        F('2026-12-05T15:00:00Z', '2026-12-05T14:00:00Z', 'GitMISMO/x|Other|main', 'Resolved')];
      const { page, errs } = await open(browser, '#today', { map });
      await page.waitForTimeout(1500);
      const tile = await page.evaluate(() => { const s = document.querySelector('.cs-stat[data-k="fails"]'); return s && !s.hidden ? s.querySelector('b').textContent + ' ' + s.querySelector('span').textContent : 'none'; });
      expect(tile === '2 failed jobs need you', 'the Overview tile says ' + tile);
      const today = await page.evaluate(() => document.querySelectorAll('#v-today .ny-row.fail').length);
      expect(today === 2, 'Today lists ' + today + ' failed jobs');
      await page.evaluate(() => window.__cs.show('map')); await page.waitForTimeout(300); await page.click('.cs-stat[data-k="fails"]'); await page.waitForTimeout(400);
      expect(await current(page) === 'history', 'the tile opened ' + await current(page));
      const rows = await page.evaluate(() => [...document.querySelectorAll('#v-hist .tl-row')].filter(r => /Needs Jonna/.test(r.textContent)).length);
      expect(rows === 4, 'every Needs Jonna row should still show in History, saw ' + rows);
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    /* Accessibility scan (Dec 6, 2026, CN-244 csys-a11y): axe-core (pinned in the checks workflow) scans every section, Help,
       a system's right rail on the Full Map and a scorecard item's rail, in light and dark, against WCAG 2.1 A and AA (labels,
       contrast, names, roles, keyboard rules), and fails on any problem it finds. */
    let AXE = null;
    try { AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'); } catch (e) { no('Accessibility scan: axe-core is not installed (npm install axe-core with playwright)'); }
    /* Two problems are in the drawing Team HQ's systems.js makes (Connected Systems never edits it; CN-245 asks Team HQ to fix
       them): a map box's spoken name leaves out its "used by every app" line, and How Work Moves' story list items are
       role="button" inside an <ol>. Only those two rules, only inside those parts, are held back; drop them here once Team HQ's are live. */
    const TEAM_HQ = [['label-content-name-mismatch', '#csw .cs-n'], ['list', '#csw ol.cs-sbs']];
    const axeScan = async (page, where) => {
      const r = await page.evaluate(async held => {
        const res = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
        res.violations.forEach(v => { v.nodes = v.nodes.filter(n => !held.some(([id, sel]) => id === v.id && [...document.querySelectorAll(sel)].includes(document.querySelector(n.target[0])))); });
        res.violations = res.violations.filter(v => v.nodes.length);
        return res;
      }, TEAM_HQ);
      return r.violations.map(v => where + ': ' + v.id + ' (' + v.help + ') on ' + v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(', ') + (v.nodes.length > 3 ? ' and ' + (v.nodes.length - 3) + ' more' : ''));
    };
    if (AXE) for (const theme of ['light', 'dark']) {
      await check('Accessibility scan (' + theme + '): every section, Help and the right rail pass WCAG 2.1 A and AA (CN-244)', async () => {
        const { page, errs } = await open(browser, '', { map: scoreMap(), parts: { csusage: ugSample() } });
        await page.evaluate(t => document.documentElement.setAttribute('data-theme', t), theme);
        await page.evaluate(AXE);
        const found = [];
        for (const k of ['map', 'map/focus', 'map/flows', 'today', 'systems/alpha', 'work', 'safety', 'usage', 'history']) {
          await page.evaluate(k => window.__cs.show(k), k); await page.waitForTimeout(500);
          found.push(...await axeScan(page, k));
        }
        await page.evaluate(() => window.__cs.show('map')); await page.waitForTimeout(400);
        await pickSystem(page, 'Alpha Desk'); await page.waitForTimeout(400);
        found.push(...await axeScan(page, 'a system on the Full Map'));
        await back(page);
        await go(page, 'safety'); await page.click('#v-safe .sc-c[data-k="alpha|csp"]'); await page.waitForTimeout(400);
        found.push(...await axeScan(page, 'a scorecard item in the right rail'));
        await back(page);
        await go(page, 'help'); await page.waitForTimeout(400);
        found.push(...await axeScan(page, 'Help'));
        expect(!found.length, found.length + ' accessibility problem(s):\n' + found.join('\n'));
        expect(!errs.length, 'page errors: ' + errs.join(' | '));
        await page.close();
      });
    }
    /* Page errors (CN-299 csys-errs): an error on the screen goes into data/health-report.json, nothing else is saved,
       nothing shows on the screen, an old page error past 3 days drops off and another system's problem is not kept */
    await check('Page errors: an error on the screen is saved to data/health-report.json only, with nothing shown (CN-299)', async () => {
      const old = new Date(Date.now() - 4 * 864e5).toISOString(), recent = new Date(Date.now() - 864e5).toISOString();
      const hr = { system: 'Connected Systems', checkedAt: recent, problems: [
        { key: 'page-error-old', name: 'Page Error', level: 'amber', note: 'Old.', since: old, last: old },
        { key: 'page-error-recent', name: 'Page Error', level: 'amber', note: 'Recent.', since: recent, last: recent, times: 2 }] };
      const { page, errs, relay } = await open(browser, '', { hr });
      const before = await page.evaluate(() => document.body.innerText);
      await page.evaluate(() => { setTimeout(() => { throw new Error('Pretend page error'); }, 0); });
      await page.waitForTimeout(300);
      await page.evaluate(() => window.__cs.hrNow()); await page.waitForTimeout(800);
      expect(!relay.badSaves, relay.badSaves + ' save(s) to somewhere else');
      expect((relay.saves || []).length === 1, 'saves: ' + (relay.saves || []).length);
      const rep = relay.saves[0], keys = rep.problems.map(p => p.key);
      expect(rep.system === 'Connected Systems' && Math.abs(Date.parse(rep.checkedAt) - Date.now()) < 120000, 'report header ' + rep.system + ' ' + rep.checkedAt);
      const mine = rep.problems.find(p => /Pretend page error/.test(p.note));
      expect(mine && /^page-error-[a-z0-9]+$/.test(mine.key) && mine.level === 'amber' && mine.times === 1 && mine.since, 'the new problem: ' + JSON.stringify(mine));
      expect(keys.includes('page-error-recent') && !keys.includes('page-error-old'), 'kept ' + keys.join(', '));
      expect(!/@/.test(JSON.stringify(rep)), 'the report holds an email address');
      expect(errs.length === 1 && /Pretend page error/.test(errs[0]), 'page errors: ' + errs.join(' | '));
      expect(await page.evaluate(() => document.body.innerText) === before, 'something showed on the screen');
      /* the same error again keeps the same key and counts it */
      await page.evaluate(() => { setTimeout(() => { throw new Error('Pretend page error'); }, 0); });
      await page.waitForTimeout(300);
      await page.evaluate(() => window.__cs.hrNow()); await page.waitForTimeout(800);
      expect((relay.saves || []).length === 2, 'second save missing');
      await page.close();
    });
    /* Storage (Jonna, Dec 7, 2026): one bar per system from csstorage.json, amber past 70%, red over 1 MB, a rail per system */
    await check('Storage: a bar per system, amber for a single file past 70% (a split part stays blue), red over 1 MB (amber while still being built), and the system’s largest files in the rail', async () => {
      const MB = 1048576, at = new Date().toISOString();
      const st = { docs: { current: { storageAt: at, storage: [
        { sys: 'Alpha', repos: ['alpha-data'], files: 12, over70: 2, over100: 0, oldCopies: 1, pct: 85.2, repoMB: 3.1, top: [{ repo: 'alpha-data', path: 'data/big-1.json', bytes: Math.round(1.6 * MB), changed: '2026-10-01T00:00:00Z', old: true }, { repo: 'alpha-data', path: 'data/parts-0.json', bytes: Math.round(0.852 * MB) }] },
        { sys: 'Beta', repos: ['beta-data'], files: 3, over70: 0, over100: 1, oldCopies: 0, pct: 120.5, repoMB: 1, building: true, top: [{ repo: 'beta-data', path: 'data/list.json', bytes: Math.round(1.205 * MB) }] },
        { sys: 'Gamma', repos: ['gamma-data'], files: 4, over70: 0, over100: 0, oldCopies: 0, pct: 12, repoMB: 0.2, top: [{ repo: 'gamma-data', path: 'data/small.json', bytes: Math.round(0.12 * MB) }] },
        { sys: 'Delta', repos: ['delta-data'], files: 9, over70: 0, over100: 0, oldCopies: 0, parts: 8, pct: 78, flagPct: 40, repoMB: 2, top: [{ repo: 'delta-data', path: 'data/log-0.json', bytes: Math.round(0.78 * MB), part: true }, { repo: 'delta-data', path: 'data/settings.json', bytes: Math.round(0.4 * MB) }] } ] } } };
      const { page, errs } = await open(browser, '#storage', { parts: { csstorage: st } });
      await page.waitForTimeout(900);
      expect(await current(page) === 'storage', '#storage opened ' + await current(page));
      const rows = await page.$$eval('#v-store .st-row', R => R.map(r => [r.querySelector('.st-n').firstChild.textContent, r.querySelector('.st-p').textContent, r.querySelector('.st-fill').className, r.querySelector('.st-fill').style.width]));
      expect(JSON.stringify(rows) === JSON.stringify([['Beta', '120.5%', 'st-fill warn', '100%'], ['Alpha', '85.2%', 'st-fill warn', '85.2%'], ['Delta', '78%', 'st-fill ', '78%'], ['Gamma', '12%', 'st-fill ', '12%']]), 'rows ' + JSON.stringify(rows));
      const figs = await page.$$eval('#v-store .cs2-fig b', B => B.map(b => b.textContent));
      expect(figs.slice(0, 4).join() === '0,2,1,4', 'figures ' + figs.join());   /* Beta is still being built: not counted over the limit */
      await page.click('#v-store .st-row:nth-child(2)'); await page.waitForTimeout(400);
      expect(await railOpen(page), 'selecting a system did not open the right rail');
      const rail = await page.$eval('#xrail', x => x.innerText);
      expect(/old copy, last changed/.test(rail) && /data\/parts-0\.json/.test(rail) && /Its Largest Files/i.test(rail), 'rail: ' + rail.slice(0, 300));
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    /* Claude API Usage (CN-419, Dec 8, 2026): from csusage.json; gold days; the Console reading gold past 7 days */
    await check('Claude API Usage: today, 7 days and month, a bar per day with gold over the alert line, a gold count on the menu, by system and kind, and the Console reading gold past 7 days', async () => {
      const { page, errs } = await open(browser, '#claude-usage', { parts: { csusage: ugSample() } });
      await page.waitForTimeout(900);
      expect(await current(page) === 'usage', '#claude-usage opened ' + await current(page));
      const figs = await page.$$eval('#ug-figs .cs2-fig', B => B.map(b => b.querySelector('b').textContent + '|' + b.className));
      expect(figs[0].startsWith('$0.90|') && figs[1].startsWith('$13.90|') && figs[2].startsWith('$41.25|') && figs[3] === '1|cs2-fig you', 'figures ' + figs.join(', '));
      const bars = await page.$$eval('#v-usage .ug-bar', B => B.map(b => b.className));
      expect(bars.length === 7 && bars.filter(c => /over/.test(c)).length === 1 && /over/.test(bars[4]), 'bars ' + bars.join(','));
      const bd = await page.$$eval('#v-usage .ug-bar', B => B.map(b => b.dataset.day));
      expect(bd.every((d, i) => !i || d < bd[i - 1]), 'bars must run newest day first: ' + bd.join(','));
      expect(await page.$eval('#v-usage h1', h => h.textContent) === 'What the Claude API Costs, Newest Day First' && await page.$eval('[data-hq="usage"] span', s => s.textContent) === 'Claude API Usage', 'page and menu must say Claude API Usage');
      expect(await page.$eval('#v-usage .ug-line', e => !!e), 'no alert line');
      expect(!(await page.$('#nav-usage-n')) && !(await page.$eval('[data-hq="usage"]', b => b.querySelector('.nav-n'))), 'Claude API Usage must have no count in the menu (Jonna, Dec 9, 2026)');
      const txt = await page.$eval('#v-usage', v => v.innerText);
      expect(/Alpha Desk/.test(txt) && /Change Notices/.test(txt) && /Failure Watcher/.test(txt) && /Pretend Automation Key/.test(txt) && /claude-pretend-1/.test(txt) && /\$210\.50/.test(txt) && /\$89\.50/.test(txt), 'page text: ' + txt.slice(0, 400));
      expect(await page.$eval('#ug-console .ug-old', e => /9 days old, more than 7/.test(e.textContent)) && await page.$eval('#ug-con-figs .cs2-fig:nth-child(3)', e => /you/.test(e.className)), 'the 9-day-old Console reading is not gold');
      await page.click('#ug-figs .cs2-fig[data-k="week"]'); await page.waitForTimeout(400);
      expect(await railOpen(page), 'Last 7 Days did not open the right rail');
      const rail = await page.$eval('#xrail', x => x.innerText);
      expect(/Each Day/i.test(rail) && /\$7\.50/.test(rail) && /Over the alert line/.test(rail) && await page.$$eval('#xrail li.ug-over', L => L.length) === 1, 'rail: ' + rail.slice(0, 300));
      await back(page);
      await page.click('#v-usage .ug-bar.over'); await page.waitForTimeout(400);
      expect(/over the alert line/.test(await page.$eval('#xrail', x => x.innerText)), 'a gold bar did not open its day');
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    /* CN-420 (Dec 8, 2026): what the daily ceiling holds shows at the top of Claude API Usage and adds to the menu count */
    await check('Claude API Usage: notices held by the daily ceiling show in Waiting for Tomorrow, with the ceiling as the line', async () => {
      const u = ugSample(); u.docs.current.usage.capUsd = 6; u.docs.current.usage.held = [{ system: 'Alpha Desk', notices: ['CN-901', 'CN-902'] }];
      u.docs.current.usage.heldNote = 'Held because today reached the daily ceiling; done by the next run with room, at the latest the 4:17 AM Denver sweep.';
      const { page, errs } = await open(browser, '#claude-usage', { parts: { csusage: u } });
      await page.waitForTimeout(900);
      const box = await page.$eval('#ug-held', b => b.innerText);
      expect(/Waiting for Tomorrow/.test(box) && /CN-901 · For Alpha Desk/.test(box) && /CN-902/.test(box) && /4:17 AM/.test(box), 'held box: ' + box);
      expect(/\$6\.00/.test(await page.$eval('#v-usage .ug-line', e => e.textContent)), 'the line is not at the ceiling');
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    /* Dec 9, 2026: the balance kept up to date every hour between Console readings */
    await check('Claude API Usage: Kept Up to Date Every Hour shows the estimated month, credits left and top-ups, and a 9-day-old reading with an estimate is not gold', async () => {
      const u = ugSample(); u.docs.current.usage.console.estimate = { at: new Date().toISOString(), creditsLeftUsd: 63.01, spentSinceUsd: 2.31, topUps: 1, monthUsd: 417.46, note: 'Estimated from the automatic runs since the last Console reading. The next Console reading resets it.' };
      const { page, errs } = await open(browser, '#claude-usage', { parts: { csusage: u } });
      await page.waitForTimeout(900);
      const f = await page.$$eval('#ug-est-figs .cs2-fig b', B => B.map(b => b.textContent));
      expect(f.join() === '$417.46,$63.01,1', 'estimate figures ' + f.join());
      expect(!(await page.$('#ug-console .ug-old')) && !(await page.$eval('#ug-con-figs .cs2-fig:nth-child(3)', e => /you/.test(e.className))), 'a 9-day-old reading with an estimate is gold');
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    /* CN-421 (Dec 8, 2026): each system's data with its history, gold at 750 MB; a finished log says so */
    await check('Storage: each system shows its data with history, gold with a fresh-start note at 750 MB, and a finished log says it won’t grow', async () => {
      const MB = 1048576, at = new Date().toISOString();
      const st = { docs: { current: { storageAt: at, storage: [
        { sys: 'Alpha', repos: ['alpha-data'], files: 5, over70: 0, over100: 0, oldCopies: 0, pct: 90, flagPct: 40, repoMB: 800, store: { repo: 'alpha-data', mb: 800, goldAtMB: 750, flag: 'gold', note: 'alpha-data holds 800 MB with its history. Time for a fresh start.' },
          top: [{ repo: 'alpha-data', path: 'data/log-2026-11.json', bytes: Math.round(0.9 * MB), closed: true }, { repo: 'alpha-data', path: 'data/list.json', bytes: Math.round(0.4 * MB) }] },
        { sys: 'Gamma', repos: ['gamma-data'], files: 4, over70: 0, over100: 0, oldCopies: 0, pct: 12, repoMB: 2, store: { repo: 'gamma-data', mb: 2, goldAtMB: 750, flag: '', note: '' }, top: [{ repo: 'gamma-data', path: 'data/small.json', bytes: Math.round(0.12 * MB) }] } ] } } };
      const { page, errs } = await open(browser, '#storage', { parts: { csstorage: st } });
      await page.waitForTimeout(900);
      const rows = await page.$$eval('#v-store .st-row', R => R.map(r => [r.className, r.querySelector('.st-n').innerText]));
      expect(/gold/.test(rows[0][0]) && /800 MB of history · time for a fresh start/.test(rows[0][1]) && /a finished log, won’t grow/.test(rows[0][1]) && !/gold/.test(rows[1][0]) && /2 MB of history/.test(rows[1][1]), 'rows ' + JSON.stringify(rows));
      await page.click('#v-store .st-row:nth-child(1)'); await page.waitForTimeout(400);
      const rail = await page.$eval('#xrail', x => x.innerText);
      expect(/Time for a Fresh Start/i.test(rail) && /a finished log, won’t grow/.test(rail), 'rail: ' + rail.slice(0, 300));
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    await check('Claude API Usage: before the first reading it says so, and the menu shows no count', async () => {
      const { page, errs } = await open(browser, '#usage');
      await page.waitForTimeout(600);
      expect(/first reading is on its way/.test(await page.$eval('#v-usage', v => v.innerText)) && !(await page.$('#nav-usage-n')), 'no waiting line, or a menu count');
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    /* Keyboard use (CN-244): the left menu, a scorecard item and the right rail's × work with the keyboard alone */
    await check('Keyboard: the menu, a scorecard item and the right rail work without a mouse (CN-244)', async () => {
      const { page, errs } = await open(browser, '', { map: scoreMap() });
      await page.focus('#nav button[data-hq="safety"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
      expect(await current(page) === 'safety', 'Enter on Safety in the menu opened ' + await current(page));
      await page.focus('#v-safe .sc-c[data-k="alpha|csp"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
      expect(await railOpen(page), 'Enter on a scorecard item did not open the right rail');
      expect(await page.evaluate(() => document.activeElement && document.activeElement.closest('#xrail') != null), 'focus did not move into the right rail');
      await page.keyboard.press('Enter'); await page.waitForTimeout(400);
      expect(!(await railOpen(page)) && await current(page) === 'safety', 'Enter on the rail’s × did not close it');
      await page.focus('#nav button[data-hq="history"]'); await page.keyboard.press('Space'); await page.waitForTimeout(500);
      expect(await current(page) === 'history', 'Space on History in the menu opened ' + await current(page));
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
  } finally { await browser.close(); }
  console.log(bad ? bad + ' problem(s).' : 'No problems.');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('::error::' + e.message); process.exit(1); });
