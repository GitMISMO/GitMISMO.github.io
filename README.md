# resources.mismo.org

The organization site for MISMO's internal tools. This repository is the **home page**
for `resources.mismo.org`; every other tool is its own repository in the GitMISMO
organization and appears at `resources.mismo.org/<repository-name>/`.

That inheritance is the whole reason this repo is named `GitMISMO.github.io`. GitHub
treats a repository named `<org>.github.io` as the organization's own site, and a custom
domain set here applies automatically to every other public Pages site in the org. A new
tool therefore needs no DNS work at all — create the repo, turn on Pages, and it is live
under this domain.

## Files

Anything under `_internal/` is **not published**. GitHub Pages runs Jekyll, which skips
paths beginning with an underscore, so those files exist in the repository but are not
fetchable from the website. The save relay reads `projects.json` through the GitHub API,
not over the web, so it is unaffected by where the file sits.

That is tidiness rather than security — the repository is public either way, so anyone can
read these on github.com. It just stops the site handing out a map of the estate to anyone
who fetches one URL.

| File | What it is |
|---|---|
| `index.html` | The home page, in the Summit HQ look the admin panel and the glossary console use. The wordmark is inline; the IBM Plex Sans font comes from Google Fonts with a system-font fallback, and the account bubble from `assets/session.js`. |
| `assets/` | The two official wordmarks, colour and white, kept as files for use by other tools. |
| `assets/favicon-48x48.png` | The browser tab icon for every MISMO system: the same picture as www.mismo.org's icon (the MISMO S mark on a navy square), saved unchanged. Every page's `<head>` has one icon line and no other: `<link rel="icon" type="image/png" sizes="48x48" href="https://resources.mismo.org/assets/favicon-48x48.png">` (CN-030, Nov 25, 2026). To change the icon everywhere, replace this file and `favicon.ico`. |
| `assets/holiday.js` | **Never on MyMISMO (Jonna, Dec 5, 2026): no hat, snow, Santa or other holidays there, previews included.** December only (1st to 31st): a santa hat with a long tail sits on the O of the masthead logo, its bobble swings and a little snow falls the first time a tool is opened in a session; hovering over the hat brings the snow back. Once each business day (December 1 to 24, a different time each day between 9:30 AM and 4:30 PM Eastern, the same moment for everyone), Santa flies across the screen on his sleigh with the reindeer and waves if you're watching. Only people with a tool open and on screen at that moment see him; there's no catching him later. Preview with `?holiday=sleigh`. `session.js` loads it only on internal tool pages (the ones with the sign-in chip) for people signed in with a MISMO or MBA address; never the website, forms, applications or work-product downloads; MISMO Money loads it with its own line; on `/mymismo/` it does nothing. Preview any time with `?holiday=preview` (Jonna, Nov 26, 2026). |
| `assets/occasions.js` | **On again since Dec 5, 2026 (Jonna): `OTHERS_ON` in holiday.js is true; setting it to false turns them off, and previews still work.** The other holidays (Jonna, Nov 27, 2026): New Year's (the first time each person opens a tool in January), Groundhog Day, Valentine's Day, Pi Day, St. Patrick's Day, Easter (on Good Friday; the O becomes a bunny), the 4th of July, Halloween (the O becomes a jack-o'-lantern) and Thanksgiving (on the Wednesday; the O becomes a turkey). Each shows on the day, or the business day before when the day is a weekend or a MISMO day off. holiday.js works out the day and loads this file only then. Preview with `?holiday=<name>` (newyear, groundhog, valentine, piday, stpatrick, easter, july4, halloween, thanksgiving). |
| `assets/back.js` | The browser's Back and Forward buttons for every MISMO app: moving between left-menu pages (`nav button[data-hq]`, whichever carries `aria-current`) becomes a history step, and Back first closes any right-hand panel or drawer the app has registered (`MismoBack.layer({isOpen, close})`). Only what a person does makes a step; the address never changes. Each app loads it with `<script src="/assets/back.js"></script>` right after `session.js` A page button outside the menu (Help) joins with `data-back-page="help"` (piloted on Summit HQ, Nov 25, 2026). |
| `favicon.ico` | The same icon at 16, 32 and 48 px, for any page on resources.mismo.org with no icon line. |
| `_internal/ADDING-A-TOOL.md` | How to add a new tool to this domain, with and without saving. Start here. |
| `_internal/relay-save.js` | Drop-in saving module for a tool that needs to write back to GitHub. |
| `assets/tools.json` | Every tool with its own access. The admin panel's People & Access and every account menu read this one list, so a tool added here appears in both. |
| `_internal/projects.json` | The save relay's project list. The Lambda reads this file, so adding a tool that saves is a commit here rather than an AWS change. |

