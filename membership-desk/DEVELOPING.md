# Developing the Membership Desk

How the Membership Desk works, for whoever changes it next, whether that's a new Claude or a person. Read this whole
file before changing anything. The guide for the people who *use* the desk is **Help**, inside the page.

**When a feature changes, update Help and this file in the same change, and add a line to CHANGELOG.md.**

Every MISMO system follows the `mismo-connected-systems` skill (stay in your lane, connections are contracts, never
overwrite newer work, the same safety net everywhere). This file is how those rules apply here.

Contents: What It Is · Where Everything Lives · How a Change Goes Live · Connections · Rules and Decisions · Safety Net

---

## What It Is

The Membership Desk is the MBA membership team's own page (membership@mismo.org: Armonie and whoever MBA adds). It
shows what they need to set up in Aptify for MISMO and what they've done, so they never need Member 360 or MISMO Money.
Amy and Kelly use it too, mostly for Payment in Process.

Pages (left menu): **Home** (the to-do list and how the work is going), **Payment in Process** (invoices sent and not
paid yet, Lenders and Non-Lenders apart), **Contact Updates** (send a change to a
member's contacts straight into Member 360; every update is kept with who sent it and where it stands), **Case Management** (MISMO's cases from Aptify case management), **Completed**
(what's been set up, a page at a time) and **Help**. The search box is **Look Up** (Dec 7, 2026): it also finds any company or person Member 360 knows and opens a read-only card (#look/<company> links from Member 360 notes open it). The foot of the menu shows **Aptify Data Updated** (the date of the
latest Aptify data) and Dark Mode.

The to-do kinds: **Square Set-Ups** (from MISMO Money), **New Members**, **Free Memberships**, **IIF Lenders** and **Aptify
Fixes** (something in Aptify to correct, with the steps written out; all from Member 360). Each opens a set-up panel with everything needed to set the member up in Aptify. **Still Needed** details
(address, phone, website, contacts, member type, sector) can be filled in right on the set-up; they are optional and
never stop a set-up being submitted. **Mark Set Up** records who did it and when, with the order number and the
membership start and end dates.

## Where Everything Lives

- **Live page:** `membership-desk/index.html` in the `GitMISMO.github.io` repo, served at
  https://resources.mismo.org/membership-desk/. One file: the page is the code.
- **Test copy:** `membership-desk/test/index.html`, at https://resources.mismo.org/membership-desk/test/. It is the
  live page plus two test-only parts (`tools/test-copy-head.txt` right after the charset line, `tools/test-copy-tail.txt`
  right before the last `</body>`). It reads the real data but can't save, upload or send anything.
- **Tools:** `membership-desk/tools/desk.js` (Page Checks and publishing, one script so both run the same checks).
- **Browser checks:** `membership-desk/tests/` (`run.js` and `harness.js`; `npm test` there). They open the page the test
  copy would publish in a headless browser with a pretend sign-in and a pretend relay holding made-up records (nothing
  real is read or changed), and serve `/assets/back.js` from the live copy. Add a check there when you add a feature.
  They include an **accessibility scan** (Dec 6, 2026, CN-241): axe-core (pinned in `tests/package.json`) checks every
  page, a set-up's panel and the Contact Updates form, in light and dark, against WCAG 2.1 A and AA (labels, contrast,
  names, roles, keyboard rules), and a keyboard check opens the menu, a set-up and its X with Enter alone. Any problem
  fails the checks. WCAG 2.2's touch-target size is left out on purpose: the Case Management bars are sized by their
  numbers. A new page, panel or form gets a step in the scan in `tests/run.js`.
  The checks are **date-proof** (Dec 6, 2026, CN-270): no check assumes today's date, month or year; sample dates are built
  from the harness's `now()`. `DESK_TEST_NOW=<ISO time>` moves the clock in the harness and the page
  (`page.clock.setSystemTime`), and `npm run test:dates` runs every check as if it were Nov 30 and Dec 31 (both passed
  when this was added). Run it after changing anything that works with dates.
