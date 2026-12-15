// The logged-in student's enrollment history (Task 12).
//
// Shows ACTIVE and CANCELLED enrollments (the API keeps history -
// nothing is erased), in a proper data table: caption, column
// headers with scope, and each row's course title as a row header
// (th scope="row") so screen readers relate the cells to the course.
//
// Cancelling runs through InlineConfirm - no browser confirm()
// popup - and every outcome is announced by the live region.

import { useState } from "react";
import { Link } from "react-router-dom";

import { ApiError } from "../api/client";
import { InlineConfirm } from "../components/InlineConfirm";
import { StatusMessage } from "../components/StatusMessage";
import { useAuth } from "../hooks/useAuth";
import { useEnrollmentActions } from "../hooks/useEnrollmentActions";
import { useMyEnrollments } from "../hooks/useMyEnrollments";
import { usePageTitle } from "../hooks/usePageTitle";
import type { Enrollment } from "../types/api";

function describeError(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : "Unexpected error. Please try again.";
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function MyEnrollments() {
  usePageTitle("My enrollments");
  const { user, studentId } = useAuth();
  const { pending, cancelOne } = useEnrollmentActions();
  const [message, setMessage] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const { loading, error, enrollments, courseTitles, refresh } =
    useMyEnrollments(studentId);

  async function handleCancel(enrollment: Enrollment) {
    setMessage(null);
    try {
      await cancelOne(enrollment.id);
      refresh();
      const title =
        courseTitles.get(enrollment.courseId) ?? "the course";
      setMessage({
        tone: "success",
        text: `Your enrollment in ${title} has been cancelled.`,
      });
    } catch (error) {
      setMessage({ tone: "error", text: describeError(error) });
    }
  }

  return (
    <section>
      <h1>My enrollments</h1>

      {user === null ? (
        <p>
          Log in to see your enrollments. <Link to="/login">Log in</Link>.
        </p>
      ) : studentId === null ? (
        <p>
          Your enrollments are tied to your student profile -{" "}
          <Link to="/profile">create it first</Link>.
        </p>
      ) : (
        <>
          <StatusMessage tone={message?.tone ?? "info"}>
            {message?.text ?? ""}
          </StatusMessage>

          {loading ? (
            <StatusMessage>Loading your enrollments…</StatusMessage>
          ) : error !== null ? (
            <StatusMessage tone="error">
              Something went wrong: {error}
            </StatusMessage>
          ) : enrollments.length === 0 ? (
            <p>
              You have no enrollments yet.{" "}
              <Link to="/courses">Browse the catalog</Link> to enroll in
              a course.
            </p>
          ) : (
            <table className="enrollment-table">
              <caption>Your enrollments</caption>
              <thead>
                <tr>
                  <th scope="col">Course</th>
                  <th scope="col">Status</th>
                  <th scope="col">Enrolled on</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {enrollments.map((enrollment) => (
                  <tr key={enrollment.id}>
                    <th scope="row">
                      {courseTitles.get(enrollment.courseId) ??
                        "Unknown course"}
                    </th>
                    <td>
                      {enrollment.status === "active" ? (
                        <span className="status-active">Active</span>
                      ) : (
                        <span className="status-cancelled">
                          Cancelled{" "}
                          {enrollment.cancelledAt !== null
                            ? `on ${formatDate(enrollment.cancelledAt)}`
                            : ""}
                        </span>
                      )}
                    </td>
                    <td>{formatDate(enrollment.createdAt)}</td>
                    <td>
                      {enrollment.status === "active" ? (
                        <InlineConfirm
                          label="Cancel enrollment"
                          question={`Cancel your enrollment in ${
                            courseTitles.get(enrollment.courseId) ??
                            "this course"
                          }?`}
                          confirmLabel="Yes, cancel it"
                          pending={pending !== null}
                          onConfirm={() => handleCancel(enrollment)}
                        />
                      ) : (
                        <span aria-hidden="true">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </section>
  );
}
