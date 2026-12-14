// The raw auth React context + its public type.
//
// Kept in its own file (separate from the provider and the hook) so
// every file has exactly ONE job - which also keeps React's hot
// reload precise. Application code never imports this directly; it
// uses useAuth() from src/hooks/useAuth.ts instead.

import { createContext } from "react";

import type { PublicUser } from "../types/api";

/** The complete auth state, as any component may read it. */
export interface AuthState {
  token: string | null;
  user: PublicUser | null;
  studentId: string | null;
  status: "checking" | "ready";
  /** Resolves on success; THROWS ApiError (e.g. 401) for the caller to display. */
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  setStudentId: (id: string | null) => void;
}

/**
 * undefined = "no provider above this component" - useAuth() turns
 * that wiring mistake into a loud, obvious error.
 */
export const AuthContext = createContext<AuthState | undefined>(undefined);
