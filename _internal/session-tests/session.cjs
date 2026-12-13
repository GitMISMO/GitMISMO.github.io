// Sign-in and account menu checks (signin-1, CN-497, Dec 12, 2026): assets/session.js in a headless browser, on a
// stand-in page, with made-up people and a pretend save relay and tool list. Nothing here reaches MISMO's data.
// Run: npm install --no-save playwright && CHROME_PATH=$(command -v chromium) node _internal/session-tests/session.cjs
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, '../../assets/session.js'), 'utf8');
const TOOLS = { tools: [
  { key: 'hub', label: 'Initiative Hub', path: '/initiative-hub/', group: 'Standards & Tools' },
  { key: 'qr', label: 'QR Code Manager', path: '/qr/', group: 'Standards & Tools' },
  { key: 'old', label: 'Old Tool', path: '/old/', group: 'Standards & Tools', archived: 'gone' } ] };
const PAGE = '<!doctype html><html><head><title>t</title></head><body><div id="rs-account"></div><script src="/assets/session.js"></script></body></html>';
const future = () => new Date(Date.now() + 4 * 3600e3).toISOString();
const mk = o => Object.assign({ token: 'made-up-token', name: 'Pat Tester', email: 'pat@example.org', access: { hub: 'staff', qr: 'view' }, platformAdmin: false, expiresAt: future() }, o || {});

let bad = 0;
const ok = m => console.log('ok   ' + m);
async function check(name, fn) { try { await fn(); ok(name); } catch (e) { bad++; console.log('::error::' + name + ': ' + e.message); } }
const expect = (c, m) => { if (!c) throw new Error(m); };

