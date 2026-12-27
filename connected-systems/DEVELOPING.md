# Developing Connected Systems

How the Connected Systems app works, for whoever changes it next. Every MISMO system follows the
`mismo-connected-systems` skill (stay in your lane, connections are contracts, never overwrite newer work, the same
safety net everywhere). **When something changes, update Help (inside the page), this file and CHANGELOG.md together.**

## What It Is

A view-only app at https://resources.mismo.org/connected-systems/ that shows how MISMO's systems fit together, for
people who should see it without being in Team HQ (for example MBA staff and leadership). Jonna asked for it on
Nov 24, 2026, "like the Membership Desk or the MBA Accounting Desk", with all the same information as Team HQ's
Connected Systems page, and so that giving someone access never affects or opens Team HQ.

Left menu (CN-194, CN-196, CN-200, Dec 5, 2026; two groups since Dec 6, 2026): **How It Connects**: **Map** (first, and
the opening page: the hero, then Full Map, Focus Map, Where Work Flows) and **How Work Moves** (Follow the Work); **How
It’s Doing**: **At a Glance** (Working Now since Dec 17, 2026, then Needs You and System Health; called Today until CN-212), **Systems** (one page per system),
**Safety** (Readiness Scorecard, What Needs Doing, What Runs on Its Own), **Relay and AWS** (the save relay and MBA’s AWS
account: the request with MBA IT, the asks for the next one, every request sent with its Word document), **Storage**
(one bar per system against the relay's 1 MB limit, since Dec 7, 2026), **Claude API Usage** (automatic Claude run costs
and the daily ceiling, since Dec 8, 2026) and **History** (one timeline). Items open in a right rail (`#xrail`). **Help** is its own page at the foot of the menu, just above As
Of (since Dec 5, 2026; it was a panel), with What Each Section Is and Who Keeps the Systems Updated. Search finds
systems, stories and sections. The foot of the menu shows **As Of** (the record's asOf date) and Dark Mode. Jonna and
Vanessa (and any Team HQ admin) see **Edit in Team HQ**, which opens
/team-hq/?page=systems. See "The Five Sections" and "Safety and History Rebuilt" at the end.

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
- **Storage (Jonna, Dec 7, 2026):** `data/csstorage.json`, written hourly by Storage Watch in mismo-connections
  (`tools/storage-watch.mjs`) into team-hq-data and copied here like the other part files: `{docs:{current:{storageAt,
  storage:[{sys, repos, files, over70, over100, oldCopies, pct, repoMB, building, top:[{repo, path, bytes, changed, old}]}]}}}`.
  The Storage page (`paintStore`) draws one bar per system from it; a test in `tests/back.cjs` covers it.
- **Claude Usage (CN-418, CN-419, approved by Jonna Dec 8, 2026):** `data/csusage.json`, written hourly by Usage Watch in
  mismo-connections into team-hq-data and copied here by Connected Systems Copy: `{docs:{current:{usageAt, usage:{alertUsd,
  automatic:{todayUsd, last7Usd, monthUsd, month, runsMonth, byDay[{day, usd}], bySystem[{name, usd}], byKind[{name, usd}]},
  overDays[{day, usd}], console, note}}}}` (US dollars, Denver days; `console` is null until a Team Claude session reads
  the Claude Console: `{checkedAt, checkedBy, period{from, to}, totalUsd, creditsLeftUsd, keys[{name, workspace, usd,
  lastUsed}], byModel[{model, usd}], note, daysOld}`). No key is ever in the file. It is the fifth part file in `PARTS`
  (`partLive` takes `usage` as an object, the others as arrays). The **Claude API Usage** page (renamed from Claude Usage Dec 9, 2026; Each Day bars newest first) (`paintUsage`, key `usage`,
  address `#usage` or `#claude-usage`, in the menu after Storage) shows today, the last 7 days, this month (with runs) and
  the days over the alert line as figures that open the right rail (`openUsage`) with what makes them up; a bar per day
  with the dashed alert line (a day in `overDays` is gold, and `ugBadge()` puts a gold count on the menu item after every
  read); this month by system and by kind; and the Console reading (whole account, credits left, each key, each model,
  As Of), gold with a plain sentence when more than 7 days old (`ugOld`). Read only; no pills. Tests in `tests/back.cjs`
  (a made-up `ugSample()`, also in the accessibility scan) and a line in `check.mjs`.
  Since Dec 8, 2026 (CN-420) `usage.capUsd` (the daily ceiling) is the chart's line when set, and `usage.held`
  [{system, notices}] with `heldNote` fills a **Waiting for Tomorrow** box at the top (`ugHeld`, `ugIsHeld`); `nWord` says
  Waits for Tomorrow (Daily Ceiling) for a held notice and `ugBadge` adds held notices to the menu count. Storage rows
  (CN-421) show `store.mb` (the largest data repository with its history) under the bar, turn gold with `store.note` in
  the panel when `store.flag` is 'gold' (750 MB), and a top file with `closed` says it is a finished log. Tests in `tests/back.cjs`.
- **The part files (CN-326, Dec 6, 2026):** notices, failures and todos each also have their own file, `data/csnotices.json`,
  `data/csfailures.json` and `data/cstodos.json` (see One Writer per Shared File below).
- **The copy:** GitMISMO/mismo-connections `.github/workflows/connected-systems-copy.yml` (Connected Systems Copy),
  every 10 minutes: copies team-hq-data data/systemsmap.json to connected-systems-data when it changed. Uses that
  repository's NOTICES_TOKEN. Since CN-181 it also brings team-hq-data `data/relay-requests/` (the relay requests'
  list, history.json, and their Word documents); it writes nothing else.

