// The one-line door to the login state, for any component:
//
//   const { user, login, logout } = useAuth();
//
// A custom hook is just a function that uses other hooks - the "use"
// prefix is the convention React's tooling relies on (it lets the
// rules-of-hooks lint rule keep you honest).

import { useContext } from "react";

import { AuthContext } from "../context/authContext";
import type { AuthState } from "../context/authContext";

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (context === undefined) {
    // A missing provider is a wiring mistake - fail loudly instead of
    // handing out a mystery object.
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return context;
}