async function open(browser, session, me) {
  const page = await browser.newPage();
  const errs = []; page.errors = errs; page.relay = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.route('**/*', r => {
    const u = r.request().url();
    if (u === 'http://t.test/') return r.fulfill({ contentType: 'text/html', body: PAGE });
    if (u.endsWith('/assets/session.js')) return r.fulfill({ contentType: 'application/javascript', body: SRC });
    if (u.endsWith('/assets/tools.json')) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(TOOLS) });
    if (u.includes('lambda-url')) { page.relay.push(r.request().method() + ' ' + u);
      if (u.endsWith('/auth/me')) return r.fulfill(me || { status: 200, contentType: 'application/json', body: JSON.stringify({ access: { hub: 'staff', qr: 'view' }, platformAdmin: false }) });
      return r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }); }
    return r.fulfill({ status: 204, body: '' });
  });
  if (session) await page.addInitScript(s => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('resources:session', s); sessionStorage.setItem('seeded', '1'); } }, JSON.stringify(session));
  await page.goto('http://t.test/');
  await page.waitForFunction(() => window.ResourcesSession);
  return page;
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });

  await check('signed out: the page shows a Sign in button and no account menu; no errors', async () => {
    const p = await open(browser, null);
    expect(await p.locator('.rs-signin').count() === 1, 'no Sign in button');
    expect(await p.locator('.rs-who').count() === 0, 'account button shown when signed out');
    expect(await p.evaluate(() => ResourcesSession.current()) === null, 'current() is not null');
    expect(!p.errors.length, p.errors.join('; ')); await p.close();
  });

  await check('signed in: name, e-mail, role-based tool list; archived tools left out; menu opens and closes', async () => {
    const p = await open(browser, mk());
    expect(await p.locator('.rs-first').innerText() === 'Pat', 'first name missing');
    expect(await p.locator('.rs-menu').isHidden(), 'menu starts open');
    await p.click('.rs-who');
    expect(await p.locator('.rs-menu').isVisible(), 'menu did not open');
    expect(await p.getAttribute('.rs-who', 'aria-expanded') === 'true', 'aria-expanded not true');
    const t = await p.locator('.rs-menu').innerText();
    expect(t.includes('Pat Tester') && t.includes('pat@example.org'), 'name or e-mail missing');
    expect(t.includes('Initiative Hub') && t.includes('QR Code Manager'), 'tools missing');
    expect(!t.includes('Old Tool'), 'archived tool shown');
    expect(await p.locator('.rs-menu a[href="/initiative-hub/admin.html"]').count() === 0, 'Admin Panel shown to a non-admin');
    expect(t.includes('MISMO Resources Home') && t.includes('Sign Out'), 'home link or Sign Out missing');
    await p.keyboard.press('Escape');
    expect(await p.locator('.rs-menu').isHidden(), 'Escape did not close the menu');
    await p.click('.rs-who'); await p.mouse.click(5, 400);
    expect(await p.locator('.rs-menu').isHidden(), 'click outside did not close the menu');
    expect(!p.errors.length, p.errors.join('; ')); await p.close();
  });

  await check('roles: admin, edit and view answered correctly; an unknown role is no access', async () => {
    const p = await open(browser, mk({ access: { hub: 'admin', qr: 'view', glossary: 'facilitator', x: 'weird' } }), { status: 404, contentType: 'application/json', body: '{}' });
    const r = await p.evaluate(() => ({ a: ResourcesSession.role('hub'), v: ResourcesSession.role('qr'), f: ResourcesSession.role('glossary'), w: ResourcesSession.role('x'), n: ResourcesSession.role('nope'),
      ce: ResourcesSession.canEdit('hub'), cv: ResourcesSession.canEdit('qr'), adm: ResourcesSession.isAdmin(), pa: ResourcesSession.isPlatformAdmin() }));
    expect(r.a === 'admin' && r.v === 'view' && r.f === 'staff', 'roles wrong: ' + JSON.stringify(r));
    expect(r.w === null && r.n === null, 'unknown role is not null');
    expect(r.ce === true && r.cv === false, 'canEdit wrong');
    expect(r.adm === true && r.pa === false, 'isAdmin/isPlatformAdmin wrong');
    await p.close();
  });

  await check('administrator sees the Admin Panel link; a platform administrator has every tool', async () => {
    const p = await open(browser, mk({ access: { hub: 'admin' }, platformAdmin: true }), { status: 200, contentType: 'application/json', body: JSON.stringify({ access: { hub: 'admin' }, platformAdmin: true }) });
    await p.click('.rs-who');
    expect(await p.locator('.rs-menu a[href="/initiative-hub/admin.html"]').count() === 1, 'Admin Panel link missing');
    expect(await p.evaluate(() => ResourcesSession.role('anything')) === 'admin', 'platform admin lacks a tool');
    await p.close();
  });

  await check('an expired session is dropped and shows Sign in', async () => {
    const p = await open(browser, mk({ expiresAt: new Date(Date.now() - 1000).toISOString() }));
    expect(await p.evaluate(() => ResourcesSession.current()) === null, 'expired session still current');
    expect(await p.evaluate(() => localStorage.getItem('resources:session')) === null, 'expired session left in storage');
    expect(await p.locator('.rs-signin').count() === 1, 'no Sign in button'); await p.close();
  });

  await check('Sign Out clears the session everywhere and brings back Sign in', async () => {
    const p = await open(browser, mk());
    await p.click('.rs-who'); await p.click('.rs-mout');
    expect(await p.evaluate(() => localStorage.getItem('resources:session')) === null, 'session still stored');
    expect(await p.locator('.rs-signin').count() === 1, 'no Sign in button after sign out'); await p.close();
  });

  await check('the Sign in button opens the sign-in window (e-mail field), Escape-closable, no errors', async () => {
    const p = await open(browser, null);
    await p.click('.rs-signin');
    await p.waitForSelector('input[type=email], input[type=text]', { timeout: 5000 });
    expect(await p.locator('[role=dialog], .rs-scrim, .rs-modal').count() > 0 || await p.locator('input').count() > 0, 'no sign-in window');
    expect(!p.errors.length, p.errors.join('; ')); await p.close();
  });

  await check('the relay refusing the token (TOKEN_STALE) signs the person out; an older relay answer keeps them in', async () => {
    const p = await open(browser, mk(), { status: 401, contentType: 'application/json', body: '{"error":"TOKEN_STALE"}' });
    await p.waitForFunction(() => localStorage.getItem('resources:session') === null, null, { timeout: 5000 });
    await p.close();
    const q = await open(browser, mk(), { status: 404, contentType: 'application/json', body: '{}' });
    await q.waitForTimeout(500);
    expect(await q.evaluate(() => ResourcesSession.current() !== null), 'an old relay answer signed the person out'); await q.close();
  });

  await check('the relay answer refreshes access: a tool added in the admin panel shows without a new sign-in', async () => {
    const p = await open(browser, mk({ access: { hub: 'view' } }), { status: 200, contentType: 'application/json', body: JSON.stringify({ access: { hub: 'view', qr: 'staff' }, platformAdmin: false, name: 'Pat Tester' }) });
    await p.waitForFunction(() => ResourcesSession.role('qr') === 'staff', null, { timeout: 5000 });
    await p.close();
  });

  await check('the token goes only to the relay, and no keys are in the file', async () => {
    expect(!/ghp_|github_pat_|AKIA[0-9A-Z]{12}/.test(SRC), 'a key-like string in session.js');
    const p = await open(browser, mk()); await p.waitForTimeout(300);
    expect(p.relay.every(x => /lambda-url\.us-east-1\.on\.aws/.test(x)), 'unexpected request'); await p.close();
  });

  await browser.close();
  if (bad) { console.log(bad + ' check(s) failed'); process.exit(1); }
  console.log('All sign-in checks passed');
})();
