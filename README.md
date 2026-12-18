# Course Enrollment — Frontend

[![CI](https://github.com/putrirokh/course-enrollment-frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/putrirokh/course-enrollment-frontend/actions/workflows/ci.yml)

A React + TypeScript frontend for the Course Enrollment API, built
as an **accessible-first product** — accessibility was the spec, not
a final check. What this repository can SHOW is the whole loop:

> decide first (native HTML, pre-verified colors, proven patterns) →
> build features on top → verify from five independent directions →
> catch and fix what design cannot prevent → prove every fix.

Everything the checks caught is written down in
[docs/findings-log.md](docs/findings-log.md): what found it, how it
was triaged, what the fix was, and the proof that it worked.

## Design decisions made first

Accessibility is not a layer of fixes bolted on at the end here —
it is a set of decisions made before the first feature existed:

- **Design tokens with pre-verified contrast.** Every color is
  defined once in `src/styles/tokens.css`, and all 12
  text/background pairs were measured against WCAG minimums by
  `scripts/check-contrast.mjs` before any page used them. No page
  can introduce an unchecked shade — a contrast bug is close to
  impossible to create.
- **Native HTML before ARIA.** `<main>`, `<nav>`, `<dialog>` and
  `<output>` do jobs the browser already knows: the native dialog
  locks the background away (mouse, keyboard AND screen reader)
  automatically; `<output>` is a live region without extra roles.
  Less ARIA means less to get wrong.
- **A focus model.** One consistent answer to "where does the
  user's attention go after every action?": to the outcome (a
  form's success message), back to the trigger (a dismissed
  confirmation), into the new page (every single-page-app
  navigation). In a destructive dialog, the safe button gets focus
  — never the dangerous one.
- **Proven patterns over invention.** Forms follow the GOV.UK
  error-summary pattern ("There is a problem" → each problem is a
  link that jumps to its field). When a user hits a wall — no
  student profile yet — the app builds the bridge instead of
  dead-ending.
- **Insurance before it's needed.** A global reduced-motion guard
  and a 6.75:1 keyboard focus ring existed before any animation or
  page could have required them.

Design prevents what it can; the layers below catch what it can't —
and both halves are deliberate.

## Who this works for

- **Keyboard-only users** can complete every task and always know
  where their attention is — the focus model is verified by tests.
- **Screen-reader users** hear the result of every action without
  hunting for it, and can navigate by landmarks, headings and
  well-named links.
- **Low-vision users** get 4.5:1+ contrast everywhere by
  construction, and a 3 px focus ring measuring 6.75:1.
- **Motion-sensitive users** are covered by the reduced-motion
  guard.
- **Everyone** gets plain-language buttons, clear headings, error
  summaries that point at the fix — and no dead ends.

## The five verification layers

Design prevents what it can; verification catches what it can't.
No single check catches everything — each layer covers a different
kind of mistake:

| # | Layer | What it catches | How it runs |
|---|-------|-----------------|-------------|
| 1 | oxlint + jsx-a11y plugin | accessibility mistakes in the SOURCE code | every lint run |
| 2 | axe in vitest (jsdom) | rule violations in the rendered DOM (simulated browser) | every test run — all 7 pages |
| 3 | journey tests (Testing Library + user-event) | real user stories: focus choreography, error handling, live announcements | every test run — 26 tests |
| 4 | axe DevTools + Lighthouse | the same checks against the REAL browser (real CSS, real contrast math) | manual, checklist in `docs/audit/` |
| 5 | manual walkthroughs | the lived experience: keyboard-only and NVDA screen-reader use | manual, by the project's author |

Layers 1–3 run automatically on every push
([GitHub Actions](.github/workflows/ci.yml)) together with the
contrast gate and the production build.

## The bugs design could not prevent — and the tests caught

These lived in the coordination BETWEEN pieces — exactly where
prevention cannot reach. They were invisible to casual clicking;
the journey tests found them, and every fix is proven by a test
that now fails if the bug ever returns:

- **F-3** — after a REFUSED delete, focus was aimed at a *disabled*
  button; browsers silently ignore that, so keyboard users were
  dropped at the top of the page.
- **F-4** — after a SUCCESSFUL delete, focus was aimed at a heading
  that unmounts during the loading window — aim at a node that no
  longer exists.
- **M-1** — SPA route changes never moved focus: following an in-app
  link left the new page unannounced for screen readers. Now every
  navigation lands focus on `<main>`.

Each fix left a rule behind: after F-4, "never aim focus at
anything that can unmount mid-action" — and the M-1 fix cites and
applies that rule. Decisions compounding into rules is what the
findings log is for.

See [docs/findings-log.md](docs/findings-log.md) for these and the
lint-driven rewrites (a hand-rolled modal became the native
`<dialog>`, `role="status"` paragraphs became `<output>` elements),
plus every open item and its status.

## How to run it

You need the API running first — it lives in its own repository
(`course-enrollment-api`).

1. **API** (terminal 1, inside the API repo):
   ```powershell
   npm run dev
   ```
   It listens on http://localhost:3000 and seeds a dev admin on first
   start: **admin@example.com / admin123456** (plus 2 demo courses).
   Use a throwaway database with
   `$env:DB_PATH = "$PWD\data\try.sqlite"` if you want your own data
   isolated. Note: on Windows, if a previous API instance is still
   running, BOTH can bind port 3000 — close old terminals first.
2. **Frontend** (terminal 2, inside this repo):
   ```powershell
   npm run dev
   ```
   Then open http://localhost:5173. The dev server proxies `/api` to
   the API, so there is no CORS anywhere.

A dev-only **Dev auth probe** panel appears above the header in
development (`import.meta.env.DEV`); it is verified to be completely
tree-shaken out of production builds (see Task 24 in the findings
log).

## Scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` | dev server with the API proxy, on :5173 |
| `npm run build` | strict TypeScript + production bundle into dist/ |
| `npm run preview` | serve the PRODUCTION bundle on :4173 (proxy included) |
| `npm run lint` | oxlint with the jsx-a11y plugin |
| `npm test` | the full vitest suite (unit + page axe + journeys) |
| `node scripts/check-contrast.mjs` | re-measures every color pair against WCAG minimums |
| `node scripts/smoke-api.ts` | end-to-end smoke check against the running API |

## Documentation

- **[docs/findings-log.md](docs/findings-log.md)** — every problem
  found by every check, its triage decision, fix, and proof. The
  heart of the portfolio.
- **[docs/audit-summary.md](docs/audit-summary.md)** — one page tying
  the five layers, the audit results, and the open items together.
- **[docs/audit/keyboard.md](docs/audit/keyboard.md)** — the
  keyboard-only walkthrough checklist.
- **[docs/audit/screen-reader.md](docs/audit/screen-reader.md)** —
  the NVDA screen-reader walkthrough checklist.
- **[docs/audit/lighthouse-axe.md](docs/audit/lighthouse-axe.md)** —
  the automated browser audit checklist (axe DevTools + Lighthouse).
- **[docs/api-findings.md](docs/api-findings.md)** — details of the
  API inspection and the one authorized API fix (F-1).

## Honest known limitations

- The delete dialog's backdrop-click dismissal is the codebase's
  ONLY lint suppression, with a written justification (L-7): the
  backdrop is a pseudo-element, and keyboard/screen-reader users
  already have Escape and "Keep it".
- List endpoints cap at 100 rows (API pagination limits) —
  documented in code as O-3, honest for a portfolio's scale.
- The login form's error summary and focus choreography follow the
  GOV.UK pattern; they are tested, not assumed.

## Tech stack

React 19 · TypeScript 7 (strict) · Vite 8 · react-router-dom 7 ·
oxlint (with jsx-a11y) · Vitest 5 + Testing Library + vitest-axe ·
GitHub Actions CI · Node 24 in CI / 25 locally
