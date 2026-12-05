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
/method:\s*'(PUT|POST)'/.test(s) || /\/commit\b/.test(s) ? no('The page must never save.') : ok('never saves');
/<script src="\/team-hq\/src\/systems\.js|\/team-hq\/src\/systems\.js\?v=/.test(s) ? ok('draws with Team HQ’s systems.js') : no('The drawing code address changed.');
/var BUILD = '\d{8}-\d{4}'/.test(s) ? ok('version stamp') : no('No version stamp.');
/var EVERY = 15 \* 60000/.test(s) && !/setInterval\([^)]*5 \* 60000/.test(s) ? ok('re-reads the map no more than every 15 minutes (CN-117)') : no('The map must be re-read no more often than every 15 minutes (CN-117).');
/r\.status === 429 \|\| \(j && j\.error === 'RATE_LIMITED'\) \|\| \/rate limit exceeded\/i/.test(s) && /if \(Date\.now\(\) < RL_UNTIL\) return Promise\.reject/.test(s) ? ok('waits out GitHub’s hourly limit (CN-117)') : no('A rate-limit answer must pause every relay read (CN-117).');
/* CN-194 (Dec 5, 2026): five sections plus Help, the three map views, old addresses, and still only the same two reads */
['today', 'map', 'systems', 'work', 'safety', 'help'].every(k => s.includes('data-hq="' + k + '"')) ? ok('the menu has Today, Map, Systems, How Work Moves, Safety and History and Help (CN-194)') : no('The menu must have the five sections and Help (CN-194).');
['data-mv="map"', 'data-mv="map/focus"', 'data-mv="map/flows"'].every(k => s.includes(k)) && /aria-pressed="true">Full Map</.test(s) ? ok('Full Map (the default), Focus Map and Where Work Flows (CN-194)') : no('The map needs its three views, Full Map first (CN-194).');
/l === 'follow the work'/.test(s) && /var SAFE = \['Security', 'To Rock Solid', 'Coverage', 'What Changed', 'On Its Own', 'Change Notices', 'Failures', 'Relay Requests'\]/.test(s) && /l === 'help'/.test(s) && /l === 'who'/.test(s) ? ok('old #section addresses open where they moved (CN-194)') : no('Old #section addresses must keep working (CN-194).');
(s.match(/\bfetch\(/g) || []).length === 2 ? ok('reads only the map and the relay requests, as before (CN-194: same data, same reads)') : no('The page must read nothing new (CN-194).');
/id="hdrawer"/.test(s) && /MismoBack\.layer\(\{ isOpen: function\(\)\{ return !hd\.hidden; \}/.test(s) ? ok('Help is a panel on every page, closed by Back (CN-194)') : no('Help must be a panel that Back closes (CN-194).');
/border-radius:(8|10|12|14)px/.test(s.replace(/#msheet[^\n]*|\.mm-[^\n]*|html\.ph[^\n]*|\.cs-grid\.mm-on[^\n]*/g, '')) ? no('New pieces must keep square 4px corners (CN-194).') : ok('square corners outside the phone layer (CN-194)');
/* CN-196 (Dec 5, 2026): Map is first in the menu and the opening page; an address with no #section opens it */
(() => { const n = [...s.matchAll(/<nav aria-label="Connected Systems" id="nav">([\s\S]*?)<\/nav>/g)][0]; const order = n ? [...n[1].matchAll(/data-hq="([a-z]+)"/g)].map(m => m[1]).join(',') : '';
  order === 'map,today,systems,work,safety,help' && /data-hq="map" aria-current="page"/.test(s) && /page = 'map',/.test(s) && /if \(!h \|\| l === 'overview'\) return \{ k: 'map' \}/.test(s) && /function hashOf\(k\)\{ return k === 'map' \? location\.pathname/.test(s)
    ? ok('Map comes first and opens with no #section; then Today, Systems, How Work Moves, Safety and History, Help (CN-196)') : no('Map must be first in the menu and the opening page (CN-196); menu is ' + order); })();
/* CN-199 (Dec 5, 2026): systems within each area from most to least important */
/var RANK = \['MISMO Money', 'Member 360', 'IIF Planning HQ', 'MBA Accounting Desk', 'Membership Desk',/.test(s) && /'Team HQ', 'Contractor HQ', 'Scheduler', 'Huddle', 'Connected Systems'\]/.test(s) && /g\[1\] = byRank\(g\[1\]\)/.test(s) && /var L = byRank\(\(D\.systems/.test(s) && /AO\[a\.id\] - AO\[b\.id\]/.test(s)
  ? ok('systems go most important first in the Systems list, the Focus Map and System Health (CN-199)') : no('Systems must follow the CN-199 order within each area.');
console.log(bad ? bad + ' problem(s).' : 'No problems.'); process.exit(bad ? 1 : 0);
