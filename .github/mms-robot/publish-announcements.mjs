/* Publishes the MMS's announcement requests for MISMO Media: resources.mismo.org/mms/announcements.json.
   One entry for each announcement the MMS asks MISMO Media for (Call for Participation, open for comment,
   Candidate Recommendation or Final release), with the facts a press release is drafted from: the work
   request, its workgroup leaders (from Leadership HQ, as the MMS shows them), the summary, status, license
   and links. Every item here is already public when it is listed (a call for participation, a comment
   period, an approved release). Emails and everything else stay private.
   Requests stay listed while open and for 90 days after MISMO Media marks them done. The file changes only
   when its contents do.
   Shape (fields are only ever added, never renamed or removed):
   {"source":"MMS","updated":"<ISO>","announcements":[{"id","type":"cfp|comment|release","kind","status",
     "requested","done","link","wr","name","publicName","workgroup","groupType","classification","releaseStatus",
     "facilitator","summary","license","availableTo","memberUrl","nonMemberUrl","websiteId","version",
     "commentOpens","commentCloses","mmsUrl","shareUrl","leaders":[{"name","position","company"}],
     "pressRelease","draftNow","readyToPost","readyAt","stage","inComment","canceled"}]}
   Nov 30, 2026: status "Canceled" (with canceled = the date) means no press release after all: close the draft.
   Nov 22, 2026 (Jonna): no press release for a comment period, so "comment" entries carry pressRelease false (a
   LinkedIn post only). The Final / Candidate Recommendation release is asked for while the work is out for
   comment with draftNow true and readyToPost false: draft and finalize it, don't post it. When the work reaches
   Release the same entry turns readyToPost true (readyAt = that date): post it then.
   stage is the work request's MMS step today (e.g. "Comment Period", "Post-Comment", "Publish and Release"); inComment is true while
   it is out for public comment, so MISMO Media can mark those drafts (the release itself must not say it is going to
   comment: it announces the Final or Candidate Recommendation). */
