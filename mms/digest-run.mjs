/* MMS Daily Digest: the scheduled sender.
   Run by .github/workflows/mms-digest.yml every weekday afternoon. It reads the MMS,
   Meeting Trackers and Contractor HQ (formerly Service Orders) records straight from their private repositories,
   builds each facilitator's email with the same engine the MMS uses (mms/digest.js),
   and hands each one to the MMS email flow in Power Automate.

   It only sends when Settings > Daily Digest in the MMS says:
     - the digest is On,
     - "Sent By" is "The scheduled sender on GitHub",
     - today is a send day, it is the send hour (Eastern) or later, and today's digest has not gone yet.
   Two repository secrets switch it on; without them it says so and stops:
     MMS_DATA_TOKEN       a read-only GitHub token for mms-data, meeting-trackers-data and the so-*-data repositories
     MMS_MAIL_FLOW_URL    the MMS email flow's HTTP link (the same one in Settings > Notifications)
   Add DRY_RUN=1 to the run to build everything and send nothing. */
import { createRequire } from 'module';
import zlib from 'zlib';
const require = createRequire(import.meta.url);
const D = require('./digest.js');
const TOKEN = process.env.MMS_DATA_TOKEN, FLOW = process.env.MMS_MAIL_FLOW_URL, MAILKEY = process.env.MMS_MAIL_KEY || '', DRY = process.env.DRY_RUN === '1', FORCE = process.env.FORCE === '1';
if (!TOKEN) { console.log('Not switched on yet: add the MMS_DATA_TOKEN secret.'); process.exit(0); }

