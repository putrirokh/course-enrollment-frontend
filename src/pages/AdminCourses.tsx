// Admin course management (Task 14) - the most complex page, and
// three accessibility showcases in one:
//
// 1. DATA TABLE: all courses with caption, column headers with
//    scope, row headers, live seat counts (SeatBadge).
// 2. DIALOG: delete runs through ConfirmDialog - real focus trap,
//    Escape/backdrop close, focus lands on the safe button and
//    returns to the trigger afterwards.
// 3. FORM REUSE: CourseForm serves both create and edit with the
//    login page's validation pattern.
//
// Every mutation's outcome lands in the page's live region; the API
// rules surface as their own messages (rule 6: "course has N active
// enrollment(s)...", rule 7: "capacity cannot be lower than...").
//
// Row action buttons carry aria-labels including the course title -
// five identical "Delete" buttons would be unidentifiable in a
// screen reader's button list (WCAG 2.4.9 "Accessibility of Links
// and Buttons" best practice; Label-in-Name 2.5.3 is satisfied since
// the visible text is contained in the name).

import { useEffect, useRef, useState } from "react";

import { describeError } from "../api/client";
import {
  createCourse,
  deleteCourse,
  updateCourse,
} from "../api/courses";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { CourseForm, type CourseFormInput } from "../components/CourseForm";
import { SeatBadge } from "../components/SeatBadge";
import { StatusMessage } from "../components/StatusMessage";
import { useAdminCourses } from "../hooks/useAdminCourses";
import { usePageTitle } from "../hooks/usePageTitle";
import { formatDate } from "../utils/formatDate";
import type { Course } from "../types/api";

