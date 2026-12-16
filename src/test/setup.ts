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

import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

import "@testing-library/jest-dom/vitest";
// Registers the axe matcher (toHaveNoViolations) on the shared
// `expect` - see src/test/axe.ts.
import "./axe";

// jsdom starts every test file with a BARE document - not our
// index.html, which declares lang="en". Mirror that here so axe
// judges the app, not the test environment's blank page.
document.documentElement.lang = "en";

// jsdom does not implement the <dialog> element's methods. Mirror the
// parts our component relies on: showModal()/show() set the open
// attribute, close() clears it. (The browser-only behaviors - native
// focus trapping, Escape-to-close, the inert background - cannot be
// reproduced in jsdom and are not what these tests assert; they are
// covered by the manual keyboard audit instead.)
if (typeof HTMLDialogElement.prototype.showModal !== "function") {
  HTMLDialogElement.prototype.show = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
}

// The dev-only login probe renders its own Email/Password form and
// Log in/Log out buttons - in tests that is noise colliding with the
// real pages' queries. It is not user-facing UI, so every test file
// sees it mocked to nothing.
vi.mock("../components/DevAuthPanel", () => ({ DevAuthPanel: () => null }));

afterEach(() => {
  cleanup();
});
