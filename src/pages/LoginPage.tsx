// The login page (Task 13) - the form-pattern showcase.
//
// PATTERNS USED HERE (the set later forms reuse):
// - Every field has a real <label htmlFor> pairing.
// - Client-side validation runs BEFORE the API call; each field's
//   error is linked with aria-describedby and flagged with
//   aria-invalid, so screen readers announce the field as invalid
//   and read its message when focus arrives.
// - An error SUMMARY at the top lists all problems and links to the
//   fields; a failed submit moves focus there (the WCAG pattern for
//   form feedback - CreateProfilePage explains the contrast with the
//   live-region approach used for button-initiated actions).
// - autocomplete="email" / "current-password" lets browsers and
//   password managers fill correctly (WCAG 1.3.5 "Identify Input
//   Purpose").
// - API failures (wrong credentials - the API deliberately returns
//   the SAME message for unknown emails and wrong passwords, so
//   nobody can probe which emails exist) appear as a form-level
//   message, not attached to either field.

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { ApiError } from "../api/client";
import { useAuth } from "../hooks/useAuth";
import { usePageTitle } from "../hooks/usePageTitle";

interface FieldErrors {
  email?: string;
  password?: string;
}

export function LoginPage() {
  usePageTitle("Log in");
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Where to go after a successful login: the guarded page that
  // redirected here (passed as router state by RequireAdmin), or the
  // catalog.
  const from =
    (location.state as { from?: string } | null)?.from ?? "/courses";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const summaryRef = useRef<HTMLDivElement>(null);
  const formErrorRef = useRef<HTMLParagraphElement>(null);

  // Form feedback pattern: failed validation moves focus to the
  // summary; an API failure moves focus to the form-level message.
  useEffect(() => {
    if (
      fieldErrors.email !== undefined ||
      fieldErrors.password !== undefined
    ) {
      summaryRef.current?.focus();
    }
  }, [fieldErrors]);

  useEffect(() => {
    if (formError !== null) {
      formErrorRef.current?.focus();
    }
  }, [formError]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    // Client-side validation first: instant feedback, and the API
    // never sees a request we already know is malformed.
    const errors: FieldErrors = {};
    if (email.trim() === "") {
      errors.email = "Enter your email address.";
    }
    if (password === "") {
      errors.password = "Enter your password.";
    }
    setFieldErrors(errors);
    if (errors.email !== undefined || errors.password !== undefined) {
      return; // the effect above moves focus to the summary
    }

    setPending(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (error) {
      setFormError(
        error instanceof ApiError
          ? error.message
          : "Unexpected error. Please try again.",
      );
    } finally {
      setPending(false);
    }
  }

  // Visiting /login while already logged in - a friendly notice
  // instead of a pointless form.
  if (user !== null) {
    return (
      <section>
        <h1>Log in</h1>
        <p>
          You are already logged in as {user.email}.{" "}
          <Link to="/courses">Continue to the courses</Link>.
        </p>
      </section>
    );
  }

  const hasFieldErrors =
    fieldErrors.email !== undefined || fieldErrors.password !== undefined;

  return (
    <section>
      <h1>Log in</h1>
      <p>
        Logging in is for course administrators. Students can browse
        the <Link to="/courses">catalog</Link> and enroll by creating
        a student profile - no account needed.
      </p>

      <form onSubmit={handleSubmit} noValidate>
        {hasFieldErrors && (
          <div className="error-summary" ref={summaryRef} tabIndex={-1}>
            <h2>There is a problem</h2>
            <ul>
              {fieldErrors.email !== undefined && (
                <li>
                  <a
                    href="#login-email"
                    onClick={(event) => {
                      event.preventDefault();
                      document.getElementById("login-email")?.focus();
                    }}
                  >
                    {fieldErrors.email}
                  </a>
                </li>
              )}
              {fieldErrors.password !== undefined && (
                <li>
                  <a
                    href="#login-password"
                    onClick={(event) => {
                      event.preventDefault();
                      document.getElementById("login-password")?.focus();
                    }}
                  >
                    {fieldErrors.password}
                  </a>
                </li>
              )}
            </ul>
          </div>
        )}

        {formError !== null && (
          <p
            ref={formErrorRef}
            tabIndex={-1}
            className="form-message form-message-error"
          >
            {formError}
          </p>
        )}

        <div className="form-field">
          <label htmlFor="login-email">Email</label>
          {fieldErrors.email !== undefined && (
            <p id="login-email-error" className="field-error">
              {fieldErrors.email}
            </p>
          )}
          <input
            id="login-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            aria-invalid={fieldErrors.email !== undefined}
            aria-describedby={
              fieldErrors.email !== undefined
                ? "login-email-error"
                : undefined
            }
          />
        </div>

        <div className="form-field">
          <label htmlFor="login-password">Password</label>
          {fieldErrors.password !== undefined && (
            <p id="login-password-error" className="field-error">
              {fieldErrors.password}
            </p>
          )}
          <input
            id="login-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            aria-invalid={fieldErrors.password !== undefined}
            aria-describedby={
              fieldErrors.password !== undefined
                ? "login-password-error"
                : undefined
            }
          />
        </div>

        <button type="submit" disabled={pending}>
          {pending ? "Logging in…" : "Log in"}
        </button>
      </form>
    </section>
  );
}
