// MBA Accounting Desk checks. Run with:  npm test   (from accounting-desk/; or: node tests/run.js)
// Every check opens the page against a pretend relay with sample data, so nothing real is read.
// The run fails (exit code 1) if any check fails; GitHub then emails the person who saved the change.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { chromium } = require('playwright');
const { open, ROOT, clock } = require('./harness');
/* Sample dates come from the checks' own clock (TEST_TODAY in harness.js), never from today's date (CN-273) */
const thisMonth = () => clock().toISOString().slice(0, 7);
const fyOf = m => 'FY' + (+m.slice(0, 4) + (+m.slice(5, 7) >= 10 ? 1 : 0));   /* MISMO's year runs October to September */

const results = [];
const only = process.argv.slice(2);
async function check(name, fn) {
  if (only.length && !only.some(o => name.toLowerCase().includes(o.toLowerCase()))) return;
  try { await fn(); results.push({ name, ok: true }); console.log('  PASS  ' + name); }
  catch (e) { results.push({ name, ok: false, why: e.message }); console.log('  FAIL  ' + name + '\n        ' + String(e.message).split('\n').join('\n        ')); }
}
function expect(cond, msg) { if (!cond) throw new Error(msg); }
const noErrors = errs => expect(!errs.length, 'Page errors:\n' + errs.join('\n'));

