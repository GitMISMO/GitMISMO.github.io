# Developing the MBA Accounting Desk

How the desk works, for whoever changes it next. The guide for the people who *use* it is **Help**, inside the page.
**When a feature changes, update Help and this file in the same change, and add a line to CHANGELOG.md.**

## What It Is

MBA Accounting's own view-only desk (Jonna, Nov 21, 2026): `accounting-desk/index.html` in the `GitMISMO.github.io`
repo, served at https://resources.mismo.org/accounting-desk/. One file: the page is the code. It reads
`accounting-desk/` in MISMO Money's store (relay key `accounting-desk`) and the CMS's Certification Completions file
(relay key `cert-completions`). Nothing on it saves. The rest of the repo belongs to other systems: stay inside
`accounting-desk/` and `.github/workflows/accounting-desk-checks.yml`.

## How a Change Goes Live

Merge to `main`; GitHub Pages publishes it. Every save under `accounting-desk/` runs **Accounting Desk Checks**
(`.github/workflows/accounting-desk-checks.yml`); don't merge a change whose checks fail.

## Checks

`npm install` then `npm test` in `accounting-desk/` (`tests/run.js`). Each check opens the page in a headless browser
with a pretend sign-in and a pretend relay serving `tests/sample-data.json`, so nothing real is read:

1. Every page script parses.
2. The shared Back helper is loaded from `/assets/back.js` right after `session.js`, the page makes no history steps of
   its own, and no copy of `back.js` is kept here.
3. The browser's Back button: two menu pages and Back returns to the first, Forward goes again, Back closes an open
   details panel and stays on the page, a panel closed with its X leaves no step behind, and no page errors.
   The harness serves `/assets/back.js` from the live copy (set `MISMO_BACK=<file>` to try a local one).
4. GitHub's hourly limit: a forced 429 (`open({ limit: 1 })` in the harness) shows the calm waiting line ("a short pause",
   naming no GitHub, relay, limit, flow, job or feed: CN-120), sends no other
   relay read during the pause (not even the quiet load of the other tabs), and the page loads on its own after.
5. Each relay file is read once per open: nothing more on a timer, on focus or on visibility, and a file that loaded
   is not read again by changing pages.
6. The Overview's tile figures fit their tiles at seven widths, from 1440px down to a 320px phone.
7. Every list in the details panel sorts by any column: a payments list sorts by Amount (largest first, then smallest), Paid On (newest first) and Product (A to Z).
8. Approved Budget opens on `budget.json`'s `reportingYear` (the year MISMO Money is reporting, written by its `tools/accounting-desk.mjs`; it moves on once September's final is in), and on the newest budget when that is missing.
9. On the Overview, IIF Payments and Sponsorships share a row at the same width on a computer (1440, 1280 and 1024px),
   with no blank space beside them, and Sponsorships sits under IIF Payments on a phone (390px) (Jonna, Dec 5, 2026).

10. Each page's Find box searches all time (CN-300): on Certifications (opening on this month) ICE, Snapdocs and PhoenixTeam
    from older months are found, "Matches from all time" shows above the list, the box keeps its place while typing, and
    clearing it goes back to the month; the same for Invoices, Receivables, Members, IIF Payments and Sponsorships.

The checks never depend on today's date (CN-273): see The Checks' Own Clock below.

## The Checks' Own Clock (CN-273, Dec 6, 2026)

Jonna: tests never fail just because of the date. `tests/harness.js` sets the checks' own clock from `TEST_TODAY`
(default `2026-12-06T12:00:00-05:00`). An init script shifts the page's `Date` to it (the clock keeps moving, so the
pause in check 4 and every timer work as they do live), the pretend relay's reset time uses it, and `tests/run.js`
builds its sample months (`thisMonth()`) and fiscal years (`fyOf()`, October to September) from it, never from
`new Date()`. Don't add a check that reads the real date. To prove a change, run it at a month-end and at Dec 31:

    TEST_TODAY=2026-11-30T23:30:00-05:00 npm test
    TEST_TODAY=2026-12-31T23:30:00-05:00 npm test

## Keys and Storage (CN-273, Dec 6, 2026)

Accounting Desk Checks is the desk's only GitHub job. It uses the repository's own built-in key with read-only
permissions (`contents: read`) and no personal key. The desk saves nothing, so it has no files of its own to watch
against the relay's 1 MB limit; the files it reads are written and watched by MISMO Money and the CMS.

## Find Searches All Time (CN-300, Dec 6, 2026)

Jonna searched Certifications for ICE, Snapdocs and PhoenixTeam and got nothing: the find box only searched the month
showing. Now, in every `drawX()`, `shown` is filtered from every row (`rows`, or `every` on Receivables; on Sponsorships
every row of the Type picked) when `searching(st)` (text in `st.q`), and from the period's rows otherwise. The other
choices (Status, Category, Kind, Type, Show) still apply; the tiles and the heading stay on the period. `scopeBox(key)`
puts a `#<key>-scope` line above each list and `scopeSay()` (called from each `paint`) shows "Matches from all time,
not just <period>. Clear the search to go back to <period>." while searching. Clearing the box redraws the period, as
`st.period`/`st.key` never change. `list()` keeps the rows it shows in `LISTED[key]`, and Download for Excel saves
those (the download button is wired on the full draw, so its own `shown` would be the list from before typing). Check
10. Monthly Close and Approved Budget have no find box.

