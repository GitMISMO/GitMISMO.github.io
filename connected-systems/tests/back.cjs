// Connected Systems browser checks: the browser's Back button (CN-033, Jonna, Nov 25, 2026), and the five sections
// (CN-194, Dec 5, 2026): Today, the three map views, Systems, Safety and History's search, old addresses and a 390px phone.
// Opens the page in a headless browser with a pretend sign-in and a pretend relay that hands over a small made-up map
// (sample-map.json; never the real one). The shared Back helper (/assets/back.js) and Team HQ's drawing code
// (/team-hq/src/systems.js) are loaded from their live copies on resources.mismo.org, as the real page loads them.
// MISMO_BACK can point at a local copy of back.js instead. Nothing here reaches MISMO's data.
// Run: npm install --no-save playwright && npx playwright install chromium && node connected-systems/tests/back.cjs
// (CHROME_PATH can name a browser already on the machine instead of installing one.)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const MAP = JSON.parse(fs.readFileSync(path.join(__dirname, 'sample-map.json'), 'utf8'));
const SESSION = `window.ResourcesSession={current:()=>({email:'tester@example.org',name:'Test Person'}),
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
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.route('**/*', async r => {
    const u = r.request().url();
    if (u.startsWith('http://cs.test/connected-systems/')) return r.fulfill({ contentType: 'text/html', body: fs.readFileSync(path.join(ROOT, 'index.html')) });
    if (u.includes('/assets/session.js')) return r.fulfill({ contentType: 'application/javascript', body: SESSION });
    if (u.includes('/assets/back.js')) return r.fulfill({ contentType: 'application/javascript', body: await fromLive('/assets/back.js', process.env.MISMO_BACK) });
    if (u.includes('/team-hq/src/systems.js')) return r.fulfill({ contentType: 'application/javascript', body: await fromLive('/team-hq/src/systems.js') });
    if (u.includes('lambda-url')) {
      expect(r.request().method() === 'GET', 'the page tried to save');
      relay.calls++;
      /* opts.limit: answer the first N reads with GitHub's hourly limit (CN-117), resetting opts.resetMs from now */
      if (relay.calls <= (opts.limit || 0)) return r.fulfill({ status: 429, contentType: 'application/json',
        body: JSON.stringify({ error: 'RATE_LIMITED', message: 'API rate limit exceeded', resetAt: new Date(relay.t0 + (opts.resetMs || 4000)).toISOString() }) });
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
/* CN-194: a page is a key (today, map, map/focus, map/flows, systems/<id>, work, safety/<tab>) */
const current = page => page.evaluate(() => window.__cs.page());
const panelOpen = page => page.evaluate(() => { const p = document.querySelector('#csw .cs-panel'); return !!p && !p.classList.contains('is-intro') && !p.parentNode.classList.contains('solo'); });
const helpOpen = page => page.evaluate(() => !document.getElementById('hdrawer').hidden);
const go = async (page, k) => { await page.click('#nav button[data-hq="' + k + '"]'); await page.waitForTimeout(400); };
const tab = async (page, t) => { await page.click('#safebar button[data-t="' + t + '"]'); await page.waitForTimeout(400); };
const view = async (page, v) => { await page.click('#mapbar button[data-mv="' + v + '"]'); await page.waitForTimeout(500); };
const back = async page => { await page.evaluate(() => history.back()); await page.waitForTimeout(700); };
const forward = async page => { await page.evaluate(() => history.forward()); await page.waitForTimeout(700); };
const pickSystem = async (page, name) => { await page.click('#csw .cs-n[aria-label^="' + name + ',"]'); await page.waitForTimeout(400); };
const teamPick = page => page.evaluate(() => { const p = document.querySelector('#csw .cs-panel'); if (!p || p.classList.contains('is-intro') || p.parentNode.classList.contains('solo')) return ''; const h = p.querySelector('.cs-ph h3'); return h ? h.textContent.trim() : ''; });
/* a made-up map with something waiting on Jonna in every kind Today lists */
function busyMap() {
  const map = JSON.parse(JSON.stringify(MAP)), c = map.docs.current;
  c.notices = [{ n: 'CN-901', posted: 'Dec 5, 2026', from: 'Alpha Desk', what: 'Approved by Jonna Dec 5, 2026: a pretend change.', for: 'Beta Hub', todo: 'Do the pretend part.', status: 'Needs Jonna: press the pretend button' },
    { n: 'CN-902', posted: 'Dec 5, 2026', from: 'Alpha Desk', what: 'Another pretend change.', for: 'Alpha Desk', todo: 'Nothing real.', status: 'Waiting' }];
  c.todos = [{ sys: 'alpha', items: [{ id: 'a1', t: 'Pretend task for you', d: 'Made up.', who: 'You', kind: 'Testing' }, { id: 'a2', t: 'Renew its pretend key before Jan 5, 2099', who: 'You', kind: 'Security' }, { id: 'a3', t: 'A task for its Claude', who: 'claude', kind: 'Safety net' }] }];
  c.failures = [{ at: new Date(Date.now() - 36e5).toISOString(), failed: new Date(Date.now() - 4e6).toISOString(), system: 'Beta Hub', repo: 'GitMISMO/x', workflow: 'Beta Hub Checks', url: '', times: 1, wf: 'GitMISMO/x|Beta Hub Checks|main', outcome: 'Needs Jonna', cause: 'Pretend.', done: 'Nothing.', forJonna: "What's wrong: pretend.", link: 'https://example.org/issue/1' },
    { at: new Date(Date.now() - 2 * 36e5).toISOString(), failed: new Date(Date.now() - 2 * 36e5).toISOString(), system: 'Alpha Desk', repo: 'GitMISMO/y', workflow: 'Alpha Desk Checks', url: '', times: 1, wf: 'GitMISMO/y|Alpha Desk Checks|main', outcome: 'Fixed Itself', cause: 'Pretend.', done: 'Rerun.', forJonna: '', link: '' }];
  map.docs.requests = { items: [{ id: 'r1', t: 'A pretend relay request', d: 'Why: made up.', sys: 'relay', area: 'relay', on: '2026-11-08' }, { id: 'r2', t: 'A done one', sys: 'relay', done: true }] };
  return map;
}

(async () => {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  try {
    await check('Back returns to the last section, view and tab; Forward goes again; Back closes Help first (CN-033, CN-194)', async () => {
      const { page, errs } = await open(browser);
      expect(await current(page) === 'map', 'it did not open on the Map but on ' + await current(page)); /* CN-196 */
      expect(await page.evaluate(() => document.querySelector('#nav button[data-hq]').dataset.hq) === 'map', 'Map is not first in the menu (CN-196)');
      expect(await page.evaluate(() => (document.querySelector('#mapbar button[aria-pressed="true"]') || {}).textContent) === 'Full Map', 'the Map did not open on the Full Map (CN-196)');
      await go(page, 'today'); await go(page, 'map'); await view(page, 'map/focus'); await go(page, 'safety'); await tab(page, 'What Changed');
      await go(page, 'help'); expect(await helpOpen(page), 'Help did not open as a panel');
      expect(await current(page) === 'safety/What Changed', 'Help changed the page underneath to ' + await current(page));
      await back(page); expect(!(await helpOpen(page)), 'Back did not close Help'); expect(await current(page) === 'safety/What Changed', 'closing Help left the page: ' + await current(page));
      await back(page); expect(await current(page) === 'safety/Security', 'Back from a tab went to ' + await current(page));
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
      await back(page); expect(await current(page) === 'safety/Security', 'the next Back went to ' + await current(page));
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    await check('A panel closed with its × leaves no extra step: Back goes straight to the page before', async () => {
      const { page, errs } = await open(browser);
      await go(page, 'safety'); await go(page, 'map');
      await pickSystem(page, 'Alpha Desk'); expect(await panelOpen(page), 'selecting a system did not open its panel');
      await page.click('#csw .cs-panel .cs-ph > button.x'); await page.waitForTimeout(500);
      expect(!(await panelOpen(page)), 'the × did not close the panel');
      await back(page); expect(await current(page) === 'safety/Security', 'Back after the × went to ' + await current(page));
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    await check('The headline numbers sit at the top of Safety and History, and Back closes the list under one', async () => {
      const { page, errs } = await open(browser);
      await go(page, 'map'); await go(page, 'safety');
      const order = await page.evaluate(() => { const h = document.querySelector('#csw .cs > .cs-hero'); return !!h && h.offsetHeight > 0 && h.nextElementSibling && h.nextElementSibling.id; });
      expect(order === 'safebar', 'the headline numbers are not right above the tabs (' + order + ')');
      await page.click('#csw .cs-stat[data-k="apps"]'); await page.waitForTimeout(400);
      const shown = () => page.evaluate(() => !document.querySelector('#csw .cs-drill').hidden);
      expect(await shown(), 'the headline number did not open its list');
      await back(page); expect(!(await shown()), 'Back did not close the list');
      expect(await current(page) === 'safety/Security', 'Back left Safety and History while closing the list');
      const elsewhere = await page.evaluate(() => { window.__cs.show('map'); return document.querySelector('#csw .cs-hero').offsetHeight; });
      expect(elsewhere === 0, 'the headline numbers still show on the Full Map');
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    await check('Old addresses open the section and tab they moved to (CN-194)', async () => {
      const want = [['', 'map'], ['#today', 'today'], ['#overview', 'map'], ['#Security', 'safety/Security'], ['#Follow%20the%20Work', 'work'], ['#What%20Changed', 'safety/What Changed'], ['#On%20Its%20Own', 'safety/On Its Own'], ['#map/flows', 'map/flows'], ['#systems/beta', 'systems/beta']];
      for (const [h, k] of want) { const { page, errs } = await open(browser, h);
        expect(await current(page) === k, h + ' opened ' + await current(page));
        if (k.indexOf('safety/') === 0) { const shown = await page.evaluate(t => { const b = document.querySelector('#safebar button[aria-selected="true"]'); return b && b.dataset.t; }, k); expect(shown === k.slice(7), h + ' shows the tab ' + shown); }
        expect(!errs.length, 'page errors: ' + errs.join(' | ')); await page.close(); }
      for (const [h, t] of [['#help', 'help'], ['#who', 'who']]) { const { page } = await open(browser, h);
        expect(await helpOpen(page), h + ' did not open the Help panel');
        expect(await page.evaluate(t => !document.getElementById('v-' + t).hidden, t), h + ' opened the wrong Help tab'); await page.close(); }
    });
    await check('Today lists what needs Jonna, each job once, and opens where she acts; one light per system', async () => {
      const { page, errs } = await open(browser, '#today', { map: busyMap() });
      const rows = await page.evaluate(() => [...document.querySelectorAll('#v-today .ny-row')].map(r => r.dataset.kind));
      expect(JSON.stringify(rows) === JSON.stringify(['cn', 'fail', 'todo', 'relay']), 'Needs You lists ' + JSON.stringify(rows));
      const link = await page.evaluate(() => { const a = document.querySelector('#v-today .ny-row.fail a'); return a && a.href + '|' + a.target; });
      expect(link === 'https://example.org/issue/1|_blank', 'the failed job does not open its Needs You issue: ' + link);
      const lights = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#v-today .hs-l')].map(b => [b.dataset.id, b.className.split(' ')[1]])));
      expect(lights.beta === 'red' && lights.alpha === 'amber' && lights.relay === 'green', 'the lights say ' + JSON.stringify(lights));
      await page.click('#v-today .ny-row.cn .cs2-btn'); await page.waitForTimeout(500);
      expect(await current(page) === 'safety/Change Notices', 'the notice opened ' + await current(page));
      await go(page, 'today'); await page.click('#v-today .hs-l[data-id="beta"]'); await page.waitForTimeout(300);
      expect(await current(page) === 'systems/beta', 'the light opened ' + await current(page));
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    await check('Focus Map: no lines until a system is picked, then only its own; Engine Room lines only when asked; the pick carries to the Full Map and back', async () => {
      const { page, errs } = await open(browser, '#map/focus');
      const lines = () => page.evaluate(() => [...document.querySelectorAll('#v-focus .fm-wires path.fm-line')].map(p => p.getAttribute('class')));
      expect((await lines()).length === 0, 'lines are drawn before anything is picked');
      await page.click('#v-focus .fm-tile[data-id="beta"]'); await page.waitForTimeout(300);
      let L = await lines(); expect(L.length === 1 && /\bin\b/.test(L[0]), 'Beta Hub should show one receive line (its Engine Room line hidden), saw ' + JSON.stringify(L));
      const rail = await page.evaluate(() => document.querySelector('#v-focus .fm-rail h2').textContent); expect(rail === 'Beta Hub', 'the right rail shows ' + rail);
      await page.check('#v-focus .fm-chk input'); await page.waitForTimeout(200);
      L = await lines(); expect(L.length === 2 && L.some(x => /\bout\b/.test(x)), 'Show Engine Room Lines did not add its send line: ' + JSON.stringify(L));
      await view(page, 'map'); expect(await teamPick(page) === 'Beta Hub', 'the Full Map did not keep Beta Hub picked (' + await teamPick(page) + ')');
      await pickSystem(page, 'Alpha Desk'); await view(page, 'map/focus');
      const self = await page.evaluate(() => { const t = document.querySelector('#v-focus .fm-tile.self'); return t && t.dataset.id; });
      expect(self === 'alpha', 'the Focus Map did not keep Alpha Desk picked (' + self + ')');
      await page.fill('#v-focus .fm-q input', 'beta'); await page.waitForTimeout(150);
      expect(await page.evaluate(() => document.querySelector('#v-focus .fm-tile[data-id="beta"]').classList.contains('hit')), 'search did not find Beta Hub');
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
    await check('Systems: one page per system with its connections, notices, failures, To Rock Solid, keys and owner', async () => {
      const { page, errs } = await open(browser, '#systems/alpha', { map: busyMap() });
      const t = await page.evaluate(() => document.querySelector('#v-sys .sy-main').textContent);
      for (const w of ['Alpha Desk', 'Sends To', 'Beta Hub', 'Open Change Notices', 'CN-902', 'Alpha Desk Checks', 'Pretend task for you', 'Keys', 'Renew its pretend key', 'Owner:']) expect(t.indexOf(w) >= 0, 'the page is missing ' + w);
      await page.click('#v-sys .sy-it[data-id="beta"]'); await page.waitForTimeout(300);
      expect(await current(page) === 'systems/beta', 'the list opened ' + await current(page));
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    await check('Safety and History: one search across every tab', async () => {
      const { page, errs } = await open(browser, '#Security');
      await page.fill('#safebar input', 'no more copying'); await page.waitForTimeout(400);
      const hits = await page.evaluate(() => [...document.querySelectorAll('#safebar .sb-hit small')].map(s => s.textContent));
      expect(hits.indexOf('What Changed') >= 0, 'the search did not find What Changed: ' + JSON.stringify(hits));
      await page.click('#safebar .sb-hit'); await page.waitForTimeout(400);
      expect(await current(page) === 'safety/What Changed', 'the result opened ' + await current(page));
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    await check('Every section fits a 390px phone, in light and dark', async () => {
      for (const scheme of ['light', 'dark']) {
        const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme });
        const orig = browser.newPage; browser.newPage = o => ctx.newPage(o && o.viewport ? {} : o);
        const { page, errs } = await open(browser, '', { map: busyMap() }); browser.newPage = orig;
        for (const k of ['today', 'map', 'map/focus', 'map/flows', 'systems/alpha', 'work', 'safety/Security']) {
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
      expect(relay.calls === 2, 'expected one read after the pause, saw ' + (relay.calls - 1));
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
    await check('Reads the map once per open: nothing more on focus, on showing the tab or soon after (CN-117)', async () => {
      const { page, errs, relay } = await open(browser);
      await page.evaluate(() => { window.dispatchEvent(new Event('focus')); document.dispatchEvent(new Event('visibilitychange')); });
      await page.waitForTimeout(1500);
      expect(relay.calls === 1, 'it read the relay ' + relay.calls + ' times');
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
      await page.evaluate(() => window.__cs.show('safety/Failures')); await page.waitForTimeout(400);
      const f = await page.evaluate(() => ({ big: document.querySelector('.cs-fsum .big').textContent, you: document.querySelector('.cs-fsum [data-k="__jonna"] b').textContent,
        rows: document.querySelectorAll('.cs-fr[data-k="__jonna"]').length }));
      expect(f.big === '2need you' && f.you === '2', 'Failures says ' + JSON.stringify(f));
      expect(f.rows === 4, 'every Needs You row should still show, saw ' + f.rows);
      expect(!errs.length, 'page errors: ' + errs.join(' | '));
      await page.close();
    });
  } finally { await browser.close(); }
  console.log(bad ? bad + ' problem(s).' : 'No problems.');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('::error::' + e.message); process.exit(1); });
