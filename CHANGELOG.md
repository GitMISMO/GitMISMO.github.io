# Changelog: Forms and shared pages

What changed in this repository's own pages (the home page, `assets/`, `forms/`, Submit an Idea and the rest). The
tools with their own folder here (Membership Desk, Accounting Desk, Connected Systems, MMS, IM Review, AWG Review)
keep their own changelogs.

## Nov 30, 2026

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