const SIZES = {};   /* how big each MMS data file is, for the System Health storage check */
async function gh(repo, path) {
  const r = await fetch(`https://api.github.com/repos/GitMISMO/${repo}/contents/${path}`, { headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/vnd.github.raw', 'User-Agent': 'mms-digest' } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`${repo}/${path}: ${r.status}`);
  const t = await r.text(); if (repo === 'mms-data') SIZES[path] = t.length;
  return JSON.parse(t);
}
const docsOf = (f, coll) => { const out = {}; Object.entries((f && f.docs) || {}).forEach(([p, v]) => { const [c, id] = p.split('/'); if (c === coll) out[id] = v; }); return out; };

const now = new Date(), et = D.et(now);
const cfgFile = await gh('mms-data', 'data/config.json');
const config = docsOf(cfgFile, 'config');
const settings = D.settings(config.digest);
if (!FORCE) {
  if (!settings.on) { console.log('The digest is off in Settings.'); process.exit(0); }
  if (settings.sender !== 'action') { console.log('Settings say the MMS sends the digest, not this scheduled sender.'); process.exit(0); }
  if (!settings.days.includes(et.dow)) { console.log('Not a send day.'); process.exit(0); }
  /* a day skipped in Settings (Skip Today's Email, Nov 20): nothing goes, and the day counts as done */
  if ((settings.skipDates || []).includes(et.ymd)) { console.log(`Skipped in Settings for ${et.ymd}: nothing sent.`); if (process.env.GITHUB_OUTPUT) { const fs = await import('fs'); fs.appendFileSync(process.env.GITHUB_OUTPUT, 'done=1\n'); fs.writeFileSync('.digest-done', new Date().toISOString()); } process.exit(0); }
  /* GitHub often runs scheduled jobs late or skips them, so send on the first run at or after the send hour.
     The workflow remembers a day once it is done, so later runs that day stop before reaching here. */
  const hm = h => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
  if (et.min < Math.round(settings.hour * 60)) { console.log(`Not the send time yet (now ${hm(et.min / 60)} ET, sending at ${hm(settings.hour)}).`); process.exit(0); }
}

/* the MMS */
const tickets = {};
const y = now.getFullYear();
for (const n of ['tickets-other', ...Array.from({ length: y - 2014 + 1 }, (_, i) => 'tickets-' + (2015 + i))]) Object.assign(tickets, docsOf(await gh('mms-data', `data/${n}.json`), 'tickets'));
const arch = docsOf(await gh('mms-data', 'data/arch.json'), 'arch');
const media = docsOf(await gh('mms-data', 'data/media.json'), 'media');
const cf = await gh('mms-data', 'data/comments.json');
const comments = cf ? (Array.isArray(cf.items) ? cf.items : Object.values(cf.docs || {})) : [];

/* Meeting Trackers */
let mt = null;
try {
  const KEY = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const h8 = s => { let h = 5381; s = String(s); for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return ('0000000' + h.toString(36)).slice(-8); };
  const safe = s => String(s).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-{3,}/g, '--').replace(/^-+|-+$/g, '') || 'x';
  const fname = s => { s = safe(s); return s.length <= 40 ? s : s.slice(0, 31).replace(/-+$/, '') + '-' + h8(s); };
  const groups = {}, sched = {}, logged = {};
  const base = await gh('meeting-trackers-data', 'data/baseline.json');
  if (base && base.doc && base.doc.z) {
    const B = JSON.parse(zlib.gunzipSync(Buffer.from(base.doc.z, 'base64')).toString('utf8'));
    const gks = B.groups.map(x => KEY(x[0]));
    B.groups.forEach((x, i) => { groups[gks[i]] = { name: x[0], archived: !!x[2], facilitator: x[3] || '' }; });
    Object.assign(sched, B.sched || {});
    B.meetings.forEach(m => { const k = gks[m[0]]; (logged[k] = logged[k] || {})[m[1]] = 1; });
  }
  const sd = await gh('meeting-trackers-data', 'data/sched.json');
  Object.entries(((sd && sd.docs['sched/all']) || {}).items || {}).forEach(([k, v]) => { sched[k] = v.removed ? { removed: true } : Object.assign({}, sched[k] || {}, v); });
  const gd = await gh('meeting-trackers-data', 'data/groups.json');
  Object.entries(((gd && gd.docs['groups/all']) || {}).items || {}).forEach(([k, v]) => { groups[k] = Object.assign({}, groups[k] || {}, v); });
  const idx = await gh('meeting-trackers-data', 'data/own-index.json');
  for (const p of Object.keys((idx && idx.docs) || {})) {
    const id = p.split('/')[1] || '', k = id.split('__')[0], yr = +id.split('__')[1];
    if (yr < y - 1 || !sched[k] || sched[k].removed || !sched[k].rule) continue;
    const f = await gh('meeting-trackers-data', `data/${fname('m-' + id)}.json`);
    Object.keys((f && f.doc && f.doc.items) || {}).forEach(dt => { (logged[k] = logged[k] || {})[dt] = 1; });
  }
  const G = {};
  Object.entries(sched).forEach(([k, v]) => { const g = groups[k] || {}; G[k] = { name: g.name || v.sheetName || k, fac: v.fac || g.facilitator || '', rule: v.rule, en: v.en, removed: !!v.removed, hold: !!g.hold, archived: !!g.archived }; });
  mt = { groups: G, logged };
} catch (e) { console.log('Meeting Trackers not read:', e.message); }

/* Contractor HQ (formerly Service Orders) hours: still read from the so-<company>-data repositories */
const hours = {};
const V = ['actualize', 'falcon', 'phoenix', 'trex', 'trudigital', 'vianteye'];
for (const p of ((config.people || {}).facilitators || [])) {
  const slug = String(p.name).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const known = (settings.hoursVendor || {})[p.name];
  search: for (const v of known ? [known, ...V.filter(x => x !== known)] : V) for (const fy of ['fy' + (y + 1), 'fy' + y]) {
    try { const f = await gh(`so-${v}-data`, `hours/${slug}-${fy}.json`); if (f && f.weeks) { hours[p.name] = f; break search; } } catch (e) { /* no access to that company's records */ }
  }
}

/* the MMS's own IM queue, so "your move" matches My Queue exactly (sent to IM = not the facilitator's move) */
const imq = docsOf(await gh('mms-data', 'data/imqueue.json'), 'imqueue');
const list = D.build({ now, tickets, process: config.process, people: config.people, arch, media, comments, mt, hours, imq, settings: config.digest });

/* each person's own email choices (My Email Choices in the MMS) */
const prefs = docsOf(await gh('mms-data', 'data/prefs.json'), 'prefs');
const pk = e => String(e || '').toLowerCase().replace(/[^a-z0-9_.-]/g, '_').slice(0, 80);
const wants = (e, k) => { const p = prefs[pk(e)]; return !(p && p.off && p.off[k]); };
for (const m of list) { m.to = m.to.filter(e => wants(e, 'digest')); m.cc = m.cc.filter(e => wants(e, 'digestCc')); }

/* anyone whose digest the MMS already sent today (Send Now, or the MMS sender) is skipped */
const mk = s => String(s).replace(/[^A-Za-z0-9_-]/g, '-').slice(0, 120);
const sentToday = new Set(), failedMail = [];
/* the month's shard by Eastern time and by UTC, and the month before (Dec 1, 2026: on the 1st the last week's emails are in last month's shard) */
const obMonths = (() => { const m = et.ymd.slice(0, 7), [y, mo] = m.split('-').map(Number), prev = mo === 1 ? `${y - 1}-12` : `${y}-${String(mo - 1).padStart(2, '0')}`; return [...new Set([m, prev, new Date().toISOString().slice(0, 7)])]; })();
for (const n of ['outbox', ...obMonths.map(m => 'outbox-' + m)]) {
  try { Object.values(docsOf(await gh('mms-data', `data/${n}.json`), 'outbox')).forEach(d => { if (d && d.status === 'Sent') sentToday.add(d.k || d.id); if (d && (d.status === 'Didn’t Send' || d.status === 'No Recipient') && now - Date.parse(d.triedAt || d.at || 0) < 7 * 864e5) failedMail.push(d); }); } catch (e) { console.log(`Could not read ${n}: ${e.message}`); }
}
const N = config.notify || {}, holdUntil = ('holdUntil' in N) ? N.holdUntil : '2026-11-20';
const HELD = !!holdUntil && et.ymd < holdUntil;   /* the Eastern date: the evening of Nov 19 is still Nov 19 */
if (HELD) console.log(`Email is on hold until ${holdUntil}: building the digests but not sending them. Staff see them in MMS Notifications as Held.`);
let sent = 0, failed = 0, want = 0;
async function post(m) {
  const body = JSON.stringify({ to: m.to.join(';'), cc: m.cc.join(';'), subject: m.subject, body: m.text, html: m.html, kind: m.kind || 'digest', key: MAILKEY });
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(FLOW, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-mms-key': MAILKEY }, body });
      if (r.ok) return true;
      console.log(`  The flow answered ${r.status}${i < 2 ? '; trying again' : ''}`);
      if (r.status < 500 && r.status !== 429) return false;
      const ra = +(r.headers.get('retry-after') || 0); await new Promise(res => setTimeout(res, Math.min(30, ra || 5 * (i + 1)) * 1000));
    } catch (e) { console.log(`  Could not reach the flow: ${e.message}`); await new Promise(res => setTimeout(res, 5000 * (i + 1))); }
  }
  return false;
}
for (const m of list) {
  if (!m.to.length) { console.log(`Skipped ${m.name}: no email on file, or they turned the digest off.`); continue; }
  if (m.empty && settings.skipEmpty) { console.log(`Skipped ${m.name}: nothing to report.`); continue; }
  if (sentToday.has(mk('digest-' + m.name + '-' + et.ymd))) { console.log(`Skipped ${m.name}: the MMS already sent today's digest.`); continue; }
  console.log(`${DRY ? '[dry run] ' : ''}${m.name}: ${m.subject} (${m.sections} sections)`);
  if (DRY || !FLOW || HELD) continue;
  want++;
  if (await post(m)) sent++; else { failed++; console.log(`  NOT SENT to ${m.name}`); }
}
/* System Health: when something is red or yellow, email the health contacts (Settings, default Jonna).
   The MMS files its last check as health/latest; this run adds what it can see itself (file sizes, emails
   that didn't send), so a problem is caught even on days nobody has the MMS open. */
