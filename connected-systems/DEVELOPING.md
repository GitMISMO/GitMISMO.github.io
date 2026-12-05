# Developing Connected Systems

How the Connected Systems app works, for whoever changes it next. Every MISMO system follows the
`mismo-connected-systems` skill (stay in your lane, connections are contracts, never overwrite newer work, the same
safety net everywhere). **When something changes, update Help (inside the page), this file and CHANGELOG.md together.**

## What It Is

A view-only app at https://resources.mismo.org/connected-systems/ that shows how MISMO's systems fit together, for
people who should see it without being in Team HQ (for example MBA staff and leadership). Jonna asked for it on
Nov 24, 2026, "like the Membership Desk or the MBA Accounting Desk", with all the same information as Team HQ's
Connected Systems page, and so that giving someone access never affects or opens Team HQ.

Left menu (CN-194, CN-196, Dec 5, 2026): five sections plus Help. **Map** (first, and the opening page: Full Map, Focus
Map, Where Work Flows), **Today** (Needs You and System Health), **Systems** (one page per system), **How Work Moves** (Follow the Work)
and **Safety and History** (the hero numbers, then tabs for Security, To Rock Solid, Coverage, What Changed, On Its Own,
Change Notices, Failures and Relay Requests, with one search). **Help** is a panel over any page holding Help and Who
Keeps the Systems Updated. Search finds systems, stories and sections. The foot of the menu shows **As Of** (the record's
asOf date) and Dark Mode. Jonna and Vanessa (and any Team HQ admin) see **Edit in Team HQ**, which opens
/team-hq/?page=systems. See "The Five Sections" at the end.

## Where Everything Lives

- **The page:** `connected-systems/index.html` in GitMISMO.github.io. Built by `connected-systems/tools/build.py`,
  which takes the masthead, left menu, search and Dark Mode from the MBA Accounting Desk (accounting-desk/index.html),
  so the shell stays the same as the desks. Run `python3 connected-systems/tools/build.py <yyyymmdd-hhmm>` after any
  change to build.py, then `node connected-systems/tools/check.mjs`.
- **The drawing:** Team HQ's own `src/systems.js` (GitMISMO/team-hq, served at /team-hq/src/systems.js), loaded with
  a stand-in `window.__S` (me '', a one-collection db whose onSnapshot hands over the record). Because nobody is an
  editor here, it draws with no Edit controls. Team HQ's DEVELOPING.md notes this, so a change to systems.js that
  needs `window.__S` to offer more must keep working here.
