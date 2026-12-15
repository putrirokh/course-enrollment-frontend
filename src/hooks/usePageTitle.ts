// Sets the browser-tab title for the current page.
//
// WHY THIS MATTERS (WCAG 2.4.2 "Page Titled"): the title is the first
// thing a screen reader announces when a page changes, and it names
// the browser tab. In a single-page app no page ever loads, so every
// route sets it explicitly - otherwise the tab would keep saying
// "Course Enrollment" no matter which page you were on.
//
// The suffix tells you WHICH app you are in (people keep many tabs
// open; "My enrollments · Course Enrollment" beats a bare
// "My enrollments").

import { useEffect } from "react";

export function usePageTitle(title: string): void {
  useEffect(() => {
    document.title = `${title} · Course Enrollment`;
  }, [title]);
}
