# Audit summary — what we test, how, and what we found

This page ties the whole testing story together in one place. The
full problem-by-problem trail lives in
[findings-log.md](findings-log.md); the how-to-run-it checklists live
in [audit/](audit/).

Status as of 2026-12-17: all 26 build tasks complete, automated
layers green, **final manual audit round pending** (see the last
section).

---

## The five layers at a glance

| # | Layer | What it catches | When it runs | Current result |
|---|-------|-----------------|--------------|----------------|
| 1 | oxlint + jsx-a11y | mistakes in the source | every lint (and CI) | clean — exactly 1 documented exception (L-7) |
| 2 | axe in vitest | rule violations in the rendered DOM (simulated browser) | every test run (and CI) | 0 violations on all 7 pages |
| 3 | journey tests | behavior + focus choreography | every test run (and CI) | 26 tests, all passing |
| 4 | axe DevTools + Lighthouse | the real browser: real CSS, real contrast math | manual — [checklist](audit/lighthouse-axe.md) | pending final round |
| 5 | manual walkthroughs | the lived experience (keyboard-only, NVDA) | manual — [keyboard](audit/keyboard.md), [screen reader](audit/screen-reader.md) | keyboard Parts 1–4a **passed**; the rest pending |

Layers 1–3 + the contrast gate + the production build run on every
push via [GitHub Actions](../.github/workflows/ci.yml).

## What each layer has caught so far

- **Layer 1 (lint)** drove the biggest improvements: a hand-rolled
  modal became the native `<dialog>` (top layer, inert background,
  native Tab confinement and Escape — more accessibility for LESS
  code), and `role="status"` paragraphs became native `<output>`
  elements (L-1…L-6).
- **Layer 3 (journey tests)** caught two REAL WCAG 2.4.3 focus bugs
  that casual clicking missed (F-3: focus aimed at a disabled button;
  F-4: focus aimed at a heading that unmounted mid-loading), and
  later proved the M-1 fix (route-change focus).
- **Layer 2 (axe in vitest)** proved every page clean and caught the
  case-only filename clash F-2 on the way.
- **The smoke test** (layer 0 in spirit) found the API's F-1 500-crash
  before any UI existed to trigger it.
- **Layer 5 (manual)** — keyboard Parts 1–4a passed with zero
  findings on the first pass (2026-12-17).

## Findings scoreboard

| Kind | IDs | Status |
|------|-----|--------|
| Functional / API | F-1 | FIXED (in the API, authorized exception) |
| Test infrastructure | F-2 | FIXED |
| Real focus bugs | F-3, F-4 | FIXED, proven by journey tests |
| Lint-driven | L-1…L-6 | FIXED |
| Lint exception | L-7 | KEPT, documented (pseudo-element backdrop) |
| Manual | M-1 | FIXED (route-change focus → `<main>`) |
| Open items | O-1 | PENDING — `<output>` live-region verdict, screen-reader checklist step 4.7 |
| | O-2 | permanent documented exception, re-checked on lint upgrades |
| | O-3 | documented honest limit (100-row caps) |
| | O-4 | RESOLVED — DevAuthPanel kept, verified absent from production bundles |

Details and proofs: [findings-log.md](findings-log.md).

## The final audit round (deliberately saved for last)

The remaining manual audits run against the FINISHED app, so their
findings describe the real ship-state:

1. **Keyboard walkthrough** — [audit/keyboard.md](audit/keyboard.md):
   Parts 4b–7 (admin CRUD incl. re-verifying F-3/F-4 by hand, dialog
   deep-check, and Part 7 — the "after" measurement for M-1).
2. **NVDA walkthrough** — [audit/screen-reader.md](audit/screen-reader.md):
   all parts, ending in the O-1 verdict (step 4.7): do `<output>`
   live regions announce without a keypress?
3. **Automated browser audit** —
   [audit/lighthouse-axe.md](audit/lighthouse-axe.md): the axe +
   Lighthouse matrix across all pages and states.

Every finding from this round becomes an M- or A- entry in the
findings log (found → triaged → fixed → verified) and gets fixed
with the same loop as everything else.

## Re-running the automated layers

```powershell
npm run lint                      # layer 1
npm test                          # layers 2 + 3
node scripts/check-contrast.mjs   # color contrast gate
npm run build && npm run preview  # production bundle on http://localhost:4173
```

CI runs the same four on every push (Node 24, clean machine).
