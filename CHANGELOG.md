# Changelog: Forms and shared pages

What changed in this repository's own pages (the home page, `assets/`, `forms/`, Submit an Idea and the rest). The
tools with their own folder here (Membership Desk, Accounting Desk, Connected Systems, MMS, IM Review, AWG Review)
keep their own changelogs.

## Jan 1, 2027

- The New Year's celebration plays once per person: the first tool opened in January, then nothing more (no party hat the rest of the day, no fireworks again on hover or tap). It is remembered in browser storage and in a site cookie, so a full browser storage no longer makes every tool play it again (it played in Connected Systems and then Member 360).

## Dec 29, 2026

- **FRAME for Regulators requests now go through the save relay** (CN-756, Jonna said yes Dec 29). marketing-hq's `signupForms` lists `frame-regulator-request`, and also `mismo-matters-subscribe`, the name the Subscribe page sends (Subscribe still posts straight to its flow). The page still sends straight to its flow if the relay can't take a request.

## Dec 27, 2026

- **Guides brought up to date** (Map Check, CN-780): README and `_internal/ADDING-A-TOOL.md` now say the home page's tools and tasks are listed in `assets/home.js` (not an `APPS` list in `index.html`), and README no longer says every tool has its own repository. No page change.
- **A FRAME for Regulators request still arrives if the relay can't pass it on** (CN-756, approved by Jonna Dec 4). `forms/frame-regulators/` now sends straight to its flow when the relay answers `NOT_SET_UP` or `NOT_SENT`, as it already did for `FORM`. The form name is still not listed on the relay.
- **README brought up to date** (Map Check, CN-748): the site is published by Publish the Site (the Pages source is switched) and the checks it runs are all listed; the robot check and form passes are on; MyMISMO's relay key is live, with its automatic meeting and session reminders; FRAME for Regulators requests still go straight to their flow. No page change.

## Dec 15, 2026

- **The points page carries on into the application** (CN-593, Update from Perry, rule 7b; replaces the page part of CN-591). `forms/points/` now has three steps (Your Email, Your Points, Your Application). With enough points, Your Points says so and Continue to My Application opens step 3 on the same page: the CMSP (New, Renewal) or AMSP (Renewal) application, with the points carried in. Short of points it says how many more are needed, lists the quickest ways to earn them and links to Earning Points on the CMSP page. Step 3 is `forms/cmsp/` or `forms/amsp/` shown inside the page (`?embed=points`, same engine, same checks, same send to the same flow): About You with the first name from the emailed link and the email entered on the page in this browser (both editable), Your Points as a one-line summary with Back to My Points, Your Leadership Team Reference (new CMSP), Enrollment Fee with the company's comps, and an Attestation showing only the printed name and date (title and company are still sent, copied from About You); no Evidence section. Then Application Sent. `forms/cmsp/` and `forms/amsp/` work unchanged at their own addresses. Nothing new is read or sent. The points page's page safety list now lets it show a page of this site (`frame-src 'self'`). New check `_internal/check-points-application.py` (added to Publish the Site); `check-cert-forms.py` and `check-form-passes.py` brought up to date with the Dec 8 Champion wording and the points page's list. Page safety lists rewritten (CN-592 had left three stale).

## Dec 12, 2026

- **Tests for the sign-in and account menu run on every change** (CN-497, signin-1, approved by Jonna Dec 5). New workflow Sign-in Checks (`.github/workflows/session-checks.yml`) runs `_internal/session-tests/session.cjs` in a headless browser whenever `assets/session.js` or `assets/tools.json` changes: signed-out button, account menu (name, tools, archived tools left out, Admin Panel for admins, Escape and click-outside close), roles, expired session, Sign Out, sign-in window, relay refresh and refusal. Made-up people and a pretend relay; no page change.
- **MMS page errors reach the health report** (CN-486, mms-errs, approved by Jonna Dec 5). The MMS Robot now reads the page errors people's tabs already log (mms-data `data/errlog.json`) and adds one amber line, `mms-page-errors`, to `data/health-report.json` when any non-network error was logged in the last 24 hours, so the Failure Watcher sees them. No page change.

## Dec 11, 2026

