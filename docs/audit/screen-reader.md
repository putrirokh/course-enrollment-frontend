# NVDA screen-reader walkthrough (Task 20)

The second MANUAL audit. The keyboard walkthrough (Task 19) verified
you can REACH everything with Tab, Enter and Escape. This one verifies
everything you HEAR is meaningful: page titles, landmarks, form
labels, table cell navigation, button names, state announcements —
and above all, the **live regions**: outcome messages that must be
spoken AUTOMATICALLY, without you pressing anything.

This audit also settles open item **O-1** from `docs/findings-log.md`:
the live regions use the native `<output>` element (whose status role
is implicit). If announcements below turn out to be SILENT, that is
precisely the finding this audit exists to catch — the fallback
(`role="status"`, the long-tested spelling) is documented in
`StatusMessage.tsx` and we would switch to it.

**Time:** roughly 30-40 minutes. Setup is IDENTICAL to
`docs/audit/keyboard.md` — you can reuse the same throwaway database,
or start a fresh one the same way.

**Recording results:** same rules as the keyboard audit — tick the
boxes, and write any surprise (part.step, expected, heard instead) in
the **Findings** table at the bottom. Exact NVDA wording varies with
settings; fail a step only when the MEANING is wrong.

---

## Setup — minimum data set

Do this through the UI (it is itself practice); the keyboard audit's
accounts apply: admin `admin@example.com` / `admin123456`, student
email `walkthrough@example.com`.

1. Admin: create **"Announce test course"** (capacity 30) → Publish it.
2. Admin: create **"Second course"** (capacity 5) → Publish it.
3. Admin: create **"Draft course"** (capacity 10) — leave it a draft.
4. Student (no login): create a profile with
   `walkthrough@example.com`, enroll in **"Second course"**.

That gives you: two published courses (one with an active enrollment),
one draft, one student profile, one active enrollment — everything the
parts below need.

## NVDA keys used in THIS audit

| Key | Does |
| --- | --- |
| NVDA+T | Read the DOCUMENT TITLE of the current page |
| NVDA+D | Jump between landmarks (banner → nav → main → footer …) |
| NVDA+Up arrow | Read the current line |
| NVDA+Down arrow | Read everything from here (flat browse) |
| Insert+F1 | Report the focused element's details (role, states, description) |
| NVDA+F7 | Elements list — Headings / Links / Buttons / Landmarks tabs |
| Ctrl+Alt+Arrow | Move cell by cell in a table (with row/column header announcements) |

---

## Part 1 — Page titles (WCAG 2.4.2)

For EACH page below: navigate there, then press **NVDA+T**. The title
must match the page:

1.1 - [ ] Catalog → "Courses"
1.2 - [ ] A course detail page → the COURSE's title
1.3 - [ ] My enrollments → "My enrollments"
1.4 - [ ] Profile → "Profile"
1.5 - [ ] Login → "Log in"
1.6 - [ ] Admin courses → "Admin - courses"
1.7 - [ ] Any nonsense address → "Page not found"

(Note: NVDA will NOT announce title changes of its own during SPA
navigation — single-page apps do not reload. The title being CORRECT
is what this check verifies; the announcement-on-navigation issue is
the known deferred fix, Part 9 of the keyboard audit.)

## Part 2 — Structure you can hear

2.1 - [ ] On the catalog, press **NVDA+D** repeatedly and count the
landmarks: banner, navigation "Primary", main, contentinfo — and a
second navigation "Catalog pages" if pagination is showing. Each jump
should be ANNOUNCED by name.

2.2 - [ ] Press **H** to walk the headings: "Courses" (level 1), then
one level-2 heading per course card. Heading navigation should give a
usable outline of the page on its own.

2.3 - [ ] Press **NVDA+D** until you reach **main**, then arrow down:
the skip link should have taken you PAST the whole header — main
starts with the page's h1.

## Part 3 — Forms announce themselves

3.1 - [ ] Go to the login page. **F** (next field) twice: entering the
email field you should hear "Email, edit, required" (or similar — the
label AND the required state, which comes from the HTML required
attribute).

3.2 - [ ] Submit empty (Enter on "Log in"): focus moves to the error
summary and NVDA reads it — "There is a problem" plus the two problem
links.

3.3 - [ ] Enter on the "Enter your email address." link → you land ON
the email field. Listen: the field should now also read its error as
its DESCRIPTION (aria-describedby) — something like "Email, edit,
required, Enter your email address." (Whether NVDA additionally says
"invalid" depends on settings — the DESCRIPTION being present is the
requirement.)

3.4 - [ ] Same shape on the profile form: Name and Email announce
labels; entering a field never reads an UNRELATED label.

## Part 4 — Live regions: the core of this audit

The signature of a live-region announcement: you hear the outcome
WITHOUT pressing anything after the action, and pressing **Tab**
afterwards continues from where you WERE (focus did not move). That is
the WCAG 4.1.3 behavior being verified — and it is what settles O-1.

**Admin page:**

4.1 - [ ] Create a course (any title/capacity), Enter on "Create
course". Expect: "Course "<title>" created as a draft…" spoken
automatically; focus STAYS on the submit button (Tab continues from
the form). Then verify the form was reset by Tab-ing back into Title.

4.2 - [ ] Press **Space** on a "Publish <title>" button. Expect ""<title>"
is now published." spoken automatically.

