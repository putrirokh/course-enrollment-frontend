// Route guard: renders an admin page only for admins (the API's
// rule 8, mirrored in the UI). Everyone else is redirected to the
// login page with `replace` - the URL is swapped, not pushed, so the
// browser's Back button returns to where they really came from
// instead of bouncing through the guarded page.
//
// The API would reject non-admin requests anyway (401/403) - the
// guard exists so users never see a page full of expected failures.
//
// While status is "checking" (a restored token is still being
// validated against /auth/me), we wait instead of flashing a
// redirect: logging in and immediately being thrown out feels broken.

import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";

import { useAuth } from "../hooks/useAuth";

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { user, status } = useAuth();
  const location = useLocation();

  if (status === "checking") {
    // <output> carries the status role natively (no attribute needed).
    return <output>Checking your session…</output>;
  }

  if (user === null || user.role !== "admin") {
    // Tell the login page where the user actually wanted to go, so a
    // successful login returns them here instead of dropping them on
    // the catalog (see LoginPage's `from` handling).
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  return children;
}
