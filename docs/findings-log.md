# Findings log

This file is the project's memory of every problem our checks have
caught, what we decided to do about each one, and how we know the fix
worked.

Why keep it? This project is an accessibility portfolio. What makes it
valuable is not only the finished app — it is being able to SHOW the
process: **problem found → understood → fixed → proven fixed**. A fix
that lives only in a commit message or a code comment is easy to lose;
an entry in this log is part of the story, and this log keeps growing
as new checks (axe, journey tests, manual audits) come online in the
tasks ahead.

---

## The four words every entry uses

- **Found by** — which check caught it (a smoke test, the accessibility
  linter, a manual walkthrough…). This matters: the earlier in the
  process a check runs, the cheaper every fix is.
- **Triage** — the *decision* step. Is it really a problem? Whose fault
  is it (our code, the API, the browser)? How should it be fixed — or
  should it be fixed at all? "Triage" is just the word for making that
  decision deliberately instead of blindly patching.
- **Fix** — what was changed, and why that way instead of another way.
- **Verified** — the proof. A finding is only closed when *something*
  demonstrates the fix: a passing test, a clean lint run, a manual
  keyboard/screen-reader check.

## ID naming

- `F-` found by functional/API checks (the smoke test)
- `L-` found by the accessibility linter
- `A-` found by axe (automated engine — from Task 17 on)
- `M-` found by manual audits (from Task 19 on)
- `O-` open items — known and tracked, deliberately not yet acted on

---

## Summary

| ID | Found by | Problem in one line | Status |
|----|----------|---------------------|--------|
| F-1 | Smoke test (Task 7) | API crashed with a 500 when deleting a course that had only *cancelled* enrollments | FIXED (in course-enrollment-api) |
| F-2 | New test suite (Task 17) | Two files differing only in letter case — vitest loaded the wrong one on Windows | FIXED (file renamed) |
| F-3 | Journey test (Task 18) | After a refused delete, focus was aimed at a *disabled* button and lost | FIXED (deferred refocus) |
| F-4 | Journey test (Task 18) | After a successful delete, focus was aimed at a heading that unmounted during the loading window | FIXED (deferred refocus) |
| L-1 | a11y linter (Task 16) | Live region spelled as `role="status"` instead of the native `<output>` element (StatusMessage) | FIXED |
| L-2 | a11y linter (Task 16) | Same as L-1, in RequireAdmin | FIXED |
| L-3 | a11y linter (Task 16) | Hand-rolled modal instead of the native `<dialog>` element | FIXED (component rewritten) |
| L-4 | a11y linter (Task 16) | Click handler on a plain `<div>` (the dialog backdrop) | FIXED (div deleted) |
| L-5 | a11y linter (Task 16) | Keydown handler on a non-interactive `<div>` | FIXED (deleted; browser handles Escape) |
| L-6 | a11y linter (Task 16) | Keydown handler on a plain `<span>` wrapper (InlineConfirm) | FIXED (moved onto the buttons) |
| L-7 | a11y linter (Task 16) | Backdrop-click dismissal on the native dialog | KEPT — documented exception |
| M-1 | Manual exploration (Task 8; deliberately deferred) | SPA route changes left focus behind — screen readers never announced the new page | FIXED (Task 22) |

---

## F-1 — Deleting a course crashed the API with a raw 500

**Status:** FIXED, in the course-enrollment-api repo (2026-12-15). This was the
one authorized exception to the "frontend stays separate" rule — the
user explicitly asked for the fix.

**Found by:** `scripts/smoke-api.ts`, the automated smoke test, during
Task 7 — before a single page that could trigger it existed.

**The problem, in plain words:** The API has a sensible rule: a course
that still has **active** enrollments cannot be deleted. But enrollments
that were *cancelled* stay in the database forever as history — and each
of them still points at the course with a "foreign key" (a database
link). So: enroll → cancel → delete the course. The guard sees no
*active* enrollments and says "fine" — then the actual delete hits the
database, which refuses to remove a course that rows still point at.
The API answered with a raw **500 Internal Server Error** instead of a
helpful message. A real user would have seen an unexplained failure.

**Triage:** A genuine backend bug — no frontend change could fix it.
Two candidate fixes: (a) add `ON DELETE CASCADE` to the table so
enrollment rows vanish with their course — but SQLite only reads that
setting when a table is *created*, and existing databases never re-run
`CREATE TABLE IF NOT EXISTS`, so it would fix new databases and
silently not fix existing ones; (b) delete the history rows and the
course together inside a **transaction** — a group of database steps
that all succeed together or all get undone together. Chose (b): it
works on every database, and "history disappears with its course" is
the intended meaning anyway.

