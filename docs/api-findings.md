# API findings

Issues in the Course Enrollment API discovered by this frontend's
testing. The frontend build treats `courses-api` as a separate,
untouched project - these findings are documented here and belong in
the API repo's issue tracker / fix cycle.

## F-1: Deleting a course with cancelled-only enrollment history returns HTTP 500

- **Discovered by:** `scripts/smoke-api.ts` (frontend live smoke test), 2026-12-14
- **Severity:** medium - admin action fails as an unhandled error instead of a designed response

### Reproduction

1. Create a course, publish it (admin), enroll a student.
2. Cancel the enrollment (the course now has ONE row, status `cancelled`).
3. `DELETE /courses/:id` (admin) → **HTTP 500** `{"error":"Internal server error"}`.

Expected per the API's README: rule 6 blocks deletion only while there are
**active** enrollments; cancelled rows are history that "no longer count
toward capacity" - so the delete should succeed (204).

### Root cause

- `src/data/db.ts` - `enrollments.courseId TEXT NOT NULL REFERENCES courses(id)`
  has no `ON DELETE CASCADE`, so SQLite rejects deleting a course that any
  enrollment row references.
- `src/routes/courses.ts` - the rule-6 guard checks only
  `countActiveEnrollments(course.id) > 0`, so the cancelled-history course
  passes the guard.
- `src/data/store.ts` `deleteCourseById()` runs a plain
  `DELETE FROM courses WHERE id = ?` - SQLite throws
  `FOREIGN KEY constraint failed`, which surfaces as a raw 500.

### Why the API's own tests missed it

The integration tests cover deleting a course with **no** enrollments (204)
and with **active** enrollments (409). The cancelled-history path - enroll,
cancel, delete - is the untested gap; the frontend smoke test hit it because
it exercises the full lifecycle in sequence.

### Suggested fixes (API repo's decision - pick one)

1. **Cascade:** `courseId TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE`
   - deletion also erases enrollment history. Simplest, but loses the audit trail.
2. **Store-level cleanup:** in `deleteCourseById`, delete the course's
   enrollment rows in the same transaction, then the course. Keeps the guard's
   "active-only blocks deletion" semantics; history of deleted courses goes away.
3. **Deliberate conflict:** extend rule 6 to return a designed
   `409 "course has enrollment history and cannot be deleted"` when ANY row
   references the course. No data changes; strictest reading of "history stays".

Any of the three removes the raw 500. Until one lands, the frontend's admin UI
(Task 14) should treat delete failures generically and this smoke test only
exercises the no-history delete path.
