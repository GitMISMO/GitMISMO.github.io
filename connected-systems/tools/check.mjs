// Connected Systems checks: run on every change to connected-systems/ (.github/workflows/connected-systems-checks.yml).
// The page parses, has its safety list, carries no keys, reads only its own relay key, never saves, re-reads no more
// than every 15 minutes and waits out GitHub's hourly limit (CN-117); and the five sections are there (CN-194).
import fs from 'node:fs';
import vm from 'node:vm';
const f = new URL('../index.html', import.meta.url);
const s = fs.readFileSync(f, 'utf8');
let bad = 0; const no = m => { bad++; console.log('::error::' + m); }; const ok = m => console.log('ok   ' + m);
const scripts = [...s.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
scripts.forEach((c, i) => { try { new vm.Script(c); } catch (e) { no('Script ' + i + ' does not parse: ' + e.message); } });
if (scripts.length >= 2) ok(scripts.length + ' scripts parse');
/<meta http-equiv="Content-Security-Policy"[^>]*connect-src 'self' https:\/\/rgvdi67cg27o5kcmiytcqbqnrm0hmztx\.lambda-url\.us-east-1\.on\.aws/.test(s) ? ok('safety list is there and names the relay') : no('The Content-Security-Policy is missing or changed.');
/(ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-ant-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16})/.test(s) ? no('Something that looks like a key is in the page.') : ok('no keys in the page');
/var KEY = 'connected-systems', FILE = '\/file\/data\/systemsmap\.json'/.test(s) ? ok('reads only its own key and file') : no('The relay key or file changed.');
/* CN-299 (Dec 6, 2026): the page's saves are its page errors to data/health-report.json (CN-298 allows only that file) and,
   since Dec 14, 2026 (Jonna: "need the ability to mark the relay sent"), Mark as Sent to data/relay-sent.json. Any other
   save, any PUT, a third POST or commit, or a save naming another file fails the checks */
