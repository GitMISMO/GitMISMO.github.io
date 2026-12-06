// Opens the MBA Accounting Desk in a headless browser with a pretend sign-in and a pretend save relay,
// so the page can be checked without touching the real data. Nothing here reaches MISMO.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

/* The checks' own clock (CN-273, Dec 6, 2026): no check depends on today's date. The page and the sample data both see
   TEST_TODAY (default Dec 6, 2026, noon ET); the clock still moves, so pauses and timers work as they do live.
   Prove it with the clock at a month-end and at Dec 31:  TEST_TODAY=2026-11-30T23:30:00-05:00 npm test  */
const TODAY = process.env.TEST_TODAY || '2026-12-06T12:00:00-05:00';
const OFFSET = Date.parse(TODAY) - Date.now();
if (isNaN(OFFSET)) throw new Error('TEST_TODAY is not a date: ' + TODAY);
const clock = () => new Date(Date.now() + OFFSET);
const CLOCK = `(function (off) { var D = Date; function F(a, b, c, d, e, f, g) { var n = arguments.length;
  if (!(this instanceof F)) return new D(D.now() + off).toString();
  return n === 0 ? new D(D.now() + off) : n === 1 ? new D(a) : new D(a, b, c === undefined ? 1 : c, d || 0, e || 0, f || 0, g || 0); }
  F.prototype = D.prototype; F.now = function () { return D.now() + off; }; F.UTC = D.UTC; F.parse = D.parse; window.Date = F; })(${OFFSET});`;

const SESSION = `window.ResourcesSession={current:()=>({email:'tester@example.org',name:'Test Person'}),
  token:()=>'t',canEdit:()=>false,role:()=>'viewer',requireAccess:()=>Promise.resolve(),signIn:()=>Promise.resolve(),
  onChange:()=>{},require:()=>Promise.resolve(),ready:Promise.resolve()};`;

/* the files the desk reads, keyed by their path after /file/ (sample-data.json) */
const SAMPLE = JSON.parse(fs.readFileSync(path.join(__dirname, 'sample-data.json'), 'utf8'));

async function open(opts = {}) {
  const browser = opts.browser || await chromium.launch();
  const page = await browser.newPage({ viewport: { width: opts.w || 1440, height: opts.h || 900 } });
  await page.addInitScript(CLOCK);
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  const store = Object.assign({}, SAMPLE, opts.store || {});
  const relay = { calls: 0, t0: clock().getTime(), names: {} };
  await page.route('**/*', async r => {
    const u = r.request().url();
    if (u.startsWith('http://desk.test/accounting-desk/')) return r.fulfill({ body: fs.readFileSync(path.join(ROOT, 'index.html')), contentType: 'text/html' });
    if (u.includes('/assets/session.js')) return r.fulfill({ contentType: 'application/javascript', body: SESSION });
    if (u.includes('/assets/back.js')) return r.fulfill({ contentType: 'application/javascript', body: await backJs() });
    if (u.includes('lambda-url')) {
      relay.calls++;
      /* opts.limit: answer the first N relay reads with GitHub's hourly limit (CN-117), resetting opts.resetMs from now */
      if (relay.calls <= (opts.limit || 0)) return r.fulfill({ status: 429, contentType: 'application/json',
        body: JSON.stringify({ error: 'RATE_LIMITED', message: 'API rate limit exceeded', resetAt: new Date(relay.t0 + (opts.resetMs || 4000)).toISOString() }) });
      const name = decodeURIComponent((u.split('/file/')[1] || '').split('?')[0]);
      relay.names[name] = (relay.names[name] || 0) + 1;
      if (!store[name]) return r.fulfill({ status: 404, contentType: 'application/json', body: '{"error":"NOT_FOUND"}' });
      return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ content: Buffer.from(JSON.stringify(store[name])).toString('base64') }) });
    }
    return r.abort();   /* fonts and anything else: not needed for the checks */
  });
  await page.goto('http://desk.test/accounting-desk/' + (opts.hash || ''));
  await page.waitForTimeout(opts.wait || 2500);
  return { page, errs, relay, close: () => page.close() };
}

/* The shared Back-button helper (resources.mismo.org/assets/back.js) is tested as it is live:
   MISMO_BACK can point at a local copy instead (for trying a change before it is published). */
let BACK = null;
async function backJs() {
  if (BACK !== null) return BACK;
  try {
    if (process.env.MISMO_BACK) BACK = fs.readFileSync(process.env.MISMO_BACK, 'utf8');
    else { const r = await fetch('https://resources.mismo.org/assets/back.js'); BACK = r.ok ? await r.text() : ''; }
  } catch (e) { BACK = ''; }
  return BACK;
}

module.exports = { open, ROOT, clock };
