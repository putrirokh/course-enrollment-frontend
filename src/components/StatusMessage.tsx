// The one live region every page uses for async news (Task 10).
//
// role="status" makes screen readers announce TEXT CHANGES politely,
// without moving focus - so a sighted keyboard user keeps their
// place while a screen-reader user hears "Loading courses…" become
// "Found 12 published courses". This covers WCAG 4.1.3 "Status
// Messages".
//
// The subtle requirement: the region must exist in the DOM BEFORE
// the text changes, or announcements are unreliable. That is why
// pages render <StatusMessage> in EVERY state (loading, error,
// empty, results) and only the text inside swaps.

import type { ReactNode } from "react";

export function StatusMessage({
  tone = "info",
  children,
}: {
  tone?: "info" | "error" | "success";
  children: ReactNode;
}) {
  return (
    <p className={`status-message status-${tone}`} role="status">
      {children}
    </p>
  );
}