4.3 - [ ] Delete the course your STUDENT enrolled in ("Second
course"): Enter on its "Delete …" button, then "Yes, delete it".
Expect the API's exact refusal — "course has 1 active enrollment(s)
and cannot be deleted" — spoken automatically, dialog closed, focus
back on the Delete button.

4.4 - [ ] Delete a course WITHOUT enrollments: expect "Course "<title>"
deleted." spoken automatically, AND (a moment later, when the refresh
settles) the announcement of the "All courses" heading as focus lands
on it.

**Student side:**

4.5 - [ ] Open a published course, Space on "Enroll". Expect "You are
now enrolled in <title>." spoken automatically; the button becomes
"Cancel enrollment".

4.6 - [ ] My enrollments → "Cancel enrollment" → "Yes, cancel it".
Expect "Your enrollment in <title> has been cancelled." spoken
automatically.

4.7 - [ ] **THE O-1 VERDICT:** were 4.1-4.6 all announced without you
pressing anything afterwards? If EVERY one was spoken — O-1 closes as
verified. If announcements were silent or unreliable — record exactly
which actions were silent as a finding; that is the documented signal
to switch to the role="status" fallback.

## Part 5 — Data tables

5.1 - [ ] My enrollments: press **T**. You should hear the table
INTRODUCED with its caption — "Your enrollments, table" — plus row
and column counts.

5.2 - [ ] Move cell by cell with **Ctrl+Alt+Arrow keys**. Every cell
announcement should include WHERE you are — "row 1, Course column,
Second course" — the column headers coming from the scope="col" th
elements, and the course title cell acting as the ROW header
(scope="row").

5.3 - [ ] Admin page table: same checks — caption "All courses -
drafts and published", five columns (Title, Status, Seats, Created,
Actions), seat cells read as text ("1 of 5 seats taken").

## Part 6 — Names out of context

The test for WCAG 2.4.9/2.5.3: open the ELEMENTS LIST (NVDA+F7) and
read names WITHOUT seeing the page.

6.1 - [ ] Admin page → **Buttons** tab: EVERY row button must include
the course title — "Delete, Second course", "Publish, Announce test
course" — no five identical "Delete" entries.

6.2 - [ ] Catalog → **Links** tab: every link is a course title or a
clear action; no duplicates that go DIFFERENT places.

6.3 - [ ] My enrollments → **Buttons** tab: "Cancel enrollment" appears
once per ACTIVE row — ambiguous on its own, but acceptable because
Part 5.2 established the row context… note your honest judgment here:
would YOU know which row it belonged to while browsing the buttons
list? (If not, that is a legitimate finding — "include the course
title in the cancel button's name" becomes an improvement candidate.)

## Part 7 — Dialog announcements

7.1 - [ ] Open any delete dialog. On opening, NVDA should announce the
DIALOG with its NAME — "Delete course, dialog" — and then the focused
button: "Keep it, button" (the safe focus).

7.2 - [ ] In browse mode, arrow through the dialog: the description
text ("Delete <title> permanently? This cannot be undone…") is
connected via aria-describedby — you hear it as part of the dialog
flow.

7.3 - [ ] Escape closes it; you hear the returned focus ("Delete …,
button").

## Part 8 — States worth hearing

8.1 - [ ] In the Primary navigation, arrow onto "Courses": NVDA should
say something like "Courses, link, current page" (aria-current="page").
The OTHER nav links must NOT say current.

8.2 - [ ] On the admin table, arrow to a disabled row button while an
action is running: "dimmed"/"unavailable" state — or listen for the
"Working…"/"Saving…" label change instead.

8.3 - [ ] The "Published - students can enroll" checkbox in the edit
form announces its state ("checked"/"not checked") when toggled.

8.4 - [ ] Course status badges read as TEXT: "published" / "draft" —
and a full course's seat cell ends with "- full" (never color alone).

## Part 9 — When something behaves unexpectedly: verify the network by ear

If an action shows an unexpected message, the fastest triage question
is: did the request leave, and what did the server answer? The Network
panel only records while it is OPEN, so open it FIRST:

1. - [ ] Press **F12** to open DevTools. Find the **Network** tab with
   the arrow keys or by pressing NVDA+F7, and activate it. Recording
   starts as soon as the tab opens.
2. - [ ] Switch back to the page (no reload needed) and PERFORM the
   action live — click the button, submit the form.
3. - [ ] Return to DevTools with F12; the requests table has new rows
   — each row is one request. Arrow through them: the row announces
   the method and path ("courses", "enrollments"…).
4. - [ ] On the suspicious request, press **Enter** to open its
   details; find the **Response** sub-tab and read the JSON — the
   "error" field is the message the API actually sent.
5. - [ ] Write the status code and response into your findings note
   (e.g. "POST /api/enrollments → 409, error: course is full"). That
   single line usually settles whose side the problem is on.

---

## Findings (write one line per surprise)

| # | Part.step | Expected to hear | What I actually heard |
| --- | --- | --- | --- |
| 1 | | | |
| 2 | | | |
| 3 | | | |

## What happens next

Send me the findings table. Each real problem becomes an M- entry in
`docs/findings-log.md` (found → triaged → fixed → verified) and gets
fixed in the follow-up tasks. If 4.7 came back SILENT for every
action, say so explicitly — that is the O-1 verdict and it switches
the live regions to the documented fallback.
