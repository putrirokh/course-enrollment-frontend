// The one live region every page uses for async news (Task 10).
//
// The native <output> element HAS the status role built in (it is the
// HTML way to spell role="status" - see the ARIA in HTML mapping), so
// screen readers announce TEXT CHANGES politely, without moving focus
// - a sighted keyboard user keeps their place while a screen-reader
// user hears "Loading courses…" become "Found 12 published courses".
// This covers WCAG 4.1.3 "Status Messages".
//
// The subtle requirement: the region must exist in the DOM BEFORE
// the text changes, or announcements are unreliable. That is why
// pages render <StatusMessage> in EVERY state (loading, error,
// empty, results) and only the text inside swaps.
//
// Note for the Task 20 NVDA walkthrough: announcement behavior of the
// IMPLICIT status role on <output> gets verified there; the explicit
// role="status" div is the fallback if it ever misbehaves.

import type { ReactNode } from "react";

export function StatusMessage({
  tone = "info",
  children,
}: {
  tone?: "info" | "error" | "success";
  children: ReactNode;
}) {
  return (
    <output className={`status-message status-${tone}`}>{children}</output>
  );
}
