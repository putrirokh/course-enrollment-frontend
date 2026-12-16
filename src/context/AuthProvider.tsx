// The login state of the whole app, in one place (Task 7).
//
// RENAMED in Task 17 (was AuthContext.tsx): a file name that differed
// from authContext.ts only by letter case made vitest load the wrong
// module on Windows (case-insensitive filenames) - the file now wears
// the name of what it actually exports, the provider.
//
// WHAT THIS PROVIDER GIVES THE APP:
// - token     - the bearer credential; also handed to api/client.ts
//               via setApiToken() so EVERY request carries it
// - user      - who is logged in (PublicUser - no password hash)
// - studentId - the bridge between the login system (User) and the
//               enrollment system (Student) - the API's known gap;
//               Task 11's profile page fills it in
// - status    - "checking" while a RESTORED token is validated
//               against /auth/me on startup, "ready" afterwards.
//               The router (Task 8) will wait for "ready" before
//               deciding which page to show.
//
// React concepts used here (beginner recap):
// - A context's Provider component HOLDS the value; anything below
//   it in the tree can read it (see src/hooks/useAuth.ts).
// - useState + useCallback: state and the actions that change it.
// - useEffect: "synchronize with systems outside React" - here,
//   localStorage and the API client's Authorization header.
//
// STORAGE HONESTY (a good line for the portfolio write-up): the
// token lives in localStorage. That keeps you logged in across
// refreshes, but any XSS flaw could read it - real deployments weigh
// HttpOnly cookies and short-lived tokens instead. Mitigations here:
// the token is re-validated against /auth/me on every app start, and
// sessions live in the API's database, so a stale token can also be
// revoked server-side.

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { getMe, login as loginRequest } from "../api/auth";
import { ApiError, setApiToken } from "../api/client";
import { AuthContext } from "./authContext";
import type { PublicUser } from "../types/api";

// What is persisted. One JSON blob under one key keeps writes atomic:
// token, user and studentId are always saved and cleared together.
const STORAGE_KEY = "course-enrollment.auth";

interface AuthData {
  token: string | null;
  user: PublicUser | null;
  studentId: string | null;
}

const EMPTY: AuthData = { token: null, user: null, studentId: null };

/**
 * Restores the saved login from localStorage. Defensive: another
 * tab, an extension or a user editing DevTools can put anything
 * there, and storage itself can be unavailable (private mode), so
 * every failure simply means "treat as guest".
 */
function loadStoredAuth(): AuthData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      return EMPTY;
    }
    const parsed = JSON.parse(raw) as AuthData;
    if (
      typeof parsed.token !== "string" ||
      typeof parsed.user !== "object" ||
      parsed.user === null
    ) {
      return EMPTY;
    }
    return { ...EMPTY, ...parsed };
  } catch {
    return EMPTY;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  // The lazy initializer runs ONCE, on first render: the saved login
  // (if any) is already present in state during the very first paint.
  const [auth, setAuth] = useState<AuthData>(loadStoredAuth);
  // No saved token => nothing to validate => ready immediately. A
  // saved token starts as "checking" until /auth/me answers below.
  const [status, setStatus] = useState<"checking" | "ready">(() =>
    auth.token === null ? "ready" : "checking",
  );

  // The invariant "state, storage and the client's Authorization
  // header always agree" lives in ONE effect: after every auth
  // change, all three are updated together. (It also runs on mount,
  // which re-attaches the restored token to api/client.)
  useEffect(() => {
    setApiToken(auth.token);
    try {
      if (auth.token === null) {
        window.localStorage.removeItem(STORAGE_KEY);
      } else {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
      }
    } catch {
      // Storage unavailable (private mode): keep the login in memory
      // only - it just will not survive a refresh.
    }
  }, [auth]);

  // Startup validation: is the RESTORED token still accepted? The API
  // keeps sessions in its database, so a token can become invalid
  // (DB reset, server-side revocation). 401 => log out. Any OTHER
  // failure (API switched off, wifi gone) does NOT log you out -
  // being offline should not erase someone's login.
  useEffect(() => {
    if (auth.token === null) {
      return; // nothing to validate - status is already "ready"
    }
    let cancelled = false;
    getMe()
      .then((fresh) => {
        if (!cancelled) {
          // Token accepted - refresh the stored user (it may have
          // changed server-side since the last visit).
          setAuth((prev) => ({ ...prev, user: fresh }));
          setStatus("ready");
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          if (error instanceof ApiError && error.status === 401) {
            setAuth(EMPTY);
          }
          setStatus("ready");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [auth.token]);

  const login = useCallback(async (email: string, password: string) => {
    // Errors propagate (ApiError with the API's human-readable
    // message) - the calling page catches and displays them.
    const result = await loginRequest({ email, password });
    setAuth({ token: result.token, user: result.user, studentId: null });
    // studentId intentionally resets: the API does not link Users to
    // Students yet (its v3 gap). Task 11's profile page handles the
    // "profile already exists" case gracefully.
  }, []);

  const logout = useCallback(() => {
    setAuth(EMPTY);
  }, []);

  const setStudentId = useCallback((id: string | null) => {
    setAuth((prev) => ({ ...prev, studentId: id }));
  }, []);

  // useMemo keeps the SAME value object between renders unless one of
  // its inputs actually changed - so every useAuth() consumer re-
  // renders only when the auth state truly moved.
  const value = useMemo(
    () => ({
      token: auth.token,
      user: auth.user,
      studentId: auth.studentId,
      status,
      login,
      logout,
      setStudentId,
    }),
    [auth, status, login, logout, setStudentId],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
