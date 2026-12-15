// The shared create/edit course form (Task 14).
//
// Second consumer of the login page's validation pattern: real
// labels, client-side checks first, field errors linked via
// aria-describedby + aria-invalid, and a focused error summary.
// The PARENT controls the form's identity via `key` (remounting it
// resets all fields when switching target or after a successful
// create). In edit mode a "Published" checkbox maps to the status
// field; creation always starts as a draft (the API's rule).
//
// The heading lives in the PARENT (so its text can switch between
// "Create a course" and "Edit course: X"); the form points to it
// with aria-labelledby.

import { useEffect, useRef, useState, type FormEvent } from "react";

import type { Course, CourseStatus } from "../types/api";

export interface CourseFormInput {
  title: string;
  description: string;
  capacity: number;
  /** Present only in edit mode; creation is always a draft. */
  status?: CourseStatus;
}

interface CourseFormProps {
  headingId: string;
  submitLabel: string;
  initial?: Course;
  pending?: boolean;
  onSubmit: (input: CourseFormInput) => void | Promise<void>;
  onCancel?: () => void;
}

interface FieldErrors {
  title?: string;
  capacity?: string;
}

export function CourseForm({
  headingId,
  submitLabel,
  initial,
  pending = false,
  onSubmit,
  onCancel,
}: CourseFormProps) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(
    initial?.description ?? "",
  );
  const [capacity, setCapacity] = useState(
    initial === undefined ? "" : String(initial.capacity),
  );
  const [published, setPublished] = useState(
    initial?.status === "published",
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const summaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (errors.title !== undefined || errors.capacity !== undefined) {
      summaryRef.current?.focus();
    }
  }, [errors]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: FieldErrors = {};
    if (title.trim() === "") {
      nextErrors.title = "Enter a course title.";
    }
    const parsedCapacity = Number(capacity);
    if (
      capacity.trim() === "" ||
      !Number.isInteger(parsedCapacity) ||
      parsedCapacity < 1
    ) {
      nextErrors.capacity =
        "Enter the number of seats as a whole number of 1 or more.";
    }
    setErrors(nextErrors);
    if (nextErrors.title !== undefined || nextErrors.capacity !== undefined) {
      return; // the effect moves focus to the summary
    }
    void onSubmit({
      title: title.trim(),
      description: description.trim(),
      capacity: parsedCapacity,
      ...(initial !== undefined
        ? { status: published ? ("published" as CourseStatus) : ("draft" as CourseStatus) }
        : {}),
    });
  }

  const hasErrors =
    errors.title !== undefined || errors.capacity !== undefined;

  return (
    <form onSubmit={handleSubmit} noValidate aria-labelledby={headingId}>
      {hasErrors && (
        <div className="error-summary" ref={summaryRef} tabIndex={-1}>
          <h3>There is a problem</h3>
          <ul>
            {errors.title !== undefined && (
              <li>
                <a
                  href="#course-title"
                  onClick={(event) => {
                    event.preventDefault();
                    document.getElementById("course-title")?.focus();
                  }}
                >
                  {errors.title}
                </a>
              </li>
            )}
            {errors.capacity !== undefined && (
              <li>
                <a
                  href="#course-capacity"
                  onClick={(event) => {
                    event.preventDefault();
                    document.getElementById("course-capacity")?.focus();
                  }}
                >
                  {errors.capacity}
                </a>
              </li>
            )}
          </ul>
        </div>
      )}

      <div className="form-field">
        <label htmlFor="course-title">Title</label>
        {errors.title !== undefined && (
          <p id="course-title-error" className="field-error">
            {errors.title}
          </p>
        )}
        <input
          id="course-title"
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          autoComplete="off"
          aria-invalid={errors.title !== undefined}
          aria-describedby={
            errors.title !== undefined ? "course-title-error" : undefined
          }
        />
      </div>

      <div className="form-field">
        <label htmlFor="course-description">
          Description <span className="form-optional">(optional)</span>
        </label>
        <textarea
          id="course-description"
          rows={3}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </div>

      <div className="form-field">
        <label htmlFor="course-capacity">Capacity (seats)</label>
        {errors.capacity !== undefined && (
          <p id="course-capacity-error" className="field-error">
            {errors.capacity}
          </p>
        )}
        <input
          id="course-capacity"
          type="number"
          min={1}
          step={1}
          value={capacity}
          onChange={(event) => setCapacity(event.target.value)}
          aria-invalid={errors.capacity !== undefined}
          aria-describedby={
            errors.capacity !== undefined
              ? "course-capacity-error"
              : undefined
          }
        />
      </div>

      {initial !== undefined && (
        <div className="form-field form-checkbox">
          <input
            id="course-published"
            type="checkbox"
            checked={published}
            onChange={(event) => setPublished(event.target.checked)}
          />
          <label htmlFor="course-published">
            Published - students can enroll
          </label>
        </div>
      )}

      <div className="form-actions">
        <button type="submit" disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </button>
        {onCancel !== undefined && (
          <button
            type="button"
            className="button-secondary"
            onClick={onCancel}
          >
            Cancel editing
          </button>
        )}
      </div>
    </form>
  );
}
