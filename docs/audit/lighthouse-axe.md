# Automated browser audit — axe DevTools + Lighthouse (Task 21)

This is the machine's turn. The keyboard walkthrough asked: *can a
person reach and use everything?* This audit asks a different
question: *what do industry-standard automated tools find wrong with
the rendered pages?* Two tools, both run in the real browser:

- **axe DevTools** — a browser extension by Deque Systems. It scans
  the page exactly as it currently stands and lists concrete rule
  violations ("this button has no accessible name", "this text fails
  contrast"), each with an impact rating.
- **Lighthouse** — built into Chrome and Edge. It reloads the page,
  runs its own accessibility audit list, and ends with an overall
  score out of 100. The score makes a nice portfolio artifact.

Why bother, when the vitest tests already run axe? Those tests run
axe against a *simulated* DOM (jsdom). These tools run the same kind
of checks against the **real browser** — real CSS computing, real
contrast math, real rendering. Agreement between the two is evidence;
a disagreement is a finding.

And this audit fits how YOU work: both tools report in plain text
inside panels you can read with NVDA. The machine does the looking —
you do the reading.

What these tools still cannot catch: interaction behavior — focus
choreography, Escape discipline, live-region announcements. That is
exactly what the keyboard and NVDA walkthroughs are for. The layers
fit together like this:

| Layer | What it catches | How it runs |
|---|---|---|
| oxlint jsx-a11y | mistakes in the source code | automated, every lint run |
| axe in vitest | violations in the rendered DOM (simulated) | automated, every test run |
| **axe DevTools + Lighthouse** | violations in the REAL browser | **this audit** |
| keyboard + NVDA walkthroughs | the lived experience | manual, by you |

**Time:** about 30–45 minutes. You can split it across sittings —
the table at the bottom records partial progress fine (that is how
the keyboard checklist was used).

---

## Setup

### One-time: the axe DevTools extension (~5 min)

1. Open Chrome or Edge (Lighthouse is built into both, and NVDA works
   with both).
2. Open the browser's extension store (Chrome Web Store or Edge
   Add-ons) and search for **axe DevTools** — the publisher is
   **Deque Systems**.
3. Choose **Add** / **Get**. The extension may show an onboarding or
   welcome screen afterwards — you can close it; scanning works
   without an account.

### Every session: the app

Same pattern as the other audits — a throwaway database, two
terminals:

1. Terminal 1, inside the **courses-api** folder (the
   course-enrollment-api repo): `npm run dev`
2. Terminal 2, inside **course-enrollment-frontend**:

   ```powershell
   $env:DB_PATH = "$PWD\data\audit-automated.sqlite"; npm run dev
   ```

   (Reuse `audit-keyboard.sqlite` instead if it still has your data —
   any database with a few courses works.)

### Data you need

- **2–3 published courses** and ideally **1 draft** (create them as
  admin: `admin@example.com` / `admin123456`).
- **One enrollment** for a student (create a profile on any course
  page, then enroll).
- For the logged-in student pages you have two ways to become the
  student: log in through the login form if you created a student
  password, or use the **DevAuthPanel** (the dev-only helper above
  the header): type the student's email in its email field and press
  **Set**.

---

## Part 1 — axe DevTools scans (the primary tool)

axe scans the page **as it is right now** — it never reloads or
navigates for you. So the order is always: *get the page into the
state you want first, then scan*.

### Learn the panel once (1.0)

- [ ] **1.0** — Press **F12** to open DevTools. Find the **axe
  DevTools** tab in the DevTools tab strip — if it is hidden, click
  the **»** overflow chevron at the right end of the strip. Inside
  the panel, find the scan button (it is called **Scan page** or
  similar) and press it. The result appears as either "0 issues" or
  a list grouped by **impact**: critical, serious, moderate, minor.
  Navigate the results with **H** (headings) and the arrow keys.
  Each violation shows a rule name, the affected element, and links
  that explain the rule and how to fix it.