export function AdminCourses() {
  usePageTitle("Admin - courses");
  const { loading, error, courses, activeCounts, refresh } =
    useAdminCourses();

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [editTarget, setEditTarget] = useState<Course | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null);
  const [createFormKey, setCreateFormKey] = useState(0);
  // F-3 + F-4: AFTER a delete closes, focus must go somewhere useful -
  // the trigger button (refused: the row survives) or the table
  // heading (success: the row is gone). Two timing traps make "focus
  // it right away" wrong:
  // - focus() on a DISABLED button is ignored (the trigger is still
  //   `busy` in the same tick as the refusal) - F-3;
  // - a successful delete calls refresh(), whose loading branch
  //   UNMOUNTS the table section and its heading - aiming at the old
  //   heading detaches focus to <body> - F-4.
  // So closeDelete only sets a REF FLAG; the effect below fires when
  // busy/loading settle and aims focus at what is THEN mounted and
  // enabled. Refs, not state: a focus command is not render state.
  const refocusTriggerRef = useRef(false);
  const refocusHeadingRef = useRef(false);
  const deleteTriggerRef = useRef<HTMLButtonElement>(null);
  const editHeadingRef = useRef<HTMLHeadingElement>(null);
  const coursesHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (busy || loading) {
      return; // wait for the commit where everything is settled
    }
    if (refocusTriggerRef.current) {
      refocusTriggerRef.current = false;
      deleteTriggerRef.current?.focus();
    } else if (refocusHeadingRef.current) {
      refocusHeadingRef.current = false;
      coursesHeadingRef.current?.focus();
    }
  }, [busy, loading]);

  // When the edit form opens, focus its heading - the user hears
  // WHICH course they are about to edit before tabbing into fields.
  useEffect(() => {
    if (editTarget !== null) {
      editHeadingRef.current?.focus();
    }
  }, [editTarget]);

  /** Closes the dialog and puts focus somewhere sensible. */
  function closeDelete(focusTrigger: boolean) {
    setDeleteTarget(null);
    if (focusTrigger) {
      // Error or dismissal: the row still exists - return to its
      // Delete button once it is enabled again (see the effect above).
      refocusTriggerRef.current = true;
    } else {
      // Success: the row will disappear and the refresh will swap in
      // the loading view - focus the FRESH heading once that settles.
      refocusHeadingRef.current = true;
    }
  }

  async function handleCreate(input: CourseFormInput) {
    setBusy(true);
    setMessage(null);
    try {
      const created = await createCourse({
        title: input.title,
        description: input.description,
        capacity: input.capacity,
      });
      refresh();
      setCreateFormKey((key) => key + 1); // reset the form fields
      setMessage({
        tone: "success",
        text: `Course "${created.title}" created as a draft. Publish it from the table when it is ready.`,
      });
    } catch (error) {
      setMessage({ tone: "error", text: describeError(error) });
    } finally {
      setBusy(false);
    }
  }

  async function handleEditSave(input: CourseFormInput) {
    if (editTarget === null) {
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const updated = await updateCourse(editTarget.id, {
        title: input.title,
        description: input.description,
        capacity: input.capacity,
        status: input.status,
      });
      refresh();
      setEditTarget(null);
      setMessage({
        tone: "success",
        text: `Course "${updated.title}" updated.`,
      });
    } catch (error) {
      // Rule 7 (capacity below active enrollments) arrives here as a
      // 409 with the API's precise message.
      setMessage({ tone: "error", text: describeError(error) });
    } finally {
      setBusy(false);
    }
  }

  async function handlePublishToggle(course: Course) {
    setBusy(true);
    setMessage(null);
    try {
      const updated = await updateCourse(course.id, {
        title: course.title,
        description: course.description,
        capacity: course.capacity,
        status: course.status === "published" ? "draft" : "published",
      });
      refresh();
      setMessage({
        tone: "success",
        text: `"${updated.title}" is now ${updated.status}.`,
      });
    } catch (error) {
      setMessage({ tone: "error", text: describeError(error) });
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (deleteTarget === null) {
      return;
    }
    setBusy(true);
    setMessage(null);
    const title = deleteTarget.title;
    try {
      await deleteCourse(deleteTarget.id);
      refresh();
      setMessage({ tone: "success", text: `Course "${title}" deleted.` });
      closeDelete(false);
    } catch (error) {
      // Rule 6 (active enrollments) arrives here as a 409.
      setMessage({ tone: "error", text: describeError(error) });
      closeDelete(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h1>Manage courses</h1>

      <StatusMessage tone={message?.tone ?? "info"}>
        {message?.text ?? ""}
      </StatusMessage>

      {loading ? (
        <StatusMessage>Loading courses…</StatusMessage>
      ) : error !== null ? (
        <StatusMessage tone="error">
          Something went wrong: {error}
        </StatusMessage>
      ) : (
        <>
          {editTarget === null ? (
            <section aria-labelledby="create-heading">
              <h2 id="create-heading">Create a course</h2>
              <CourseForm
                key={`create-${createFormKey}`}
                headingId="create-heading"
                submitLabel="Create course"
                pending={busy}
                onSubmit={handleCreate}
              />
              <p className="form-hint">
                New courses start as drafts - publish them from the
                table below when they are ready.
              </p>
            </section>
          ) : (
            <section aria-labelledby="edit-heading">
              <h2 id="edit-heading" ref={editHeadingRef} tabIndex={-1}>
                Edit course: {editTarget.title}
              </h2>
              <CourseForm
                key={`edit-${editTarget.id}`}
                headingId="edit-heading"
                initial={editTarget}
                submitLabel="Save changes"
                pending={busy}
                onSubmit={handleEditSave}
                onCancel={() => setEditTarget(null)}
              />
            </section>
          )}

          <section aria-labelledby="courses-heading">
            <h2 id="courses-heading" ref={coursesHeadingRef} tabIndex={-1}>
              All courses
            </h2>
            {courses.length === 0 ? (
              <p>No courses yet - create the first one above.</p>
            ) : (
              <table className="data-table">
                <caption>All courses - drafts and published</caption>
                <thead>
                  <tr>
                    <th scope="col">Title</th>
                    <th scope="col">Status</th>
                    <th scope="col">Seats</th>
                    <th scope="col">Created</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.map((course) => (
                    <tr key={course.id}>
                      <th scope="row">{course.title}</th>
                      <td>
                        <span
                          className={
                            course.status === "published"
                              ? "badge badge-published"
                              : "badge badge-draft"
                          }
                        >
                          {course.status}
                        </span>
                      </td>
                      <td>
                        <SeatBadge
                          taken={activeCounts.get(course.id) ?? 0}
                          capacity={course.capacity}
                        />
                      </td>
                      <td>{formatDate(course.createdAt)}</td>
                      <td className="row-actions">
                        <button
                          type="button"
                          onClick={() => setEditTarget(course)}
                          aria-label={`Edit ${course.title}`}
                          disabled={busy}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="button-secondary"
                          onClick={() => handlePublishToggle(course)}
                          aria-label={`${
                            course.status === "published"
                              ? "Unpublish"
                              : "Publish"
                          } ${course.title}`}
                          disabled={busy}
                        >
                          {course.status === "published"
                            ? "Unpublish"
                            : "Publish"}
                        </button>
                        <button
                          type="button"
                          className="button-danger"
                          onClick={(event) => {
                            // Remember WHICH button opened the dialog,
                            // so focus can return here on close.
                            deleteTriggerRef.current = event.currentTarget;
                            setDeleteTarget(course);
                          }}
                          aria-label={`Delete ${course.title}`}
                          disabled={busy}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          {deleteTarget !== null && (
            <ConfirmDialog
              title="Delete course"
              confirmLabel="Yes, delete it"
              pending={busy}
              onConfirm={handleDelete}
              onClose={() => closeDelete(true)}
            >
              Delete <strong>{deleteTarget.title}</strong> permanently?
              This cannot be undone. Courses with active enrollments
              cannot be deleted.
            </ConfirmDialog>
          )}
        </>
      )}
    </section>
  );
}
