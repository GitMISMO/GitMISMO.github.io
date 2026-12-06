/* MMS automatic checks (GitHub Actions). Made-up records only: this repository is public. Exits 1 on any failure.
   Needs the npm packages playwright and axe-core (the workflows install both; the check installs axe-core itself if missing). */
import fs from 'fs'; import { createRequire } from 'module'; import { execFileSync } from 'child_process';
let bad = 0; const fail = m => { bad++; console.log('FAIL ' + m); }; const pass = m => console.log('PASS ' + m);
const read = p => fs.readFileSync(p, 'utf8');
const pages = ['mms/index.html', 'im-review/index.html', 'awg-review/index.html'].filter(p => fs.existsSync(p));
const scripts = ['mms/mms-door.js', 'mms/digest.js', 'mms/digest-run.mjs'].filter(p => fs.existsSync(p));

/* 1) every script parses */
const tmp = fs.mkdtempSync('/tmp/mmsck-');
for (const p of pages) { const h = read(p); let i = 0;
  for (const m of h.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) { if (!m[1].trim()) continue; const f = `${tmp}/s${i++}.js`; fs.writeFileSync(f, m[1]);
    try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); } catch (e) { fail(`${p}: inline script ${i} does not parse: ${String(e.stderr).split('\n').slice(0, 4).join(' ')}`); } }
  pass(`${p}: ${i} inline script(s) parse`); }
for (const p of scripts) { try { execFileSync('node', ['--check', p], { stdio: 'pipe' }); pass(`${p} parses`); } catch (e) { fail(`${p} does not parse: ${String(e.stderr).split('\n').slice(0, 4).join(' ')}`); } }

/* 2) no keys, tokens or passwords */
const SECRET = [/ghp_[A-Za-z0-9]{30,}/, /github_pat_[A-Za-z0-9_]{40,}/, /sk-ant-[A-Za-z0-9_-]{20,}/, /AKIA[0-9A-Z]{16}/, /[?&]sig=[A-Za-z0-9%_-]{30,}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /xox[baprs]-[A-Za-z0-9-]{10,}/];
for (const p of [...pages, ...scripts]) { const t = read(p); const hit = SECRET.find(r => r.test(t)); if (hit) fail(`${p}: something that looks like a key or token (${hit})`); else pass(`${p}: no keys or tokens`); }

/* 3) the page safety list */
for (const p of ['mms/index.html']) { const t = read(p); /http-equiv="Content-Security-Policy"/.test(t) ? pass(`${p}: page safety list present`) : fail(`${p}: no Content-Security-Policy`); }

