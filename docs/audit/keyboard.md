# Keyboard-only walkthrough (Task 19)

The first MANUAL audit. The linter checked our source, axe checked the
rendered DOM — but neither can answer the question this walkthrough
answers: **can a person who only uses the keyboard actually DO
everything, and does focus always land somewhere sensible?**

You will walk every journey using only Tab, Shift+Tab, Enter, Space,
Escape and the arrow keys — with NVDA running (you would anyway). NVDA
announces the focused element at every step, which is exactly how this
audit verifies where focus went.

**Time:** roughly 45 minutes. **You can split it across sittings** —
each Part is independent (Parts 2-6 do need the prep data from Part
"Setup").

**How to record results:** each step has a checkbox. Mark it done. If
a step does NOT behave as described, do not stop to fix anything —
write a one-line note in the **Findings** section at the bottom (which
part, which step, what happened instead). Those notes become M-entries
in `docs/findings-log.md` and are triaged and fixed in the tasks that
follow.

Phrasing note: expected announcements are written as "you should hear
something LIKE …" — NVDA's exact wording varies (verbosity settings,
punctuation level). Fail a step only when the MEANING is wrong: focus
went somewhere unexpected, something was unreachable, or nothing was
announced at all.

---

## Setup (once)

Use a THROWAWAY database so the walkthrough can create and delete
freely without touching your real data.

1. Stop any API instance that is running.
2. In the courses-api folder (the course-enrollment-api repo), start it with a fresh database file
   (PowerShell):

   ```powershell
   $env:DB_PATH = "$PWD\data\audit-keyboard.sqlite"; npm run dev
   ```

   (The folder `data` is created automatically if needed. If your API
   reads a differently named variable, use that one instead — the
   point is only: a fresh, empty database file.)
3. In the course-enrollment-frontend folder: `npm run dev`
   (http://localhost:5173).
4. Open http://localhost:5173 in the browser.

**Accounts used in this walkthrough:**

- **Admin (logged in):** admin@example.com / admin123456 — the API's
  documented dev admin.
- **Student (NOT logged in):** students never log in in this app —
  they create a student profile with just a name and email. Use the
  email `walkthrough@example.com`.

## NVDA quick reference (the keys this audit uses)

| Key | Does |
| --- | --- |
| Tab / Shift+Tab | Next / previous focusable element |
| Enter | Activate the focused link or button |
| Space | Toggle a checkbox; press a focused button |
| Escape | Close dialog / inline confirmation |
| NVDA+F7 | Elements list: pick "Headings", "Links", "Buttons", or "Landmarks" to survey the whole page |
| H / Shift+H | Jump between headings (also 1-6 for specific levels) |
| K / B / F | Next link / button / form field |
| T | Next table; Ctrl+Alt+Arrow keys move cell by cell inside one |
| NVDA+Up arrow | Read the current line again (say current line) |
| Insert+F1 | Report focus location details (role, states, landmarks) |

---

## Part 1 — Global checks (do on the catalog first)

1.1 - [x] Press **Tab** from the address bar into the page. The FIRST
stop should be the skip link — you should hear something like
"Skip to main content, link".

1.2 - [x] Press **Enter** on it. Focus must jump into the page content
(you should hear a heading or the page content, NOT the menu links).

1.3 - [x] Press **NVDA+F7**, choose **Landmarks**. Expect: banner
(header), navigation "Primary", main, contentinfo (footer) — plus a
second navigation named "Catalog pages" once the catalog has content.

1.4 - [x] Press **NVDA+F7**, choose **Headings**. Expect one "Courses"
(heading level 1) and, once courses exist, one heading level 2 per
course card.

1.5 - [x] Press **Shift+Tab** repeatedly until you reach the header,
then keep going. Does focus wrap sensibly (browser address bar at the
very beginning)? Note anything surprising.

1.6 - [ ] **Visual check (skip if you have no sighted helper):** the
focused element shows a clearly visible outline. This is WCAG 2.4.7 —
it is marked visual because it cannot be verified by ear; Task 21's
automated tools and a sighted helper cover it.

---

## Part 2 — Catalog (guest)

2.1 - [x] You are on http://localhost:5173 (redirects to /courses).
Tab into the course list: each card's TITLE should be a link inside a
level-2 heading — "Introduction to SQL, heading level 2, link".

2.2 - [x] Press **K** several times: every link you pass should make
sense OUT OF CONTEXT (hear the announcement and ask: would I know
where this goes?). The card titles contain the course name, so yes —
but verify.

2.3 - [x] Open a course: **Enter** on a course title link. The course
detail page opens; focus handling on navigation is checked in Part 7
(the known deferred issue is listed there).

**Only if you created at least 10 published courses (see Part 5 prep
note):**

2.4 - [x] Navigate to the pagination at the bottom: a navigation
named "Catalog pages" with numbered page links, Previous/Next.
The CURRENT page must NOT be a link at all — you should hear it as
plain text with "current page" semantics only if aria-current is set
(NVDA announces links as links; the current page should NOT appear in
the K-link walk).

2.5 - [x] **Enter** on "2". The catalog reloads page 2; the current-page
indicator moves; "Previous" is now a link, "1" is not.

---

## Part 3 — Student journey (never logging in)

### 3a. Hit the wall, cross the bridge

3.1 - [x] Open a published course from the catalog (Enter on its
title). Read the page with the arrow keys: title (heading level 1),
"Open for enrollment", description, seat count like "0 of 30 seats
taken".

3.2 - [x] Tab to the enrollment area. As a fresh student you should
hear: "One quick step before you can enroll: create your student
profile, link" — the app explains the User/Student bridge instead of
dead-ending.

3.3 - [x] **Enter** on "create your student profile". The Profile page
opens. Tab through the form: Name and Email fields — Email should
already contain `walkthrough@example.com`? No — you are not logged in,
so the fields start EMPTY. Type a name and the walkthrough email.

3.4 - [x] **Enter** on "Create profile". You should hear something
like "Profile created for <name>. You can now enroll in any published
course." — and **focus should land ON that message** (the form
pattern: focus moves to the outcome). Verify with **Insert+F1** or by
pressing **NVDA+Up arrow** (read current line).