- Certification portals: in the live portal, Send to MISMO stays off until every step is finished, including the practical exercise where there is one (the demonstration date and the invoice don't hold it up). A company that sent before everything was in can finish it and press Send to MISMO Again.
- AI Governance portal, version 2, is live for real use: a company's own link (`?p=`) signs in with an emailed six-digit code and saves to MISMO through the same flow as the other certification portals; documents upload to the company's SharePoint folder and open from the list; Send to MISMO submits; two people's changes are merged. The example and `?start=blank` test run are unchanged. The page's scripts moved out of the page into `v2-page.js`, and it now keeps its own page safety list like the other portals.

## Dec 10, 2026

- Publish the Site: Make it live now tries up to three times (waiting 45, then 90 seconds) when GitHub says the uploaded site can't be found yet. That GitHub glitch stopped three publishes on Dec 8 and 9; on the first run with the retry (#934) the first try hit it and the second went live.

## Dec 9, 2026

- FRAME 2.0 prototype, second round: each FRAME Reference is a link to the section it names and opens a preview panel (the pictures of each section come with the draft documents), rows can be ticked and exported, and the NIST mappings follow the FRAME Overview.
- New `frame/`: the FRAME 2.0 prototype for review (resources.mismo.org/frame/), built from the interactive mockup and the Industry Framework Crosswalk. The Requirement Explorer and the NIST alignment let a reader tick the requirements, functions and artifacts to compare, sort every column, search, choose how many rows to see, and download the selected crosswalk rows. Templates, worked examples and videos say Coming soon. Static: nothing saves or sends.

## Dec 8, 2026

- **Dec 10, 2026** — Summit agenda feed: each General Sessions and Workshop block now carries its own title, hours and sponsors, so the Workshop shows Dark Matter Technologies and Guidehouse on its header (CN-441, CN-450).
- **Feed updates go live faster** (approved by Jonna Dec 8): Publish the Site skips the browser and form checks when everything changed since the live version (and since the last checked version) is feed data in `summit-agenda/`, `sponsors/`, `webinars/` or `podcast/` (`.json`, `.pdf` and images only). A Summit HQ save now shows on the agenda page in about 2 to 3 minutes instead of 5 to 8. Pages and code still get the full checks; the hold-back is unchanged. README, "Publishing the Site".
- **Industry License HQ archived** (CN-414, approved by Jonna Dec 8): its row in `assets/tools.json` is marked `"archived"`, so account menus no longer list it (its page was never published); the row stays, so People & Access keeps everyone's access to it. It never had a home page tile. To undo, delete the `"archived"` line.
- My Certification Progress: a new CMSP whose comp covers the exam gets an Enroll in the CMSP Exam button (the code is in their Application Verified email) and a Sign In at mba.org button; once the exam is paid it shows as ready in TopClass, in place of "Opens after payment". CMSP reference form: the button reads Start Your Reference, and the send box and thank-you talk about the reference, not an application.
- **Teach MISMO Boot Camp in 2027** (CN-382, from Perry; approved by Jonna Dec 8, 2026, CN-387): a new public page at `forms/bootcamp-instructor/` (no sign-in, noindex, the website template, like the Mic'd Up guest form) where people offer to teach Boot Camp: name, email, company, title, whether they have taught or taken Boot Camp, which of the four lessons (with each lesson's topics from www.mismo.org/events/boot-camp) and which of the five 2027 sessions, and anything else. Answers go to the same Power Automate flow as the Mic'd Up guest form, marked `form = "bootcamp-instructor"` (`lessons` as lesson numbers 1 to 4, `sessions` as each session's first day, `YYYY-MM-DD`), with the honeypot and the Cloudflare Turnstile check above the button as on Subscribe. Questions go to Perry Williams. Its page safety list is in `_internal/page-safety.py`. Matched to Perry's preview (CN-384, Dec 8, 2026): a What You Get for Teaching panel above How It Works, the new How It Works steps, each session's weekdays, times and state, Business and Technical tags on the lessons, and a hint above each list; what the form sends is unchanged.
- CMSP reference form: asks only for the candidate's name, email and company (no title, address or phone), adds an optional About the Candidate section for a few words, drops the Attachments section, and starts the attestation date at today.
- CMSP and AMSP applications: when we recognize the applicant's company, the comp question says so with what's left ("Your company, Pennymac, is a MISMO Champion member with 8 of 10 comps left for 2026. Use one of its comps?"); otherwise it links the Lender and Industry Champion lists.
- CMSP & AMSP points page: activities you add yourself are kept in your browser, so a refresh no longer loses them (an applicant lost his twice). Each one has a Remove link, and the notes say they go to MISMO with your application, from Start My Application.
- Home page: Elections HQ's tile is now Leadership HQ and opens /leadership-hq/ (on the Leadership Roster), with See who leads each group and Run the elections (Election Year) as its tasks and Leadership HQ's sections in its current order (CN-385).