/* 3b) the browser tab icon: exactly one icon line, the shared MISMO icon (CN-030) */
const ICON = '<link rel="icon" type="image/png" sizes="48x48" href="https://resources.mismo.org/assets/favicon-48x48.png">';
for (const p of ['mms/index.html']) { const head = (read(p).match(/<head>([\s\S]*?)<\/head>/i) || [, ''])[1];
  const icons = head.match(/<link\b[^>]*\brel=["']?(?:shortcut )?icon\b[^>]*>/gi) || [];
  icons.length === 1 && icons[0] === ICON ? pass(`${p}: one browser tab icon, the shared MISMO icon`) : fail(`${p}: browser tab icon lines should be exactly the shared one (found ${icons.length}: ${icons.join(' ')})`); }

/* 4) the MMS opens in a browser on made-up records */
const req = createRequire(process.cwd() + '/'); const { chromium } = req('playwright');
const RELAY = 'https://rgvdi67cg27o5kcmiytcqbqnrm0hmztx.lambda-url.us-east-1.on.aws';
const docs = { tickets: { 'tickets/WR2026_90': { id: 'WR2026_90', wr: 'WR2026_90', uid: 'WR2026_90', name: 'Sample Work Request', workgroup: 'Sample CoP', facilitator: 'Kellie Stoll', workType: 'Initiative', reqType: 'New', stage: 'work', state: 'active', stageSince: '2026-10-01', dates: { submitted: '2026-09-01' }, history: [] } } };
/* the shared Back button (CN-033): served from the live copy, as the MMS loads it */
let BACKJS = ''; try { const r = await fetch('https://resources.mismo.org/assets/back.js', { cache: 'no-store' }); if (r.ok) BACKJS = await r.text(); } catch (e) {}
BACKJS ? pass('got the live /assets/back.js') : fail('could not get the live /assets/back.js');
const browser = await chromium.launch(); const page = await browser.newPage(); const errs = [];
page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
const fake = async r => { const u = new URL(r.request().url());
  if (u.origin === RELAY) { const name = decodeURIComponent(u.pathname.split('/').pop()); const m = r.request().method();
    if (m === 'GET') { const coll = name.replace(/-\d{4}$|-other$/, ''); const d = name === 'tickets-2026' ? docs.tickets : {};
      return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ data: { docs: d }, sha: 'x' }) }); }
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ sha: 'y' }) }); }
  if (u.host === 'resources.mismo.org') {
    if (u.pathname === '/mms/' || u.pathname === '/mms/index.html') return r.fulfill({ contentType: 'text/html', body: read('mms/index.html') });
    if (u.pathname === '/mms/mms-door.js') return r.fulfill({ contentType: 'application/javascript', body: read('mms/mms-door.js') });
    if (u.pathname === '/assets/back.js') return r.fulfill({ contentType: 'application/javascript', body: BACKJS });
    if (u.pathname === '/assets/session.js') return r.fulfill({ contentType: 'application/javascript', body: "window.ResourcesSession={token:()=>'t',current:()=>({name:'Sam Staff',email:'sam@mismo.org'}),role:()=>'admin',canEdit:()=>true,requireAccess:()=>Promise.resolve('admin'),signIn:()=>new Promise(()=>{}),signOut:()=>{},onChange:()=>{}};" });
    return r.fulfill({ status: 404, body: '' }); }
  return r.fulfill({ status: 200, contentType: 'text/plain', body: '' }); };
await page.route('**/*', fake);
await page.goto('https://resources.mismo.org/mms/');
/* poll with evaluate (waitForFunction can trip the page safety list's no-eval rule in some browser versions) */
let opened = false; for (let i = 0; i < 60 && !opened; i++) { opened = await page.evaluate(() => !!(window.__mms && window.__mms.ready)).catch(() => false); if (!opened) await page.waitForTimeout(500); }
opened ? pass('the MMS opens') : fail('the MMS did not finish opening');
const views = await page.evaluate(() => [...document.querySelectorAll('#nav button[data-hq]')].map(b => b.dataset.hq)).catch(() => []);
for (const v of views) { await page.evaluate(v => document.querySelector('#nav button[data-hq="' + v + '"]').click(), v); await page.waitForTimeout(300); }
views.length ? pass(`every screen opened (${views.length})`) : fail('no screens found');
/* 5) the browser's Back button (CN-033): two menu pages and Back returns to the first, Forward goes again; Back closes an
   open work request panel and stays on the page; a panel closed with its X leaves no step, so Back goes to the page before */