### 3b. Enroll

3.5 - [x] Navigate back to the course (NVDA+F7 → Links → "Back to the
catalog" or the course title — any way you like), then Tab to the
button. You should hear "Enroll, button". Press **Space**.

3.6 - [x] You should hear "You are now enrolled in <course title>."
AND the button should now read "Cancel enrollment". The seat count
line should have gone up by one.

### 3c. Cancel — inline confirmation, Escape discipline

3.7 - [x] Go to **My enrollments** (header link). The table appears.
Press **T** then **Ctrl+Alt+Arrow** to move cell by cell: your row
should read course title (row header), "Active", the date, and a
"Cancel enrollment" button.

3.8 - [x] Tab to **Cancel enrollment** and press **Space**. The button
is replaced by an inline question — "Cancel your enrollment in <course
title>?" — with "Yes, cancel it" and "Keep it" buttons. **Focus should
be on "Yes, cancel it"** (you just expressed intent; hearing it
confirms the swap happened).

3.9 - [x] Press **Escape** (focus is on a button — Escape works from
there). The question disappears and **focus must return to the
"Cancel enrollment" button**.

3.10 - [x] Press **Space** to open the confirm again, then **Tab**
once or twice: exactly two buttons to Tab through, nothing else.
Then **Enter** on **"Yes, cancel it"**.

3.11 - [x] You should hear "Your enrollment in <course title> has been
cancelled." The row should now read "Cancelled on <date>", and the
cancel button should be gone.

---

## Part 4 — Login journey (admin)

### 4a. The guard bounces you — and remembers

4.1 - [x] Type the address http://localhost:5173/admin/courses
directly (as a guest — you are not logged in). You should land on the
login page, NOT the admin page.

4.2 - [x] Press **Enter** on "Log in" with BOTH fields empty. The
error summary appears: "There is a problem" — **and focus should move
TO the summary**.

4.3 - [x] In the summary, **Enter** on the "Enter your email address."
link. Focus must jump to the email field.

4.4 - [x] Type `admin@example.com` and a WRONG password, then **Enter**
on "Log in". You should hear the API's message — "Unknown email or
wrong password. Please try again." — **and focus should be ON that
message**.

4.5 - [ ] Now type the correct password `admin123456` and **Enter** on
"Log in". Because the guard sent you here from /admin/courses, a
successful login must return you TO the admin page (the manage-courses
page), not the catalog.

### 4b. The logged-in header

4.6 - [ ] Tab into the header: you should hear "Signed in as
admin@example.com (admin)" and a "Log out" button.

---

## Part 5 — Admin journey (keyboard-only CRUD)

**Prep note:** while you are here, this is the moment to create 10
courses (title + capacity 5 each, then Publish) if you want Part 2's
pagination checks. Repetition is fine — it is also keyboard practice.
Otherwise skip Part 2.4-2.5.

### 5a. Create

5.1 - [ ] Tab to the "Create a course" form. Fill Title
(`Keyboard audit course`) and Capacity (`30`), press **Enter** on
"Create course".

5.2 - [ ] Expect: "Course "Keyboard audit course" created as a draft.
Publish it from the table when it is ready." — announced politely
WITHOUT focus moving (this is the live-region pattern: you stay on the
form).

5.3 - [ ] Verify the form reset: Tab back into the Title field — it
should be EMPTY. And the new row exists in the table (NVDA+F7 → search
the table, or arrow to it).

### 5b. Publish

5.4 - [ ] Find the row's "Publish Keyboard audit course" button (the
row buttons announce WITH the course title — confirm that: Tab into
the table row and listen). Press **Space**. Expect: ""Keyboard audit
course" is now published." and the button becomes "Unpublish …".

