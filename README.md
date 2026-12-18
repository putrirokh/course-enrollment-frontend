# Course Enrollment — Frontend

[![CI](https://github.com/putrirokh/course-enrollment-frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/putrirokh/course-enrollment-frontend/actions/workflows/ci.yml)

An accessible React + TypeScript frontend for the Course Enrollment
API, built as an **accessibility-testing portfolio project**. The
point of this repository is not only a working app — it is being
able to SHOW the whole loop:

> build accessibility in → test it from several independent
> directions → catch real bugs → fix them → prove every fix.

Everything the checks caught is written down in
[docs/findings-log.md](docs/findings-log.md): what found it, how it
was triaged, what the fix was, and the proof that it worked.

## The five testing layers

No single check catches everything. Each layer covers a different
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

## Real bugs the tests caught (the best part)

These were invisible to casual clicking — the test layer found them,
the fixes are proven by tests that now fail if they regress:

- **F-3** — after a REFUSED delete, focus was aimed at a *disabled*
  button; browsers silently ignore that, so keyboard users were
  dropped at the top of the page.
- **F-4** — after a SUCCESSFUL delete, focus was aimed at a heading
  that unmounts during the loading window — aim at a node that no
  longer exists.
- **M-1** — SPA route changes never moved focus: following an in-app
  link left the new page unannounced for screen readers. Now every
  navigation lands focus on `<main>`.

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