try {
  const hl = [], hd = docsOf(await gh('mms-data', 'data/health.json'), 'health').latest;
  const rows = (hd && hd.rows) || [];
  if (!hd) hl.push(['YELLOW', 'System Health', 'The MMS hasn’t filed a health check yet: no staff member has had it open since System Health was added.']);
  else if ((now - Date.parse(hd.at)) / 36e5 > 72) hl.push(['YELLOW', 'System Health', `The MMS last checked itself ${String(hd.at).slice(0, 10)}; nobody on staff has had it open since, so its live checks are old.`]);
  rows.filter(r => r.level === 'bad' || r.level === 'warn').forEach(r => hl.push([r.level === 'bad' ? 'RED' : 'YELLOW', r.label, r.text + (r.who ? ` Who fixes it: ${r.who}.` : '')]));
  if (failedMail.length && !rows.some(r => r.label === 'Email' && r.level === 'bad')) hl.push(['RED', 'Email', `${failedMail.length} email${failedMail.length === 1 ? '' : 's'} didn’t send in the last 7 days${failedMail[0].error ? ` (“${failedMail[0].error}”)` : ''}. See Notifications › Didn’t Send in the MMS.`]);
  Object.entries(SIZES).forEach(([p, n]) => { const pct = Math.round(n / 940000 * 100); if (pct >= 70 && !rows.some(r => r.label === 'Storage' && r.level !== 'ok')) hl.push([pct >= 90 ? 'RED' : 'YELLOW', 'Storage', `${p.replace(/^data\/|\.json$/g, '')} is ${pct}% full and needs splitting before it fills.`]); });
  /* the Director in Settings › People and Roles, unless Settings names someone else (no address is written into the code) */
  const to = (Array.isArray(N.healthTo) && N.healthTo.length ? N.healthTo : ((((config.people || {}).roles || {}).director) || []).map(p => p && p.email).filter(Boolean));
  if (!hl.length) console.log('System Health: everything is working.');
  else {
    const red = hl.filter(x => x[0] === 'RED').length;
    const subject = `MMS System Health: ${hl.length} thing${hl.length === 1 ? '' : 's'} need${hl.length === 1 ? 's' : ''} a look${red ? ` (${red} red)` : ''}`;
    const text = hl.map(x => `${x[0]}  ${x[1]}: ${x[2]}`).join('\n') + '\n\nOpen System Health in the MMS: https://resources.mismo.org/mms/#health';
    const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const html = '<div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px;color:#0d314c"><p style="margin:0 0 10px"><b>' + esc(subject) + '</b></p><table cellpadding="6" style="border-collapse:collapse">' + hl.map(x => `<tr><td style="font-weight:700;color:${x[0] === 'RED' ? '#b3372c' : '#a66f00'}">${x[0]}</td><td><b>${esc(x[1])}</b><br>${esc(x[2])}</td></tr>`).join('') + '</table><p><a href="https://resources.mismo.org/mms/#health">Open System Health in the MMS</a></p></div>';
    console.log(subject + '\n' + text);
    if (DRY || !FLOW || HELD) console.log('System Health email not sent (dry run, no flow link, or email on hold).');
    else if (!(await post({ to, cc: [], subject, text, html, kind: 'health' }))) console.log('System Health email NOT SENT.');
  }
} catch (e) { console.log('System Health check skipped:', e.message); }

if (!FLOW && !DRY) console.log('Built the digests but did not send them: add the MMS_MAIL_FLOW_URL secret.');
console.log(`${sent} digest${sent === 1 ? '' : 's'} sent${failed ? `, ${failed} not sent` : ''}.`);
/* the day counts as done only when every digest went (or when email is on hold); a failure fails the run,
   so GitHub emails the repository owner, and the next run that afternoon tries again */
if (!DRY && (HELD || (FLOW && !failed)) && process.env.GITHUB_OUTPUT) { const fs = await import('fs'); fs.appendFileSync(process.env.GITHUB_OUTPUT, 'done=1\n'); fs.writeFileSync('.digest-done', new Date().toISOString()); }
if (failed) process.exit(1);