## Dec 7, 2026

- **Member 360 reads Team HQ, Sponsorship Portal and Membership Desk copies** (CN-378, approved by Jonna Dec 7): three read-only relay keys, `team-hq-member-360` (team-hq-data), `sponsorship-member-360` (sponsorship-data) and `desk-member-360` (membership-desk-data), each reading only `data/member-360/` and writing nothing, added to `_internal/projects.json` and to Member 360's `also` in `assets/tools.json`, so everyone with Member 360 sees Industry Events, Sponsorships, Square Specials and To-Dos without the other tools. An administrator must open People & Access and press Save Access once for the keys to reach people.

- **"I'm not a robot" check and one-time form pass on the forms that send straight to Power Automate** (CN-173, approved by Jonna Dec 4): the certification applications (AI Governance, AMSP, CMSP, CMSP Reference, Consultant, eMortgage, Product, FRAME and its questionnaire read), Comment, Points, Remediation, Schedule and Request (its pictures too). Before each post to a flow the page asks the save relay for a pass (new shared `assets/form-pass.js`) and sends it as `relayPass`; a small "One Quick Check" card with Cloudflare Turnstile opens only when the relay asks for the check. Until passes are switched on (CN-175) the relay answers 404 and every form sends exactly as before. Schedule and Remediation now check back every 15 seconds while a booking saves (was 6), since each check-back takes a pass. FRAME for Regulators shows the check above its button and sends through the relay's sign-ups door like Subscribe, straight to its flow until the relay lists it (CN-175). New check: `_internal/check-form-passes.py`.

## Dec 6, 2026

- **The website's feeds run every 10 minutes, day and night** (CN-335, approved by Jonna Dec 6; README brought up to date under CN-345): Mic'd Up episodes, MISMO webinars, the Summit agenda and the Summit sponsor feed (still straight away on each Sponsorship Portal save as well).
- **Connected Systems may save its own error report** (CN-298, approved by Jonna Dec 6): its relay key `connected-systems` may now write one file, `data/health-report.json` in connected-systems-data, so its page errors reach the Failure Watcher. It still reads `data/` as before, and a save to any other path is refused.
- **The website's feeds are short jobs now** (CN-293, approved by Jonna Dec 6): Mic'd Up episodes and MISMO webinars are checked every 30 minutes, and the Summit sponsor feed every 30 minutes on weekday working hours and every 3 hours otherwise, plus straight away on each Sponsorship Portal save, as before. Each run takes a minute or two instead of holding a GitHub job slot for 2 hours, so Change Notices and fixes no longer queue behind them.
- **One queue for saves to the site** (CN-296): every job that saves here uses `_internal/save-to-main.sh`, which retries on top of the newest version instead of colliding, so no save is lost.
- **Behind the scenes** (CN-292): a storage watch flags any saved data file over 70% of the 1 MB save limit, and the form checks no longer depend on today's date (proved by running them as if Jan 31, Feb 28 and Dec 31).
- **Help text brought up to date** (Map Check, CN-266): the README now says MyMISMO gets no holiday touches at all and that the other holidays are back on.
- **Every form and shared page has a page safety list** (CN-232, signin-csp, approved by Jonna Dec 5). The public forms, the home page, Help, Reset Password, the email signature page, Certified, the applicant portals, Submit an Idea and the old-address pages now each say exactly which places they may load code from and send answers to (a Content-Security-Policy), so a script slipped into a page can't run or send anyone's details elsewhere. Nothing looks or works differently. After changing a page's own `<script>`, run `python3 _internal/page-safety.py write`.
- **The site goes live only after its checks pass** (CN-232, signin-gate). New Publish the Site job: once Settings > Pages > Source is GitHub Actions (an admin switch, still to do), resources.mismo.org is published by it instead of GitHub's own build. It checks every page's safety list, every script and the forms first, and if one fails, this repository's own pages and code stay at the last version that passed (the other tools here still go live) and the run is marked failed.

## Dec 5, 2026

- **No holiday touches on MyMISMO at all** (assets/holiday.js, Jonna, Dec 5): it had kept December's snow; now it gets no hat, no snow, no Santa and none of the other holidays.
- **The holidays are back on in the internal tools** (assets/holiday.js, Jonna, Dec 5): besides December, New Year's, Groundhog Day, Valentine's Day, Pi Day, St. Patrick's Day, Easter, the 4th of July, Halloween and Thanksgiving show on their day (or the business day before). Never on public pages, the certification side or MyMISMO, as before.

