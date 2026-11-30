// Membership Desk browser checks. Run with:  npm test   (in membership-desk/tests; or: node run.js [part of a check name])
// Every check opens the page against a pretend relay with made-up records, so nothing real is read or changed.
// The run fails (exit code 1) if any check fails. Page Checks (tools/desk.js check) run alongside these.
const { chromium } = require('playwright');
const { open, backJs } = require('./harness');

const results = [];
const only = process.argv.slice(2);
async function check(name, fn) {
  if (only.length && !only.some(o => name.toLowerCase().includes(o.toLowerCase()))) return;
  try { await fn(); results.push({ name, ok: true }); console.log('  PASS  ' + name); }
  catch (e) { results.push({ name, ok: false }); console.log('  FAIL  ' + name + '\n        ' + String(e.message).split('\n').join('\n        ')); }
}
function expect(cond, msg) { if (!cond) throw new Error(msg); }
const noErrors = (errs) => expect(!errs.length, 'Page errors:\n' + errs.join('\n'));

(async () => {
  const browser = await chromium.launch();

  /* 1. The desk opens on Home with the made-up set-ups, and nothing goes wrong */
  await check('Opens on Home with the set-ups waiting', async () => {
    const s = await open({ browser });
    const st = await s.page.evaluate(() => ({ tab: (document.querySelector('.hq nav button[aria-current]') || {}).dataset?.hq, rows: document.querySelectorAll('#v-home button.row').length }));
    expect(st.tab === 'home', 'Home is not the page showing: ' + JSON.stringify(st));
    expect(st.rows >= 1, 'no set-ups showed under Your To Do: ' + JSON.stringify(st));
    noErrors(s.errs); await s.close();
  });

  /* 2. The browser's Back button (Jonna, Nov 25, 2026; CN-033): it closes the panel, then goes to the last page you were on */
  await check('Back button: closes the panel, then returns to the last page', async () => {
    expect(await backJs(), 'could not read the live /assets/back.js');
    const s = await open({ browser });
    const state = () => s.page.evaluate(() => ({
      tab: (document.querySelector('.hq nav button[aria-current]') || {}).dataset?.hq || '',
      pane: document.getElementById('pane').classList.contains('on'),
      at: location.href, back: !!window.MismoBack }));
    const go = async t => { await s.page.click('.hq nav button[data-hq="' + t + '"]'); await s.page.waitForTimeout(600); };
    const back = async () => { await s.page.evaluate(() => history.back()); await s.page.waitForTimeout(1000); };
    let st = await state();
    expect(st.back, 'the shared Back helper (MismoBack) did not load');
    expect(st.tab === 'home', 'the desk did not open on Home: ' + JSON.stringify(st));
    const start = st.at;
    await go('pip'); await go('done');
    st = await state(); expect(st.tab === 'done', 'Completed did not open: ' + JSON.stringify(st));
    await back(); st = await state(); expect(st.tab === 'pip', 'Back from Completed should land on Payment in Process: ' + JSON.stringify(st));
    await s.page.evaluate(() => history.forward()); await s.page.waitForTimeout(1000);
    st = await state(); expect(st.tab === 'done', 'Forward should go to Completed again: ' + JSON.stringify(st));
    await back(); await back(); st = await state(); expect(st.tab === 'home', 'Back twice should land on Home: ' + JSON.stringify(st));
    expect(st.at === start, 'the address changed: ' + st.at);
    /* a set-up's panel: Back closes it first and stays on the page */
    await s.page.click('#v-home button.row'); await s.page.waitForTimeout(800);
    expect((await state()).pane, 'a set-up did not open in the right-hand panel');
    await back(); st = await state();
    expect(!st.pane && st.tab === 'home', 'Back should close the panel and stay on Home: ' + JSON.stringify(st));
    /* closing the panel with its X doesn't leave a step behind */
    await go('help'); await go('home');
    await s.page.click('#v-home button.row'); await s.page.waitForTimeout(800);
    await s.page.click('#pane-x'); await s.page.waitForTimeout(800);
    expect(!(await state()).pane, 'the X did not close the panel');
    await back(); st = await state(); expect(st.tab === 'help', 'after closing the panel with its X, Back should go straight to Help: ' + JSON.stringify(st));
    expect(st.at === start, 'the address changed: ' + st.at);
    noErrors(s.errs); await s.close();
  });

  /* 3. GitHub's hourly limit (CN-117, Nov 29, 2026): a set-up marked done when the relay answers 429 stays done on the page, a quiet line
     says it will save shortly, nothing is read while paused, and it saves on its own once the reset time passes */
  await check('Rate limit: a save that hits 429 is kept and saves after the pause', async () => {
    const opts = { browser, writable: true, limit: { n: 0, ms: 4000 } };
    const s = await open(opts);
    const before = await s.page.evaluate(() => window.__desk.todo().length);
    expect(before >= 1, 'no set-ups to mark done');
    opts.limit.n = 1;
    await s.page.evaluate(() => { const x = window.__desk.todo()[0]; window.__deskSave({ x, cid: '999', order: 'O-1', at: new Date().toISOString() }).then(() => { window.__savedOk = true; }, e => { window.__savedErr = String(e); }); });
    await s.page.waitForTimeout(1200);
    let st = await s.page.evaluate(() => ({ limited: window.__deskLimited(), note: (document.getElementById('rl-note') || {}).hidden === false ? document.getElementById('rl-note').textContent : '', ok: !!window.__savedOk, err: window.__savedErr || '' }));
    expect(opts.limit.hits === 1, 'the relay was called ' + opts.limit.hits + ' times while it said rate limited (expected 1)');
    expect(st.limited, 'the page did not pause after the 429');
    expect(/save shortly/.test(st.note), 'no quiet line saying it will save shortly: ' + JSON.stringify(st));
    expect(!/github|relay|limit/i.test(st.note), 'the quiet line names something in the background (CN-120): ' + JSON.stringify(st));
    expect(!st.ok && !st.err, 'the save finished or failed during the pause: ' + JSON.stringify(st));
    expect(!(opts.puts || []).length, 'something was sent during the pause');
    await s.page.waitForTimeout(6000);
    st = await s.page.evaluate(() => ({ ok: !!window.__savedOk, err: window.__savedErr || '', note: (document.getElementById('rl-note') || {}).hidden !== false }));
    expect(st.ok && !st.err, 'the kept save did not go through after the pause: ' + JSON.stringify(st));
    expect(st.note, 'the quiet line is still showing after the save went through');
    const items = (s.store.done && s.store.done.items) || [];
    expect(items.length === 1 && items[0].cid === '999', 'the saved done list is wrong: ' + JSON.stringify(items));
    noErrors(s.errs); await s.close();
  });

  /* 4. The desk reads its files once when it opens: no timer or focus re-reads of relay files (CN-117) */
  await check('Rate limit: no relay re-reads on a timer, on focus or when the tab shows again', async () => {
    const s = await open({ browser, settle: 10000 }); /* after the one-time weekly-cases read at 8 seconds */
    let n = 0; s.page.on('request', q => { if (q.url().includes('lambda-url')) n++; });
    await s.page.evaluate(() => { window.dispatchEvent(new Event('focus')); document.dispatchEvent(new Event('visibilitychange')); });
    await s.page.waitForTimeout(9000);
    expect(n === 0, n + ' relay calls after the desk opened');
    noErrors(s.errs); await s.close();
  });

  await browser.close();
  const failed = results.filter(r => !r.ok);
  console.log('\n' + (results.length - failed.length) + ' of ' + results.length + ' checks passed.');
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