## The masthead (CN-053, Nov 26, 2026)

The internal pages here with the navy bar (the home page `index.html`, `help.html`, `signature.html` and
`reset-password.html`) use Certification Management's masthead exactly, so the MISMO logo sits in the same spot in
every tool: a 68px navy bar (#0d314c) with a 1px line along its foot (box-shadow 0 1px 0 rgba(80,164,219,.28)), 22px
in from the left; the white logo box (9px 13px padding, 5px corners, box-shadow 0 1px 0 rgba(80,164,219,.35)) with the
logo 24px tall and 157px wide; 14px gaps between the box, a 1px divider 42px tall in rgba(80,164,219,.4), and the page
name at 16px, weight 500, #94c8e9. The right-hand group (Help, dark mode, sign-in chip) is unchanged. Public forms
(`forms/`) and the applicant portal (`portal/`) keep the shared website header. The older December hat (`.santa`,
`#mismo-hat`, `html[data-season="december"]` rules and the `season()` script) is retired everywhere here;
`assets/holiday.js` does December now.

## Editing the home page

Everything renders from the `APPS` array in `index.html`. Adding a tool is one object —
name, folder, colour, description, its main pages (`entries`, always shown) and any other
pages (`groups`, shown when the tool is expanded from its heading). The sidebar and the
page counts follow from it, and the list sorts itself alphabetically, so a new entry lands
in the right place wherever it is added.

Two conventions the page relies on:

- `base` must match the tool's **repository name exactly**, because on GitHub Pages the
  path is the repository name.
- Browser storage keys are namespaced `tools:<app>:<name>`. Every tool on this domain
  shares one origin, so unprefixed keys collide and `localStorage.clear()` would wipe
  other tools' unsaved work. See `ADDING-A-TOOL.md`.

## Who can change what

`projects.json` decides which repositories the save relay knows about. The relay's GitHub
token decides which it can actually write to, and that grant lives in GitHub under
org-admin control — so an entry here naming a repository the token cannot reach is simply
refused. Keep write access to this repository with a small group, and require a pull
request on `main`.

## Page safety lists (CN-232, Dec 6, 2026)

Every published page of Forms and shared pages (the forms, the home page, `help.html`, `reset-password.html`,
`signature.html`, `certified/`, `portal/`, Submit an Idea and the old-address pages in `qr/` and `service-orders/`)
has one `<meta http-equiv="Content-Security-Policy">` right after `<meta charset>`. It names the only places the page
may load code from and send data to: this site, Google Fonts, the website's images on Higher Logic's S3, the Power
Automate flows' host, the save relay and Cloudflare Turnstile, each only where that page uses it. Inline scripts are
allowed one by one by fingerprint, never with `'unsafe-inline'`.

- The lists are made by `_internal/page-safety.py` (its `PAGES` table says which page sends where). **After changing a
  page's own `<script>` (a flow address, any code), run `python3 _internal/page-safety.py write`**, or the page's
  script is blocked and the check fails. A new page goes into `PAGES` first; the check fails for a published page
  with no list.
- The applicant portals (`portal/frame`, `ron`, `consultant`, `evault`, `eclosing`, `product`), `forms/renewal/` and
  `cert-completions/` keep the lists they already had; the check only makes sure they are there and safe.
- Checks: `python3 _internal/page-safety.py check` (every list there, current and safe),
  `python3 _internal/check-scripts.py` (every script valid, no keys or tokens), `python3 _internal/check-page-safety.py`
  (every page opened in a browser as resources.mismo.org with its list on: fails on anything blocked).

## Publishing the Site (CN-232, Dec 6, 2026)

resources.mismo.org is published by `.github/workflows/publish-the-site.yml` (Actions > Publish the Site), not by
GitHub's own Pages build: Settings > Pages > Source is **GitHub Actions**. Merging to main still puts a change live, a
few minutes later, for every tool in this repository.

1. **Checks** run first: the three above, `_internal/check-signup-forms.py`, `_internal/check-cert-forms.py`,
   `_internal/check-form-passes.py` and `_internal/check-points-application.py`. A page safety list left out of date by a
   page change is rewritten and saved by the job first. All use
   made-up records and stand-ins for the flows and the relay; nothing is sent anywhere. (`check-points-page.py` needs a
   personal link from cms-data, so it is run by hand.)
2. **Publish** builds the whole site with Jekyll exactly as before (`_internal/` and other `_` folders stay unpublished)
   and makes it live. If a check failed, Forms and shared pages' own `.html`, `.js`, `.mjs` and `.css` files (the
   `HOLD` folders in the workflow) are put back to the last version whose checks passed (git tag
   `site-checks-passed`) before building, so their change doesn't go live; every other tool's change here, and data
   files such as `certified/individuals.json`, still do. The run then ends as failed.