## Lists in the Details Panel Sort (Dec 1, 2026)

Jonna: "they want to be able to sort on any right rail table." `pane()` calls `sortPaneTables()` on what it shows: every
table in `#pane-b` with two or more rows, whose rows line up with its headings, gets its headings turned into sort
buttons (`.psort`, 4px corners, the arrow only on the column sorted by, `aria-sort` on the heading). The first press
sorts largest or newest first, the next turns it round. `sortValue()` reads "Sep 1, 2026", "September 2026",
2026-09-01, money (−$12.00 and ($12.00) are negative) and plain words; a blank or dash sorts last. Rows are only
reordered in the tbody; a tfoot total stays put. Check 7 in `tests/run.js`.

## Tile Figures Fit Their Tiles (Dec 1, 2026)

Jonna saw "September 2026" in Close in Progress run into the Still Owed to MISMO tile, cutting off its amount. The
Overview's tiles are at least 190px wide (other pages' tiles 170px), and `fitTiles()` shrinks the big figures (`.tile b`)
in each row of tiles to one shared size that fits them all, down to 15px; `overflow:hidden` on the figure is the last
guard so it can never cover the next tile. It runs when a row of tiles appears or changes width (a ResizeObserver,
attached by a MutationObserver), and again once the web font has loaded. Don't wrap figures onto two lines. Check 6 in
`tests/run.js` opens the Overview with long figures at 1440, 1280, 1024, 900, 768, 390 and 320px.

## The Back Button (CN-033, Nov 25, 2026)

The shared `/assets/back.js` (owned by Forms and shared pages) turns each change of page in the left menu
(`nav button[data-hq]`, the one carrying `aria-current`; Help is in the menu) into a browser history step. The details
panel (`#pane`) is registered with `MismoBack.layer`, so Back closes it first, exactly as its X does; `pane()` and
`closePane()` call `MismoBack.check()` so a panel opened from the search counts too. Never copy `back.js` here or add
`history.pushState`. The desk's own `history.replaceState(null, "", "#tab")` stays (it keeps the page in the address so
a reload reopens it); back.js keeps its note on the entry when it runs.

## The Masthead (CN-053, Nov 26, 2026)

The masthead (`.hqtop`) matches Certification Management's (resources.mismo.org/cms/) exactly, so the MISMO logo
sits in the same spot in every tool: a 68px navy bar (`--hq-h`, padding 13px 22px, a 1px sky line along its foot),
the white logo box at 9px 13px with 5px corners and a sky line under it, the logo 24px tall, 14px gaps, a 1px x 42px
divider and the name at 16px/500 in #94c8e9. At 560px and narrower it uses CMS's phone size: a 62px bar (padding
11px 16px), logo box 7px 10px, logo 19px, name 13px. The rail and the details panel take their top from `--hq-h`, so
change the bar's height only there. The old December hat (`.santa`, `#mismo-hat`, `data-season`) is gone; don't add it
back: the shared `/assets/holiday.js` does December for every tool.

## GitHub's Hourly Limit (CN-117, Nov 29, 2026)

Every MISMO tool reads and saves through the one save relay, which shares one GitHub account and its 5,000 calls an
hour. The desk reads each file once when it opens (the page shown first, the others quietly 1.2 seconds later, so the
search can find things on them) and keeps it for the visit; a file that failed is tried again when its page is opened.
It never re-reads on a timer, on focus or while the tab is hidden, and it never saves. Keep it that way: a re-read added
later is every 2 minutes or more for busy files (3 when the tab is idle), 15 minutes or more for the rest, nothing while
`document.hidden`, one catch-up read when it shows.

Every relay read goes through `relayGet()` (used by `readFile` and `readBytes`). A rate-limit answer (HTTP 429, error
`RATE_LIMITED`, or a message containing "rate limit exceeded") sets `RL_UNTIL` to the reset time it gives (`resetAt`,
`reset`, `Retry-After` or `X-RateLimit-Reset`; 5 minutes if none, never more than 65), and until then every read fails
at once without going out. `failSay()` shows the quiet waiting line with the time (worded per CN-120 below); when the pause ends `rlResume()`
opens the page shown again (or waits for the tab to show, if it is hidden). The older files' link (`filesFlow`) is not
the relay and is left as it is. The desk has no GitHub jobs that use a MISMOGH key (Accounting Desk Checks uses none).

## No Pop-ups About Background Problems (CN-120, Nov 30, 2026)

Jonna's rule: staff never see pop-ups, banners or toasts about problems in the background (a flow off or late, a feed
or file that couldn't be read or is overdue, a GitHub job, the relay or GitHub's hourly limit, storage). Jonna already
hears about them through the Failure Watcher, and they belong on a System Health page. The desk has no System Health
page and no Settings, and it makes none of the files it shows, so it has nothing of its own to report there: its files
are written by MISMO Money (whose System Health covers a part that couldn't be made) and the CMS (Certification
Completions), and the hourly limit is shared by every tool.

What the desk does say is only about the page the person just opened, calmly, never naming GitHub, the relay, flows,
jobs or feeds (`failSay()`): "This page is taking a short pause and will load on its own at <time>", "This page could
not be opened just now", and no access to Certification Completions. The panel's View / Save a Copy messages
(`say()`) are about the person's own click. Check 4 fails if the waiting line names any of those. If the desk ever
gets a background check of its own (for example, a part older than a day), put it on a System Health page shown only
to Jonna, never on the pages staff work in.