## The Back Button

CN-033 (Jonna, Nov 25, 2026): the shared `/assets/back.js` (owned by Forms and shared pages; loaded in `<head>` right
after session.js, never copied here) makes each change of page a step in the browser's history, so Back goes to the last
page and Forward goes again. Since CN-194 a page is more than its menu button (a map view, a
system), so the page names itself with `MismoBack.pages({ current, go })`: `current()` is the page key (`today` for At a Glance, `map`,
`map/focus`, `map/flows`, `systems/<id>`, `work`, `safety`, `history`) and `go(k)` is `show(k)`; `show()` calls
`MismoBack.check()`. `mark()` still puts aria-current on the section's menu button. Back first closes what's open,
registered with `MismoBack.layer` at the end of the main script, bottom first: the list under a headline number
(`.cs-drill`, closed with its ×), the system or story panel beside the Full Map (`.cs-panel`, closed with its × or the
story's Close ×), the right rail (`#xrail`, CN-200), then the Help panel (`#hdrawer`). Opening an item on another page
(`goItem()`, from Today) changes page first and opens the rail 160ms later, so they are two steps and Back closes the
rail before it leaves the page. The page keeps its key in the address with `history.replaceState`;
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
["data/"]`, `writable: ["data/health-report.json", "data/relay-sent.json"]` (the page-error report, CN-298, Dec 6, 2026,
and Mark as Sent, Dec 14, 2026: its only two saves). That repository holds nothing but the copy and those two files, so
the key reaches nothing else. People &
Access: the Connected Systems row in `assets/tools.json` (View is enough). It is also in Team HQ's `also` (CN-119, Nov 30, 2026):
People & Access gives people with Team HQ Connected Systems at Team HQ's level, and since CN-027 it never removes or
lowers it for people given Connected Systems on its own (they keep it).

## Safety Net

- Checks: `.github/workflows/connected-systems-checks.yml` runs `tools/check.mjs` on every change (scripts parse,
  safety list, no keys, its own key and file only, never saves, version stamp, 15-minute reads and the rate-limit pause,
  since CN-194 the sections, the three map views, old addresses, no new reads, Help as a panel and square corners, and
  since CN-200 the hero above the view switch, the scorecard's ten columns in order, What Needs Doing's paging, History's
  timeline and right rail, and the one shared read of the relay requests).
- Browser check: `connected-systems/tests/back.cjs` (same workflow) opens the page in headless Chrome with a pretend
  sign-in and a made-up map (`tests/sample-map.json`, never the real one, plus a made-up busy version built in the test),
  loading back.js and Team HQ's systems.js from their live copies, and checks the Back button (below) and, since CN-194,
  Today, the Focus Map, Where Work Flows, Systems, old addresses and a 390px phone in both themes, and since CN-200 the
  hero on every Map view, the Readiness Scorecard (cells, percentages, the rail, What Needs Doing's groups and paging)
  and History (order, 7-day counts, kind, system and search filters, the relay request's Word document, one read). Locally: `npm install --prefix /tmp/pw playwright`, then
  `NODE_PATH=/tmp/pw/node_modules CHROME_PATH=/usr/bin/google-chrome node connected-systems/tests/back.cjs`.
  Since CN-244 the install is `npm install --prefix /tmp/pw playwright axe-core` (the workflow pins playwright@1.63.0 and
  axe-core@4.14.1). See "Accessibility Scan" below.
- Version stamp: `BUILD` in the page, shown at the foot of Help.
- Nothing saves but the page-error report (CN-299, below) and Mark as Sent (`rrMarkSent()`, Jonna only, to
  `data/relay-sent.json`; mismo-connections' `tools/relay-sent.mjs` then records it): the stand-in db refuses every save,
  and the key may write only those two files.
- System Health and incoming-data warnings live in Team HQ's Connected Systems (the record's own data); the copy job's
  failures reach the Failure Watcher like every other GitHub job.

## Accessibility Scan (CN-244, Dec 6, 2026)

Approved by Jonna Dec 5, 2026 ("yes on safety worker"); To Rock Solid item csys-a11y. `tests/back.cjs` ends with an
**accessibility scan**: axe-core checks every section (the three map views, At a Glance, a system page, How Work Moves,
Safety, History), Help, a system picked on the Full Map and a scorecard item's right rail, in light and dark, against
WCAG 2.1 A and AA (labels, contrast, names, roles, keyboard rules). Any problem fails the checks. A **keyboard check**
opens Safety from the menu with Enter, a scorecard item with Enter (focus moves into the right rail), closes it with
Enter on its ×, and opens History with Space. A new section, panel or rail gets a step in the scan.

What the first scan found, and the fixes (all in `tools/build.py`):
- Muted text was too faint: the shell's `--ink-3` #7794aa is 3.2:1 on white (4.5:1 is the minimum). Light mode now uses
  #547086 (4.5:1 or more on every light surface, as the Membership Desk did in CN-241) and `--warn` #8a5c10 (was #a2701a,
  4.3:1). Dark mode's `--ink-3` is #8aaac0 (was #7a9db4, 4:1 on the raised surfaces).
- `--link` was never set, so Help's Open … buttons were #2477b8 on dark navy (3.2:1); dark mode sets it to sky #74bfeb.
- Focus Map tiles: the spoken name now starts with the tile's own words (name, count, then status), and a space sits
  between the name and the count so the visible text reads as two words.

Two problems are in the drawing Team HQ's `systems.js` makes, which this page loads but never edits: a map box's spoken
name ("Pretend Relay, Live") leaves out its visible "used by every app" line, and How Work Moves' story list puts
`role="button"` on the `<li>`s of an `<ol>`. The scan holds back only those two rules, only inside `#csw .cs-n` and
`#csw ol.cs-sbs` (`TEAM_HQ` in `tests/back.cjs`); CN-245 asks Team HQ to fix them. Remove the entries once that is live.
`check.mjs` checks the colors and that the scan is still there, in both themes, with axe-core in the workflow.

## Page Errors and the Health Report (CN-244 csys-errs, CN-299, Dec 6, 2026: live)

To Rock Solid item csys-errs: errors on people's screens go into the system's health report, `data/health-report.json` in
GitMISMO/connected-systems-data, in the README's health-report shape, so the Failure Watcher sees them (it reads that file
for every system). Jonna approved this one save on Dec 6, 2026 (CN-299), and Forms and shared pages let the
`connected-systems` relay key write exactly that file (CN-298: `writable: ["data/health-report.json"]`, matched as a path
prefix; every other path is refused, and readable is still `data/`).