### 5c. Edit — rule 7 refusal

5.5 - [ ] **Enter** on "Edit Keyboard audit course". **Focus should be
on the edit heading** ("Edit course: Keyboard audit course") — you
hear WHICH course you are editing before you touch any field.

5.6 - [ ] Clear the Capacity field (select all, type `1`), press
**Enter** on "Save changes". The API refuses (rule 7: capacity below
active enrollments — there are 0 active, so capacity 1 is actually
allowed… if it succeeds, raise the refusal test: set capacity to 1
AND enroll a student first, or just confirm the SUCCESS message here
and save the refusal test for a course that has an enrollment).

   NOTE: rule 7 needs at least one active enrollment to trigger. If
   you want to see the refusal: enroll your walkthrough student in
   this course first (Part 3b), then edit capacity to 1. Otherwise
   accept the success message here.

5.7 - [ ] Either way, verify: the outcome message announces, and after
a REFUSAL the form still contains what you typed (nothing lost).

### 5d. Delete — the dialog (the deep check is Part 6)

5.8 - [ ] Pick a course WITHOUT enrollments (the keyboard audit course
if no one enrolled). **Enter** on its "Delete …" button.

5.9 - [ ] **Focus must land on "Keep it"** — the safe button. An
accidental Enter must never delete anything.

5.10 - [ ] Press **Escape**. The dialog closes and **focus must return
to the same Delete button**.

5.11 - [ ] Reopen the dialog and press **Enter** on **"Yes, delete
it"**. Expect "Course "<title>" deleted." — and **focus must land on
the "All courses" heading** (F-4's fix — the fresh heading after the
refresh, NOT <body>).

5.12 - [ ] Refusal check (needs a course WITH an active enrollment —
use the course your walkthrough student enrolled in): **Enter** on its
"Delete …" button, then "Yes, delete it". Expect the API's rule-6
message ("course has 1 active enrollment(s) and cannot be deleted"),
the row still present, and **focus back on the Delete button** (F-3's
fix).

---

## Part 6 — Dialog deep-check (any delete dialog)

6.1 - [ ] Open a delete dialog. Press **Tab** repeatedly (10+ times):
focus may only ever cycle between "Yes, delete it" and "Keep it" —
NEVER escape into the page behind.

6.2 - [ ] Press **Shift+Tab** the same way: same confinement,
wrapping between the two buttons.

6.3 - [ ] With NVDA in browse mode (arrow keys), try to arrow INTO the
page behind the dialog. The background should be inert — browse mode
confined to the dialog (native <dialog>, Task 16).

6.4 - [ ] Press **Escape**: dialog closes, focus returns to the Delete
button.

6.5 - [ ] **Visual check (needs a sighted helper):** the dimmed
backdrop covers the whole page; the dialog box is centered; the page
behind is visibly dimmed and NOT scrollable-reactive.

---

## Part 7 — SPA navigation focus (the "after" measurement)

This used to be the known deferred issue (Task 8): in a single-page
app, following an in-app link swaps the content without a real page
load, and focus used to stay behind on the old page — screen readers
might not announce the new page at all.

It was FIXED in Task 22 (finding M-1): every pathname change now
moves focus into `<main>`, so keyboard and screen-reader users land
inside the new page. Use these steps as the "after" measurement.

7.1 - [ ] Follow an in-app link (e.g. **Enter** on a course title
from the catalog). The next **Tab** should start from the top of
the NEW page's content, and arrowing should read the new page.
Note what NVDA announces about the main region — this is the
"after" measurement for the findings log.

7.2 - [ ] Deliberate exception to confirm: pagination. From the
catalog, **Enter** on page "2". Focus should STAY on the pagination
(query-string changes intentionally do not move focus — you are
mid-task on the pagination itself).

7.3 - [ ] Deliberate exception to confirm: first load. Go to
http://localhost:5173/ (or reload any page) and press **Tab** once:
the FIRST stop must still be the skip link (initial load never
moves focus).

---

## Findings (write one line per surprise)

Use this table — copy it and fill it in. Keep the API's exact messages
where relevant; they matter for triage.

| # | Part.step | What you pressed | Expected | What actually happened |
| --- | --- | --- | --- | --- |
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |

Also note anything that WORKED but felt awkward (long tab paths,
confusing announcements) — those become improvement candidates, not
bugs.

## What happens next

Send me the filled findings table (or just tell me the surprises in
chat). Every real problem gets an M- entry in `docs/findings-log.md`
(found → triaged → fixed → verified) and is fixed in the follow-up
tasks. Steps marked "visual" go to Task 21 (Lighthouse + axe DevTools)
or a sighted helper.