(() => { const posts = (s.match(/method:\s*'POST'/g) || []).length, puts = (s.match(/method:\s*'(PUT|PATCH|DELETE)'/gi) || []).length,
    commits = (s.match(/\/commit\b/g) || []).length, paths = [...s.matchAll(/\bpath:\s*([^,}\s]+)/g)].map(m => m[1]);
  posts === 2 && puts === 0 && commits === 2 && /var HR = 'data\/health-report\.json'/.test(s) && paths.length === 2 && paths[0] === 'HR' && paths[1] === "'data/relay-sent.json'"
    && /fetch\(RELAY \+ '\/' \+ KEY \+ '\/commit', \{ method: 'POST'/.test(s) && /var body = \{ files: \[\{ path: HR, content: /.test(s) && /system: 'Connected Systems', checkedAt: now/.test(s)
    && /window\.__csErrs=\[\]/.test(s) && !/\bby:\s*me\b|\.email/.test(s.slice(s.indexOf('var HR ='), s.indexOf('window.__csErrSend =')))
    ? ok('saves nothing but its page errors to data/health-report.json (CN-299) and Mark as Sent to data/relay-sent.json (Dec 14, 2026)') : no('The page may save only its page errors, to data/health-report.json, and Mark as Sent, to data/relay-sent.json (CN-299): posts ' + posts + ', other writes ' + puts + ', commits ' + commits + ', paths ' + paths.join(' '));
})();
/<script src="\/team-hq\/src\/systems\.js|\/team-hq\/src\/systems\.js\?v=/.test(s) ? ok('draws with Team HQ’s systems.js') : no('The drawing code address changed.');
/var BUILD = '\d{8}-\d{4}'/.test(s) ? ok('version stamp') : no('No version stamp.');
/var EVERY = 15 \* 60000/.test(s) && !/setInterval\([^)]*5 \* 60000/.test(s) ? ok('re-reads the map no more than every 15 minutes (CN-117)') : no('The map must be re-read no more often than every 15 minutes (CN-117).');
/r\.status === 429 \|\| \(j && j\.error === 'RATE_LIMITED'\) \|\| \/rate limit exceeded\/i/.test(s) && /if \(Date\.now\(\) < RL_UNTIL\) return Promise\.reject/.test(s) ? ok('waits out GitHub’s hourly limit (CN-117)') : no('A rate-limit answer must pause every relay read (CN-117).');
/* CN-194 (Dec 5, 2026): five sections plus Help, the three map views, old addresses, and still only the same two reads */
['today', 'map', 'systems', 'work', 'safety', 'history', 'help'].every(k => s.includes('data-hq="' + k + '"')) ? ok('the menu has Map, At a Glance, Systems, How Work Moves, Safety, History and Help (CN-194, CN-200)') : no('The menu must have its sections and Help (CN-194, CN-200).');
['data-mv="map"', 'data-mv="map/focus"', 'data-mv="map/flows"'].every(k => s.includes(k)) && /aria-pressed="true">Full Map</.test(s) ? ok('Full Map (the default), Focus Map and Where Work Flows (CN-194)') : no('The map needs its three views, Full Map first (CN-194).');
/l === 'follow the work'/.test(s) && /var SAFE = \['Security', 'To Rock Solid', 'Coverage', 'What Changed', 'On Its Own', 'Change Notices', 'Failures', 'Relay Requests'\]/.test(s) && /'on its own': \['safety', 'auto'\]/.test(s) && /'relay requests': \['history', 'rr'\]/.test(s) && /l === 'help'/.test(s) && /l === 'who'/.test(s) ? ok('old #section addresses open where they moved (CN-194)') : no('Old #section addresses must keep working (CN-194).');
(s.match(/\bfetch\(/g) || []).length === 4 ? ok('reads only the map and the relay requests, as before (CN-194: same data, same reads), plus the page-error save (CN-299) and Mark as Sent (Dec 14, 2026)') : no('The page must read nothing new (CN-194).');
/<section class="view" id="hdrawer"/.test(s) && /if \(t === 'help'\) return k === 'help\/who'/.test(s) && /class="hp-secs"/.test(s) ? ok('Help is its own page in the menu, with a card for each section (Jonna, Dec 5, 2026)') : no('Help must be its own page with a card for each section.');
/border-radius:(8|10|12|14)px/.test(s.replace(/#msheet[^\n]*|\.mm-[^\n]*|html\.ph[^\n]*|\.cs-grid\.mm-on[^\n]*/g, '')) ? no('New pieces must keep square 4px corners (CN-194).') : ok('square corners outside the phone layer (CN-194)');
/* CN-196 (Dec 5, 2026): Map is first in the menu and the opening page; an address with no #section opens it */
(() => { const n = [...s.matchAll(/<nav aria-label="Connected Systems" id="nav">([\s\S]*?)<\/nav>/g)][0]; const order = n ? [...n[1].matchAll(/data-hq="([a-z]+)"/g)].map(m => m[1]).join(',') : '';
  order === 'map,work,today,systems,safety,relay,storage,usage,history,help' && /<div class="navgrp">How It Connects<\/div>/.test(n[1]) && /<div class="navgrp">How It&rsquo;s Doing<\/div>/.test(n[1]) && /data-hq="help" class="nav-foot"/.test(n[1]) && /data-hq="map" aria-current="page"/.test(s) && /page = 'map',/.test(s) && /if \(!h \|\| l === 'overview'\) return \{ k: 'map' \}/.test(s) && /function hashOf\(k\)\{ return k === 'map' \? location\.pathname/.test(s)
    ? ok('Map comes first and opens with no #section; How It Connects (Map, How Work Moves), How It’s Doing (At a Glance, Systems, Safety, Relay and AWS, Storage, Claude API Usage, History), Help at the foot (CN-196, CN-200, Dec 6, 2026; Storage Dec 7, 2026; Claude API Usage CN-419, Dec 8, 2026)') : no('Map must be first in the menu and the opening page (CN-196); menu is ' + order); })();
/* CN-199 (Dec 5, 2026): systems within each area from most to least important */
/var RANK = \['MISMO Money', 'Member 360', 'IIF Planning HQ', 'MBA Accounting Desk', 'Membership Desk',/.test(s) && /'Team HQ', 'Contractor HQ', 'Scheduler', 'Huddle', 'Connected Systems'\]/.test(s) && /g\[1\] = byRank\(g\[1\]\)/.test(s) && /var L = byRank\(\(D\.systems/.test(s) && /AO\[a\.id\] - AO\[b\.id\]/.test(s)
  ? ok('systems go most important first in the Systems list, the Focus Map and System Health (CN-199)') : no('Systems must follow the CN-199 order within each area.');
/* CN-200 (Dec 5, 2026): the hero tops the Map above the view switch; Safety (scorecard, What Needs Doing, What Runs on Its
   Own) and History (one timeline) are their own pages, each item opening in the right rail */
/function placeBar\(\)\{ var hero = wrap\.querySelector\('\.cs > \.cs-hero'\); if \(hero && hero\.nextSibling !== mapbar\) hero\.parentNode\.insertBefore\(mapbar, hero\.nextSibling\); \}/.test(s) && !/#csw\.m-map \.cs > \.cs-hero[^{]*\{display:none/.test(s)
  ? ok('the hero is at the top of the Map, above Full Map, Focus Map and Where Work Flows (CN-200)') : no('The hero must top the Map, above the view switch (CN-200).');
(() => { const cols = ['Separate Sign-In Roles', 'Page Safety List', 'Publishes Only After Checks Pass', 'Automatic Tests', 'Guide', 'Change Log', 'Accessibility Scan', 'Copy Outside GitHub', 'Keys Valid Until', 'Who Can Step In'];
  let at = -1; const inOrder = cols.every(c => { const i = s.indexOf("n: '" + c + "'"); const r = i > at; at = i; return r; });
  inOrder && /id="v-safe"/.test(s) && /id="v-hist"/.test(s) && /\[5, 10, 15, 20\]/.test(s) && /wdPer = 10/.test(s) && /days <= 60 \? 'amber'/.test(s)
    ? ok('Safety: the scorecard has its ten columns in order, keys amber within 60 days, What Needs Doing 10 a page with 5, 10, 15 or 20 (CN-200)') : no('Safety needs the scorecard columns in order and What Needs Doing paging (CN-200).'); })();
/var KINDS = \[\['all', 'Everything'\], \['chg', 'What Changed'\], \['cn', 'Change Notices'\], \['fail', 'Failures'\], \['rr', 'Relay Requests'\], \['team', 'Vanessa and Perry'\]\]/.test(s) && /6 \* 864e5/.test(s) && /id="xrail"/.test(s) && /MismoBack\.layer\(\{ isOpen: function\(\)\{ return !xr\.hidden; \}/.test(s) && /Download the Word Document/.test(s)
  ? ok('History: one timeline of the four kinds with 7-day counts; items open in the right rail, closed by Back; relay requests keep their Word document (CN-200)') : no('History needs its timeline, counts and the right rail (CN-200).');
/if \(hist && RB\.p && Date\.now\(\) - RB\.at < EVERY\) return RB\.p;/.test(s) ? ok('History and Team HQ’s drawing share one read of the relay requests (CN-117, CN-188)') : no('The relay requests list must be read once for both (CN-117).');
/* CN-202 (Dec 5, 2026): System Health's amber from a failure only while it is not fixed */
/var FIXED = \/\^\\s\*\(resolved\|fixed itself\|passed on\|not an issue\)/.test(s) && /if \(!f \|\| fixedOut\(f\) \|\| ranSince\(f, cur\)\) return;/.test(s)
  ? ok('System Health: a failure is amber only while it is not fixed (CN-202)') : no('System Health must leave out fixed failures and jobs that have run fine since (CN-202).');
/* CN-208, CN-211 (Dec 5, 2026): the Safety Worker on Who Keeps the Systems Updated; its started items In Progress on Safety */
/<h2 id="who-sw">Safety Worker<\/h2>/.test(s) && /Five parts keep/.test(s) && /MISMO Money is covered too: its items are done by pull request and go live only when its check passes/.test(s) && /never touches the website, and never items for Jonna, Perry or MBA IT/.test(s) && /function swMap\(\)/.test(s) && /'In Progress \(Safety Worker, ' \+ n \+ '\)'/.test(s) && /\^safety worker\/i/.test(s)
  ? ok('the Safety Worker is on Who Keeps the Systems Updated (MISMO Money by pull request), and its started items say In Progress (Safety Worker, CN-xxx) (CN-208, CN-211)') : no('The Safety Worker must be described and its started items marked (CN-208, CN-211).');
/* CN-209 (Dec 5, 2026): the system page packs with no gaps */
/\.sy-pair\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\);gap:12px;align-items:stretch/.test(s) && !/\.sy-grid\{/.test(s) && /id = 'sy-na'/.test(s) && /id = 'sy-conn'/.test(s) && /id = 'sy-hist'/.test(s) && /'Failures in the Last 30 Days'/.test(s) && /And ' \+ \(HI\.length - n\) \+ ' Older, in History'/.test(s) && /\.sy-ct thead\{display:none\}/.test(s)
  ? ok('Systems: header band with tiles, Needs Attention, one Connections table (stacked on a phone), the pair stretched to one height, compact History (CN-209)') : no('The system page must keep the CN-209 layout (full-width rows, the pair at one height, no empty cards).');
/* CN-212 (Dec 5, 2026): Today is At a Glance; #at-a-glance, and #today still opens it */
/data-hq="today" title="At a Glance">[\s\S]{0,600}?<span>At a Glance<\/span>/.test(s) && /k === 'today' \? '#at-a-glance'/.test(s) && /l === 'at-a-glance' \|\| l === 'at a glance' \|\| l === 'today'/.test(s) && /\['today','At a Glance','today'\]/.test(s) && /'cs2-k', 'At a Glance'/.test(s) && !/<span>Today<\/span>/.test(s)
  ? ok('At a Glance in the menu, kicker and phone tab; #at-a-glance, with #today as the old link (CN-212)') : no('Today must be At a Glance everywhere, with #today still opening it (CN-212).');
/* CN-244 (Dec 6, 2026, csys-a11y): readable text, and the browser checks scan every section for accessibility problems */
const T = fs.readFileSync(new URL('../tests/back.cjs', import.meta.url), 'utf8');
const W = fs.readFileSync(new URL('../../.github/workflows/connected-systems-checks.yml', import.meta.url), 'utf8');
/:root\{[^}]*--ink-3:#547086;[^}]*--warn:#8a5c10;/.test(s) && (s.match(/--ink-3:#8aaac0;--link:#74bfeb;/g) || []).length === 2 && !/--ink-3:#7794aa/.test(s)
  && /axe\.run\(document, \{ runOnly: \{ type: 'tag', values: \['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'\] \} \}\)/.test(T) && /for \(const theme of \['light', 'dark'\]\)/.test(T) && /axe-core@\d/.test(W)
  ? ok('readable muted text and links in both themes; the browser checks run an accessibility scan in light and dark (CN-244)') : no('The muted text must stay readable and the browser checks must keep their accessibility scan (CN-244).');
/var CEIL = 716800, SIZES = \{\};/.test(s) && /SIZES\[path\] = bytes\.length;/.test(s) && /over 70% of the save relay’s 1 MB limit \(716,800 bytes\)/.test(s)
  && /const SHIFT = process\.env\.CS_NOW/.test(T) && /page\.addInitScript\(shiftClock, SHIFT\)/.test(T) && /Storage watch \(CN-271\)/.test(T)
  ? ok('storage watch: a file near the relay’s 1 MB shows on System Health; the browser checks can run on any date with CS_NOW (CN-271)') : no('The storage watch on System Health and the date-proof clock in the browser checks must stay (CN-271).');
/* CN-326 (Dec 6, 2026): one writer per shared file; notices, failures and todos from their own files when live (no seed), else systemsmap.json */
/var PARTS = \[\['notices', 'data\/csnotices\.json'\], \['failures', 'data\/csfailures\.json'\], \['todos', 'data\/cstodos\.json'\], \['storage', 'data\/csstorage\.json'\], \['usage', 'data\/csusage\.json'\], \['team', 'data\/csteam\.json'\]\]/.test(s) && /Array\.isArray\(c\[part\]\)\) && !j\.seed && !d\.seed && !c\.seed/.test(s) && /return read\(FILE\.replace\('\/file\/', ''\)\)\.then\(withParts\)/.test(s) && /Reads notices, failures and todos from their own files/.test(T)
  ? ok('reads notices, failures and todos from csnotices, csfailures and cstodos when live, falling back to systemsmap.json (CN-326)') : no('Notices, failures and todos must come from their own files when live, with systemsmap.json as the fallback (CN-326).');
/* CN-419 (Dec 8, 2026): Claude API Usage reads data/csusage.json like Storage reads csstorage.json; days over the alert line gold with a gold count on the menu; the Console reading gold past 7 days */
/<section class="view" id="v-usage" aria-label="Claude API Usage" hidden>/.test(s) && !/id="nav-usage-n"/.test(s) && /function paintUsage\(\)/.test(s) && /if \(p\[0\] === 'usage'\) cur\.usageAt = j\.docs\.current\.usageAt;/.test(s) && /function ugOldDays\(cn\)\{ return cn && cn\.estimate \? 31 : 7; \}/.test(s) && /function ugOld\(cn\)\{ var a = ugAge\(cn\); return a != null && a > ugOldDays\(cn\); \}/.test(s) && /id = 'ug-est-figs'/.test(s) && /data-go="usage"/.test(s) && /Claude API Usage: /.test(T)
  ? ok('Claude API Usage page: csusage.json, days over the alert line in gold (no count in the menu, Dec 9, 2026), the Console reading gold past 7 days (31 with the hourly estimate, Dec 9, 2026), in Help (CN-419)') : no('The Claude API Usage page must read data/csusage.json, show its gold days and count, its Console reading and its Help card (CN-419).');
console.log(bad ? bad + ' problem(s).' : 'No problems.'); process.exit(bad ? 1 : 0);