### The required scans (one per page)

- [ ] **1.1** — `http://localhost:5173/courses` — guest, course cards
  visible.
- [ ] **1.2** — any course detail page (open one from the catalog) —
  guest.
- [ ] **1.3** — `/login` — guest, empty form.
- [ ] **1.4** — `/profile` — logged in as a student WITHOUT a
  profile (the form state).
- [ ] **1.5** — `/my-enrollments` — student with at least one
  enrollment.
- [ ] **1.6** — `/admin/courses` — admin, table showing at least one
  course.
- [ ] **1.7** — a 404 page: type an address that does not exist,
  e.g. `http://localhost:5173/zzz`.

### Bonus scans (high-value states, ~5 minutes)

- [ ] **1.8** — the delete dialog OPEN: on `/admin/courses`, Tab to a
  Delete button, press it so the confirmation dialog is open, then
  scan. This tests the modal state itself — including that the
  background is properly hidden from the accessibility tree. Close
  with **Escape** afterwards.
- [ ] **1.9** — `/login` with the error summary VISIBLE: press Enter
  on "Log in" with both fields empty, then scan.

### Reading the results

- **"0 issues" (or similar)** = pass. Record it.
- **Violations**: record the rule name, the element, and the impact
  rating. Do not judge whether it is "real" — record it; I triage
  every entry in the findings log.
- If violations appear **inside the DevAuthPanel** (the dev-only
  helper), record them but mark them **dev tool (O-4)** — its
  keep-or-remove decision is tracked as open item O-4 and is
  scheduled for a later task.
- If the same rule fires on several pages, record it on every page —
  we want the full matrix.

---

## Part 2 — Lighthouse, Accessibility category

### Learn the tab once (2.0)

- [ ] **2.0** — Press **F12** and open the **Lighthouse** tab. Set:
  - **Device:** Desktop
  - **Categories:** tick **Accessibility** only (untick Performance,
    Best Practices, SEO — they are not this project's scope; see the
    note below if you want to peek at Best Practices once).
  - **Clear storage: UNtick it.** This is important — if it is
    ticked, Lighthouse wipes localStorage before running, which logs
    you out and gives misleading results.

  Then press **Analyze page load** and wait ~15 seconds. The report
  opens in the panel: a score out of 100 first, then sections you
  can navigate by headings (**H**) — failed audits are listed
  before passed ones. Each failed audit names the offending
  elements.

### Two consequences of the way Lighthouse works

Lighthouse **reloads the page** when it starts. That means:

1. **Log in first**, then navigate to the page you want, wait until
   it shows content, and only then press Analyze. The session
   survives the reload (the token lives in localStorage — the very
   storage "Clear storage" would wipe).
2. If a report looks like it scored a half-loaded page (odd results
   like "buttons have no name" on a page that was actually fine),
   simply **re-run** — SPA data arrives just after the load event,
   and occasionally the audit catches that exact moment.

### The required runs

- [ ] **2.1** — `/courses` — guest, content visible.
- [ ] **2.2** — any course detail page — guest.
- [ ] **2.3** — `/login` — guest.
- [ ] **2.4** — `/profile` — student, form state.
- [ ] **2.5** — `/my-enrollments` — student.
- [ ] **2.6** — `/admin/courses` — admin.
- [ ] **2.7** — the 404 page (same trick as 1.7).

### Reading the results

- **Expected score: 100.** Our colors were pre-verified by
  `scripts/check-contrast.mjs` and every page passes axe in the
  vitest tests, so a clean sweep is the honest expectation.
- Anything below 100: record the **exact audit name** and the
  elements it lists. Do not argue with a flag — record it; some are
  false positives worth documenting, and each gets triaged in the
  findings log like any other finding.