- **Data inventory:** `membership-desk/DATA-INVENTORY.md` lists the personal data the desk holds, where, what counts as
  activity, how long it's kept and what MISMO's retention rule would clear (counts only). Update it when a file or a
  field with personal data is added.
- **Versions:** `membership-desk/releases/` keeps every version made live (never deleted), listed in
  `releases/index.json` with who published it, when, a note and its fingerprint.
- **Automatic checks and publishing:** `.github/workflows/membership-desk-checks.yml` and
  `.github/workflows/membership-desk-publish.yml` at the top of the repo. They only touch `membership-desk/`.
- **Sign-in:** the shared `/assets/session.js`. Access is given person by person in People and Access
  (resources.mismo.org/initiative-hub/admin.html#people) under the project `membership-desk`. Administrators can also
  drop the weekly case report on Case Management.
- **Data:** saved through the save relay under `membership-desk/data/` (see Connections).

The rest of the `GitMISMO.github.io` repo belongs to other systems (the resources.mismo.org home, MMS, forms and
more). Stay inside `membership-desk/` and the two `membership-desk-*` workflows.

## How a Change Goes Live

1. Make the change in `membership-desk/test/index.html`, starting from the newest copy in the repo (never an older
   one). Keep the two test-only parts exactly as they are.
2. Saving it runs **Membership Desk Page Checks** automatically. Try it at the test address with real data.
3. Make it live with **Actions > Membership Desk: Publish a Version > Run workflow**: leave "test copy" and add a short
   note. It runs the same checks, takes the test-only parts out, writes `index.html`, keeps the version in `releases/`
   and lists it in `releases/index.json`. It saves through the shared `_internal/save-to-main.sh` (the one save queue for this repository's main, CN-317), which
   keeps trying until the save is in, so it never collides with another job's save; there is no concurrency group.
4. To roll back, run the same workflow and type an earlier version from `releases/index.json` (for example
   `20261122-1530`). The test copy is reset to match.

Never upload `index.html` by hand: Page Checks fails when the live page isn't the last published version. Jonna has
said the Claude working on the desk may publish once Page Checks pass, then tell her what went live.

Page Checks also runs the browser checks in `tests/` (Publish a Version runs them too before making the test copy live).
Page Checks fails when: a browser check fails (the accessibility scan included); a script on either page doesn't parse; something that looks like a key or token is in a page;
the page safety list (Content-Security-Policy) is missing; the test copy could save, or the live page couldn't; the test
copy is more than the live page plus its two test-only parts; or the live page isn't a published version.

## Connections

Every hand-off is in the MISMO Connections Map (https://claude.ai/artifact/UcBYh3aakukXcjYvjnWBY7). Update it in the
same session as any change to one. Add fields; never rename or remove one another system reads.

| Data (`membership-desk/data/...`) | Written by | Read by | What it holds |
| --- | --- | --- | --- |
| `todos` | Member 360, whenever someone with edit rights has it open | the desk | New members, free memberships and IIF lenders to set up; Aptify fixes; what Aptify shows done; Payment in Process items from Member 360 (`pip`) and paid marks (`invPaid`) |
| `applications` (+ `file/data/application-pdfs/<id>.pdf`) | Member 360's Membership Application PDFs job (member-360-data), on each application | the desk | Website applications (tests left out) and their PDFs: an application Member 360 hasn't listed yet shows on the To Do as a set-up built from the application alone, and Open the Application (PDF) reads the desk's own copy first (Nov 22, 2026) |
| `square` | MISMO Money | the desk | Square special-rate members (TMC, Broker, ACUMA) to set up, set up and waiting for payment |
| `member-360/square.json`, `member-360/todos.json` (files) | the Member 360 Copies job in membership-desk-data, on every push that changes `data/square.json` or `data/todos.json` | Member 360, through its own read-only relay key for this repository's `data/member-360/` folder only | Exact copies of `square` and `todos`, so people with Member 360 but not the Desk see Square Specials and Desk To-Dos (CN-377). Nothing else goes in that folder |
| `done` | the desk | the desk, Member 360 | Every set-up marked done, with who, when, order and dates. Never deleted: Undo marks one undone |
| `setupinfo` | the desk | Member 360 | Still Needed details the team filled in on a set-up; Member 360 adds them to the company |
| `contactupdates` | the desk | Member 360 | Contact changes sent from Contact Updates (add someone, change details or roles, someone has left), with who and when. Never deleted: Withdraw only marks one. Member 360 applies each one once (Nov 24, 2026) |
| `people` (+ `people-0`, `people-1` …) | Member 360, whenever someone who can save has it open (and every 5 minutes) | the desk | Each member's and prospect's current contacts and roles, for the Contact Updates form, and what Member 360 did with each update (In Member 360, or Needs a Look with the reason). Either one file (`companies`, or `companiesPacked`) or, since CN-124, a small `people` that points at pieces (see Rules and Decisions) |
| `invoices` | the desk | the desk, Member 360 | Invoices added on Payment in Process. Never deleted: Entered by Mistake only marks one |
| `pageerrors` | the desk page itself, only when an error happens on someone's screen | the desk's Health Check (membership-desk-data) | Errors the page noted (what, where in the page, which page, who, when), 30 days and at most 200 notes (CN-313) |
| `health-report` | the Health Check in membership-desk-data, every 6 hours | the Failure Watcher | Problems for Jonna in the shared health report shape: page errors in the last 24 hours and any file over 70% of 1 MB (CN-313) |
| `cases` | the Aptify email, every weekday (MISMO Cases sheet), loaded the first time an administrator opens the desk after it; administrators can also drop the report on Case Management | the desk | MISMO-only case management numbers and the latest cases. Its date is the Aptify Data Updated date at the foot of the menu |

The desk sends no email of its own.

## Rules and Decisions

- The membership team never goes into Member 360 or MISMO Money; everything they need is here.
- Each person signs in as themselves, so every mark shows who made it.
- Still Needed is optional and never blocks a set-up.
- Contact updates go straight into Member 360, with no approval step, and every one stays on Contact Updates. Aptify isn't changed. Someone who has left moves to Former Contacts in Member 360 (Nov 24, 2026).
- Square and IIF set-ups ship the IIF quotation already in Aptify for the amount paid.
- Payment in Process lists Lenders and Non-Lenders apart; an invoice comes off when Aptify payments on or after its
  date add up to it, or when someone selects Mark Paid.
- Archive, never delete: done items are undone, invoices are marked Entered by Mistake.
- Contacts who leave a company are handled in Member 360 only. There is no Aptify Updates tab: Jonna is moving MISMO
  away from Aptify upkeep (Nov 20, 2026).
- The browser's Back button (Nov 25, 2026, CN-033): the shared `<script src="/assets/back.js"></script>` right after
  `session.js` makes each change of page in the left menu a Back step (the menu button showing carries `aria-current`;
  Help is in the menu, so it needs nothing more). The right-hand panel is registered with `MismoBack.layer` (the script
  just before the version stamp), so Back closes it first, exactly as its X does. Only what a person does makes a step
  and the address never changes. Never copy back.js here or add a `history.pushState` of our own. A new panel, pop-up
  or drawer gets its own `MismoBack.layer` line (bottom layer first) and a step in the Back check in `tests/run.js`.
  The narrow-screen menu drawer isn't registered (as on Summit HQ): choosing a page in it closes it.
- The browser tab icon is the one shared MISMO icon, from https://resources.mismo.org/assets/favicon-48x48.png, and
  no other icon line (Nov 25, 2026). Never copy the image here.
- The masthead matches Certification Management's exactly, so the MISMO logo sits in the same spot in every tool
  (Nov 26, 2026, CN-053): navy bar 68px tall (`--hq-h:68px`, padding 13px 22px), white logo box 9px 13px with 5px
  corners and a sky line under it, logo 24px tall (157px wide), 14px gaps, a 1px divider 42px tall, the name at 16px
  weight 500 in #94c8e9. It is the same on a phone (the name shortens with "..." if it can't fit). Everything that sits
  below the bar (the left menu, the right-hand panel, `#work`'s scroll-margin) uses `--hq-h`, so change only that; the
  newer-version notice sits at `top:80px` (bar + 12px). The December hat is the shared `/assets/holiday.js` (loaded
  by session.js): never add a `.santa`, `#mismo-hat`, `data-season` rule or season script here.
- GitHub's hourly limit (Nov 29, 2026, CN-117): every app shares the save relay's one GitHub account and its 5,000 calls
  an hour. The desk reads its files once when it opens and never on a timer, on focus or in a hidden tab (the version
  check every 15 minutes reads resources.mismo.org, not the relay, and skips a hidden tab); the weekly cases read and the
  Shared Rules read happen once per open. Keep it that way: any re-read added later is every 2 minutes or more for busy
  files (3 when the tab is idle), 15 minutes or more for the rest, nothing while `document.hidden`, one catch-up read
  when it shows. The guard at the top of the first relay script wraps `fetch` for relay `/data/` and `/file/` calls: a
  rate-limit answer (HTTP 429, error `RATE_LIMITED`, or "rate limit exceeded") pauses every relay call for 5 minutes or
  until the reset time it gives (`resetAt`, `reset`, `Retry-After` or `X-RateLimit-Reset`), answering 429 without going
  out. Every save goes through `window.__deskKeep`: saves run one after another (an Undo never overtakes its set-up),
  and one that hits the limit is kept, shows the quiet line `#rl-note` and is sent again after the pause, never taken
  back. A new save must go through `__deskKeep` too. If the desk opens during a pause it says so and opens on its own.
  The desk has no GitHub jobs that use a MISMOGH key. Browser checks 3 and 4 in `tests/run.js` force a 429 and count
  re-reads.
- Background problems are never shown to staff (Nov 30, 2026, CN-120): no pop-up, banner or toast about a flow, a feed, a
  GitHub job, the relay or GitHub's hourly limit, storage or an automatic check. Jonna hears about those from the Failure
  Watcher, and they belong on a System Health page (the desk has none yet; until it does, any such line shows only to
  Jonna, as one quiet line in Settings). The desk keeps only messages about the person's own action (a save that didn't
  go through, a file they picked, the quiet `#rl-note` "Your change is kept here and will save shortly"), worded calmly
  and never naming GitHub, the relay, flows, jobs or feeds. Browser check 3 fails if `#rl-note` names one.
- The people list in pieces (Nov 30, 2026, CN-124): the list neared the save relay's 1 MB (795 KB on Nov 30, up to 1.1 MB
  as Aptify data loaded), so it may come as a small `people` file, `{pieces:{ver,n,companies},applied,writtenAt,writtenBy}`,
  pointing at `people-0` … `people-(n-1)`, each `{ver,i,n,companiesPacked}` (or `companies`) and no more than 400 KB as
  stored. `getPeople` in the sign-in script reads every piece and uses the list only when each piece has the same `ver`,
  its own number, and the total matches `companies`; otherwise it reads again twice, a few seconds apart, then gives up,
  and the form says the list arrives the next time Member 360 is open. A partial list is never shown. The old one-file
  shape still reads. Member 360 writes it (the pieces first, `people` last, then removes any piece numbered `n` or above);
  `tests/pieces.js` is the reference splitter and the shape the browser checks use (checks 5 to 8). Checked with the real
  list (2 pieces, 400 and 376 KB) and a doubled copy (4 pieces, none over 400 KB): every record came back unchanged.
- Largest Saved File (CN-124): every file the desk reads is still measured as stored (`window.__deskSizes`), but Jonna had
  the quiet line at the foot of the menu taken off (Nov 30, 2026), so `__deskSizeLine` does nothing and the foot of the menu
  shows only the Aptify data date (browser check "Menu foot" fails if the line comes back). File sizes are watched by the
  Storage Watch instead (next).
- Storage Watch (Dec 6, 2026, CN-270): `tools/storage-watch.mjs` and `.github/workflows/storage-watch.yml` in
  **membership-desk-data** run every day (11:37 UTC, with a Run button) and measure every file under `data/` as stored
  (the application PDFs are left out: Member 360's job copies them and they are read as files). A file over 70% of 1 MB
  (716,800 bytes) fails the run with a plain message naming the file and its size, so the Failure Watcher picks it up;
  nothing shows to staff and nothing is sent. On Dec 6, 2026 the largest were the people pieces at 400 KB (39%). The files
  that only grow (`done` 4 KB, `invoices` 1 KB, `contactupdates`) are not rolled into monthly files: they are a long way
  from the line, and Member 360 and MISMO Money read them by name, so splitting them would need those systems to change
  too. When the Storage Watch flags one, roll it by month with a Change Notice to its readers.
- Own keys (Dec 6, 2026, CN-270): every desk job uses its repository's built-in `GITHUB_TOKEN` with the least it needs
  (Page Checks and the Storage Watch read only; Publish a Version writes `membership-desk/` and starts no other job). None
  uses `NOTICES_TOKEN` or another personal key.
- Page errors to the health report (Dec 6, 2026, CN-313 desk-errs): a small script right after `back.js` notes every
  error on the person's screen (`error` and `unhandledrejection`; not "Script error.", browser add-ons, network drops or
  the hourly limit), at most 20 per open, in `window.__deskErrs`. The sender in the sign-in script (`__deskErrSend`) saves
  them to `data/pageerrors` 15 seconds after the first, at most 3 saves per open, never from the test copy and never during
  the hourly limit; a page with no errors never reads or saves that file. It does not go through `__deskKeep` on purpose:
  it is not the person's own action, so it must never show the `#rl-note` line, and a note that can't save is dropped.
  Nothing is shown to staff. `tools/health-check.mjs` in **membership-desk-data** (workflow `health-check.yml`, every 6
  hours at :23, with a Run button, its own built-in key) turns the last 24 hours of notes into `data/health-report.json`,
  one amber problem per different error (key `page-error-<id>`, the same key and note while it's the same error), plus a
  red problem for any file over the Storage Watch's line. The Failure Watcher reads that report; one older than 36 hours
  counts as a problem itself. Browser check 11 makes an error and checks it is saved once and not shown.
- Member 360 copies (Dec 7, 2026, CN-377): people with Member 360 but not the Desk were refused Square Specials and Desk
  To-Dos. `tools/member360-copy.mjs` and `.github/workflows/member360-copy.yml` in **membership-desk-data** copy exactly
  `data/square.json` and `data/todos.json` to `data/member-360/` whenever either changes (push to main, with a Run button),
  so MISMO Money and Member 360 write as before. A copy is rewritten only when its source changed; a source that isn't
  valid JSON is not copied and the run fails naming it; any other file in that folder fails the run. Member 360 reads the
  folder with a read-only relay key that reaches only it (like `cms-member-360` and `media-member-360`). Never put other
  desk data there. `tools/member360-copy.test.mjs` checks it on made-up records. Its own built-in key; starts no other job.
- Plain language and Title Case headings; squared-off buttons and tags, never pills; no big empty spaces.
- Readable text (Dec 6, 2026, CN-241): the brand's muted text colour `--ink-3` #7794aa is too faint for small text (3.2:1
  on white; 4.5:1 is the minimum), so the desk's light mode uses #547086, the same navy-tinted shade, darker (4.6:1 or more on
  every light surface). Dark mode keeps the brand's #7a9db4. The Still Needed heading uses `--need-ink` (#8a5c10 light,
  #e0a83c dark). Every input has a name a screen reader can read (the read-only Set Up By, Added By and Sent By boxes use
  `aria-label`). Case Management shows zeros, not an error, before the first weekly case report arrives.

## Safety Net

- Source in this repo; this guide; `CHANGELOG.md` (one line per change people would notice, newest first).
- Automatic checks on every change (Membership Desk Page Checks) and before every publish, with an accessibility scan.
- `DATA-INVENTORY.md`: the personal data the desk holds and what the retention rule would clear.
- Publishing only through Membership Desk: Publish a Version, with every version kept for rollback.
- Version stamp on the page (fingerprint and time), with a notice when a newer version is out.
- Page safety list (Content-Security-Policy) naming the only places the page may load from or send to.
- Saves retry when two people save at once, and record who saved.
- Saves wait out GitHub's hourly limit (a 429) and go through after it, never taken back (CN-117).