if (BACKJS) { try {
  await page.goto('https://resources.mismo.org/mms/');
  let ok = false; for (let i = 0; i < 60 && !ok; i++) { ok = await page.evaluate(() => !!(window.__mms && window.__mms.ready && window.MismoBack)).catch(() => false); if (!ok) await page.waitForTimeout(500); }
  await page.waitForTimeout(1200);
  const cur = () => page.evaluate(() => { const b = document.querySelector('#nav button[data-hq][aria-current]'); return b ? b.dataset.hq : ''; });
  const pane = () => page.evaluate(() => !!document.querySelector('#panel.on'));
  const nav = async v => { await page.click('#nav button[data-hq="' + v + '"]'); await page.waitForTimeout(500); };
  const back = async () => { await page.goBack({ waitUntil: 'commit' }).catch(() => {}); await page.waitForTimeout(700); };
  const fwd = async () => { await page.goForward({ waitUntil: 'commit' }).catch(() => {}); await page.waitForTimeout(700); };
  await nav('board'); await nav('all');
  await back(); (await cur()) === 'board' ? pass('Back returns to the page before') : fail('Back after two pages shows ' + (await cur()) + ', not board');
  await fwd(); (await cur()) === 'all' ? pass('Forward goes again') : fail('Forward shows ' + (await cur()) + ', not all');
  const card = '#main [data-open]';
  if (await page.$(card)) {
    await page.click(card, { timeout: 5000 }); await page.waitForTimeout(600);
    if (!(await pane())) fail('a work request panel did not open');
    await back(); !(await pane()) && (await cur()) === 'all' ? pass('Back closes the open panel and stays on the page') : fail(`Back with a panel open: panel ${await pane() ? 'still open' : 'closed'}, page ${await cur()}`);
    await page.click(card, { timeout: 5000 }); await page.waitForTimeout(600);
    await page.click('#panel #pclose:visible, #panel #pclose2:visible', { timeout: 5000 }); await page.waitForTimeout(700);
    await back(); !(await pane()) && (await cur()) === 'board' ? pass('a panel closed with its X leaves no step: Back goes to the page before') : fail(`Back after closing a panel with X: page ${await cur()}, panel ${await pane() ? 'open' : 'closed'}`);
  } else fail('no work request card on All Work to open');
} catch (e) { fail('the Back button check stopped: ' + e.message); } }
/* 6) accessibility (CN-240, mms-a11y): axe-core scans every screen in light and dark, the work request panel and each of
   its tabs, for WCAG 2.1 A and AA problems (labels and names, contrast, keyboard use, ARIA); any problem fails the check.
   The scan runs in its own browser tab that skips the page safety list, only so the scanner can be added to the page.
   Then a keyboard check: Tab reaches the left menu, Enter opens a screen, Enter opens a work request, Escape closes it. */
