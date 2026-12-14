// A DEV-ONLY probe of the auth layer (Task 7).
//
// Rendered only while `npm run dev` runs: import.meta.env.DEV is a
// build-time constant (true in the dev server, false in production),
// so Vite's tree-shaking removes this whole component from real
// builds.
//
// It exists so the auth plumbing is manually testable BEFORE any
// real page exists. The real LoginPage (Task 13) and profile flow
// (Task 11) will take over its jobs.
//
// Even a throwaway dev tool models good form practice: labels wrapped
// around inputs, a real submit button, and an error message in a
// role="alert" region so screen readers announce it.

import { useState, type FormEvent } from "react";

import { useAuth } from "../hooks/useAuth";

const panelStyle = {
  margin: "1rem",
  padding: "0.5rem 1rem",
  border: "1px dashed #888",
} as const;

export function DevAuthPanel() {
  const { status, token, user, studentId, login, logout, setStudentId } =
    useAuth();
  // Dev defaults = the API's documented dev admin, for convenience.
  const [email, setEmail] = useState("admin@example.com");
  const [password, setPassword] = useState("admin123456");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [studentInput, setStudentInput] = useState("");

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); // stop the browser from reloading the page
    setLoginError(null);
    try {
      await login(email, password);
    } catch (error) {
      setLoginError(
        error instanceof Error ? error.message : "Login failed",
      );
    }
  }

  function handleSetStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = studentInput.trim();
    setStudentId(trimmed === "" ? null : trimmed);
    setStudentInput("");
  }

  return (
    <details style={panelStyle}>
      <summary>Dev auth probe (dev-only)</summary>

      <p>
        status: <strong>{status}</strong> ·{" "}
        {user === null
          ? "not logged in"
          : `logged in as ${user.email} (${user.role})`}{" "}
        · token: {token === null ? "none" : `${token.slice(0, 8)}…`} ·
        studentId: {studentId ?? "none"}
      </p>

      <form onSubmit={handleLogin}>
        <label>
          Email{" "}
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
          />
        </label>{" "}
        <label>
          Password{" "}
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
          />
        </label>{" "}
        <button type="submit">Log in</button>{" "}
        <button type="button" onClick={logout}>
          Log out
        </button>
      </form>
      {loginError !== null && (
        <p role="alert">Login failed: {loginError}</p>
      )}

      <form onSubmit={handleSetStudent}>
        <label>
          Student id{" "}
          <input
            type="text"
            value={studentInput}
            onChange={(event) => setStudentInput(event.target.value)}
            placeholder="paste a student id"
          />
        </label>{" "}
        <button type="submit">Set</button>{" "}
        <button type="button" onClick={() => setStudentId(null)}>
          Clear
        </button>
      </form>
    </details>
  );
}
