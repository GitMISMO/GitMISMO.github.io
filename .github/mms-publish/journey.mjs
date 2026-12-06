/* MMS Publish, step 3: the Work Request Journey (runs in the GitMISMO.github.io checkout, after the MMS is published).
   The journey plays the real MMS, so every MMS change can break a step or change a screen. This rebuilds it from the
   new source every time: record.js plays every step in this build, mk.py builds the page, walk.js plays every beat and
   fails if one points at something that isn't on the screen. Only when all three pass does the new journey go to
   mms/journey/ (with its pictures of other systems). If they fail, the live journey stays as it was and this job
   fails, so the Failure Watcher reports it.
   node journey.mjs <mms source dir>  (the dir with build.py, src/, dist/ and demo/tour/) */
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
const M = process.argv[2]; const T = path.join(M, 'demo', 'tour');
const sh = (c, a, o) => execFileSync(c, a, Object.assign({ stdio: 'inherit' }, o || {}));
/* the portals the journey opens in tour mode are the live ones on this site */
for (const [from, to] of [['im-review', 'portal'], ['awg-review', 'awg']]) {
  const d = path.join(M, '..', to, 'dist'); fs.mkdirSync(d, { recursive: true }); fs.copyFileSync(`${from}/index.html`, path.join(d, 'index.html')); }
try {
  sh('node', [path.join(T, 'record.js')]);
  sh('python3', ['mk.py'], { cwd: T });
  sh('node', [path.join(T, 'walk.js')]);
} catch (e) { console.log('JOURNEY NOT UPDATED: a step or beat no longer works with this MMS build (see above). The live journey is unchanged.'); process.exit(1); }
fs.mkdirSync('mms/journey', { recursive: true });
fs.copyFileSync(path.join(M, 'demo', 'journey.html'), 'mms/journey/index.html');
for (const f of fs.readdirSync(path.join(T, 'shots'))) if (/\.(jpe?g|png)$/i.test(f)) fs.copyFileSync(path.join(T, 'shots', f), path.join('mms/journey', f));
/* the save itself is the next workflow step: _internal/save-to-main.sh, the one save queue for main (CN-296, CN-318) */
console.log('Journey rebuilt and every beat works; saving it to main next.');