**Fix:** `deleteCourseById` in `src/data/store.ts` now wraps both
deletes in `BEGIN` / `COMMIT`, with `ROLLBACK` if anything fails.

**Verified:** A new **regression test** — a test written specifically
so this bug can never come back without the test suite failing — was
added to the API ("deletes a course with CANCELLED-only enrollment
history: 204"). The full API suite passed (145 tests), and the frontend
smoke test was re-run clean afterwards.

**More detail:** `docs/api-findings.md` (entry F-1).

---

## F-2 — Two files whose names differed only by letter case

**Status:** FIXED (2026-12-16, Task 17).

**Found by:** the brand-new Vitest page tests — all seven failed with
"Element type is invalid … got: undefined" before a single assertion
ran.

**The problem, in plain words:** The project had `AuthContext.tsx`
(the provider component) and `authContext.ts` (the raw context
object) — the SAME name, differing only in capitalization. Windows
filenames ignore capitalization, so both names "match" either file.
The browser build resolved the imports correctly, but vitest's
resolver picked the wrong file: every `import { AuthProvider } from
"../context/AuthContext"` came back `undefined`, because the raw
context file has no such export.

**Triage:** Not an app-logic bug — the app worked in the browser, and
still does. But it is a real trap: case-insensitive resolution exists
in more tools than vitest, and a contributor would hit it too. Fix
the names, not the tooling.

**Fix:** `AuthContext.tsx` renamed to `AuthProvider.tsx` with
`git mv` (history preserved) — the file now wears the name of what it
actually exports — and its two importers updated. Rule of thumb the
project now follows: no two file names may differ only by letter
case.

**Verified:** all 9 tests pass (2 component + 7 page/axe); build,
lint and contrast gates green.

---

## F-3 — Refused delete: focus was aimed at a disabled button

**Status:** FIXED (2026-12-16, Task 18).

**Found by:** the journey test "rule 6: deleting a course with active
enrollments is refused" — after the dialog closed, focus was on
`<body>`, not on the Delete button.

**The problem, in plain words:** When the delete was refused, the code
moved focus back to the row's Delete button *in the same tick* in which
the failure arrived. But that button was still disabled (`busy` was
true until the `finally` block ran), and browsers IGNORE focus() on a
disabled element. So the focus command silently did nothing, and focus
fell to `<body>` — a keyboard user would be dropped at the very start
of the page after every refusal (WCAG 2.4.3 focus-order failure). The
bug was invisible to mouse users and existed in the real browser too —
the Task 14 manual test happened to pass because clicking a button
leaves focus near it anyway.

**Triage:** Real bug. Fix the timing, not the test: focus must happen
after the commit that re-enables the button.

**Fix:** `closeDelete` now sets a **ref flag**; one shared effect in
`AdminCourses` fires when `busy`/`loading` have settled and aims focus
at whatever is THEN mounted and enabled. (A first attempt used state
flags, which oxlint's `set-state-in-effect` rule rightly rejected —
a focus command is not render state, so refs are the honest shape.)

**Verified:** the rule-6 journey test asserts the Delete button has
focus after the dialog closes; all 23 tests pass.

---

## F-4 — Successful delete: focus was aimed at a heading that was about to unmount

**Status:** FIXED (2026-12-16, Task 18).

**Found by:** the journey test "deleting an unenrolled course succeeds
and focus lands on the heading" — plus a DOM probe showing the captured
heading had `isConnected: false`, i.e. it had been DETACHED.

**The problem, in plain words:** A successful delete calls `refresh()`,
and `refresh()` flips the page into its loading branch — which renders
ONLY a "Loading courses…" message. That unmounts the entire table
section, including the "All courses" heading the code tried to focus.
The focus command aimed at a DOM node that was about to be detached;
when the fresh heading mounted a moment later, focus had already fallen
to `<body>`. Same real-browser failure mode as F-3: a keyboard user
finishing a delete was dropped to the top of the page.

**Triage:** Real bug, same family as F-3 but a different mechanism —
not "the target was disabled" but "the target stopped existing".

**Fix:** same deferred pattern: the success path sets a ref flag, and
the shared effect waits for `loading` to finish before focusing the
FRESH heading. The journey test now also waits for the empty state to
render before asserting focus, which orders the assertions after the
refresh settles.

**Verified:** the delete-success journey test asserts the (fresh) "All
courses" heading has focus; all 23 tests pass.

---

## L-1 + L-2 — Live regions spelled as an attribute instead of an element

**Status:** FIXED (2026-12-16, commit `a451fb0`).

**Found by:** the oxlint jsx-a11y plugin (`prefer-tag-over-role`),
turned on in Task 16.

**The problem, in plain words:** Our status messages were
`<p role="status">`. That works — but HTML has an element that *means*
exactly this: `<output>`. It carries the "status" role built in, the
same way a `<button>` is clickable without an attribute. The linter's
point: when HTML offers a native element for a job, prefer it — less
ARIA to get wrong, and the meaning is visible in the markup.

**Triage:** Valid. One caution worth writing down: the *implicit* role
on `<output>` must be confirmed to announce properly in NVDA — that
check is scheduled for the Task 20 screen-reader walkthrough, and the
fallback (`role="status"`) is documented in the component's comments.

**Fix:** `StatusMessage.tsx` and `RequireAdmin.tsx` now render
`<output>`. One CSS follow-up: `<output>` is inline by default (the
`<p>` it replaced was block), so `.status-message` sets
`display: block`.

**Verified:** `npm run lint` clean; the 2 vitest tests pass; the build
succeeds; NVDA announcement check scheduled for Task 20 (open item
O-1).

---

## L-3 — A hand-rolled modal where the browser offers one

**Status:** FIXED (2026-12-16, commit `a451fb0`) — the highest-value
finding of the lint pass.

**Found by:** the oxlint jsx-a11y plugin (`prefer-tag-over-role`).

**The problem, in plain words:** Task 14 built the delete-confirmation
modal by hand: a `<div>` with `role="dialog"`, a manually written Tab
focus trap, and a keydown listener for Escape. All of that *is* what a
browser does natively when you use the `<dialog>` element with
`showModal()`. The linter nudged us toward the native element.

**Triage:** Valid, and better than a like-for-like swap. The native
element does **more** than our code did:
- it renders in the browser's *top layer*, above everything;
- the page outside becomes **inert** — not clickable, not focusable,
  *and hidden from screen readers*. Our hand-rolled version only
  trapped Tab; a screen reader in browse mode could still wander the
  background. That gap was documented as a known simplification — the
  element closed it for free;
- Tab cycles inside the dialog by browser rule, so the manual trap was
  deleted;
- Escape arrives as a native `cancel` event, so the keydown listener
  was deleted too.

**Fix:** `ConfirmDialog.tsx` rewritten onto `<dialog>`. Still ours to
do deliberately: naming the dialog (`aria-labelledby` +
`aria-describedby`) and the safe-focus rule (focus lands on
"Keep it", never the delete button).

**Verified:** lint clean; tests pass; build clean (the bundle got
slightly *smaller* — deleted trap code); dialog re-tested by keyboard:
Tab confinement, Escape, safe focus, focus return all work (Task 16
report, Test 2).

---

## L-4 + L-5 — Handlers on elements that cannot receive them

**Status:** FIXED — both elements no longer exist (2026-12-16,
commit `a451fb0`).

**Found by:** `no-static-element-interactions` (the backdrop `<div>`
with a mouse handler) and `no-noninteractive-element-interactions`
(the dialog `<div>` with a keydown handler).

**The problem, in plain words:** Keyboard and screen-reader users can
only reach elements that can receive focus. A plain `<div>` is not
reachable, so putting event handlers on it creates behavior that some
users can never trigger — and can never dismiss. The two flagged
elements were the backdrop div and the dialog div; both were artifacts
of the hand-rolled modal.

**Triage:** Valid — and dissolved by the L-3 rewrite rather than
patched: the backdrop became the native `::backdrop` (styled purely
with CSS), and Escape became the native `cancel` event.

**Fix:** both elements and their handlers deleted with the rewrite.

**Verified:** lint clean; the keyboard re-test of the dialog (L-3
above) covers what both handlers used to do.

---

## L-6 — Escape handler on an unreachable wrapper

**Status:** FIXED (2026-12-16, commit `a451fb0`).

**Found by:** `no-static-element-interactions` on InlineConfirm's
`<span>`.

**The problem, in plain words:** Same disease as L-4/L-5, milder
case. The inline confirmation wrapper (`<span>`) carried the Escape
handler. It only "worked" because keyboard events bubble upward from
the focused button — the span itself can never be focused or pressed.

**Triage:** Valid. The honest fix is to put the handler where the
events actually originate.

**Fix:** the Escape handler now sits on **both** buttons of the inline
confirmation (the confirm button and "Keep it"). Same behavior, no
handler on an unreachable element.

**Verified:** lint clean; manual check — open an inline confirmation,
press Escape, focus returns to the trigger button.

---

## L-7 — Backdrop-click dismissal: the one documented exception

**Status:** KEPT, with a written justification (2026-12-16,
commit `a451fb0`).

**Found by:** `click-events-have-key-events` +
`no-noninteractive-element-interactions`, firing on the *rewritten*
native dialog's `onClick`.

**The problem, in plain words:** After the L-3 rewrite, the standard
"click the dimmed background to close" convenience still needed a
click handler on the `<dialog>` element — and the linter wants every
clickable non-interactive element to have a keyboard equivalent.

**Triage:** This one cannot be fixed honestly. The `::backdrop` is a
pseudo-element — not a real node — so there is no interactive element
anywhere for the click to live on. Adding a fake keydown listener
would silence the rule without helping a single user. Meanwhile,
keyboard and screen-reader users already have two always-reachable
ways to dismiss: **Escape** and the **"Keep it" button**. The backdrop
click is a mouse-only extra.

**Fix:** none — the handler stays, with
`// oxlint-disable-next-line jsx-a11y/click-events-have-key-events,
jsx-a11y/no-noninteractive-element-interactions` and a justification
comment. It is the **only** suppression in the codebase, and it sits
above the `<dialog>` opening line because that is where the two rules
anchor their diagnostics (discovered by probing: a directive above the
attribute line does nothing).

**Verified:** lint runs clean with exactly one suppression, whose
comment explains the reasoning; Escape and "Keep it" dismissal
manually confirmed.

---

## Manual audits — round 1 (keyboard walkthrough, Parts 1–4a)

**Status:** PASSED, no findings (2026-12-17). The tester's
checked-off copy of the checklist is committed — the ticks ARE the
audit record.

**Found by:** the keyboard-only walkthrough (`docs/audit/keyboard.md`),
performed by the tester, who uses NVDA daily — the most authentic
check this project has.

**What was covered:** Part 1 global checks (skip link first, Enter
jumps into content, landmarks and headings sensible, Shift+Tab
wraps), Part 2 the guest catalog and pagination (current page not a
link, links meaningful out of context), Part 3 the full student
journey (profile bridge, enroll, cancel with the inline-confirm
Escape discipline — focus returned to the trigger every time), and
Part 4a the login guard bounce + error summary (empty-submit summary
focused, summary links jump to fields, API error message focused).

**Findings:** none — no M- entries for this round. Every expectation
in steps 1.1–4.4 was met on the first pass.

**Still open from the checklists:** keyboard.md Parts 4b–7
(logged-in bounce-back, admin CRUD incl. re-verifying the F-3/F-4
fixes by hand, dialog deep-check, the known SPA-navigation focus
issue) and the entire NVDA walkthrough (`docs/audit/screen-reader.md`),
which carries the O-1 verdict. They can be finished in any later
sitting — nothing found so far blocks the remaining tasks. One
pleasant early signal: the tester heard every success/error message
in Part 3 as designed, which is consistent with the live regions
announcing — the formal O-1 verdict still waits for the
screen-reader checklist's step 4.7.

---

## M-1 — SPA route changes left focus behind

**Status:** FIXED (2026-12-17, Task 22).

**Found by:** manual exploration when the app skeleton was built
(Task 8), where it was recognized as the standard single-page-app
gap and DELIBERATELY deferred — keyboard.md Part 7 documented it as
"do not fail the audit for this", to be fixed in a follow-up task.
Task 22 is that task.

**The problem, in plain words:** In a traditional website, following
a link loads a NEW page, and the browser does its usual new-page
work: focus starts at the top, and the screen reader announces the
page. A single-page app never loads a new page — React Router just
swaps the content inside the same document. The browser did nothing
"new-page-like", so focus stayed wherever it was: on the link just
pressed, which then unmounted — effectively dropping focus at the
very start of the page. Nothing announced that the page had changed.
The Task 14 manual tests happened to pass because clicking a link
leaves focus NEAR it and the new content starts near the top.

**Triage:** Real gap (the focus-order spirit of WCAG 2.4.3: after an
action, focus must land somewhere sensible). The standard fix is to
move focus into the new page after every in-app navigation. Three
design decisions:

1. **Focus the stable `<main>`, not the page's heading.** The
   heading belongs to the page component, which unmounts during its
   own loading branch — aiming at it would recreate exactly the
   F-4 failure mode (focus aimed at a node that stops existing).
   `<main>` lives in Layout, mounts once, never unmounts.
2. **Pathname changes only.** Query-string changes (catalog
   pagination, /courses?page=2) deliberately do NOT move focus — a
   keyboard user stepping through page 2, 3, 4 should stay on the
   pagination they are working, not be teleported to the top of the
   page after every click.
3. **The first render is skipped.** On initial load the browser owns
   focus, and "first Tab press = skip link" (keyboard.md 1.1) must
   keep working. Only real route CHANGES move focus.

**Fix:** `Layout` records the previous pathname in a ref; an effect
on `location.pathname` calls `main.focus()` when the path actually
changed (and never on the first run). `<main>` already carried
`tabIndex={-1}` — the skip link needed it. One knock-on fix: the
index route used to REDIRECT "/" to "/courses" — a pathname change
fired right after first render, which the new rule would have
misread as a navigation and moved focus on a fresh visit to "/".
The catalog now simply renders AT "/" — no redirect, no focus move.

**Verified:** three new journey tests: (1) initial load leaves
focus on `<body>`; (2) "/" serves the catalog with no focus move;
(3) following a course link lands focus on `<main>`. The
lived-experience check — what NVDA actually announces after
following a link — is keyboard.md Part 7, which now doubles as the
"after" measurement for the end-of-project audit round.

---

## Task 24 — production build check (2026-12-17)

Not a bug entry — the record of the check proving the app works as
a REAL built bundle, plus the resolution of open item O-4.

**What was checked, and what passed:**

- `npm run build` produces dist/ — strict TypeScript plus the Vite
  bundle (290 KB JS, 90 KB gzipped).
- **DevAuthPanel is truly gone from production:** the string "Dev
  auth probe" appears 0 times in dist/assets/*.js (positive
  control: the skip link's text appears exactly once). The
  `import.meta.env.DEV` guard really does tree-shake it.
- `vite preview` serves the bundle at http://localhost:4173 — AND
  the dev-server proxy carries over (the config comment claimed it
  was dev-only; that claim was wrong and is now fixed):
  /api/courses answered real JSON through the preview server.
- **SPA fallback:** deep links (/courses, /admin/courses) return
  the app (HTTP 200), not 404 — refreshing on any route works.
- **Real-browser check** (headless Chromium against the preview
  server): the production bundle mounts, the catalog renders,
  zero console errors, zero failed requests — and the M-1 focus
  fix was confirmed LIVE: focus on `<body>` at initial load, on
  `<main>` after following a course link.
- Gates re-run on the final tree: lint clean, 26 tests pass, all
  12 contrast pairs pass.

**An ops gotcha the check surfaced (not an app bug):** an API
instance from the earlier manual-testing session was STILL RUNNING
on port 3000 (its default database). This check also started a
second API with a fresh throwaway database — and on Windows, BOTH
can bind the same port successfully (libuv sets SO_REUSEADDR), so
the older instance kept receiving the traffic. Every check above
is independent of which database answers, so they all stand.
Lesson recorded: when a server "is running but shows different
data than expected", check for a leftover process before
debugging the code.

**O-4 — DevAuthPanel: KEEP (resolved).** It costs nothing in
production (proven above), it is genuinely useful while
developing (seeding a student session in one keystroke), and it
labels itself "dev-only" right in its own summary text. The
decision and its proof live in this entry and the component's
header comment.

---

## Open items (tracked, not forgotten)

| ID | What | When it gets resolved |
|----|------|----------------------|
| O-1 | Confirm `<output>`'s implicit status role announces in NVDA (fallback `role="status"` documented) | Task 20 — NVDA walkthrough (keyboard round 1 done; NVDA round still to do) |
| O-2 | L-7's backdrop exception is permanent; re-check if oxlint ever special-cases native dialogs | Each future lint upgrade |
| O-3 | 100-row caps in roster/my-enrollments/admin hooks (API pagination limits) — documented in code, honest limits | Documented; no action planned |
| O-4 | DevAuthPanel (dev-only login probe) — remove or keep before shipping | RESOLVED (Task 24): keep — verified absent from production bundles |

---

## How new findings get added

From Task 17 on, every check that finds something appends entries here
in the same skeleton — Found by / Triage / Fix / Verified — continuing
the ID sequence (`A-` for axe, `M-` for manual audits). A finding is
"closed" only when its **Verified** section points at something that
runs: a test, a lint pass, a documented manual check. The summary
table at the top stays in sync, so a reviewer can see the whole
found → triaged → fixed → verified trail at a glance.
