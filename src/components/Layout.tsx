// The app skeleton every page shares (Task 8): header + nav + main
// + footer, plus the skip link.
//
// WHY THIS SHAPE (the accessibility core, WCAG 1.3.1 "Info and
// Relationships"):
// - Landmarks (<header>/<nav>/<main>/<footer>) are how screen-reader
//   users jump between regions - NVDA announces them as you arrow
//   past, and they appear in the elements list (NVDA+F7).
// - The <nav> has an accessible name ("Primary") - when two elements
//   would create the same landmark type, naming tells them apart.
// - The skip link is the FIRST focusable element on the page: one
//   Tab press + Enter jumps straight into <main>, past the whole
//   menu - every page, no matter how long the nav grows.
// - <main> carries tabIndex={-1} so the browser can actually MOVE
//   keyboard focus to it when the skip link is activated (anchors
//   only scroll to non-focusable targets; focus needs tabindex).
// - NavLink sets aria-current="page" on the active link, so screen
//   readers say "current page" instead of just "link".
// - Since Task 22, <main> is ALSO where focus lands after every
//   in-app navigation (see the effect below): a single-page app
//   never performs a real page load, so unless we move focus
//   ourselves, nothing announces the new page.

import { useEffect, useRef } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";

import { useAuth } from "../hooks/useAuth";

export function Layout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const previousPathRef = useRef<string | null>(null);

  // Route-change focus (Task 22, finding M-1): in a single-page app
  // the browser never does its "new page" work, so after following
  // an in-app link focus just stays on the (now unmounted) link -
  // effectively at the very start of the page, with nothing
  // announcing the change. When the pathname changes, move focus
  // into <main> so keyboard and screen-reader users land IN the
  // new page.
  //
  // Three deliberate decisions (documented in the findings log):
  // - Focus the STABLE <main>, not the page's heading: the heading
  //   unmounts during its page's loading branch - aiming at it
  //   would recreate exactly the F-4 failure mode.
  // - Pathname changes ONLY: query-string changes (catalog
  //   pagination) keep focus where the user is - someone stepping
  //   through page 2, 3, 4 should stay on the pagination.
  // - The first run is skipped: on initial load the browser owns
  //   focus, and "first Tab press = skip link" must keep working.
  useEffect(() => {
    const previous = previousPathRef.current;
    previousPathRef.current = location.pathname;
    if (previous === null || previous === location.pathname) {
      return;
    }
    mainRef.current?.focus();
  }, [location.pathname]);

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <header>
        <p className="site-name">
          <Link to="/">Course Enrollment</Link>
        </p>

        <nav aria-label="Primary">
          <ul>
            <li>
              <NavLink to="/courses">Courses</NavLink>
            </li>
            <li>
              <NavLink to="/my-enrollments">My enrollments</NavLink>
            </li>
            <li>
              <NavLink to="/profile">Profile</NavLink>
            </li>
            <li>
              <NavLink to="/admin/courses">Admin</NavLink>
            </li>
          </ul>
        </nav>

        <div className="auth-status">
          {user === null ? (
            <NavLink to="/login">Log in</NavLink>
          ) : (
            <>
              <span>
                Signed in as {user.email} ({user.role})
              </span>
              <button type="button" onClick={logout}>
                Log out
              </button>
            </>
          )}
        </div>
      </header>

      <main id="main-content" ref={mainRef} tabIndex={-1}>
        <Outlet />
      </main>

      <footer>
        <p>
          Portfolio project - frontend for the Course Enrollment API.
        </p>
      </footer>
    </>
  );
}
