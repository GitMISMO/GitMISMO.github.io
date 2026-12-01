// Summit Agenda PDF (Dec 1, 2026, Jonna): the "Download the Agenda (PDF)" button on www.mismo.org/events/agenda
// opens resources.mismo.org/summit-agenda/agenda.pdf, which this script builds from what the live Summit Agenda
// page shows (Summit HQ's Schedule and General Sessions, merged with the page's typed descriptions and sponsors),
// so the PDF always matches the page. It writes a new PDF only when the agenda content changed.
// Runs in GitHub Actions (.github/workflows/summit-agenda-pdf.yml) after each Summit Agenda Feed run and on a
// weekday backup schedule. Reads only public pages and files; no emails, notes or contacts.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { chromium } from 'playwright';

const PAGE = 'https://www.mismo.org/events/agenda';
const OUT = 'summit-agenda/agenda.pdf';
const META = 'summit-agenda/agenda-pdf.json';
const DESC_MAX = 260;
const TEMPLATE = '2026-12-01b'; // change this when the PDF layout changes, so the next run rebuilds it

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; } };
const readJSON = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } };
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

function shortDesc(s) {
  s = String(s || '').replace(/\s+/g, ' ').trim();
  if (s.length <= DESC_MAX) return s;
  const cut = s.slice(0, DESC_MAX);
  const dot = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  return dot > DESC_MAX * 0.45 ? cut.slice(0, dot + 1) : cut.replace(/\s+\S*$/, '') + '…';
}

// Runs inside the agenda page.
function EXTRACT() {
  const T = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  const hrefs = (root, sel) => [...root.querySelectorAll(sel)].map((a) => a.href).filter(Boolean);
  const days = [...document.querySelectorAll('.agd-dayhead[id^="day-"]')].map((h) => {
    const wrap = h.nextElementSibling;
    const items = [];
    if (wrap && /agd-wrap/.test(wrap.className)) {
      for (const k of wrap.children) {
        if (/agd-break/.test(k.className)) {
          items.push({ kind: 'break', time: T(k.querySelector('b')), title: T(k.querySelector('strong')), room: T(k.querySelector('.agd-room')), sponsors: hrefs(k, '.agd-bsp a, .agd-sp a') });
        } else if (/agd-block/.test(k.className)) {
          const cards = [...k.querySelectorAll('.agd-card')].map((c) => ({
            type: T(c.querySelector('.agd-hl')), time: T(c.querySelector('.agd-time')), room: T(c.querySelector('.agd-where')),
            title: T(c.querySelector('h3')), desc: T(c.querySelector('.agd-topmain > p')), tentative: !!c.querySelector('.agd-tent'),
            people: [...c.querySelectorAll('.agd-spk')].map((s) => ({ name: T(s.querySelector('b')), line: T(s.querySelector('em')) })),
            sponsors: hrefs(c, '.agd-sp a'),
          }));
          items.push({ kind: 'block', gs: !!k.getAttribute('data-mm-gs'), cards });
        }
      }
    }
    return { id: h.id, kick: T(h.querySelector('.agd-daykick')), date: T(h.querySelector('h2')), sub: T(h.querySelector('p')), items };
  });
  return { days, text: document.querySelector('#MPContentArea') ? T(document.querySelector('#MPContentArea')).slice(0, 4000) : '' };
}

function pickSummit(feed, pageText) {
  const ids = Object.keys((feed && feed.summits) || {});
  if (!ids.length) return null;
  if (ids.length === 1) return feed.summits[ids[0]];
  const t = norm(pageText);
  for (const id of ids) { const s = feed.summits[id]; if ((s.dates && t.includes(norm(s.dates))) || (s.city && t.includes(norm(s.city)))) return s; }
  return null;
}

function sponsorNames(summitName) {
  const m = /(\d{4})\s+(\w+)\s+Summit/i.exec(summitName || '');
  const f = m ? readJSON('sponsors/' + m[2].toLowerCase() + '-' + m[1] + '.json') : null;
  const map = new Map();
  for (const s of (f && f.sponsors) || []) { const h = host(s.url); if (h) map.set(h, s.name); }
  return (urls) => [...new Set(urls.map((u) => map.get(host(u))).filter(Boolean))];
}

function logoSymbol() {
  const t = fs.existsSync('site-chrome/mm-footer.js') ? fs.readFileSync('site-chrome/mm-footer.js', 'utf8') : '';
  const m = /<symbol id=\\?"mismo-logo\\?"[\s\S]*?<\/symbol>/.exec(t);
  if (!m) return '';
  // Inline, with plain colors: Chrome's PDF printing drops var() in SVG fill attributes and <use> of a hidden symbol.
  return m[0].replace(/\\"/g, '"').replace(/\\'/g, "'").replace(/\\n/g, ' ')
    .replace(/fill="var\(--logo-body,[^)]*\)"/g, 'fill="#0d314c"').replace(/fill="var\(--logo-s,[^)]*\)"/g, 'fill="#74bfeb"')
    .replace(/^<symbol id="mismo-logo"/, '<svg class="wm" role="img" aria-label="MISMO" xmlns="http://www.w3.org/2000/svg"').replace(/<\/symbol>$/, '</svg>');
}