- **Collector** (first script in the head, before session.js): `window.__csErrs` notes `error` and `unhandledrejection`
  (message, file without query, line, column, first 4 stack lines), at most 20 per open, skipping cross-origin
  "Script error.", ResizeObserver, network and rate-limit noise and browser extensions. Nobody's name or email is kept.
- **The one save** (`HR`, `hrSave()` in the page script): 15 seconds after the first error it reads the report, keeps its
  `page-error-*` problems seen in the last 3 days (`HR_DAYS`), adds the new ones and saves through
  `POST <relay>/connected-systems/commit` with one file, `data/health-report.json` (never the single-file PUT route, which
  checks the person's level rather than `writable`). One problem per error: key `page-error-<hash of message, file and
  line>` (the same each time, so the watcher looks once), level amber, a note that stays the same for the same error,
  `since`, `last`, `times` and details (count, section, version, stack). At most 10 problems, 3 saves per open, none during
  GitHub's hourly limit. Only Edit or Admin sign-ins can save (the relay refuses View with VIEW_ONLY); a refused or failed
  save goes to the console only. Nothing is ever shown on the screen (CN-120).
- **Never stale:** the watcher treats a report older than 36 hours as a red problem, so connected-systems-data's daily
  **Storage Watch** job (6:23 AM Mountain) now also rewrites `checkedAt` and drops page errors older than 3 days, once the
  file exists (its built-in key has `contents: write` for this only). Until the first page error there is no file and
  nothing to check.
- **Checks:** `check.mjs` fails on any other save: exactly one POST, one `/commit`, one `path:` (which must be `HR`, set to
  `data/health-report.json`), no PUT, PATCH or DELETE, and no email in the report. `tests/back.cjs` answers only that one save
  (any other is counted as a bad save and fails the tests) and checks an error on the screen is saved there, with nothing
  shown, an old page error dropped and the same error keeping its key. `window.__cs.hrNow()` saves at once, for the test.

## One Writer per Shared File (CN-294, CN-326, Dec 6, 2026)

Approved by Jonna (CN-295, CN-326). Team HQ split the parts of its record that other jobs write into their own files in
team-hq-data, each `{"docs":{"current":{"<part>":[...],"at":"<ISO time>","by":"<writer>"}}}`: `data/csnotices.json`
(notices; the Change Notices job), `data/csfailures.json` (failures, newest 100; the Failure Watcher) and
`data/cstodos.json` (todos; the Safety Worker, plus Jonna's tick in Team HQ). Each starts as a copy marked `"seed": true`
until its writer saves it. mismo-connections' Connected Systems Copy brings them into connected-systems-data next to
systemsmap.json (asked for in CN-327).

- `readMap()` reads systemsmap.json, then `withParts()` reads the three files (`PARTS`) with the same `read(path)`, in
  parallel, once per refresh. `partLive()` uses a file only when `docs.current[part]` is a list and no `seed` is set (at the
  top, on docs or on current); it then replaces that part of `current`, so Team HQ's drawing and every section see the
  same lists. Otherwise the part in systemsmap.json stays. A part file that answers 404 (not copied yet) is not asked for
  again for 6 hours; any other failure just keeps the fallback. Only the map read can ask the person to sign in again.
- Reads: the map once, then the small part reads in `PARTS` (notices, failures, todos, storage, usage, and Vanessa and
  Perry's changes in `data/csteam.json`), every 15 minutes (CN-117 still holds: nothing more on focus or
  showing the tab; a 429 pauses all of them). The tests count map reads and part reads separately.
- From Dec 20, 2026 Team HQ's saves leave out any part whose own file is live, so these reads must stay.
- Connected Systems writes none of these files (CN-295 part 2): its only saves are the health report (CN-299, above) and
  Mark as Sent (`data/relay-sent.json`).
- `check.mjs` checks `PARTS`, the seed rule and `readMap()`; `tests/back.cjs` checks a live csfailures.json replaces the
  failures, a seed csnotices.json does not, and each file is read once per open.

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
`show()`), so opening the page reads the relay once, as CN-117 requires; what people see is the same. Since CN-200
it is History that releases them (Relay Requests is a kind of History), and `readBytes` keeps the one
`data/relay-requests/history.json` answer for 15 minutes (`RB`), so History's timeline and Team HQ's drawing share one read. Don't loosen the
two CN-117 browser checks; if Team HQ's drawing starts reading anything else on its own, hold it the same way.

## No Pop-Ups About Background Problems (CN-120, Nov 30, 2026)

Jonna's rule for every MISMO tool: no pop-up, banner or toast tells staff about a problem in the background (a flow, a
feed, a GitHub job, the relay or GitHub's hourly limit, storage). The Failure Watcher emails Jonna about failed jobs and
flows, and System Health is where anything else belongs. Connected Systems never had such a pop-up: it is view only and
shows only the page's own loading messages, in place of the map, when the person opens it. Those stay, worded calmly:
the waiting line no longer names GitHub's hourly limit, and a failed read says "The map didn't open this time" (the
error goes to the browser console, not the screen; since CN-299 it also goes into the health report, below). Connected Systems has no System Health page and no storage of its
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
  (System-Wide Editor, Change Notices, Failure Watcher, Perry's and Vanessa's Claudes) in plain words; since CN-208 a
  fifth, the Safety Worker (below). `touch()` (run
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
  Requests (Jonna) list, not done and not `later`; since Dec 13, 2026 these relay asks are no longer on Needs You, they are on Relay
  and AWS). `goFind()` opens the tab
  and scrolls to the item. The figure boxes filter the list.
- **System Health** (`healthOf()`): one light per system on the map. Red: an open Needs You failure of that system, or a red
  problem in its health report. Amber: a failure of it in the last 24 hours that isn't fixed yet (CN-202, below), an amber
  problem, or a health report older than 36 hours. The record carries no health reports today, so the lights come from the Failure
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
  receives, dashed by a person, dotted not live, one line per partner and direction. Since CN-201 every connection of the
  picked system draws and is listed in the right rail, Engine Room ones included (the Show Engine Room Lines box is gone),
  and the number on each box counts all its connections. **The pick (`SEL`) is shared**: the Focus Map sets it; the Full Map
  reads it from Team HQ's panel (`teamSel()`) and `syncFull()` clicks that box (or closes the panel) when switching back.
  Opening a system page picks it too.
- **Help** (`openHelp()`, `closeHelp()`): its own page since later on Dec 5, 2026 (at first a right-hand panel), with two tabs, Help and Who Keeps the
  Systems Updated (the CN-190 page, unchanged). The menu's Help button and the map boxes' "Who keeps the systems updated →"
  link open it. Escape, × and the scrim close it.
- **Phone**: the tab bar is Map, At a Glance (Today until CN-212), Systems, Work, Safety and More (Help, Search, Dark Mode and every section). The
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

## Safety and History Rebuilt, the Hero Back on the Map (CN-200, Dec 5, 2026)

Approved by Jonna ("the header for mismo connected systems should go back with the map, and safety and history needs to be
better not just moved"). Same record and the same reads as before; nothing saves.

- **The hero** (Team HQ's `.cs-hero`: One connected operation, built in-house, its numbers and the status bar) tops every
  Map view. `placeBar()` moves `#mapbar` (Full Map, Focus Map, Where Work Flows) in right after it, inside Team HQ's
  drawing, after every redraw (keep the `mapbar` variable: a redraw can take the element out of the page). On Focus Map
  and Where Work Flows the drawing shows with class `m-focus` (only the hero) above `#v-focus`. Its corners are 4px here.
  The "failed jobs need you" number opens History's failures (a capture listener; Team HQ's Failures tab isn't shown).
- **Menu:** Map, Today (At a Glance since CN-212), Systems, How Work Moves, Safety, History, Help. On a phone the tab bar keeps Map, Today, Systems,
  Work and Safety; History is under More (a sixth tab didn't fit 390px). Team HQ's own Security, To Rock Solid, Coverage,
  What Changed, On Its Own, Change Notices, Failures and Relay Requests bands are drawn but never shown; the old
  Safety and History tabs, their search (`#safebar`) and `goFind()` are gone.
- **Old addresses** (`OLD` next to `SAFE`): `#Security`, `#Coverage` (or the record's keyperson.nav), `#Depends on Jonna`
  and `#To Rock Solid` open Safety; `#On Its Own` opens Safety at What Runs on Its Own; `#What Changed`, `#Change Notices`,
  `#Failures` and `#Relay Requests` open History filtered to that kind; the same after `#safety/`. `#Safety and History`
  opens Safety. `goAt(k, part)` does this for search results too.
- **Readiness Scorecard** (`SC_COLS`, `cell()`, `score()`): rows are the MISMO apps (zone `apps`) in `groupsOf()` order
  (areas, CN-198/CN-199 order within each), with area rows between. Columns: separate sign-in roles, page safety list,
  publishes only after checks pass, automatic tests, guide, change log, accessibility scan, copy outside GitHub, keys valid
  until, who can step in. How a cell is decided (decided by Connected Systems' Claude, since the record has no per-system
  safety fields; the Readiness Scorecard of Nov 7 and the Rock Solid audit of Dec 5 put each missing item on To Rock Solid):
  - To Rock Solid items for that system whose title matches the column (`re`, or the item's `net`): none, or all done,
    is **green**; an open one is **red**, or **amber** when its words say it is under way (`moving()`: in progress,
    started, partly, short today, in a relay request).
  - Sign-in roles also reads Security's "One sign-in, separate roles": anything but In Place makes a green cell amber.
  - Copy outside GitHub: the system's own item, else the one item for every system on GitHub's or the relay's list
    ("A nightly copy of every data repository outside GitHub"), so today every row is red until that is done.
  - Keys valid until: the earliest date in the system's open "Renew … key … before <date>" items (`dueOf()`); green, amber
    within 60 days, red once passed; None Due when there is no open renewal.
  - Who can step in (Coverage, `coverFor()`): green when nothing leans on one person, or someone has a "can step in" item
    or a second person holds items for it; otherwise amber if its guide is in place, red if not.
  - Ready: green 1, amber ½, red 0, averaged over the ten; overall is the average of the systems. Selecting a cell opens
    the rail with what the item means, what the record says and the items behind it. Under the table, Across Every
    System lists Security's shared protections.
- **What Needs Doing** (`openItems()`): every open To Rock Solid item and open item of the `requests` doc (Jonna's relay
  and AWS requests), except those due more than 60 days out (Team HQ's Coming Up Later; counted in a note). Grouped Jonna
  (`You`), each system's Claude (`claude`, in area order), Perry, MBA IT, then anyone else; soonest due first in each.
  10 a page, 5, 10, 15 or 20 to choose.
- **What Runs on Its Own**: the record's `automations`, by cadence. Whether a job worked comes from the Failure Watcher's
  log (`jobFails()`: rows of the same system whose job name matches): failed in the last 24 hours and not fixed is amber
  (red when it needs Jonna). The record carries no last run per job; `lastRun` (a date) and `ok` (false when the last run
  failed) on an automation item are used as soon as Team HQ adds them (asked in CN-201, optional).
- **History** (`histAll()`, `paintHist()`): What Changed (`progress`), Change Notices (`notices`, by posted date), Failures
  (`failures`, by failed time) and Relay Requests (the history.json list), newest first; entries with only a date lead
  their day, notices by number. One line each: time (failures), kind, system, what happened. Kind buttons, a system list
  and one search (over every text field). The figures are the last 7 days (today and the six before). 60 at a time, then
  Show More. Each line opens the rail: a notice's What Changed, What to Do and Status; a failure's cause, what was done,
  For Jonna and its links; a relay request's details and its Word document (read through `__S.readBytes` when asked for).
- **Right rail** (`openRail()`, `closeRail()`): `#xrail`, 520px (full width on a phone), × / Escape / the scrim / Back
  close it; links in the text become links. Changing page closes it.

## Every Connection on the Focus Map (CN-201, Dec 5, 2026)

Approved by Jonna ("yes", to taking the Show Engine Room Lines box away): only 22 of the 242 connections touch the Engine
Room, so the box seemed to do nothing. The box is gone. When a system is picked (or pointed at), `FOCUS.draw()` draws all
of its connections and `railFor()` lists them all, Engine Room ones included; the line saying some were hidden is gone.
Picking an Engine Room box still shows its own connections. The number on each box now counts all its connections
(decided by Connected Systems' Claude, so it matches the lines and the rail), and the Engine Room band's note says to pick
one of its boxes. The intro under the view switch and Help say so. `tests/back.cjs` checks Beta Hub draws both its lines
(one with the Engine Room) with no box and no hidden line.

## System Health Amber Only While Not Fixed (CN-202, Dec 5, 2026)

Approved by Jonna ("3-5 yes"). Today's System Health showed a system amber for 24 hours after any failure, even one
already Resolved or that Fixed Itself, so 5 systems were amber at noon with nothing wrong. Now, in `healthOf()`, a
failure in the last 24 hours makes its system amber only while it is not yet fixed. Left out:

- rows whose outcome is Resolved, Fixed Itself, Passed On or Not an Issue (`FIXED`, `fixedOut()`);
- rows whose job has run fine since (`ranSince()`): a newer row for the same job (`failKey()`: `wf`, or repo|workflow)
  with one of those outcomes, or an automation of the record that matches the job (`jobFails()`) whose `lastRun` is later
  and whose `ok` isn't false (the record carries no `lastRun` today; it is used once Team HQ adds it).

Red is unchanged (an open Needs You, the CN-193 rule, or a red problem on the system's health report), and so is amber
from a health report's amber problem or a report older than 36 hours. The light's tooltip says "isn't fixed yet", a
green light says "Nothing is failing now.", and the line under the lights and Help say so. What Runs on Its Own
(`jobState()`) and the Systems page's failures list are unchanged. `check.mjs` and `tests/back.cjs` check it (each of the
four outcomes, a newer Resolved row, a later `lastRun`, and an unfixed failure that stays amber).

## The Safety Worker (CN-208, CN-211, Dec 5, 2026)

Approved by Jonna ("yes on safety worker and add to connected systems"; "please add MISMO Money in the safety items").
The Safety Worker is GitMISMO/mismo-connections' nightly job (2:41 AM Denver, see its README): it gives each of Jonna's
systems up to two of its open To Rock Solid items as Change Notices (From: Safety Worker) and ticks each off once its
notice says Done. Nothing here reads anything new; it all comes from the record's `notices` and `todos`.

- **Who Keeps the Systems Updated** (`#v-who`, `#who-sw`): the fifth part, in plain words: what it does each night, that
  MISMO Money is covered by pull request and goes live only when its check passes (CN-211), that it never touches the
  website or items for Jonna, Perry or MBA IT, (the Morning Summary was turned off on Dec 8, 2026, so it is no longer mentioned). `'Safety Worker'` is in
  `WHO_BOXES` (if the map ever gets a Safety Worker box, its panel links here) and in the menu search.
- **Started items** (`swMap()`, `swOf()`, `swWord()`): an item is started when an open notice (status not Done or Not
  Needed; Needs Jonna counts as open) whose From starts with Safety Worker names its id, as the worker writes it in What
  Changed ("id, title") and What to Do ("(id)"). The id must stand alone (not part of a longer id: b1 never matches b10).
  Worked out once per copy of the record. Shown as **In Progress (Safety Worker, CN-xxx)**: a tag on What Needs Doing's
  row (`data-sw`), in the item's rail, in a scorecard cell's rail, and on the Systems page's Needs Attention. On the
  Readiness Scorecard such an item makes its cell amber (In Progress) with that reason (`fromItems()`; `moving()` counts it).
- Checks: `check.mjs` (the Who entry and the marking); `tests/back.cjs` (a Waiting notice marks its item, a Done one
  doesn't, b1 doesn't mark b10/b11, the cell turns amber).

## The System Page Packs With No Gaps (CN-209, Dec 5, 2026)

Approved by Jonna ("i don't like all the big blank gaps on the systems page, can you reimagine please"). The two-column
grid of cards of uneven heights (`.sy-grid`) is gone. `paintSys()` now builds full-width rows; the list on the left is
unchanged:

1. **Header band** (`#sy-top`): area, name, then one line (status, owner, the health light and its reason, cut short with
   the full reason on hover; it wraps on a phone), the two map buttons at the right, and the six tiles (Sends, Receives,
   Open Change Notices, Failures in the Last 30 Days, To Rock Solid, Keys). Each tile jumps to its part: Sends and
   Receives to Connections with that filter, Failures to History, the rest to Needs Attention; a 0 tile is disabled.
2. **Needs Attention** (`#sy-na`): one list, a square tag for its kind. Order (`u`): failures that need Jonna (open Needs
   You, the CN-193 rule), notices that need Jonna, keys due within 60 days or run out, Jonna's To Rock Solid items, other
   open notices, other To Rock Solid items (Safety Worker started first), keys due later or undated; soonest due first
   within each. Every open key item is listed (decided by Connected Systems' Claude, so the Keys tile always has a
   part); only those within 60 days rank as urgent. Nothing open: one calm line (`p#sy-na.sy-calm`), no card.
3. **Connections** (`#sy-conn`): one table, a row per partner in `areaOrder()` (Jonna's area order, most important first),
   What It Sends and What It Receives side by side, each line with Automatic, By a Person or Not Live Yet; the partner
   opens its page. Both / Sends / Receives (`syConn`, back to Both when changing system; a side with nothing is
   disabled). At 700px and narrower the table stacks per partner (each cell labelled, empty sides hidden).
4. **What It Does** and **Owner and Who Can Step In** (`.sy-pair`): a two-column grid with `align-items:stretch`, so both
   are always the same height (one column below 1000px).
5. **History** (`#sy-hist`): its failures and Done / Not Needed notices (the date in the status, else posted), one line
   each, newest first; 5 shown, Show More adds 5 up to 20, then And N Older, in History (History filtered to the system).

A part with nothing in it is left out and named on the one line at the foot (`.sy-none`). Checks: `check.mjs` (the
layout); `tests/back.cjs` (tiles, the one-line meta, Needs Attention's order and Safety Worker tag, the table, filters
and tiles, partner links, the pair's equal height, no empty card, the calm line, History's paging, a 390px phone).

## At a Glance (CN-212, Dec 5, 2026)

Approved by Jonna ("instead of Today, rename something different"). Today is called **At a Glance** everywhere: the menu,
the page's kicker and aria-label, Help, the phone tab bar and search (searching "today" finds At a Glance). Its address
is `#at-a-glance` (`hashOf()`); `#today` (and `#at a glance`) still open it (`fromHash()`). The page key inside the code
stays `today` (`data-hq="today"`, `v-today`, `paintToday()`, `window.__cs.page()`), so Back and the checks are unchanged;
decided by Connected Systems' Claude. Nothing else changed.

## Storage Watch, Own Key and Date-Proof Tests (CN-271, Dec 6, 2026)

Approved by Jonna Dec 6, 2026 (recommendations 2, 6 and 7 of Why Keeping MISMO's Systems Running Still Feels Manual).

- **Own key (2):** Connected Systems' only GitHub jobs are its page checks (`.github/workflows/connected-systems-checks.yml`,
  built-in key, `contents: read`, no secrets) and the Storage Watch below (built-in key, read only). Neither uses
  NOTICES_TOKEN. The Connected Systems Copy job belongs to mismo-connections and needs a personal key (it reads
  team-hq-data), so it is unchanged.
- **Storage watch (6):** the page keeps the size of every file it reads (`SIZES`, in `read()` and `__S.readBytes`). One
  over 70% of the save relay's 1 MB ceiling (`CEIL`, 716,800 bytes) turns Connected Systems amber on System Health (red
  over 90%), and its light's reason names the file and its size. GitMISMO/connected-systems-data has a **Storage Watch** job
  (`.github/workflows/storage-watch.yml`, daily at 6:23 AM Mountain, and Run workflow) that fails with a plain message
  naming every file in `data/` over 716,800 bytes, so the Failure Watcher picks it up. No banner, no email. On Dec 6,
  2026 `data/systemsmap.json` was already 724,003 bytes: it is Team HQ's record, so the fix is Team HQ's split (CN-294;
  this page then reads the split files, CN-295). Connected Systems saves nothing itself, so it has no log or history of
  its own to roll into monthly files; `data/relay-requests/history.json` is a copy of Team HQ's.
- **Date-proof tests (7):** `tests/back.cjs` builds every date that matters from the test's own clock, and `CS_NOW` runs
  the whole suite as if it were another moment, in Node and inside the page (`shiftClock`, added to each page with
  `addInitScript`; timers still run). Proved on Dec 6, 2026 with `CS_NOW` set to 2026-11-30T23:50-07:00,
  2026-12-31T22:30-07:00, 2026-01-31T00:10-07:00 and 2027-02-28T12:00-07:00: all pass. Run it the same way, e.g.
  `CS_NOW=2026-12-31T22:30:00-07:00 NODE_PATH=/tmp/pw/node_modules CHROME_PATH=/usr/bin/google-chrome node connected-systems/tests/back.cjs`.
  `check.mjs` has no dates. A new test must not use a fixed date where the page compares it with now.