import fs from 'fs';
const TOKEN = process.env.MMS_DATA_TOKEN; if (!TOKEN) { console.log('No MMS_DATA_TOKEN; nothing published.'); process.exit(0); }
const GH = process.env.GH_API || 'https://api.github.com', OUT = process.env.ANN_OUT || 'mms/announcements.json', KEEP_DAYS = 90;
async function data(name) {
  const r = await fetch(`${GH}/repos/GitMISMO/mms-data/contents/data/${name}.json`, { headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/vnd.github.raw', 'User-Agent': 'mms-robot' } });
  if (r.status === 404) return {}; if (!r.ok) throw new Error(`Could not read ${name}: ${r.status}`);
  return (JSON.parse(await r.text()).docs) || {};
}
const gnorm = s => String(s || '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/\b(cop|dwg|community of practice|development workgroup|workgroup|task force|area of focus|docs)\b/g, ' ').replace(/[^a-z0-9]/g, '');
const rank = p => { p = String(p).toLowerCase(); return /^chair|^co-chair/.test(p) ? 0 : /vice/.test(p) ? 1 : /lead/.test(p) ? 2 : /rep/.test(p) ? 3 : 4; };
/* the steps' names as the MMS shows them since Nov 28, 2026 (Kickoff Meeting; Governance Approval to Comment and Publish; Publish and Release) */
const STAGE_NAME = { approved: 'Approved', cfp: 'Call for Participation', kickoff: 'Kickoff Meeting', work: 'In Work', aireview: 'AI Review', im: 'IM Review', awg: 'AWG Review', designation: 'License Designation', 'gc-comment': 'Governance Approval to Comment and Publish', comment: 'Comment Period', post: 'Post-Comment', 'gc-publish': 'Governance Approval to Publish', release: 'Publish and Release', published: 'Published' };
const TYPE = k => /call for participation/i.test(k) ? 'cfp' : /linkedin post/i.test(k) ? 'comment' : /announcement/i.test(k) ? 'release' : '';
const shard = id => { const m = String(id).match(/(19|20)\d{2}/); return 'tickets-' + (m ? m[0] : 'other'); };
const clean = s => String(s || '').trim();
/* never "Part A" / "Part B" in public (Nov 29, 2026, Jonna): the same rule as the MMS's pubname.js */
const noPart = s => String(s || '').replace(/\s*[-–—,:]\s*\(?\s*Part\s+[A-Z0-9]{1,2}\s*\)?(?=\s*(?:$|\(|[-–—,:]))/gi, ' ').replace(/\s*\(\s*Part\s+[A-Z0-9]{1,2}\s*\)/gi, '').replace(/\s+Part\s+[A-Z0-9]{1,2}\s*$/i, '').replace(/^\s*Part\s+[A-Z0-9]{1,2}\s*[-–—:]\s*/i, '').replace(/\s{2,}/g, ' ').trim();
const pub = t => noPart(clean(t.cpCard && t.cpCard.title) || clean(t.wp && t.wp.title) || clean(t.productPageName) ||
  clean(t.name).replace(/\s*\((existing|new)[^)]*\)/gi, '').replace(/\s*\([^)]*page\)/gi, '').trim());

const media = await data('media'), cfg = await data('config');
/* the file posted on Find a Work Product, for the non-member link when nobody typed one (Nov 20) */
let catalog = []; try { const r = await fetch(process.env.WP_CATALOG || 'https://resources.mismo.org/work-products/catalog.json'); if (r.ok) catalog = (await r.json()).products || []; } catch (e) {}
const postedFile = W => { if (!W || W.off || W.membersOnly || !W.id) return ''; const p = catalog.find(x => x.id === W.id); return (p && p.files && p.files[0] && p.files[0].url) || ''; };
const leaders = ((cfg['config/leaders'] || {}).list || []).map(r => ({ name: r[0], position: r[1], company: r[2], groups: [r[3], r[4], ...String(r[7] || '').split('|')] }));
const cutoff = new Date(Date.now() - KEEP_DAYS * 864e5).toISOString().slice(0, 10);
/* Nov 30, 2026: a press release canceled in the MMS (no press release needed) stays listed as Canceled for 90 days, so
   MISMO Media closes its draft; the reason stays in the MMS (this file is public) */
const reqs = Object.values(media).filter(m => m && m.id && m.ticket && TYPE(m.kind) && (m.status === 'Canceled' ? !!m.pressRelease && TYPE(m.kind) === 'release' && (m.canceled || '') >= cutoff : (m.status !== 'Done' || (m.done || m.requested || '') >= cutoff)));
const files = {}; for (const n of new Set(reqs.map(m => shard(m.ticket)))) files[n] = await data(n);
const out = [];
for (const m of reqs) {
  const t = files[shard(m.ticket)]['tickets/' + m.ticket]; if (!t || t.deleted) continue;
  const d = t.dates || {}, L = t.links || {}, W = t.wp || {}, D = t.designation || {}, k = gnorm(t.workgroup);
  const isStd = /standard/i.test(t.classification || '');
  out.push({
    id: m.id, type: TYPE(m.kind), kind: m.kind, status: m.status || 'Requested', requested: m.requested || '', done: m.done || '', canceled: m.status === 'Canceled' ? (m.canceled || '') : '', link: m.link || '',
    wr: t.wr || '', name: t.name || '', publicName: pub(t), workgroup: t.workgroup || '', groupType: t.groupType || '', classification: t.classification || '',
    releaseStatus: W.status || (TYPE(m.kind) === 'release' ? (isStd ? 'Candidate Recommendation' : 'Final') : ''),
    facilitator: t.facilitator || '', summary: clean(W.summary) || clean(t.cpCard && t.cpCard.text),
    license: W.license || D.license || '', availableTo: D.availableTo || '', memberUrl: L.resourceLibrary || L.crResourceLibrary || (W.off ? '' : clean(W.libraryUrl)), nonMemberUrl: clean(t.cpCard && t.cpCard.nonMember) || postedFile(W),
    websiteId: W.off ? '' : (W.id || ''), version: W.version || '', commentOpens: d.commentStart || '', commentCloses: d.commentEnd || '',
    mmsUrl: 'https://resources.mismo.org/mms/#wr=' + encodeURIComponent(t.id),
    shareUrl: (W.queuedAt && W.id && !W.off) ? 'https://www.mismo.org/standards-resources?get=' + encodeURIComponent(W.id) : '',
    pressRelease: m.pressRelease === false ? false : TYPE(m.kind) !== 'comment',
    stage: STAGE_NAME[t.stage] || (t.state === 'published' ? 'Published' : t.stage || ''), inComment: t.stage === 'comment' && t.state === 'active',
    draftNow: !!(m.draftEarly && !m.readyToPost), readyToPost: TYPE(m.kind) === 'release' ? (m.readyToPost === undefined ? !m.draftEarly : !!m.readyToPost) : false, readyAt: m.readyAt || '',
    leaders: k ? leaders.filter(l => l.groups.some(g => g && gnorm(g) === k)).sort((a, b) => rank(a.position) - rank(b.position) || a.name.localeCompare(b.name)).map(l => ({ name: l.name, position: l.position || '', company: l.company || '' })) : []
  });
}
out.sort((a, b) => (b.requested || '').localeCompare(a.requested || '') || a.id.localeCompare(b.id));
let old = null; try { old = JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch (e) {}
if (old && JSON.stringify(old.announcements) === JSON.stringify(out)) { console.log(`Announcements unchanged (${out.length}).`); process.exit(0); }
fs.writeFileSync(OUT, JSON.stringify({ source: 'MMS', note: 'Announcement requests from the MMS for MISMO Media, with the facts to draft from. Public information only.', updated: new Date().toISOString(), announcements: out }, null, 2) + '\n');
console.log(`Announcements updated (${out.length}).`);
