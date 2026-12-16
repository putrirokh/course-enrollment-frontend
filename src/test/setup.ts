// Shared setup that runs before EVERY test file (wired up in
// vite.config.ts under `test.setupFiles`). Two jobs:
//
// 1. `@testing-library/jest-dom/vitest` teaches vitest's `expect`
//    human-readable DOM matchers:
//      expect(button).toBeInTheDocument()
//      expect(input).toHaveAccessibleDescription("...")
//    Without this import, expect(element).toBeInTheDocument() would
//    not exist.
//
// 2. `cleanup()` unmounts whatever a test rendered. Testing Library
//    does this automatically only when the test runner provides a
//    global `afterEach` - we import everything from vitest explicitly
//    (no globals), so we call it here ourselves. Without it, one
//    test's DOM would leak into the next test's queries and cause
//    confusing "found multiple elements" errors.

import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

import "@testing-library/jest-dom/vitest";
// Registers the axe matcher (toHaveNoViolations) on the shared
// `expect` - see src/test/axe.ts.
import "./axe";

// jsdom starts every test file with a BARE document - not our
// index.html, which declares lang="en". Mirror that here so axe
// judges the app, not the test environment's blank page.
document.documentElement.lang = "en";

afterEach(() => {
  cleanup();
});
