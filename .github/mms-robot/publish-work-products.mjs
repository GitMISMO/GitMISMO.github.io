/* MMS Robot, part 2 (Nov 18, 2026): puts work products on the website.
   When staff mark a work product Published, the MMS saves its listing in mms-data (wpqueue) and its public files in
   small pieces (wpup-<key>-<file>-<piece>). This joins the pieces, saves each file to GitMISMO/work-products
   (files/<id>/<file>, served at resources.mismo.org/work-products/files/...), adds or updates the product in
   data/products.json there (its own workflow then rebuilds catalog.json), marks the listing done and removes the pieces.
   Logs counts only. Needs MMS_ROBOT_TOKEN to include work-products.
   CN-130 (Dec 1, 2026): right after a request is written to data/rl-queue.json or data/imc-queue.json (IM meeting entries
   too), it sends the "hl-queue" signal (repository_dispatch) to GitMISMO/mismo-connections, so the Higher Logic queue jobs
   start at once instead of waiting for GitHub's unreliable 10-minute schedule. Token: SIG (MMS_HL_SIGNAL_TOKEN, contents
   write on mismo-connections), else RW. A failed signal never fails the request: it is counted and the schedule picks it up. */
import crypto from 'node:crypto'; import { checkBuf } from './filecheck.mjs';
const BIG = 20 * 1048576, PART = 15 * 1048576, COMMENT_MAX = 95 * 1048576;
export async function publishWorkProducts({ RW, SIG, GH = 'https://api.github.com', ORG = 'GitMISMO' }) {
  const head = { Authorization: `Bearer ${RW}`, Accept: 'application/vnd.github+json', 'User-Agent': 'mms-robot', 'X-GitHub-Api-Version': '2022-11-28' };
  const sig = { sent: 0, failed: 0, why: '' };
  async function signalHL() {   /* CN-130: tell the Higher Logic queue jobs there is work; never throws */
    try { const r = await fetch(`${GH}/repos/${ORG}/mismo-connections/dispatches`, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, head, { Authorization: `Bearer ${SIG || RW}` }), body: JSON.stringify({ event_type: 'hl-queue' }) });
      if (r.ok) sig.sent++; else { sig.failed++; sig.why = 'GitHub ' + r.status; } }
    catch (e) { sig.failed++; sig.why = String(e.message || e).slice(0, 60); } }
  const url = (repo, p) => `${GH}/repos/${ORG}/${repo}/contents/${p.split('/').map(encodeURIComponent).join('/')}`;
  async function get(repo, p, raw) {
    const r = await fetch(url(repo, p), { headers: head }); if (r.status === 404) return null; if (!r.ok) throw Object.assign(new Error('GitHub ' + r.status), { status: r.status });
    const b = await r.json(); let buf = b.content ? Buffer.from(b.content, 'base64') : null;
    if (!buf && b.git_url) { const g = await fetch(b.git_url, { headers: head }).then(x => x.json()); buf = Buffer.from(g.content, 'base64'); }
    return { sha: b.sha, buf, data: raw ? null : JSON.parse(buf.toString('utf8')) };
  }
  async function put(repo, p, buf, sha, message) {
    const r = await fetch(url(repo, p), { method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, head),
      body: JSON.stringify(Object.assign({ message, content: buf.toString('base64'), committer: { name: 'MMS Robot', email: 'workrequests@mismo.org' } }, sha ? { sha } : {})) });
    if (!r.ok) throw Object.assign(new Error('GitHub ' + r.status), { status: r.status }); return (await r.json()).content.sha;
  }
  async function del(repo, p, sha) { await fetch(url(repo, p), { method: 'DELETE', headers: Object.assign({ 'Content-Type': 'application/json' }, head), body: JSON.stringify({ message: 'MMS Robot: tidy ' + p, sha, committer: { name: 'MMS Robot', email: 'workrequests@mismo.org' } }) }).catch(() => {}); }
  /* CN-113 (Nov 29, 2026): a comment folder keeps only what non-members get (d.keep). Anything else in it is first saved to
     the MMS archive (private mms-data, branch "archive", work-products/<folder>/<file>; over 15 MB in .partNNN pieces with a
     .bytes size file), and only once that is saved is it taken off the public site. Archive, never delete. */
  const ARCHIVE = 'archive';
  async function listDir(repo, p) { const r = await fetch(url(repo, p), { headers: head }); if (r.status === 404) return []; if (!r.ok) throw Object.assign(new Error('GitHub ' + r.status), { status: r.status });
    const b = await r.json(); return Array.isArray(b) ? b.filter(x => x && x.type === 'file') : []; }
  async function shaOn(repo, p, ref) { const r = await fetch(url(repo, p) + '?ref=' + encodeURIComponent(ref), { headers: head }); if (r.status === 404) return null; if (!r.ok) throw Object.assign(new Error('GitHub ' + r.status), { status: r.status }); return (await r.json()).sha || null; }
  async function putOn(repo, p, buf, ref, message) { const sha = await shaOn(repo, p, ref);
    const r = await fetch(url(repo, p), { method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, head),
      body: JSON.stringify(Object.assign({ message, content: buf.toString('base64'), branch: ref, committer: { name: 'MMS Robot', email: 'workrequests@mismo.org' } }, sha ? { sha } : {})) });
    if (!r.ok) throw Object.assign(new Error('GitHub ' + r.status + ' saving to the archive'), { status: r.status }); }
  async function tidyFolder(dir, keep) { const K = new Set(keep.map(String)); let moved = 0;
    for (const f of await listDir('work-products', dir)) { if (K.has(f.name)) continue;
      const g = await get('work-products', f.path, true); if (!g || !g.buf) throw new Error('could not read ' + f.path + ' to archive it');
      const ap = `work-products/${f.path}`, why = `MMS Robot: archive ${f.path} (not part of the non-member download)`;
      if (g.buf.length <= PART) await putOn('mms-data', ap, g.buf, ARCHIVE, why);
      else { for (let i = 0, n = 1; i < g.buf.length; i += PART, n++) await putOn('mms-data', `${ap}.part${String(n).padStart(3, '0')}`, g.buf.subarray(i, i + PART), ARCHIVE, why + ' part ' + n);
        await putOn('mms-data', `${ap}.bytes`, Buffer.from(String(g.buf.length)), ARCHIVE, why + ' size'); }
      const r = await fetch(url('work-products', f.path), { method: 'DELETE', headers: Object.assign({ 'Content-Type': 'application/json' }, head), body: JSON.stringify({ message: `MMS Robot: ${f.path} moved to the MMS archive (not part of the non-member download)`, sha: g.sha, committer: { name: 'MMS Robot', email: 'workrequests@mismo.org' } }) });
      if (!r.ok) throw new Error('GitHub ' + r.status + ' taking ' + f.path + ' off the public site'); moved++; }
    return moved; }
  const PUB = 'https://resources.mismo.org/work-products/files/';
  const q = await get('mms-data', 'data/wpqueue.json'); if (!q || !q.data) return { ready: 0 };
  const docs = (q.data.docs || {}); const ready = Object.values(docs).filter(d => d && d.id && (d.status === 'ready' ||
    /* a save GitHub refused (too big, or busy) is tried again for two days while its pieces are still there */
    (d.status === 'error' && /^GitHub (422|5\d\d)/.test(d.error || '') && Date.now() - Date.parse(d.at || 0) < 2 * 864e5)));
  if (!ready.length) return { ready: 0 };
  const pf = await get('work-products', 'data/products.json'); if (!pf) throw new Error('work-products/data/products.json not found');
  const list = pf.data.products || []; const done = {}, tidy = []; let files = 0, failed = 0, changed = 0, archived = 0; const retire = new Map(), joinLater = new Set();
  for (const d of ready) {
    try {
      const out = [];
      /* CN-143 (Dec 1, 2026): every piece of every file is read and checked before any file is saved. On WR2025_03 the
         I-Guide was saved to the website and then the ZIP's piece was found missing, leaving half a publish behind. */
      const bufs = [];
      for (const [fi, f] of (d.files || []).entries()) {
        const parts = [];
        for (let i = 0; i < f.chunks; i++) { const c = await get('mms-data', `data/wpup-${d.key}-${fi}-${i}.json`); if (!c) throw new Error('a piece of ' + f.file + ' is missing'); parts.push(Buffer.from(c.data.c || '', 'base64')); tidy.push([`data/wpup-${d.key}-${fi}-${i}.json`, c.sha]); }
        const buf = Buffer.concat(parts); const bad = checkBuf(buf, f.file, f.bytes); if (bad) throw new Error(f.file + ' ' + bad); if (d.fileOnly && buf.length > COMMENT_MAX) throw new Error(f.file + ' is over 95 MB'); /* size and, for zips, "PK" + whole directory (Nov 20) */
        bufs.push(buf);
      }
      for (const [fi, f] of (d.files || []).entries()) {
        const buf = bufs[fi];
        const blobId = b => crypto.createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');
        /* Dec 1, 2026: an IM community post (d.imc) goes the same way: mms-data imc-files/<key>/, listed in data/imc-queue.json */
        const HL = d.rl ? { o: d.rl, ok: /^rl-[a-z0-9-]+-(comment|final)$/, dir: 'rl-files', what: 'Resource Library posting' } : d.imc ? { o: d.imc, ok: /^imc-[A-Za-z0-9_-]+-\d{1,2}$/, dir: 'imc-files', what: 'IM community post' } : null;
        if (HL) {   /* CN-109 (Nov 29, 2026): a Resource Library posting. The file goes to mms-data rl-files/<key>/<file> (over 20 MB: <file>.part001… in order, with their total bytes), for the Higher Logic Jobs workflow */
          const key = String(HL.o.key || ''); if (!HL.ok.test(key) || !/^[A-Za-z0-9_.-]+$/.test(f.file)) throw new Error('not a ' + HL.what);
          const base = `${HL.dir}/${key}/${f.file}`;
          if (buf.length > BIG) { const parts = [];
            for (let i = 0, n = 1; i < buf.length; i += PART, n++) { const part = buf.subarray(i, i + PART), pp = `${base}.part${String(n).padStart(3, '0')}`; const ex = await get('mms-data', pp, true).catch(() => null);
              const saved = await put('mms-data', pp, part, ex && ex.sha, `MMS Robot: ${key} ${f.file} part ${n}`); if (saved !== blobId(part)) throw new Error(f.file + ' part ' + n + ' was not saved whole'); parts.push(pp); }
            out.push({ name: f.name, file: f.file, parts, bytes: buf.length }); }
          else { const ex = await get('mms-data', base, true).catch(() => null); const saved = await put('mms-data', base, buf, ex && ex.sha, `MMS Robot: ${key} ${f.file}`); if (saved !== blobId(buf)) throw new Error(f.file + ' was not saved whole');
            out.push({ name: f.name, file: f.file, path: base, bytes: buf.length }); }
          files++; continue;
        }
        if (buf.length > BIG && d.fileOnly) {   /* a big comment-period file (Nov 25, Erin's Reference Model artifacts): saved in parts to incoming/<fileOnly>/,
            then a small <file>.bytes with its size, last; the Work Products workflow joins the parts, checks them against that size and saves <fileOnly>/<file> */
          if (!/^comment\/[A-Za-z0-9_.-]+$/.test(d.fileOnly)) throw new Error('not a comment-period folder');
          for (let i = 0, n = 1; i < buf.length; i += PART, n++) { const part = buf.subarray(i, i + PART), pp = `incoming/${d.fileOnly}/${f.file}.part${String(n).padStart(3, '0')}`; const ex = await get('work-products', pp, true).catch(() => null);
            const saved = await put('work-products', pp, part, ex && ex.sha, `MMS: comment ${f.file} part ${n}`); if (saved !== blobId(part)) throw new Error(f.file + ' part ' + n + ' was not saved whole'); }
          const bp = `incoming/${d.fileOnly}/${f.file}.bytes`, exb = await get('work-products', bp, true).catch(() => null);
          await put('work-products', bp, Buffer.from(String(buf.length)), exb && exb.sha, `MMS: comment ${f.file} ready to join`);
          files++;
        } else if (buf.length > BIG && !d.fileOnly) {   /* GitHub won't take a file this big in one save (Nov 20: 422 on a 42.7 MB zip): it goes to incoming/ in parts and the Work Products repair joins, checks and saves it */
          for (let i = 0, n = 1; i < buf.length; i += PART, n++) { const part = buf.subarray(i, i + PART), pp = `incoming/${f.file}.part${String(n).padStart(3, '0')}`; const ex = await get('work-products', pp, true).catch(() => null);
            const saved = await put('work-products', pp, part, ex && ex.sha, `MMS: ${d.id} ${f.file} part ${n}`); if (saved !== blobId(part)) throw new Error(f.file + ' part ' + n + ' was not saved whole'); }
          files++;
        } else {
          const path = d.fileOnly ? `${d.fileOnly}/${f.file}` : `files/${d.id}/${f.file}`; const ex = await get('work-products', path, true).catch(() => null);
          const saved = await put('work-products', path, buf, ex && ex.sha, `MMS: ${d.id} ${f.file}`); files++;
          /* the saved copy must be exactly the file sent: GitHub's id for it is the hash of its bytes */
          if (saved !== blobId(buf)) throw new Error(f.file + ' was not saved whole');
        }
        out.push({ name: f.name, file: f.file, url: PUB + encodeURIComponent(d.id) + '/' + encodeURIComponent(f.file), bytes: buf.length });
        if (buf.length > BIG) joinLater.add(`${d.id}/${f.file}`);
      }
      if (d.rl || d.imc) {   /* the request itself, keyed rl-<work product id>-<comment|final> (the Higher Logic Jobs workflow reads it and writes data/rl-results.json), or imc-<work request>-<round> (data/imc-queue.json; it writes data/imc-results.json) */
        const HQ = d.rl ? d.rl : d.imc, QF = d.rl ? 'data/rl-queue.json' : 'data/imc-queue.json';
        const key = HQ.key, req = Object.assign({}, HQ.doc || {}, { files: out.map(o => o.parts ? { name: o.name, parts: o.parts, bytes: o.bytes } : { name: o.name, path: o.path, bytes: o.bytes }) });
        for (let a = 0; a < 4; a++) { const rq = await get('mms-data', QF); const D = Object.assign({}, (rq && rq.data && rq.data.docs) || {}); D[key] = req;
          try { await put('mms-data', QF, Buffer.from(JSON.stringify(Object.assign({}, (rq && rq.data) || {}, { docs: D }), null, 2)), rq && rq.sha, `MMS Robot: ${d.rl ? 'Resource Library' : 'IM community'} request ${key}`); break; }
          catch (e) { if ((e.status !== 409 && e.status !== 422) || a === 3) throw e; await new Promise(r => setTimeout(r, 1500)); } }
        await signalHL();
        done[d.key] = { status: 'done', doneAt: new Date().toISOString(), files: out.length }; continue;
      }
      if (d.fileOnly) {   /* a comment-period file (Nov 20): saved at <fileOnly>/<file> for the card's non-member download; no listing changes */
        if (!/^comment\/[A-Za-z0-9_.-]+$/.test(d.fileOnly)) throw new Error('not a comment-period folder');
        const archived = Array.isArray(d.keep) ? await tidyFolder(d.fileOnly, d.keep) : 0;
        done[d.key] = Object.assign({ status: 'done', doneAt: new Date().toISOString(), files: out.length }, archived ? { archived } : {}); continue;
      }
      const i = list.findIndex(p => p.id === d.id), old = i >= 0 ? list[i] : {};
      if (d.replace && i < 0) throw new Error('no product ' + d.id + ' to fix');
      const p = Object.assign({ id: d.id, title: '', summary: '', category: null, version: null, status: null, published: null, license: null, membersOnly: false, libraryUrl: null, externalUrl: null, purchaseUrl: null, files: [], aliases: [] }, old, d.product, { id: d.id }, d.ticket ? { ticket: d.ticket } : {});
      /* "replace" (Settings › Website › Fix a Work Product File, Nov 20): swap just those files, same names; keep the rest */
      if (d.replace) p.files = (old.files || []).map(f => out.find(o => o.file === f.file) || f);
      else p.files = p.membersOnly ? [] : (out.length ? out : (old.files || []));
      if (i >= 0) list[i] = p; else list.push(p); changed++;
      /* CN-143: files this listing no longer offers (at final, the comment-period file) come off the website after products.json is saved */
      if (!d.replace) { const R = retire.get(d.id) || { keys: [], sent: new Set() }; R.keys.push(d.key); out.forEach(o => R.sent.add(o.file)); retire.set(d.id, R); }
      done[d.key] = { status: 'done', doneAt: new Date().toISOString(), files: out.length };
    } catch (e) { failed++; done[d.key] = { status: 'error', error: String(e.message || e).slice(0, 200), triedAt: new Date().toISOString() }; }
  }
  /* Dec 1, 2026 (CN-143): only when a listing changed (a Resource Library or IM request alone used to make an empty commit) */
  if (changed) await put('work-products', 'data/products.json', Buffer.from(JSON.stringify(Object.assign({}, pf.data, { products: list }), null, 2)), pf.sha, 'MMS: work products published');
  /* CN-143 check: read products.json back. Each listing published now must list exactly what this run set, every file sent
     must be on the website (one over 20 MB is checked once the Work Products workflow joins it), and only then are the
     files it no longer lists moved to the MMS archive (archive, never delete). A mismatch marks the listing an error, which
     the work request shows (src/wpback.js). */
  if (changed && retire.size) { const back = await get('work-products', 'data/products.json'); const BL = (back && back.data && back.data.products) || [];
    for (const [pid, R] of retire) { const keys = R.keys.filter(k => done[k]?.status === 'done'); if (!keys.length) continue;
      const want = list.find(p => p.id === pid);
      try { const bp = BL.find(p => p.id === pid); if (!bp) throw new Error('is not in products.json');
        const have = (bp.files || []).map(f => f.file); if (have.slice().sort().join('|') !== ((want && want.files) || []).map(f => f.file).sort().join('|')) throw new Error('products.json lists ' + (have.join(', ') || 'no files') + ', not the files sent');
        for (const f of R.sent) { if (!have.includes(f)) throw new Error(f + ' was sent but is not listed');
          if (!joinLater.has(`${pid}/${f}`) && !(await get('work-products', `files/${pid}/${f}`, true).catch(() => null))) throw new Error(f + ' is not on the website'); }
        const n = await tidyFolder(`files/${pid}`, have); if (n) { done[keys[keys.length - 1]].archived = n; archived += n; } }
      catch (e) { for (const key of keys) { failed++; done[key] = { status: 'error', error: ('check after publishing: ' + pid + ' ' + String(e.message || e)).slice(0, 200), triedAt: new Date().toISOString() }; } } } }
  for (let a = 0; a < 4; a++) {   /* the MMS may be saving the queue too: read it again and only change these entries */
    const q2 = await get('mms-data', 'data/wpqueue.json'); const D = q2.data.docs || {};
    for (const [k, v] of Object.entries(done)) { const kk = D[k] ? k : (D['wpqueue/' + k] ? 'wpqueue/' + k : ''); if (kk) D[kk] = Object.assign({}, D[kk], v); }   /* the MMS saves them as wpqueue/<key> (Nov 20 fix: done and errors weren't being recorded) */
    try { await put('mms-data', 'data/wpqueue.json', Buffer.from(JSON.stringify(Object.assign({}, q2.data, { docs: D }), null, 2)), q2.sha, 'MMS Robot: work products queue'); break; }
    catch (e) { if (e.status !== 409 && e.status !== 422) throw e; await new Promise(r => setTimeout(r, 1500)); }
  }
  for (const [p, sha] of tidy) if (done[p.replace(/^data\/wpup-|-\d+-\d+\.json$/g, '')]?.status === 'done') await del('mms-data', p, sha);
  return { ready: ready.length, files, failed, listings: changed, archived, signals: sig.sent, signalsFailed: sig.failed, signalWhy: sig.why };
}