function fmtDays(days) {
  const d = (days || []).map((x) => new Date(x + 'T12:00:00Z')).filter((x) => !isNaN(x));
  if (!d.length) return '';
  const wd = d.map((x) => x.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }));
  return wd.length > 2 ? wd[0] + ' to ' + wd[wd.length - 1] : wd.join(' and ');
}

function render(s, days, names, symbol, asOf) {
  const logo = symbol || '<b class="wmtext">MISMO</b>';
  const row = (c) => {
    const sp = names(c.sponsors);
    const people = c.people.length ? '<div class="ppl">' + c.people.map((p) => '<span><b>' + esc(p.name) + '</b>' + (p.line ? ', ' + esc(p.line) : '') + '</span>').join('') + '</div>' : '';
    return '<tr><td class="tm">' + esc(c.time) + '</td><td class="ss">' +
      (c.type ? '<span class="tag">' + esc(c.type) + '</span>' : '') + (c.tentative ? '<span class="tag tent">Tentative</span>' : '') +
      '<div class="ti">' + esc(c.title) + '</div>' + (c.desc ? '<div class="ds">' + esc(shortDesc(c.desc)) + '</div>' : '') + people +
      (sp.length ? '<div class="sp">Sponsored by ' + esc(sp.join(', ')) + '</div>' : '') + '</td><td class="rm">' + esc(c.room) + '</td></tr>';
  };
  const brk = (b) => {
    const sp = names(b.sponsors);
    return '<tr class="brk"><td class="tm">' + esc(b.time) + '</td><td class="ss"><div class="ti">' + esc(b.title) + '</div>' +
      (sp.length ? '<div class="sp">Sponsored by ' + esc(sp.join(', ')) + '</div>' : '') + '</td><td class="rm">' + esc(b.room) + '</td></tr>';
  };
  const dayHtml = days.map((d, i) => '<section class="day' + (i ? ' nb' : '') + '"><div class="dh"><div class="kick">' + esc(d.kick) + '</div><h2>' + esc(d.date) + '</h2>' +
    (d.sub ? '<p>' + esc(d.sub) + '</p>' : '') + '</div><table><colgroup><col class="c1"><col><col class="c3"></colgroup><thead><tr><th>Time</th><th>Session</th><th>Room</th></tr></thead><tbody>' +
    d.items.map((it) => (it.kind === 'break' ? brk(it) : it.cards.map(row).join(''))).join('') + '</tbody></table></section>').join('');
  const lounges = (s.lounges || []).map((l) => '<li><b>' + esc(l.title) + '</b>' + (l.room ? ' · ' + esc(l.room) : '') + (fmtDays(l.days) ? ' · ' + esc(fmtDays(l.days)) : '') + (l.desc ? '<br><span>' + esc(l.desc) + '</span>' : '') + '</li>').join('');
  const w = s.wifi;
  const wifi = w && w.network ? '<li><b>Wi-Fi</b> · Network: ' + esc(w.network) + (w.password ? ' · Password: ' + esc(w.password) : '') + (w.sponsor ? ' · Sponsored by ' + esc(w.sponsor) : '') + (w.note ? '<br><span>' + esc(w.note) + '</span>' : '') + '</li>' : '';
  const extra = lounges || wifi ? '<section class="extra"><h3>Throughout the Summit</h3><ul>' + wifi + lounges + '</ul></section>' : '';
  return '<!doctype html><html><head><meta charset="utf-8"><title>' + esc(s.name) + ' Agenda</title>' +
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&display=swap">' +
    '<style>@page{size:Letter;margin:0.5in 0.5in 0.65in}*{box-sizing:border-box}body{margin:0;font-family:"IBM Plex Sans",-apple-system,"Segoe UI",Arial,sans-serif;color:#0d314c;font-size:9.2pt;line-height:1.38;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
    '.mast{background:#0d314c;border-radius:8px;padding:18px 22px;display:flex;align-items:center;gap:18px;color:#fff}.plate{background:#fff;border-radius:6px;padding:7px 10px;line-height:0}.wm{height:22px;width:auto}.wmtext{color:#0d314c;font-size:18px;line-height:1}' +
    '.mast .rule{width:1px;align-self:stretch;background:rgba(116,191,235,.45)}.mast h1{margin:0;font-size:19pt;line-height:1.1;font-weight:700}.mast .sub{color:#a9d8f3;font-size:10pt;margin-top:3px}' +
    '.note{color:#456179;font-size:8.3pt;margin:9px 2px 0}.day{margin-top:16px}.day.nb{break-before:page;margin-top:0}.dh{border-bottom:2px solid #74bfeb;padding-bottom:6px;margin-bottom:6px}' +
    '.kick{font-size:8pt;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:#1a8fe3}.dh h2{margin:1px 0 0;font-size:15pt;line-height:1.2}.dh p{margin:2px 0 0;color:#456179;font-size:9pt}' +
    'table{width:100%;border-collapse:collapse}col.c1{width:1.15in}col.c3{width:1.35in}thead th{text-align:left;font-size:7.5pt;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#7794aa;padding:4px 6px;border-bottom:1px solid #dae7f3}' +
    'tr{break-inside:avoid}td{vertical-align:top;padding:6px 6px;border-bottom:1px solid #e8eff6}td.tm{font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums}td.rm{color:#456179}' +
    '.tag{display:inline-block;background:#e4f2fb;color:#14486e;border-radius:4px;padding:1px 6px;font-size:7.3pt;font-weight:600;letter-spacing:.03em;margin:0 5px 2px 0}.tag.tent{background:#fff4d6;color:#7a5200}' +
    '.ti{font-weight:600;font-size:9.6pt}.ds{color:#456179;font-size:8.4pt;margin-top:1px}.ppl{margin-top:2px;font-size:8.2pt;color:#456179}.ppl span{display:block}.ppl b{color:#0d314c;font-weight:600}.sp{margin-top:2px;font-size:8pt;color:#1a8fe3;font-weight:500}' +
    'tr.brk td{background:#f3f7fb;padding-top:4px;padding-bottom:4px}tr.brk .ti{font-weight:500;font-style:italic;font-size:9pt}' +
    '.extra{margin-top:16px;break-inside:avoid;border:1px solid #dae7f3;border-left:4px solid #1a8fe3;border-radius:8px;padding:10px 14px}.extra h3{margin:0 0 4px;font-size:11pt}.extra ul{margin:0;padding-left:16px}.extra li{margin:3px 0}.extra li span{color:#456179;font-size:8.4pt}' +
    '</style></head><body>' +
    '<header class="mast"><div class="plate">' + logo + '</div><div class="rule"></div><div><h1>' + esc(s.name) + ' Agenda</h1><div class="sub">' + esc([s.dates, s.city].filter(Boolean).join(' · ')) + '</div></div></header>' +
    '<p class="note">As of ' + esc(asOf) + '. Times and rooms can change; the latest agenda is always at mismo.org/events/agenda.</p>' +
    dayHtml + extra + '</body></html>';
}