## Dec 4, 2026

- **No holiday hat or snow on the certification side** (assets/holiday.js, Jonna, Dec 4). The Certification Management System (with its Assessor Portal and All Portals), companies' certification portals, the Assessor Portal, Certified and individuals' progress pages stay plain, like the public forms.

## Dec 3, 2026

- **"I'm not a robot" check on Submit an Idea and the MISMO Matters forms** (CN-160, approved by Jonna Dec 3). Cloudflare Turnstile now sits just above the button on Submit an Idea, Subscribe and Unsubscribe. Submit an Idea sends its token to the relay, which will check it once switched on (CN-163); until then it works as before. The sign-ups still go to the Power Automate flow, so their token stays on the page until they send through the relay. Anyone the relay turns away is told in plain words to finish the check, do it again, or try again in a minute. Checks: `submit-an-idea/_build/check.py` and the new `_internal/check-signup-forms.py`.
- **Santa flies once a day, with all his reindeer** (assets/holiday.js, Jonna, Dec 3). He brings Dasher, Dancer, Prancer, Vixen, Comet, Cupid, Donner and Blitzen in four pairs, with Rudolph out front (it showed four). He no longer flies again within his two minutes on a page that couldn't remember he'd been (a page shown inside another, or one whose browser storage is blocked): only the page itself shows him, once.

## Dec 1, 2026

- **MISMO FRAME for Regulators takes requests** (forms/frame-regulators/, Jonna, Dec 1). Requests now go to MISMO Media's FRAME Regulators list (CN-133 done); someone is added to MISMO Matters only if they tick the box.
- **New page: MISMO FRAME for Regulators** (forms/frame-regulators/, Jonna, Dec 1). The request form for state and federal regulators who ask for the FRAME artifacts, replacing the Smartsheet form. It's in the website's look and isn't linked anywhere yet. Requests open once MISMO Media can take them (CN-133); until then the page says to email info@mismo.org.

## Nov 30, 2026

- **Pinning from the account menu stays where you are** (Jonna, Nov 30). Pinning a tool in All Tools no longer jumps the menu back to the top: the list stays where it was, any Find a Tool words stay, and the next tool's pin is ready, so you can keep pinning. A pinned tool now shows only in Bookmarks and leaves the All Tools list; unpin it in Bookmarks and it goes back.
- **The account menu has Bookmarks and one A to Z list** (Jonna's request, Nov 28; Perry approved the preview). The menu (the name chip at the top right of every tool, from `assets/session.js`) now starts with Bookmarks: the tools a person pinned, in their own order and folders (drag, or a handle and the arrow keys; new, rename, delete, open and close folders), with a "Same as My Home Page" switch that makes Bookmarks and the home page's Pinned one list. Below it, All Tools lists every tool the person can use A to Z with no group headings, each with its Admin, Edit or View tag and a pin, and a Find a Tool box past 10 tools. The links at the bottom match (13px, IBM Plex Sans, Title Case), with a new first link, MISMO Resources Home. Bookmarks are kept in the browser until the bundled Relay Request 12 is deployed, then move to the person's account on their own (a `bookmarks` field beside `pins` on `/hub/auth/prefs`).
- **Background problems now show on System Health instead of pop-ups** (CN-120). These pages had no pop-ups,
  banners or toasts about problems in the background (flows, feeds, GitHub jobs, storage): every message here is about
  the person's own action (a form sent, a file picked, a save kept for later). The one that named a background cause,
  Submit an Idea's wait line, no longer mentions GitHub or its hourly limit: it now says calmly that the idea (or a
  file) is taking a little longer and will send on its own at about a given time. Nothing else changed.
- **Team HQ brings Connected Systems with it** (CN-119). `connected-systems` is now in Team HQ's `also` in
  `assets/tools.json`: the next time People & Access is opened and saved, people with Team HQ get Connected Systems at
  Team HQ's level. People given Connected Systems on its own keep it (People & Access stopped removing such keys in CN-027).

## Nov 29, 2026

- **Saves wait out GitHub's hourly limit instead of failing** (CN-117). Submit an Idea and the home page's pins
  (the two places these pages save through the relay) keep the change when the relay says GitHub's hourly limit is
  reached, say quietly that it will save shortly, and send it again after 5 minutes or at the reset time given.
  Nothing here re-reads relay files on a timer, so no read timings changed.
