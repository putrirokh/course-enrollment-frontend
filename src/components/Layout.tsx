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

import { Link, NavLink, Outlet } from "react-router-dom";

import { useAuth } from "../hooks/useAuth";

export function Layout() {
  const { user, logout } = useAuth();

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

      <main id="main-content" tabIndex={-1}>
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