(async () => {
  const browser = await chromium.launch();
  const opts = o => Object.assign({ browser }, o || {});
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

  /* 1. Every script on the page reads as valid JavaScript */
  await check('Every page script parses', async () => {
    const bad = []; const re = /<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g; let m, i = 0;
    while ((m = re.exec(html))) { i++; try { new vm.Script(m[2], { filename: 'index.html script ' + i }); } catch (e) { bad.push('script ' + i + ': ' + e.message); } }
    expect(!bad.length, bad.join('\n'));
  });

  /* 2. The shared Back helper is loaded right after session.js, and never copied or replaced here (CN-033) */
  await check('Back helper is loaded from /assets/back.js right after session.js', async () => {
    expect(/<script src="\/assets\/session\.js"><\/script>\n<script src="\/assets\/back\.js"><\/script>/.test(html), 'the /assets/back.js line is not right after the /assets/session.js line');
    expect(!/history\.pushState/.test(html), 'the page makes its own history steps (history.pushState); leave that to /assets/back.js');
    expect(!fs.existsSync(path.join(ROOT, 'back.js')), 'a copy of back.js is in accounting-desk/; use the shared one');
  });

  /* 3. The browser's Back button: it closes the panel, then goes to the last page you were on (CN-033, Nov 25) */
  await check('Back button: closes the panel, then returns to the last page', async () => {
    const s = await open(opts());
    const state = () => s.page.evaluate(() => ({
      tab: (document.querySelector('.hq nav button[data-hq][aria-current]') || {}).dataset?.hq || '',
      pane: document.getElementById('pane').classList.contains('on'), helper: !!window.MismoBack }));
    expect((await state()).helper, 'the shared Back helper (/assets/back.js) did not load');
    const go = async tab => { await s.page.click('.hq nav button[data-hq="' + tab + '"]'); await s.page.waitForTimeout(1200); };
    const back = async () => { await s.page.evaluate(() => history.back()); await s.page.waitForTimeout(1200); };
    const start = (await state()).tab;
    expect(start === 'overview', 'the desk should open on the Overview: ' + start);
    await go('help'); await go('close');
    let st = await state(); expect(st.tab === 'close', 'Monthly Close did not open: ' + JSON.stringify(st));
    await back(); st = await state(); expect(st.tab === 'help', 'Back from Monthly Close should land on Help: ' + JSON.stringify(st));
    await s.page.evaluate(() => history.forward()); await s.page.waitForTimeout(1200);
    st = await state(); expect(st.tab === 'close', 'Forward should go to Monthly Close again: ' + JSON.stringify(st));
    await back(); await back(); st = await state(); expect(st.tab === start, 'Back to where the desk opened (' + start + '): ' + JSON.stringify(st));
    /* a panel: Back closes it first and stays on the page */
    await go('close');
    const row = await s.page.$('#close-list tbody tr.go');
    expect(row, 'Monthly Close has no rows to open');
    await row.click(); await s.page.waitForTimeout(1000);
    expect((await state()).pane, 'a month did not open in the right-hand panel');
    await back(); st = await state();
    expect(!st.pane && st.tab === 'close', 'Back should close the panel and stay on Monthly Close: ' + JSON.stringify(st));
    await back(); st = await state(); expect(st.tab === start, 'Back after the panel should go to the page before Monthly Close: ' + JSON.stringify(st));
    /* closing the panel with its X doesn't leave a step behind */
    await go('close'); await (await s.page.$('#close-list tbody tr.go')).click(); await s.page.waitForTimeout(1000);
    expect((await state()).pane, 'a month did not open in the right-hand panel the second time');
    await s.page.click('#pane-x'); await s.page.waitForTimeout(800);
    expect(!(await state()).pane, 'the X did not close the panel');
    await back(); st = await state(); expect(st.tab === start, 'after closing the panel with X, Back should go straight to the page before: ' + JSON.stringify(st));
    noErrors(s.errs); await s.close();
  });

  /* 4. GitHub's hourly limit (CN-117): a forced 429 pauses every relay read, then the page loads on its own after */
  await check("GitHub's hourly limit: a 429 pauses reads, then the page loads on its own", async () => {
    const s = await open(opts({ hash: '#close', limit: 1, resetMs: 5000, wait: 2500 }));
    const say = () => s.page.evaluate(() => document.getElementById('v-close').textContent);
    expect(/short pause/.test(await say()), 'Monthly Close should say calmly that it is taking a short pause: ' + (await say()).slice(0, 200));
    expect(!/github|relay|limit|flow|job|feed/i.test(await say()), 'the waiting line should not name GitHub, the relay, limits, flows, jobs or feeds (CN-120): ' + (await say()).slice(0, 200));
    expect(s.relay.calls === 1, 'during the pause no other relay reads should go out (the quiet load of the other tabs too): ' + s.relay.calls + ' reads');
    await s.page.click('.hq nav button[data-hq="invoices"]'); await s.page.waitForTimeout(500);
    await s.page.click('.hq nav button[data-hq="close"]'); await s.page.waitForTimeout(500);
    expect(s.relay.calls === 1, 'changing page during the pause should not read the relay: ' + s.relay.calls + ' reads');
    await s.page.waitForTimeout(4500);
    expect(await s.page.$('#close-list tbody tr.go'), 'Monthly Close did not load on its own after the pause: ' + (await say()).slice(0, 200));
    expect(s.relay.calls === 2, 'after the pause, only the page shown should be read again: ' + s.relay.calls + ' reads');
    noErrors(s.errs); await s.close();
  });

  /* 5. No re-reads on a timer, on focus or in a hidden tab (CN-117): each file is read once per open */
  await check('Each relay file is read once per open, never on a timer or on focus', async () => {
    const s = await open(opts({ wait: 3000 }));
    const first = s.relay.calls;
    /* left alone, shown again or focused: nothing more is read */
    await s.page.evaluate(() => { window.dispatchEvent(new Event('focus')); document.dispatchEvent(new Event('visibilitychange')); });
    await s.page.waitForTimeout(3000);
    expect(s.relay.calls === first, 'the desk read the relay again on its own (timer, focus or visibility): ' + first + ' then ' + s.relay.calls);
    /* a file that loaded is never read again by changing pages (one that failed is tried again when its page opens) */
    for (const t of ['close', 'invoices', 'overview', 'close']) { await s.page.click('.hq nav button[data-hq="' + t + '"]'); await s.page.waitForTimeout(400); }
    expect(s.relay.names['accounting-desk/close.json'] === 1, 'Monthly Close was read more than once: ' + JSON.stringify(s.relay.names));
    noErrors(s.errs); await s.close();
  });

  /* 6. Overview tiles: a long figure ("September 2026", "$100,735") fits its tile, at desktop and phone widths (Dec 1, 2026) */
  await check('Overview tile figures fit their tiles at every width', async () => {
    const close = JSON.parse(JSON.stringify(require('./sample-data.json')['accounting-desk/close.json']));
    Object.assign(close.months[0], { month: '2026-09', label: 'September 2026' });
    const m = thisMonth(), w = '2026-12-01T12:00:00Z';
    const store = {
      'accounting-desk/close.json': close,
      'accounting-desk/receivables.json': { writtenAt: w, owedTotal: 100734.56, items: [{ key: 'a', company: 'A', invoicedOn: '2026-10-01', amount: 100734.56, status: 'Open' }] },
      'accounting-desk/invoices.json': { writtenAt: w, rows: [{ id: 'i', vendor: 'V', serviceMonth: '2026-10', amount: 382716, sentToAp: '2026-11-01', approved: '', paid: '' }] },
      'accounting-desk/members.json': { writtenAt: w, rows: [{ month: m, kind: 'New Member', paid: 5000 }] },
      'accounting-desk/iif.json': { writtenAt: w, rows: [{ fy: fyOf(m), month: m, company: 'C', amount: 1249380 }] },
    };
    for (const width of [1440, 1280, 1024, 900, 768, 390, 320]) {
      const s = await open(opts({ w: width, store }));
      const r = await s.page.evaluate(() => [...document.querySelectorAll('.ov-hero .tile')].map(t => {
        const b = t.querySelector('b'), tb = t.getBoundingClientRect(), bb = b.getBoundingClientRect();
        return { txt: b.textContent, cut: b.scrollWidth > b.clientWidth + 0.5, out: bb.right > tb.right + 0.5 };
      }));
      expect(r.length === 5, width + 'px: expected 5 tiles, saw ' + r.length);
      const bad = r.filter(x => x.cut || x.out);
      expect(!bad.length, width + 'px: figures that do not fit their tile: ' + bad.map(x => x.txt).join(', '));
      noErrors(s.errs); await s.close();
    }
  });

  /* 7. Every list in the details panel sorts by any column; rows only move (Dec 1, 2026) */
  await check('Details panel lists sort by any column', async () => {
    const m = thisMonth(), w = '2026-12-01T12:00:00Z';
    const pays = [
      { on: '2026-02-19', order: '6200002', product: 'Innovation Investment Fee', how: 'ACH', amount: 1000 },
      { on: '2026-11-03', order: '6200001', product: 'Corporate Membership', how: 'Visa', amount: 250.5 },
      { on: '2025-12-30', order: '6200003', product: 'Broker Membership', how: 'Check', amount: 12000 },
    ];
    const store = {
      'accounting-desk/members.json': { writtenAt: w, rows: [{ month: m, date: m + '-02', kind: 'New Member', company: 'Sample Co', companyId: '1', type: 'Corporate', level: '', how: '', order: '6200001', payments: pays, paid: 13250.5 }] },
    };
    const s = await open(opts({ store }));
    await s.page.click('.hq nav button[data-hq="members"]'); await s.page.waitForTimeout(1200);
    await s.page.click('#members-list tbody tr.go'); await s.page.waitForTimeout(800);
    const col = i => s.page.evaluate(i => [...document.querySelectorAll('#pane-b table')[0].tBodies[0].rows].map(r => r.cells[i].textContent), i);
    const press = async name => { await s.page.evaluate(n => [...document.querySelectorAll('#pane-b table')[0].querySelectorAll('thead .psort')].find(b => b.firstChild.textContent === n).click(), name); await s.page.waitForTimeout(150); };
    expect((await s.page.$$('#pane-b table thead .psort')).length === 5, 'the payments list headings are not sort buttons');
    await press('Amount'); expect((await col(4)).join('|') === '$12,000.00|$1,000.00|$250.50', 'Amount, largest first: ' + (await col(4)));
    await press('Amount'); expect((await col(4)).join('|') === '$250.50|$1,000.00|$12,000.00', 'Amount pressed again, smallest first: ' + (await col(4)));
    await press('Paid On'); expect((await col(0)).join('|') === 'Nov 3, 2026|Feb 19, 2026|Dec 30, 2025', 'Paid On, newest first: ' + (await col(0)));
    await press('Product'); await press('Product'); expect((await col(2)).join('|') === 'Broker Membership|Corporate Membership|Innovation Investment Fee', 'Product, A to Z: ' + (await col(2)));
    if (process.env.SHOT) await s.page.screenshot({ path: process.env.SHOT });
    noErrors(s.errs); await s.close();
  });

  /* 8. Approved Budget opens on the year MISMO Money is reporting, not simply the newest budget (Dec 4, 2026) */
  await check('Approved Budget opens on the year MISMO Money is reporting', async () => {
    const row = y => ({ key: 'Revenue > IIF', name: 'Innovation Investment Fund', section: 'Revenue', parent: '', months: Array(12).fill(1000 * (y - 2025)) });
    const yr = y => ({ year: y, approved: true, rows: [row(y)] });
    const title = async st => { const s = await open(opts({ store: st, hash: '#budget' }));
      await s.page.click('.hq nav button[data-hq="budget"]'); await s.page.waitForTimeout(1000);
      const t = await s.page.evaluate(() => (document.querySelector('#v-budget h1, #v-budget h2') || {}).textContent || document.getElementById('v-budget').textContent.slice(0, 120));
      noErrors(s.errs); await s.close(); return t; };
    let t = await title({ 'accounting-desk/budget.json': { years: [yr(2028), yr(2027)], reportingYear: 2027 } });
    expect(/FY 2027 Approved Budget/.test(t), 'with FY 2028 approved and FY 2027 still being reported it should open on FY 2027: ' + t);
    t = await title({ 'accounting-desk/budget.json': { years: [yr(2028), yr(2027)], reportingYear: 2028 } });
    expect(/FY 2028 Approved Budget/.test(t), 'once FY 2027 is final it should open on FY 2028: ' + t);
    t = await title({ 'accounting-desk/budget.json': { years: [yr(2028), yr(2027)] } });
    expect(/FY 2028 Approved Budget/.test(t), 'without the year, the newest budget as before: ' + t);
  });

  /* 9. IIF Payments and Sponsorships share a row on the Overview, with no blank space beside them; on a phone they stack (Jonna, Dec 5, 2026) */
  await check('IIF Payments and Sponsorships sit side by side, and stack on a phone', async () => {
    const m = thisMonth(), w = '2026-12-01T12:00:00Z';
    const store = {
      'accounting-desk/receivables.json': { writtenAt: w, owedTotal: 500, items: [{ key: 'a', company: 'A', invoicedOn: '2026-10-01', amount: 500, status: 'Open' }] },
      'accounting-desk/invoices.json': { writtenAt: w, rows: [{ id: 'i', vendor: 'V', serviceMonth: '2026-10', amount: 100, sentToAp: '2026-11-01', approved: '', paid: '' }] },
      'accounting-desk/members.json': { writtenAt: w, rows: [{ month: m, kind: 'New Member', paid: 5000 }] },
      'data/accounting/completions.json': { rows: [{ month: m, fee: 450, order: '1', paidOn: m + '-02', balance: 0 }] },
      'accounting-desk/iif.json': { writtenAt: w, rows: [{ fy: fyOf(m), month: m, company: 'C', amount: 16441 }], member360: { iif_lender_members: 1, iif_year: 2026, iif_paid_in_full: 501, iif_partly_paid: 45 } },
      'accounting-desk/sponsorships.json': { writtenAt: w, earnedThrough: '2026-11', rows: [{ type: 'Summit', company: 'S', group: 'Spring Summit', amount: 10000, mismo: 10000, earned: 0, toEarn: 10000, order: '2', months: [['2027-04', 10000]], payments: [] }] },
    };
    for (const width of [1440, 1280, 1024, 390]) {
      const s = await open(opts({ w: width, store }));
      const r = await s.page.evaluate(() => { const box = t => { const h = [...document.querySelectorAll('.ovcard h3')].find(x => x.textContent === t); return h && h.closest('.ovcard').getBoundingClientRect(); };
        const i = box('IIF Payments'), p = box('Sponsorships'); return i && p && { iy: i.top, py: p.top, ix: i.left, px: p.left, iw: i.width, pw: p.width }; });
      expect(r, width + 'px: IIF Payments or Sponsorships card is missing');
      if (width > 900) expect(Math.abs(r.iy - r.py) < 1 && r.px > r.ix && Math.abs(r.iw - r.pw) < 1, width + 'px: the two cards should share a row at the same width: ' + JSON.stringify(r));
      else expect(r.py > r.iy && Math.abs(r.px - r.ix) < 1, width + 'px: on a phone Sponsorships should sit under IIF Payments: ' + JSON.stringify(r));
      noErrors(s.errs); await s.close();
    }
  });

  /* 10. A find box searches all time, says so above the list, and clearing it goes back to the period showing (CN-300, Dec 6, 2026) */
  await check('Find boxes search all time and say so; clearing goes back to the period', async () => {
    const m = thisMonth(), w = '2026-12-01T12:00:00Z';
    const store = {
      'data/accounting/completions.json': { rows: [
        { month: '2025-10', completedOn: '2025-10-14', org: 'ICE Mortgage Technology', program: 'eClosing', fee: 450, order: '11', balance: 0 },
        { month: '2025-11', completedOn: '2025-11-03', org: 'Snapdocs', program: 'eClosing', fee: 450, order: '12', balance: 0 },
        { month: '2026-07', completedOn: '2026-07-20', org: 'PhoenixTeam', program: 'eNote', fee: 450, order: '13', balance: 0 },
        { month: m, completedOn: m + '-02', org: 'Recent Co', program: 'eNote', fee: 450, order: '14', balance: 0 }] },
      'accounting-desk/invoices.json': { writtenAt: w, rows: [
        { id: 'a', invoiceNo: 'A1', vendor: 'Oldvendor LLC', serviceMonth: '2025-10', amount: 100, status: 'Paid' },
        { id: 'b', invoiceNo: 'B1', vendor: 'Newvendor LLC', serviceMonth: '2026-11', amount: 100, status: 'Paid' }] },
      'accounting-desk/receivables.json': { writtenAt: w, owedTotal: 1000, items: [
        { key: 'a', company: 'Oldowe Bank', order: '21', invoicedOn: '2025-03-01', amount: 500, status: 'Open' },
        { key: 'b', company: 'Newowe Bank', order: '22', invoicedOn: m + '-01', amount: 500, status: 'Open' }] },
      'accounting-desk/members.json': { writtenAt: w, rows: [
        { month: '2025-11', kind: 'New Member', company: 'Oldmember Inc' }, { month: m, kind: 'Renewal', company: 'Newmember Inc' }] },
      'accounting-desk/iif.json': { writtenAt: w, rows: [
        { fy: 'FY2025', month: '2025-02', company: 'Oldlender', order: '31', amount: 100 }, { fy: fyOf(m), month: m, company: 'Newlender', order: '32', amount: 100 }], member360: {} },
      'accounting-desk/sponsorships.json': { writtenAt: w, earnedThrough: '2026-11', rows: [
        { type: 'Workgroup', start: '2025-04-01', end: '2025-04-30', company: 'Oldsponsor', group: 'Data Workgroup', amount: 1, mismo: 1, earned: 1, toEarn: 0, order: '41', months: [['2025-04', 1]], payments: [] },
        { type: 'Workgroup', start: m + '-01', end: m + '-28', company: 'Newsponsor', group: 'Data Workgroup', amount: 1, mismo: 1, earned: 1, toEarn: 0, order: '42', months: [[m, 1]], payments: [] }] },
    };
    const s = await open(opts({ store }));
    const go = async tab => { await s.page.click('.hq nav button[data-hq="' + tab + '"]'); await s.page.waitForTimeout(900); };
    const listed = tab => s.page.evaluate(t => document.getElementById(t + '-list').textContent, tab);
    const scope = tab => s.page.evaluate(t => { const p = document.getElementById(t + '-scope'); return p && !p.hidden ? p.textContent : ''; }, tab);
    const type = async (box, v) => { await s.page.fill('#' + box, v); await s.page.waitForTimeout(300); };
    await go('certs');
    expect(/Recent Co/.test(await listed('certs')) && !/Snapdocs/.test(await listed('certs')), 'Certifications should open on the current month');
    expect(!(await scope('certs')), 'no all-time line before anything is typed');
    for (const name of ['ICE', 'Snapdocs', 'PhoenixTeam']) {
      await type('certs-q', name);
      expect(new RegExp(name).test(await listed('certs')), 'searching ' + name + ' should find its completion from another month: ' + (await listed('certs')).slice(0, 200));
      expect(/Matches from all time/.test(await scope('certs')), 'the list should say the matches are from all time: ' + (await scope('certs')));
    }
    expect((await s.page.$('#certs-q')) && (await s.page.evaluate(() => document.activeElement && document.activeElement.id)) === 'certs-q', 'the find box should keep its place while typing');
    await type('certs-q', '');
    expect(/Recent Co/.test(await listed('certs')) && !/PhoenixTeam/.test(await listed('certs')) && !(await scope('certs')), 'clearing the box should go back to the current month');
    for (const [tab, box, old] of [['invoices', 'inv-q', 'Oldvendor'], ['ar', 'ar-q', 'Oldowe'], ['members', 'mem-q', 'Oldmember'], ['iif', 'iif-q', 'Oldlender'], ['wg', 'wg-q', 'Oldsponsor']]) {
      await go(tab);
      if (tab === 'ar' || tab === 'wg') { await s.page.click('[data-' + tab + '-period="month"]'); await s.page.waitForTimeout(300); }   /* these open on All Time */
      expect(!new RegExp(old).test(await listed(tab)), tab + ': the older row should not show before searching');
      await type(box, old);
      expect(new RegExp(old).test(await listed(tab)) && /Matches from all time/.test(await scope(tab)), tab + ': the search should find the older row and say all time: ' + (await listed(tab)).slice(0, 160));
      await type(box, '');
      expect(!new RegExp(old).test(await listed(tab)) && !(await scope(tab)), tab + ': clearing should go back to the period showing');
    }
    noErrors(s.errs); await s.close();
  });

  await browser.close();
  const failed = results.filter(r => !r.ok);
  console.log('\n' + (results.length - failed.length) + ' passed, ' + failed.length + ' failed');
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
