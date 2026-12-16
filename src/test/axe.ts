// Task 17: axe-core wired into vitest's `expect`.
//
// WHAT AXE IS: an engine from Deque that walks the REAL rendered DOM
// and applies ~90 accessibility rules (the same engine behind the
// browser extensions and Lighthouse). Where the oxlint jsx-a11y
// plugin reads SOURCE CODE, axe judges the rendered RESULT - so the
// two catch different mistakes.
//
// WHY A CUSTOM MATCHER? The vitest-axe package ships one, but its
// documented `extend-expect` entry point is an empty file in the
// current release, and its types target old vitest. A dozen honest
// lines here do the same job - and show how matchers work:
// expect.extend() teaches the shared `expect` object a new check.
// The function receives the actual value and returns { pass,
// message }; `message` is called ONLY on failure, so building the
// violation report costs nothing on green runs.

import { expect } from "vitest";
import { axe } from "vitest-axe";

export type AxeResults = Awaited<ReturnType<typeof axe>>;

type Violation = AxeResults["violations"][number];

/** One violation -> a readable paragraph for the test report. */
function formatViolation(violation: Violation): string {
  const targets = violation.nodes
    .slice(0, 5)
    .map((node) => node.target.join(" "))
    .join(", ");
  return [
    `${violation.id} (${violation.impact ?? "unknown impact"}): ${violation.help}`,
    `  Affected: ${violation.nodes.length} element(s) - ${targets}`,
    `  Learn more: ${violation.helpUrl}`,
  ].join("\n");
}

expect.extend({
  toHaveNoViolations(received: unknown) {
    const results = received as AxeResults;
    const violations = results?.violations ?? [];
    const pass = violations.length === 0;
    return {
      pass,
      message: pass
        ? () => "Expected axe violations, but none were found."
        : () =>
            `Found ${violations.length} axe violation(s):\n\n${violations
              .map(formatViolation)
              .join("\n\n")}`,
    };
  },
});

// Teach TypeScript the new matcher (vitest's docs recommend
// augmenting the "vitest" module's Assertion interface).
declare module "vitest" {
  interface Assertion {
    toHaveNoViolations(): void;
  }
}

/**
 * Run axe against a rendered subtree, with axe's default rule set
 * (which includes the best-practice rules). Returns the full results
 * object for expect(...).toHaveNoViolations().
 */
export function runAxe(container: HTMLElement) {
  return axe(container);
}
