// The student-profile bridge (Task 11).
//
// Enrollments belong to STUDENTS; logins are USERS - two separate
// records in the API (its documented v3 gap: "link logged-in users
// to enrollments"). This page closes the gap on the frontend: it
// creates the Student record and remembers its id in the auth
// context, so every enroll/cancel afterwards knows who you are.
//
// Graceful duplicate handling: if the email already exists (409),
// the page looks up the existing student in the student list and
// ADOPTS it instead of dead-ending - the typical case when you
// enrolled under this email before the login system existed.
//
// FORM FEEDBACK PATTERN (deliberately different from the detail
// page): after submitting a form, FOCUS MOVES to the outcome message
// (the WCAG-recommended pattern for forms). The detail page instead
// uses a passive live region, because there the user stays in place
// pressing buttons - each context gets the pattern that fits it.

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import { ApiError } from "../api/client";
import { createStudent, listStudents } from "../api/students";
import { useAuth } from "../hooks/useAuth";
import { usePageTitle } from "../hooks/usePageTitle";

function describeError(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : "Unexpected error. Please try again.";
}

export function CreateProfilePage() {
  usePageTitle("Profile");
  const { user, studentId, setStudentId } = useAuth();

  // Capture whether a profile ALREADY existed on arrival: after a
  // successful creation the auth context changes, but the form (with
  // its success message) should stay visible, not swap views.
  const [hadProfileOnArrival] = useState(studentId !== null);
  // Prefill from the logged-in user - your student record usually
  // carries the same name and email as your login.
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const messageRef = useRef<HTMLParagraphElement | null>(null);

  // Move focus to the outcome message once it renders.
  useEffect(() => {
    if (message !== null) {
      messageRef.current?.focus();
    }
  }, [message]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    const trimmedEmail = email.trim();
    try {
      const student = await createStudent({
        name: name.trim(),
        email: trimmedEmail,
      });
      setStudentId(student.id);
      setMessage({
        tone: "success",
        text: `Profile created for ${student.name}. You can now enroll in any published course.`,
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        await adoptExistingStudent(trimmedEmail);
      } else {
        setMessage({ tone: "error", text: describeError(error) });
      }
    } finally {
      setPending(false);
    }
  }

  async function adoptExistingStudent(emailToFind: string) {
    try {
      // HONEST LIMIT: the API has no "find student by email" endpoint,
      // so we search the first page (up to 100 students). Demo-scale
      // data always fits; a future API endpoint would replace this.
      const page = await listStudents({ limit: 100 });
      const existing = page.data.find(
        (candidate) => candidate.email === emailToFind.toLowerCase(),
      );
      if (existing === undefined) {
        setMessage({
          tone: "error",
          text: "A student with this email already exists, but it was not found in the student list, so it could not be linked.",
        });
        return;
      }
      setStudentId(existing.id);
      setMessage({
        tone: "success",
        text: `You already have a student record (${existing.name}) - it is now linked to your login.`,
      });
    } catch {
      setMessage({
        tone: "error",
        text: "A student with this email already exists, but the student list could not be loaded to link it.",
      });
    }
  }

  if (hadProfileOnArrival) {
    return (
      <section>
        <h1>Profile</h1>
        <p>
          Your student profile is already set up - you can enroll in
          any published course.
        </p>
        <p>
          <Link to="/courses">Browse the courses</Link>.
        </p>
      </section>
    );
  }

  return (
    <section>
      <h1>Profile</h1>
      <p>
        Enrollments belong to a <strong>student record</strong>, which
        is separate from your login. Create yours once - this device
        will remember it.
      </p>

      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor="profile-name">Name</label>
          <input
            id="profile-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            autoComplete="name"
          />
        </div>
        <div className="form-field">
          <label htmlFor="profile-email">Email</label>
          <input
            id="profile-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            autoComplete="email"
          />
        </div>
        <button type="submit" disabled={pending}>
          {pending ? "Creating…" : "Create profile"}
        </button>
      </form>

      {message !== null && (
        <p
          ref={messageRef}
          tabIndex={-1}
          className={
            message.tone === "success"
              ? "form-message form-message-success"
              : "form-message form-message-error"
          }
        >
          {message.text}
        </p>
      )}
    </section>
  );
}