- **The data:** GitMISMO/connected-systems-data `data/systemsmap.json` (private): the same file as Team HQ's
  `data/systemsmap.json` in GitMISMO/team-hq-data (records `current` and `requests`). Read with
  `GET <relay>/connected-systems/file/data/systemsmap.json` (reply `{content: base64}`), once on opening, then every
  15 minutes while the tab shows (see GitHub's Hourly Limit below).
- **The copy:** GitMISMO/mismo-connections `.github/workflows/connected-systems-copy.yml` (Connected Systems Copy),
  every 10 minutes: copies team-hq-data data/systemsmap.json to connected-systems-data when it changed. Uses that
  repository's NOTICES_TOKEN. It only ever writes that one file.

## The Back Button

CN-033 (Jonna, Nov 25, 2026): the shared `/assets/back.js` (owned by Forms and shared pages; loaded in `<head>` right
after session.js, never copied here) makes each change of page a step in the browser's history, so Back goes to the last
page and Forward goes again. Since CN-194 a page is more than its menu button (a map view, a Safety and History tab, a
system), so the page names itself with `MismoBack.pages({ current, go })`: `current()` is the page key (`today`, `map`,
`map/focus`, `map/flows`, `systems/<id>`, `work`, `safety/<tab>`) and `go(k)` is `show(k)`; `show()` calls
`MismoBack.check()`. `mark()` still puts aria-current on the section's menu button. Back first closes what's open,
registered with `MismoBack.layer` at the end of the main script, bottom first: the list under a headline number
(`.cs-drill`, closed with its ×), the system or story panel beside the Full Map (`.cs-panel`, closed with its × or the
story's Close ×), then the Help panel (`#hdrawer`). The page keeps its key in the address with `history.replaceState`;
back.js keeps its note on the entry when it does. Never add a `history.pushState` of our own. If Team HQ's systems.js
renames those classes, the browser check fails.

## The Masthead

CN-053 (Jonna, Nov 26, 2026): the masthead is Certification Management's exactly, so the MISMO logo sits in the same
spot in every tool. A 68px navy bar (#0d314c), 22px in from the left, with a 1px line along its foot (box-shadow 0 1px 0
rgba(80,164,219,.28)); the white logo box 9px 13px with 5px corners and a sky line (box-shadow 0 1px 0
rgba(80,164,219,.35)), the logo 24px tall and 157px wide; 14px gaps, a 1px divider 42px tall in rgba(80,164,219,.4),
and the name at 16px, weight 500, #94c8e9. On a phone (560px or narrower), as Certification Management does: a 62px bar
16px in, 11px gaps, the logo box 7px 10px, the logo 19px tall, the name 13px. The right-hand group (eyebrow, View Only,
Edit in Team HQ, sign-in chip) is unchanged.

`tools/build.py` sets these rules itself (the `MAST` block) over whatever the Accounting Desk's copy has, so the
measurements here never depend on the Accounting Desk. The left menu and the map's stuck position go by `--hq-h`,
and the page sets the map's sticky top and the scroll-margins of Team HQ's drawing to `--hq-h` + 8px (they were made for
a shorter bar), so nothing slides under the bar. Checked side by side with resources.mismo.org/cms/ at 1440px and
390px wide: the logo box is at the same spot to the pixel. The older December hat (`.santa`, `#mismo-hat`,
`html[data-season="december"]`) is gone; the shared /assets/holiday.js (loaded by session.js) does December.

## Build Note

`tools/build.py` copies the masthead, menu and Dark Mode from accounting-desk/index.html. It moves the CSS and defs
ranges by however far the Accounting Desk's CSS has moved (it had grown by its favicon line, CN-030), finds the rail
script by its opening comment (`/* the rail`) up to its `</script>` (the desk's own script grows above it), and its
asserts stop the build if anything else shifted. Rebuilding with the same stamp must give the same page.

## Access

Relay key `connected-systems` in `_internal/projects.json`: repo GitMISMO/connected-systems-data, `readable:
["data/"]`, `writable: []`. That repository holds nothing but the copy, so the key reaches nothing else. People &
Access: the Connected Systems row in `assets/tools.json` (View is enough). It is also in Team HQ's `also` (CN-119, Nov 30, 2026):
People & Access gives people with Team HQ Connected Systems at Team HQ's level, and since CN-027 it never removes or
lowers it for people given Connected Systems on its own (they keep it).

## Safety Net

- Checks: `.github/workflows/connected-systems-checks.yml` runs `tools/check.mjs` on every change (scripts parse,
  safety list, no keys, its own key and file only, never saves, version stamp, 15-minute reads and the rate-limit pause,
  and since CN-194 the five sections, the three map views, old addresses, no new reads, Help as a panel and square corners).
- Browser check: `connected-systems/tests/back.cjs` (same workflow) opens the page in headless Chrome with a pretend
  sign-in and a made-up map (`tests/sample-map.json`, never the real one, plus a made-up busy version built in the test),
  loading back.js and Team HQ's systems.js from their live copies, and checks the Back button (below) and, since CN-194,
  Today, the Focus Map, Where Work Flows, Systems, the Safety and History search, old addresses and a 390px phone in
  both themes. Locally: `npm install --prefix /tmp/pw playwright`, then
  `NODE_PATH=/tmp/pw/node_modules CHROME_PATH=/usr/bin/google-chrome node connected-systems/tests/back.cjs`.
- Version stamp: `BUILD` in the page, shown at the foot of Help.
- Nothing saves: the stand-in db refuses every save, and the key has no writable folder.
- System Health and incoming-data warnings live in Team HQ's Connected Systems (the record's own data); the copy job's
  failures reach the Failure Watcher like every other GitHub job.

## GitHub's Hourly Limit (CN-117, Nov 29, 2026)

Every MISMO tool reads and saves through the one save relay, which shares one GitHub account and its 5,000 calls an
hour (on Nov 23 it ran out and every app's saves failed until the hour reset). The page reads its one file when it
opens, then `tick()` (a one-minute check) reads it again only when the last read is 15 minutes old (it was every 5): the
map isn't a busy file, and the copy job brings it over at most every 10 minutes. Nothing is read while
`document.hidden`; a read missed then (`missed`) is done once when the tab shows again. Focus doesn't read.

Every read goes through `read()`. A rate-limit answer (HTTP 429, error `RATE_LIMITED`, or a message containing "rate
limit exceeded") sets `RL_UNTIL` to the reset time it gives (`resetAt`, `reset`, `Retry-After` or
`X-RateLimit-Reset`; 5 minutes if none, never more than 65), and until then every read fails at once without going
out. If that happens on opening, the page says calmly that the map will open in a few minutes and when (`waitSay()`; since CN-120 it never names GitHub, the relay or a job), and `rlResume()` loads it on
its own when the pause ends (or when the tab next shows); once open, a refresh that hits it keeps the map it has and
catches up after. The page never saves, so there is no save to keep. Connected Systems has no GitHub job of its own that
uses a MISMOGH key; the Connected Systems Copy job (in GitMISMO/mismo-connections, every 10 minutes, NOTICES_TOKEN,
a few calls a run when nothing changed) was left as it is. Checks: `check.mjs` looks for the 15 minutes and the pause;
`tests/back.cjs` forces a 429 (one read during the pause, the waiting line, then the page loads on its own) and counts
reads on focus and on showing the tab.

Relay Requests (CN-181) are read through `__S.readBytes`, which Team HQ's systems.js calls as soon as it draws. Since
CN-188 (Dec 5, 2026) `readBytes` holds every call until the **Relay Requests** page is first opened (`rrGo()` in
`show()`), so opening the page reads the relay once, as CN-117 requires; what people see is the same. Don't loosen the
two CN-117 browser checks; if Team HQ's drawing starts reading anything else on its own, hold it the same way.

## No Pop-Ups About Background Problems (CN-120, Nov 30, 2026)

Jonna's rule for every MISMO tool: no pop-up, banner or toast tells staff about a problem in the background (a flow, a
feed, a GitHub job, the relay or GitHub's hourly limit, storage). The Failure Watcher emails Jonna about failed jobs and
flows, and System Health is where anything else belongs. Connected Systems never had such a pop-up: it is view only and
shows only the page's own loading messages, in place of the map, when the person opens it. Those stay, worded calmly:
the waiting line no longer names GitHub's hourly limit, and a failed read says "The map didn't open this time" (the
error goes to the browser console, not the screen). Connected Systems has no System Health page and no storage of its
own to record one in; the copy job's failures reach the Failure Watcher, and the map's own System Health lives in Team
HQ's Connected Systems. `tests/back.cjs` checks the waiting line names no GitHub, relay, limit or HTTP code. Don't add
a background-problem banner here; if the page ever needs to report one, it goes to System Health, shown only to Jonna.

## Phone (Nov 27, 2026)

- The phone layer is the last script in build.py. `html.ph` is set when `(max-width:700px), (max-height:500px) and (max-width:1000px)` matches, `html.land` when wider than tall. On a phone the rail is hidden and `#mtab` (bottom tab bar) and `#msheet` (More: every page from the rail's own buttons, Search through `__deskFind`, Dark Mode through the rail's theme button) take its place; pages still change by clicking the rail's buttons, so Back (CN-033) and the hash work as on a computer.
- Full-screen map (`html.mapmode`, `.cs-grid.mm-on`): opens on its own when a phone turns sideways on Overview (not again until it is turned upright, if you leave it), or from Full Screen. The map is fitted with a width on `.cs-mapin`; pinch, drag and double-tap set a CSS transform on it. A drag never counts as a tap on a box. The panel (a box's story) becomes a side drawer, or a bottom sheet upright. Both the sheet and the full-screen map are MismoBack layers.
- The masthead stays the shared phone size (CN-053); only the Edit in Team HQ button is hidden on a phone.
- The defs slice is now found by its opening line, like the CSS and the rail script, because the Accounting Desk's lines above it move.

## Failures Intro and Who Keeps the Systems Updated (CN-183, CN-190, Dec 5, 2026)

- **Failures intro (CN-183):** the words are Team HQ's (CN-182): "Every 30 minutes the Failure Watcher looks at failed
  jobs, Power Automate flows and every system's own health check. …" They come from Team HQ's systems.js; until its
  CN-182 is live, `touch()` swaps the old intro ("reruns or fixes it, and you get one email") for them, and does nothing
  once Team HQ's own words arrive. The counts and cards are Team HQ's drawing and the record, unchanged.
- **Who Keeps the Systems Updated (CN-190):** its own page (`#v-who`, key `who`, `#who` in the address), next to Help:
  the System-Wide Editor entry (Jonna's chat for work across several systems; owner Jonna), then the four parts
  (System-Wide Editor, Change Notices, Failure Watcher, Perry's and Vanessa's Claudes) in plain words. `touch()` (run
  on every change to the drawing) adds a "Who keeps the systems updated →" link to the panel of the Change Notices,
  Failure Watcher and System-Wide Editor boxes. The System-Wide Editor box itself comes from the Connections Map
  through Team HQ's record (asked for in the map changes); until then the entry is on this page.

## Needs You Counted Once per Job (CN-193, Dec 5, 2026)

Approved by Jonna. The Failure Watcher's log can hold several rows for one job (Connected Systems Page Checks was logged
at 9:49 and 10:02), and Team HQ's drawing counts rows, so the Overview tile and Failures said 3 need Jonna when one did.
`countFix()` (run from `touch()` on every change to the drawing) sets the Failures number, its Need You tile, the
Failures tab count and the Overview tile ("failed jobs need you", hidden at 0) to `needYou()`: open Needs Jonna rows
counted once per job (`wf`, or repo|workflow for older rows without one), leaving out a job whose Needs You issue is
closed (a newer Resolved row for the same job; the watcher also rewrites such rows to Resolved). Every row still shows
where it did; only the numbers change. If Team HQ's drawing starts counting the same way, it sets the same numbers and
this does nothing. `tests/back.cjs` checks it with a made-up log (two rows for one job, one closed job).

## The Five Sections (CN-194, Dec 5, 2026)

Approved by Jonna ("i like the reorganization but i like the dyanmicness of the original map can you give me both"). The
page had 12 sections with overlapping names, the same facts in several places, and a map drawing all 242 connections at
once. Same data and the same reads as before (the map once on opening, then every 15 minutes; Relay Requests when that
tab is first opened or the Safety and History search is used); nothing new is saved.

- **Page keys** (`show(k)`, `norm(k)`, `fromHash()`): `today`, `map` (Full Map), `map/focus`, `map/flows`,
  `systems/<id>`, `work`, `safety/<tab>`. The address shows the key (`#map/focus`, `#safety/Failures`). **Old links:**
  `#Follow the Work` opens `work`; `#Security`, `#To Rock Solid`, `#Coverage` (or the record's keyperson.nav),
  `#What Changed`, `#On Its Own`, `#Change Notices`, `#Failures` and `#Relay Requests` open that tab of Safety and History;
  `#help` and `#who` open the Help panel on the Map; no address (and `#overview`) opens the Map (CN-196); `#today` opens Today.
- **Team HQ's drawing** is still one piece (`#csw`); `apply()` sets a class: `m-map` shows only the System Map band,
  `m-work` only Follow the Work, `m-safe` the hero, `#safebar` (moved in right after the hero by `placeSafe()`, put back
  after every redraw) and the chosen band. Team HQ's own tab row stays hidden; our tabs click it. Clicking an item that
  shows a system on the map (in How Work Moves or Safety and History) opens the Full Map with it picked, as playing a story
  always did.
- **On Its Own** isn't named in the notice's list of tabs; it is a tab of Safety and History (after What Changed), so its
  old address still has a home. Decided by Connected Systems' Claude, Dec 5, 2026.
- **Today** (`needs()`, `paintToday()`): Change Notices whose status says Needs Jonna (open in Change Notices, found by
  number); Failure Watcher Needs You rows counted once per job (`openFails()`, the CN-193 rule; opens the Needs You issue,
  `link`, in a new tab, with See in Failures beside it); To Rock Solid items whose who is `You`, leaving out those Team HQ
  puts in Coming Up Later (due more than 60 days out); and open items of the record's `requests` doc (the Relay and AWS
  Requests (Jonna) list, not done and not `later`; open in To Rock Solid, where that list shows). `goFind()` opens the tab
  and scrolls to the item. The figure boxes filter the list.
- **System Health** (`healthOf()`): one light per system on the map. Red: an open Needs You failure of that system, or a red
  problem in its health report. Amber: a failure of it in the last 24 hours (not Not an Issue), an amber problem, or a
  health report older than 36 hours. The record carries no health reports today, so the lights come from the Failure
  Watcher's log; if Team HQ's record ever carries them (`current.health` as a list or map in the README's health-report
  shape, or `systems[].health`), they are used without a change here. `failSys()` matches a log row to a system by its
  system name, the part before or inside brackets ("Member 360 (Power Automate)", "MISMO Connections (Change Notices)"),
  or the start of its job's name ("Connected Systems Page Checks"); rows that match nothing don't light anything.
- **Systems** (`paintSys()`): list grouped by area and zone (a select on narrow screens). Owner: `systems[].owner` if the
  record has it, else the Coverage people whose items for it are on their account, else MBA / an outside service / Jonna.
  Connections in and out by partner; open Change Notices whose For names it (`sameName()`); its failures; To Rock Solid
  items (and its Relay and AWS Requests) not done, with keys (titles naming a key or token) on their own; who can step in
  from Coverage. Empty parts are left out and named on one line at the foot (no empty wells).
- **Focus Map and Where Work Flows** (`FOCUS`): built from mismo-connections `designs/connected-systems-focus-map.html`,
  with the record's area colors and IBM Plex Sans (no monospace). No lines until a system is picked; orange sends, blue
  receives, dashed by a person, dotted not live, one line per partner and direction. Engine Room lines only when one of
  them is picked or Show Engine Room Lines is ticked. **The pick (`SEL`) is shared**: the Focus Map sets it; the Full Map
  reads it from Team HQ's panel (`teamSel()`) and `syncFull()` clicks that box (or closes the panel) when switching back.
  Opening a system page picks it too.
- **Help** (`openHelp()`, `closeHelp()`): a right-hand panel (full width on a phone) with two tabs, Help and Who Keeps the
  Systems Updated (the CN-190 page, unchanged). The menu's Help button and the map boxes' "Who keeps the systems updated →"
  link open it. Escape, × and the scrim close it.
- **Phone**: the tab bar is Map, Today, Systems, Work, Safety and More (Help, Search, Dark Mode and every section). The
  full-screen map opens only on the Full Map (`window.__cs.isFull()`).

## Map First (CN-196, Dec 5, 2026)

Approved by Jonna ("i want the systems map to be the first thing on the nav please"). Map is the first menu button and
the first phone tab, ahead of Today; the rest keep CN-194's order (Systems, How Work Moves, Safety and History, Help).
The page opens on the Map's Full Map: `page` starts as `map`, `norm()` and `fromHash()` fall back to `map`, and
`hashOf('map')` is the bare address, so an address with no #section opens the Map; Today is `#today`. `#overview` (the
old opening page, which held the System Map) opens the Map; `#help` and `#who` open the Help panel over the Map. The
loading messages still show in `#v-today`, the one view showing before the drawing is ready. `check.mjs` checks the menu
order and the opening page; `tests/back.cjs` checks it opens on the Full Map with Map first, and its Today checks open
`#today`.

## Systems in Order of Importance (CN-199, Dec 5, 2026)

Approved by Jonna ("this list is ordered incorrectly, should be most important to least important"). `RANK` (next to
`sysList()`) lists the systems by name from most to least important; `byRank()` sorts by it (names match ignoring case
and & for and), and systems it doesn't name (Marketing, kept as it is, and any new system) follow in the record's own
order. It is used by the Systems list and its select (`groupsOf()`, which was alphabetical), the Focus Map's area boxes,
and Today's System Health strip (`areaOrder()`: red, then amber, then green, and within each light area by area, most
important first; it was alphabetical). Keeping problems first on the strip was decided by Connected Systems' Claude.
The Full Map is Team HQ's drawing and follows Team HQ's part of CN-199. When a system is added, add it to `RANK` where
Jonna wants it.

