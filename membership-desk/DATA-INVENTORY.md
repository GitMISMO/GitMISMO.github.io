# Membership Desk: Data Inventory

What personal data the Membership Desk holds, where, and what MISMO's retention rule
(GitMISMO/mismo-connections `DATA-RETENTION.md`: 5 years without activity; 2 years for email-only contacts)
would clear today. Written Dec 6, 2026 (CN-241, desk-inventory) from the data as it stood that day. Writing it changed
no data and cleared nothing. Counts only, never names.

## Where It Lives

All of it is in the private repository **GitMISMO/membership-desk-data**, under `data/`, saved through the save relay.
The page itself (`membership-desk/` here) holds no personal data. GitHub keeps every earlier version of each file.

## What It Holds

| File | Personal data | Whose | How many (Dec 6, 2026) | How long it's kept today |
| --- | --- | --- | --- | --- |
| `people`, `people-0` … `people-3` | Name, job title, email and roles of each member's and prospect's contacts | Member and prospect contacts | 8,517 contact rows (7,708 email addresses) at 4,295 companies | Replaced in full whenever Member 360 writes it (a copy of Member 360's list) |
| `applications` + `application-pdfs/` | Contact, billing, marketing and signer names, titles, emails and phones; company address and phone; the signature name; the application PDF | People who applied on the website | 4 applications (2 with contacts), 2 PDFs | Kept with no end date |
| `cases` | The contact name on a case (with company, topic, dates); staff names on who handled it | Member contacts; MBA staff | 324 cases, 163 naming a contact (143 different people) | Replaced each week by the Aptify report, which runs back to Jul 2025 |
| `todos` | Names of Sole members (a person is the member), a contact name in a fix note, a Payment in Process owner | Members; staff | 5 Sole members, 1 fix note, 1 owner | Replaced whenever Member 360 writes it |
| `done` | Who on staff marked each set-up done (name and work email); the member company | Staff | 8 set-ups | Kept with no end date ("archive, never delete": Undo only marks one) |
| `invoices` | Who on staff added or archived each invoice | Staff | 2 invoices | Kept with no end date (Entered by Mistake only marks one) |
| `contactupdates` | Contact changes sent to Member 360: the person's name, email, phone, title, roles; who sent it | Member contacts; staff | None sent yet (the file doesn't exist yet) | Kept with no end date (Withdraw only marks one) |
| `pageerrors` | The work email of the staff member whose screen showed an error (with the error, page and time) | Staff | None yet (written only when an error happens; added Dec 6, 2026, CN-313) | 30 days, at most 200 notes (older ones drop off on the next save) |
| `square` | Company names and set-up dates only | (none) | 12 companies | Replaced by MISMO Money |

Staff names (`savedBy`, `by`, `byName`) are the record of who did the work, not people MISMO keeps details about.

## What Counts as Activity Here

- A website application (`submittedAt`), a case opened or closed (`cl` and the case date), a set-up marked done (`at`),
  an invoice (`date`), a contact update sent (`at`).
- The people list carries no dates. It is Member 360's list: activity, and any clearing, is decided in Member 360,
  and the desk's copy follows the next time Member 360 writes it.

## What the Rule Would Clear Now

- **5 years without activity: 0 people.** The oldest dated record is a case from Jul 2025, so nothing is near 5 years.
- **2 years for email-only contacts: 0 people.** The desk holds no email-list sign-ups; every contact here belongs to a
  member, a prospect, an application or a case.
- **Not the desk's to clear:** invoices are money records (kept as Accounting's rules require); signed applications are
  signed records; the people list is cleared through Member 360.

Older versions of every file stay in GitHub's history; trimming that is a separate step, with Jonna's OK, once the
clean-up jobs run.