**Feed data only** (Dec 8, 2026, approved by Jonna): when everything that changed since the live version (tag
`site-published`) and since the last version whose checks passed (tag `site-checks-passed`) is data the feed jobs save
in their own folders (`summit-agenda/`, `sponsors/`, `webinars/`, `podcast/`; only `.json`, `.pdf` and image files, never
`.html`, `.js`, `.mjs`, `.css` or `.svg`), step 1 is skipped (no browser, no form checks) and the run goes straight to
step 2, so a Summit HQ save shows on www.mismo.org/events/agenda in about 2 to 3 minutes instead of 5 to 8. Any page or
code change still gets the full checks, and the hold-back above works as before. The run's "What is being published" step
lists the changed files and says whether it took this path.

It starts on every change to main, after each job here that saves to main with GitHub's own key (GitHub starts no other
job for those saves, so they are listed under `workflow_run`; **a new job here that saves to main goes on that list**),
every 3 hours as a backstop (skipped when nothing changed; tag `site-published` is what is live), and by hand. To roll
back, revert the commit on main. To go back to GitHub's own build in an emergency: Settings > Pages > Source: Deploy from
a branch (main, /).

## Saving to Main: One Queue for Every Job (CN-296, Dec 6, 2026)

Every job that saves to this repository's `main`, whichever system owns it, saves through one shared step, so two saves
never collide and no waiting save is ever dropped:

```yaml
      - uses: actions/checkout@v4          # from another repository: with repository: GitMISMO/GitMISMO.github.io and its own key
      # ... the job writes its files ...
      - name: Save if changed
        run: |
          bash _internal/save-to-main.sh "What changed, in plain words" path/one.json path/folder/
```