- **Optional, once, on the catalog:** also tick Best Practices. It
  may flag "errors logged to console" — React prints dev-mode hints
  when running via `npm run dev`. That is development noise, not a
  defect: record-and-ignore if it appears.

---

## Part 3 — Closing the two "visual" checklist items

The keyboard checklist marked two steps as needing eyes that cannot
be verified by ear. Here is the honest disposition of each — record
these as done in the keyboard file's findings table if you like.

### 3.1 — The focus ring (keyboard step 1.6): verified in code

- [ ] **3.1** — Confirm the facts below in the repo (they are quoted
  from `src/styles/tokens.css` and are what a sighted reviewer would
  check):

  ```css
  :focus-visible {
    outline: 3px solid var(--color-focus);
    outline-offset: 2px;
  }
  ```

  - The ring is **3 px** with a **2 px gap** (offset) so it stays
    clearly visible against any surface.
  - `--color-focus` measures **6.75 : 1** against white — WCAG 1.4.11
    asks ≥ 3 : 1 for focus indicators, verified by
    `scripts/check-contrast.mjs`.
  - The single exception, `main:focus { outline: none }`, is
    documented in the CSS: it is the skip link's programmatic
    target, where a second ring would be noise.

  **Status: code-verified.** A purely cosmetic sighted double-check
  remains optional (sighted helper) — recorded here so it is not
  forgotten, but nothing in this audit can contradict it.

### 3.2 — The dialog backdrop dimming (keyboard step 6.5): cosmetic only

- [ ] **3.2** — No action. The dimming is decoration; everything it
  *signals* — "a modal is open and the background is inert" — is
  delivered non-visually by the native `<dialog>` element, and that
  was already verified by keyboard (Tab stays inside, Escape closes)
  and will be re-verified by ear in the NVDA walkthrough (its
  dialog part). Recorded for completeness.

---

## Part 4 — Record your results

Fill one row per scan/run. "Pass" = "0 issues" (axe) or "100"
(Lighthouse); anything else, put the rule/audit names in the last
column.

| Step | Page / state | Result | Rule or audit names, elements, notes |
|------|--------------|--------|--------------------------------------|
| 1.1  | Catalog, guest |        |                                      |
| 1.2  | Course detail, guest |  |                                      |
| 1.3  | Login, empty |          |                                      |
| 1.4  | Profile form, student | |                                      |
| 1.5  | My enrollments, student | |                                    |
| 1.6  | Admin courses, admin |  |                                      |
| 1.7  | 404 |                    |                                      |
| 1.8  | Delete dialog OPEN |    |                                      |
| 1.9  | Login, error summary |  |                                      |
| 2.1  | Catalog, guest |        |                                      |
| 2.2  | Course detail, guest |  |                                      |
| 2.3  | Login, guest |          |                                      |
| 2.4  | Profile form, student | |                                      |
| 2.5  | My enrollments, student | |                                    |
| 2.6  | Admin courses, admin |  |                                      |
| 2.7  | 404 |                    |                                      |
| 3.1  | Focus ring (code check) | confirmed |                       |
| 3.2  | Backdrop dimming | n/a — cosmetic |                          |

Copy this table into your reply (or just tell me the surprises) —
whichever is easier with your screen reader.

---

## What happens with findings

Every real problem this audit catches becomes an **A- entry** in
`docs/findings-log.md` — found by / triage / fix / verified, same
skeleton as everything else — and gets fixed in the task that
follows. The proof that a fix worked is **re-running the exact scan
that caught it** and watching the violation disappear.

## What a clean round looks like

- Every axe scan: **0 violations** (any DevAuthPanel findings marked
  "dev tool, O-4").
- Every Lighthouse run: **Accessibility 100/100**.
- Parts 3.1/3.2 recorded as dispositioned.

If you get that, the automated layers of the portfolio are complete:
linter, simulated-DOM axe, real-browser axe, Lighthouse, and two
manual walkthroughs — five independent layers, all clean or
documented.
