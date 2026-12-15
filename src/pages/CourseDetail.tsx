// The course detail page (Task 11): what the student sees and does.
//
// Structure: the page fetches the COURSE and handles its four states
// (loading / not-found / error / ready). Only in the ready state does
// the enrollment panel render - it owns the roster, the enroll and
// cancel actions, and the live region announcing their results.
//
// The panel makes the student's three possible situations visible
// (the API's rules, surfaced in the UI):
//   - not logged in          -> "Log in first"
//   - logged in, no profile  -> "create your student profile"
//                               (the User<->Student bridge)
//   - profile exists         -> Enroll, or Cancel when already enrolled
//
// Rule 2 and rule 4 are also visible: draft courses show no button
// at all, and a full course's button reads "Course full".

import { useState } from "react";
import { Link, useParams } from "react-router-dom";

import { ApiError } from "../api/client";
import { StatusMessage } from "../components/StatusMessage";
import { useAuth } from "../hooks/useAuth";
import { useCourse } from "../hooks/useCourse";
import { useCourseRoster } from "../hooks/useCourseRoster";
import { useEnrollmentActions } from "../hooks/useEnrollmentActions";
import { usePageTitle } from "../hooks/usePageTitle";
import type { Course } from "../types/api";

function describeError(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : "Unexpected error. Please try again.";
}

export function CourseDetail() {
  const { id } = useParams();
  const { loading, notFound, error, course } = useCourse(id);
  usePageTitle(course === null ? "Course detail" : course.title);

  if (loading) {
    return (
      <section>
        <h1>Course</h1>
        <StatusMessage>Loading course…</StatusMessage>
      </section>
    );
  }

  if (notFound) {
    return (
      <section>
        <h1>Course not found</h1>
        <p>
          The course you followed does not exist - it may have been
          deleted. <Link to="/courses">Back to the catalog</Link>.
        </p>
      </section>
    );
  }

  if (error !== null || course === null) {
    return (
      <section>
        <h1>Course</h1>
        <StatusMessage tone="error">
          {error !== null
            ? `Something went wrong: ${error}`
            : "The course could not be loaded."}
        </StatusMessage>
      </section>
    );
  }

  return <CourseContent course={course} />;
}

function CourseContent({ course }: { course: Course }) {
  const { user, studentId } = useAuth();
  const {
    loading: rosterLoading,
    error: rosterError,
    activeCount,
    myEnrollmentId,
    refresh,
  } = useCourseRoster(course.id, studentId);
  const { pending, enrollIn, cancelOne } = useEnrollmentActions();
  const [actionMessage, setActionMessage] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const isFull =
    !rosterLoading && rosterError === null && activeCount >= course.capacity;

  async function handleEnroll() {
    if (studentId === null) {
      return;
    }
    setActionMessage(null);
    try {
      await enrollIn({ studentId, courseId: course.id });
      refresh();
      setActionMessage({
        tone: "success",
        text: `You are now enrolled in ${course.title}.`,
      });
    } catch (error) {
      setActionMessage({ tone: "error", text: describeError(error) });
    }
  }

  async function handleCancel() {
    if (myEnrollmentId === null) {
      return;
    }
    setActionMessage(null);
    try {
      await cancelOne(myEnrollmentId);
      refresh();
      setActionMessage({
        tone: "success",
        text: "Your enrollment has been cancelled - the seat is free for someone else.",
      });
    } catch (error) {
      setActionMessage({ tone: "error", text: describeError(error) });
    }
  }

  return (
    <section>
      <h1>{course.title}</h1>
      <p
        className={
          course.status === "published"
            ? "badge badge-published"
            : "badge badge-draft"
        }
      >
        {course.status === "published"
          ? "Open for enrollment"
          : "Draft - not open for enrollment"}
      </p>
      {course.description !== "" && <p>{course.description}</p>}
      <p className="course-meta">
        {rosterLoading
          ? "Counting seats…"
          : rosterError !== null
            ? `Could not load the seat count: ${rosterError}`
            : `${activeCount} of ${course.capacity} seats taken${
                isFull ? " - this course is full" : ""
              }`}
      </p>

      {course.status === "draft" ? (
        <p>
          This course has not been published yet, so enrollment is
          closed.
        </p>
      ) : user === null ? (
        <p>
          Want to enroll? <Link to="/login">Log in</Link> first.
        </p>
      ) : studentId === null ? (
        <p>
          One quick step before you can enroll:{" "}
          <Link to="/profile">create your student profile</Link>.
        </p>
      ) : myEnrollmentId !== null ? (
        <p>
          You are enrolled in this course.{" "}
          <button
            type="button"
            onClick={handleCancel}
            disabled={pending !== null}
          >
            {pending === "cancel" ? "Cancelling…" : "Cancel enrollment"}
          </button>
        </p>
      ) : (
        <p>
          <button
            type="button"
            onClick={handleEnroll}
            disabled={pending !== null || isFull}
          >
            {pending === "enroll" ? "Enrolling…" : isFull ? "Course full" : "Enroll"}
          </button>
        </p>
      )}

      <StatusMessage tone={actionMessage?.tone ?? "info"}>
        {actionMessage?.text ?? ""}
      </StatusMessage>
    </section>
  );
}