async function main() {
  const feed = readJSON('summit-agenda/agenda.json');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto(PAGE + '?pdf=' + Date.now(), { waitUntil: 'networkidle', timeout: 120000 });
    await page.waitForSelector('.agd-dayhead[id^="day-"]', { timeout: 60000 });
    await page.waitForFunction(() => {
      const w = [...document.querySelectorAll('.agd-dayhead[id^="day-"]')].map((h) => h.nextElementSibling);
      return w.length > 0 && w.every((x) => x && x.getAttribute('data-mm-grid'));
    }, null, { timeout: 45000 }).catch(() => console.log('::warning::The page did not mark every day as updated from Summit HQ; using what it shows.'));
    await page.waitForTimeout(3000);
    const got = await page.evaluate(EXTRACT);
    const days = got.days.filter((d) => d.items.length);
    if (!days.length) throw new Error('The agenda page showed no days; nothing written.');
    const s = pickSummit(feed, got.text) || { name: 'MISMO Summit', dates: '', city: '' };
    const content = { summit: { name: s.name, dates: s.dates, city: s.city, lounges: s.lounges || [], wifi: s.wifi || null }, days };
    const hash = crypto.createHash('sha256').update(TEMPLATE + JSON.stringify(content)).digest('hex');
    const prev = readJSON(META);
    if (prev && prev.hash === hash && fs.existsSync(OUT) && !process.env.FORCE_PDF) { console.log('Agenda PDF: no change.'); return; }
    const asOf = new Date().toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'long', day: 'numeric', year: 'numeric' });
    const html = render(content.summit, days, sponsorNames(s.name), logoSymbol(), asOf);
    const doc = await browser.newPage();
    await doc.setContent(html, { waitUntil: 'networkidle', timeout: 60000 });
    await doc.evaluate(() => document.fonts.ready);
    const foot = '<div style="width:100%;padding:0 0.5in;font-family:Helvetica,Arial,sans-serif;font-size:7.5px;color:#7794aa;display:flex;justify-content:space-between">' +
      '<span>' + esc(s.name) + ' Agenda · As of ' + esc(asOf) + ' · mismo.org/events/agenda</span><span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>';
    await doc.pdf({ path: OUT, format: 'Letter', printBackground: true, displayHeaderFooter: true, headerTemplate: '<div></div>', footerTemplate: foot, margin: { top: '0.5in', bottom: '0.65in', left: '0.5in', right: '0.5in' } });
    fs.writeFileSync(META, JSON.stringify({ hash, updated: new Date().toISOString(), summit: s.name, days: days.length, sessions: days.reduce((n, d) => n + d.items.reduce((m, it) => m + (it.kind === 'break' ? 1 : it.cards.length), 0), 0) }, null, 1) + '\n');
    console.log('Agenda PDF written: ' + s.name + ', ' + days.length + ' days.');
  } finally { await browser.close(); }
}

main().catch((e) => { console.error(e); process.exit(1); });