`_internal/save-to-main.sh` commits only the paths named (nothing if they didn't change) and pushes. If someone else
saved first, it takes the newest `main`, puts back only the files this job changed (one writer per file), and tries again
with a short random wait, up to 25 times (about 8 minutes); only then does the run fail, plainly, for the Failure Watcher.
Never queue saves with a concurrency group alone: GitHub keeps one waiting run per group and cancels the rest. Optional
`SAVE_NAME` and `SAVE_EMAIL` set who the commit is from. A save made with GitHub's own key starts no other job, so a new
job here that saves that way also goes under `workflow_run` in Publish the Site (above).

Used by this system's jobs: Publish Mic'd Up Episodes, MISMO Webinar Feed, Summit Sponsor Feed, Summit Agenda Feed and
Summit Agenda PDF. The other systems with jobs that save here were each sent a Change Notice to switch.

## The Site's Feeds (CN-293, Dec 6, 2026)

Short timed jobs, each one check that saves only when something changed and finishes in minutes (no watch loops, no
sleeping, no restarting itself). Each keeps its Run button so the Schedule Keeper (GitMISMO/mismo-connections) can start
any run GitHub skips.

| Job | File | How often |
|---|---|---|
| Publish Mic'd Up Episodes (`micdup.yml`) | `podcast/micdup.json` | Every 10 minutes, day and night (CN-335, Dec 6, 2026) |
| MISMO Webinar Feed (`webinars.yml`) | `webinars/webinars.json` | Every 10 minutes, day and night (CN-335, Dec 6, 2026) |
| Summit Sponsor Feed (`sponsors.yml`) | `sponsors/*-2027.json`, `prospectus-app.json`, `logos/` | Straight away on each Sponsorship Portal save (`repository_dispatch` sponsor-data-changed); otherwise every 10 minutes, day and night (CN-335) |
| Summit Agenda Feed (`summit-agenda.yml`) | `summit-agenda/agenda.json`, `photos/` | Every 10 minutes, day and night (CN-335, Dec 6, 2026) |
| Summit Agenda PDF (`summit-agenda-pdf.yml`) | `summit-agenda/agenda.pdf` | After each agenda feed run, and three times on weekdays |

**Keys (CN-292).** Jobs that only touch this repository use GitHub's own key (`GITHUB_TOKEN`). The sponsor and agenda
feeds also read another repository (sponsorship-data, summit-hq-data), so they keep their own read keys for that.

**Storage watch (CN-292).** `python3 _internal/check-storage.py` checks every data file this system saves against 70%
of the save relay's 1 MB limit (716,800 bytes). Each feed checks its own file after saving, and Publish the Site checks
them all on every change and every 3 hours; a file over it fails that run with its name and size, and the Failure
Watcher picks it up. Each feed file is rewritten whole each time, so there is no growing log to roll by month.

**Date-proof checks (CN-292).** No check depends on today's date. `_internal/test_clock.py` gives each browser check
its date (and every page it opens the same clock); sample data is built from it, never typed with a year. Run any check
as if on another day with `MISMO_TEST_DATE=2026-12-31 python3 _internal/check-cert-forms.py`.

## Adding a new tool: the checklist (Perry, 5 Oct 2026)

First ask Perry which **section** it belongs in. Then add it to:

1. **The home page** (`index.html`), in that section.
2. **The admin console**: `assets/tools.json` (its section is `group`) and `_internal/projects.json`.
3. **Access**: who gets it, set in People & Access (ask Perry).
4. **Its pages on the home page**: suggest which pages or tasks to show, and let Perry choose.

**Archiving a tool (CN-414, Dec 8, 2026).** Give its row in `assets/tools.json` an `"archived"` note (when and why).
The row stays, so People & Access keeps everyone's access to it on record, but `assets/session.js` leaves it out of
every account menu; take it off the home page too if it has a tile there. To bring it back, delete the `"archived"`
line. Archived now: Industry License HQ (`industry-license`; it never had a home page tile).

## The home page (5 Oct 2026)

`index.html` (behind the sign-in) and `assets/home.js`: a greeting and a search box, pinned tasks
(each person's own, kept per account in their browser), and every tool they have, by section, as
tasks with the page each opens. The tools, sections and tasks are listed near the top of
`assets/home.js` (TOOLS, ENTRIES, and CONTEXT for the words people search with): a new tool is
added there too (see the checklist above).

**GitHub's hourly limit (CN-117, Nov 29, 2026).** The home page reads nothing from the save relay on a timer or on
focus: pins are read from the account once when the page opens. Saving pins to the account is the only relay save;
if it meets the limit (HTTP 429, `RATE_LIMITED`, or "rate limit exceeded"), the pins stay in the browser, a toast
says they will save shortly, and the same save goes again after 5 minutes (or at the reset time the relay gives).
The same holds for Submit an Idea (see `submit-an-idea/_build/README.md`). The forms in `forms/` send to Power
Automate, not the relay, and none of this repository's GitHub jobs use a MISMOGH key.

The search also finds initiatives and workgroups (`assets/home-index.json`, rebuilt with
`python3 _internal/build-home-index.py ../initiative-hub` when an initiative is added or renamed)
and potential initiatives (read live from the Hub). Domain acronyms (the `abbr` on the Hub's domainMeta, such as
MCD for Mortgage Compliance) are searchable too: an initiative or workgroup in, or naming, that domain
answers to its acronym. A search of two letters alone is treated as an acronym and matched whole. Business Glossary terms are deliberately left
out; the glossary has its own search.


## The "I'm not a robot" check on the public forms (CN-160, Dec 3, 2026)

Submit an Idea (`submit-an-idea/`) and the MISMO Matters forms (`forms/subscribe/`, `forms/unsubscribe/`) show
Cloudflare Turnstile just above their button (approved by Jonna Dec 3, 2026; site key from Marlon Dyer, MBA IT, Nov 30,
public and limited to resources.mismo.org). Each page loads `https://challenges.cloudflare.com/turnstile/v0/api.js`
itself. Their page safety lists (CN-232) allow `challenges.cloudflare.com` in `script-src`, `frame-src` and
`connect-src`.

- **Submit an Idea** sends the token in an `X-Turnstile-Token` header to `/hub-requests/ideas/submit` (details in
  `submit-an-idea/_build/README.md`).
- **The sign-ups** still go to the Power Automate flow, which can't read a token, so the token stays on the page. The
  moment a form's `FLOW_ENDPOINT` is the relay's `/marketing-hq/signups/submit`, the same code sends it in the header.
- **Every form** resets the widget after any send that didn't go (a token works once and lasts 5 minutes), and says the
  relay's answers in plain words: `CHECK_NEEDED`, `CHECK_FAILED`, `CHECK_UNAVAILABLE`. If Cloudflare's script can't
  load, the form still sends; the relay decides. The relay ignores the token unless the check is switched on for that
  project (`"turnstile": true` in `projects.json`): on for Submit an Idea's `hub-requests` since Dec 7, 2026 (CN-163),
  not for `marketing-hq`, the sign-ups' project.
- **Checks:** `python3 submit-an-idea/_build/check.py` and `python3 _internal/check-signup-forms.py` (both stand in for
  Cloudflare and send nothing).

## One-time form passes on the forms that send to Power Automate (CN-173, Dec 7, 2026)

The forms that post straight to their own Power Automate flows can carry up to 25 MB of files, more than the save relay
takes (about 6 MB), so the relay doesn't carry them (approved by Jonna Dec 4, 2026; relay request 14). Before **each**
post to a flow (every file post too; a pass works once, for 30 minutes) the page calls `MismoFormPass.get("<form name>")`
from `assets/form-pass.js`, which asks `POST <relay>/forms/forms/pass {"form": ...}`, and puts the pass in the JSON it
sends as `relayPass`; the flow's first step asks the relay whether it is good.

| Form | Pass names |
|---|---|
| `forms/ai-governance`, `amsp`, `cmsp`, `cmsp-reference`, `consultant`, `emortgage`, `product` | the folder name (the certification application flow) |
| `forms/frame` | `frame` (the application flow), `frame-pages` (the questionnaire link's read from its second flow) |
| `forms/comment`, `points`, `remediation`, `schedule` | the folder name (Remediation and Schedule: every call, the read when the page opens and each check-back included) |
| `forms/request` | `request` (the request), `media-request-files` (each picture, to the Request Files flow) |

- **Passes have been on since Dec 7, 2026** (CN-175: the `forms` project in `projects.json`). If the relay answers 404
  (or `FORM` for a form it doesn't list), the page sends without a pass. Nothing shows.
- **The check only when asked:** the page asks first without a token; only when the relay answers `CHECK_NEEDED` does a
  small "One Quick Check" card open with the Turnstile widget, and the pass is asked for again with its token in
  `X-Turnstile-Token` (again after `CHECK_FAILED`; Cancel stops the send). Cloudflare's script loads with the page.
- **Plain words** for anything else (`CHECK_UNAVAILABLE`, `RATE_LIMITED`, the relay out of reach): nothing was sent, try
  again in a minute; the answers stay on the page and the widget is reset. The certification forms then keep the
  answers on the page instead of downloading the file.
- **Relay limit:** 30 passes an hour per address, so Remediation and Schedule check back every 15 seconds (was 6) while a
  booking saves.
- **FRAME for Regulators** (`forms/frame-regulators/`) is different: like Subscribe, it shows the widget above its
  button and sends to the relay's `/marketing-hq/signups/submit` with the token; when the relay answers `FORM`,
  `NOT_SET_UP` or `NOT_SENT` it sends straight to its flow (CN-756). It still does: marketing-hq's `signupForms` lists
  `frame-regulators`, but the page's form name is `frame-regulator-request` (as of Dec 27, 2026). Before listing it,
  confirm that the flow files a request the relay passes on (the relay sends `application/json`; the page sends
  `text/plain`): a flow that answers OK but doesn't file it would lose the request with no fallback.
- Their page safety lists (`PASS_FORM` in `_internal/page-safety.py`) allow the relay and `challenges.cloudflare.com`.
- **Check:** `python3 _internal/check-form-passes.py` (stands in for the relay, the flows and Cloudflare; runs in Publish
  the Site).

## Read-only keys one system gives another (Nov 23, 2026)

Some relay keys in `_internal/projects.json` exist only so one system can read a folder of another
system's data repository: `"writable": []` and one `readable` folder, nothing else.

| Key | Reads | Who gets it |
|---|---|---|
| `cert-completions` | cms-data `data/accounting/` | Its own row in People & Access (the Accounting Desk's Certification Completions tab) |
| `cms-member-360` | cms-data `data/member-360/` (`certifications.json`, written by the CMS) | Everyone with Member 360: it is in Member 360's `also` in `assets/tools.json`, so People & Access gives it the same access as Member 360 (CN-017) |
| `media-member-360` | marketing-hq-data `data/member-360/` (`downloads.json`, website downloads written by MISMO Media) | Everyone with Member 360, through Member 360's `also` in `assets/tools.json`, the same way as `cms-member-360` (CN-020) |
| `team-hq-member-360` | team-hq-data `data/member-360/` (`events.json`, Team HQ's Industry Events copy for Member 360) | Everyone with Member 360, through Member 360's `also` in `assets/tools.json`, so people with Member 360 but not Team HQ see the Industry Events part (CN-378, Dec 7, 2026) |
| `sponsorship-member-360` | sponsorship-data `data/member-360/` (the Sponsorship Portal's Sponsorships copy for Member 360, written by the portal) | Everyone with Member 360, through Member 360's `also` (CN-378, Dec 7, 2026) |
| `desk-member-360` | membership-desk-data `data/member-360/` (`square.json` and `todos.json`, the Membership Desk's Square Specials and To-Dos copies for Member 360) | Everyone with Member 360, through Member 360's `also` (CN-378, Dec 7, 2026) |
| `connected-systems` | connected-systems-data `data/` (since CN-298, Dec 6, 2026, it may also write one file, `data/health-report.json`, its own page-error report for the Failure Watcher; any other path is refused) (`systemsmap.json`, a copy of Team HQ's Connected Systems record, brought over by mismo-connections' Connected Systems Copy job; the repository holds nothing else) | Everyone with Team HQ, through Team HQ's `also` in `assets/tools.json` (CN-119, Nov 30, 2026), and its own row in People & Access (View is enough) for anyone given it on its own; the app is at /connected-systems/ (/team-hq/connected-systems/ forwards there). Since CN-027 People & Access never removes or lowers a key that is a tool row of its own: Team HQ only raises it to Team HQ's level, so people given Connected Systems on its own keep it. |

A key added to a tool's `also` reaches people who already have that tool the next time a platform
admin opens People & Access: the panel brings their keys into line and asks for Save Access.

## MyMISMO's relay key (CN-035, Nov 25, 2026)

`_internal/projects.json` has a `mymismo` key for MyMISMO (resources.mismo.org/mymismo/, GitMISMO/mymismo).
Its data is the private GitMISMO/mymismo-data, written only by the relay. `writable` is empty on purpose:
staff pages save nothing there. `attendees: true` and `attendeeFeed` (Summit HQ's
`data/feed-mymismo-attendees.json` in GitMISMO/summit-hq-data) give attendee sign-in with the registration
email and an emailed 6-digit code, an opt-in attendee directory and messages between attendees. The key is
live on the deployed relay (Dec 2026), and also has `trivia`, `survey`, `scan`, `photos`, `mediaReviewers` and
`mediaInbox` (where reviewed Summit photos go for MISMO Media). MyMISMO is public, so it has no People &
Access entry.

MyMISMO alerts and slides (CN-037, Nov 25, 2026): the `mymismo` key also has `push: true`, `alertSenders`
(only jcritchley@mismo.org can press Send on an alert; the only automatic ones are workgroup meeting reminders,
`wgRemind`, since Dec 7, 2026, and session reminders, `sesRemind`, since Dec 9, 2026) and `slidesFeed`
(MISMO Media's `data/feed-mymismo-slides.json` in the private GitMISMO/marketing-hq-data, branch main, since
CN-064 on Nov 27, 2026; it was Summit HQ's GitMISMO/summit-hq-data before: slides uploaded by the MISMO team,
downloadable only by signed-in attendees). Relay request 14 (Dec 7, 2026) and the two VAPID keys on the
function make these work.
