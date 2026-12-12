# Data Inventory: Forms and shared pages (CN-479, signin-inventory)

Written Dec 12, 2026 under `GitMISMO/mismo-connections` DATA-RETENTION.md (5 years without activity; 2 years for
email-only contacts). Writing this changed no data and cleared nothing.

## What personal data this repository holds

| Where | What | Whose |
|---|---|---|
| `certified/individuals.json` | Name and company of each person holding a CMSP (38) or AMSP (101) certification (139 in all) | Certified people (published on the public Certified page) |
| `mms/facilitators.json` | Name only (5 people) | MMS facilitators |
| `_internal/projects.json` | Work email addresses in the save relay's lists: `membersOnly` (team-hq expenses and expinbox, huddle polls), `alertSenders`, `mediaReviewers` (4 staff addresses in all: Jonna Critchley, Vanessa Rios (mismo.org and mba.org), Amy Moses) | MISMO staff |
| `member-directory/members.json` | Company names, city and state only (794 companies) | Companies, no individuals |
| `sponsors/*.json`, `champions/`, `forms/champions.json` | Company names and logos | Companies, no individuals |
| `podcast/micdup.json`, `webinars/webinars.json`, `summit-agenda/` | Public episode, webinar and session titles (agenda files may name speakers as published) | Published speakers |
| Git history | Earlier versions of the files above | Same people |

The public forms (`forms/`, `portal/`, `submit-an-idea/`) hold nothing: they post to Power Automate flows, the save
relay or a system's own repository (each form's system keeps that data and writes its own inventory). Nothing in
the browser is kept beyond the visit.

## What counts as activity here

- Certified people: holding a current certification (a certification is a legal record, which the rule leaves out).
- Staff addresses: being a current MISMO staff member with that access.
- Facilitators and speakers: being listed for a current or upcoming meeting or session.
This repository records no dates of activity per person, so activity can't be read from the files.

## How long it keeps it today

Until someone edits the file. The certified list is rebuilt from the Certification Management System, staff addresses
are removed by hand (see `_internal/access-report.py --leaver`), and nothing is cleared on a timer.

## How many people the rule would clear now

**0.** Certified people are certification records (not covered by the rule), staff addresses belong to current staff,
and the facilitator list is current. Names in older Git versions would need the separate history step Jonna decides.