try {
  let axePath; try { axePath = req.resolve('axe-core/axe.min.js'); } catch (e) { execFileSync('npm', ['install', '--no-save', 'axe-core@4.10.2'], { stdio: 'pipe' }); axePath = req.resolve('axe-core/axe.min.js'); }
  const AXE = fs.readFileSync(axePath, 'utf8');
  const RULES = { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }, resultTypes: ['violations'] };
  const settle = p => p.evaluate(() => Promise.race([Promise.all(document.getAnimations().filter(a => { const t = a.effect && a.effect.getComputedTiming(); return t && isFinite(t.endTime); }).map(a => a.finished.catch(() => {}))), new Promise(r => setTimeout(r, 3000))]));
  const found = []; let scanned = 0;
  const scan = async (p, where, sel) => { await settle(p); scanned++;
    const res = await p.evaluate(([s, o]) => axe.run(s ? document.querySelector(s) : document, o), [sel || '', RULES]);
    for (const v of res.violations) for (const n of v.nodes.slice(0, 3)) found.push(`${where}: ${v.id} (${v.help}) at ${n.target.join(' ')}${/contrast/.test(v.id) ? ' ' + ((n.any[0] || {}).message || '').replace(/\. Expected.*/, '') : ''}`); };
  for (const theme of ['light', 'dark']) {
    const ctx = await browser.newContext({ bypassCSP: true }); const p = await ctx.newPage(); await p.route('**/*', fake);
    await p.addInitScript(t => { try { localStorage.setItem('mismo.portal.theme', t); } catch (e) {} }, theme);
    await p.goto('https://resources.mismo.org/mms/');
    let ok = false; for (let i = 0; i < 60 && !ok; i++) { ok = await p.evaluate(() => !!(window.__mms && window.__mms.ready)).catch(() => false); if (!ok) await p.waitForTimeout(500); }
    if (!ok) { fail(`accessibility (${theme}): the MMS did not open`); await ctx.close(); continue; }
    await p.waitForTimeout(800); await p.addScriptTag({ content: AXE });
    for (const v of views) { await p.evaluate(v => document.querySelector('#nav button[data-hq="' + v + '"]').click(), v); await p.waitForTimeout(400); await scan(p, `${theme}, ${v}`); }
    await p.evaluate(() => document.querySelector('#nav button[data-hq="all"]').click()); await p.waitForTimeout(500);
    if (await p.$('#main [data-open]')) { await p.click('#main [data-open]'); await p.waitForTimeout(1200);
      const tabs = await p.evaluate(() => [...document.querySelectorAll('#panel .wh-tabs [data-ptab]')].map(b => b.dataset.ptab));
      for (const t of tabs) { await p.click(`#panel .wh-tabs [data-ptab="${t}"]`); await p.waitForTimeout(400); await scan(p, `${theme}, work request panel, ${t}`, '#panel'); }
      if (!tabs.length) await scan(p, `${theme}, work request panel`, '#panel');
    } else fail(`accessibility (${theme}): no work request to open`);
    await ctx.close(); }
  found.length ? fail(`accessibility: ${found.length} problem(s) in ${scanned} scans: ` + found.slice(0, 12).join(' | ')) : pass(`accessibility: no problems in ${scanned} scans (every screen in light and dark, the work request panel and its tabs)`);
  /* keyboard use, on the real page (page safety list on) */
  await page.goto('https://resources.mismo.org/mms/');
  let ok = false; for (let i = 0; i < 60 && !ok; i++) { ok = await page.evaluate(() => !!(window.__mms && window.__mms.ready)).catch(() => false); if (!ok) await page.waitForTimeout(500); }
  await page.waitForTimeout(800);
  let onNav = false; for (let i = 0; i < 40 && !onNav; i++) { await page.keyboard.press('Tab'); onNav = await page.evaluate(() => !!(document.activeElement && document.activeElement.matches('#nav button[data-hq]'))); }
  if (!onNav) fail('keyboard: Tab never reaches the left menu');
  else { await page.focus('#nav button[data-hq="all"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
    const cur = await page.evaluate(() => { const b = document.querySelector('#nav button[data-hq][aria-current]'); return b ? b.dataset.hq : ''; });
    cur === 'all' ? pass('keyboard: Tab reaches the left menu and Enter opens a screen') : fail('keyboard: Enter on All Work in the menu shows ' + cur);
    const card = await page.$('#main [data-open]');
    if (card) { await card.focus(); const focusable = await page.evaluate(() => document.activeElement && document.activeElement.matches('#main [data-open]'));
      await page.keyboard.press('Enter'); await page.waitForTimeout(700); const opened = await page.evaluate(() => !!document.querySelector('#panel.on'));
      await page.keyboard.press('Escape'); await page.waitForTimeout(700); const closed = await page.evaluate(() => !document.querySelector('#panel.on'));
      focusable && opened && closed ? pass('keyboard: a work request opens with Enter and closes with Escape') : fail(`keyboard: work request card focusable ${focusable}, Enter opened ${opened}, Escape closed ${closed}`); }
    else fail('keyboard: no work request card on All Work'); }
} catch (e) { fail('the accessibility check stopped: ' + e.message); }
const blocked = await page.evaluate(() => (window.__mmsErrs || []).map(e => e.msg)).catch(() => []);
const all = [...new Set([...errs, ...blocked])].filter(m => !/Failed to fetch|NetworkError/.test(m));
all.length ? fail('errors on the page: ' + all.slice(0, 5).join(' | ')) : pass('no errors on any screen');
await browser.close();
console.log(bad ? `${bad} check(s) FAILED` : 'ALL CHECKS PASS'); process.exit(bad ? 1 : 0);
