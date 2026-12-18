// Live smoke test for every function in src/api/ (Task 6).
//
// WHAT IT PROVES: all four endpoint modules, the HTTP client, token
// attachment, query-string building and error mapping all work
// against the REAL stack: Node -> Vite dev proxy -> Course
// Enrollment API.
//
// RUN IT (two servers must be up):
//   1. course-enrollment-api, with a THROWAWAY database so real dev data is
//      never touched (the seed runs, then this script creates and
//      deletes its own records):
//        DB_PATH=<path-to-fresh-file> npm run dev     (port 3000)
//   2. frontend:  npm run dev                         (port 5173)
//   3. npx tsx scripts/smoke-api.ts
//
// Exit code 0 = every check passed. Exit code 1 + a stack trace =
// the first check that failed.

import {
  ApiError,
  apiRequest,
  setApiBase,
  setApiToken,
} from "../src/api/client";
import {
  createCourse,
  deleteCourse,
  getCourse,
  listCourseEnrollments,
  listCourses,
  updateCourse,
} from "../src/api/courses";
import { getMe, login, register } from "../src/api/auth";
import { createStudent, listStudents } from "../src/api/students";
import {
  cancelEnrollment,
  enroll,
  listEnrollments,
} from "../src/api/enrollments";
import type { Course } from "../src/types/api";

const BASE = process.env.SMOKE_BASE_URL ?? "http://localhost:5173/api";
setApiBase(BASE);

let passed = 0;

function check(label: string, condition: boolean): void {
  if (!condition) {
    throw new Error(`FAILED: ${label}`);
  }
  passed += 1;
  console.log(`  ok - ${label}`);
}

/** Asserts the call throws an ApiError with exactly the expected status. */
async function expectApiError(
  label: string,
  status: number,
  call: () => Promise<unknown>,
): Promise<void> {
  try {
    await call();
  } catch (error) {
    check(
      label,
      error instanceof ApiError && error.status === status,
    );
    return;
  }
  throw new Error(
    `FAILED: ${label} - expected ApiError ${status}, but no error was thrown`,
  );
}

async function main(): Promise<void> {
  console.log(`Smoke-testing src/api against ${BASE}\n`);

  // -- client.ts, raw ---------------------------------------------------
  const health = await apiRequest<{ status: string }>("/health");
  check("GET /health", health.status === "ok");

  // -- auth -------------------------------------------------------------
  const stamp = Date.now();
  const registered = await register({
    name: "Smoke Tester",
    email: `smoke-${stamp}@example.com`,
    password: "smoke-password-123",
  });
  check("register -> role student", registered.user.role === "student");
  await expectApiError("register same email -> 409", 409, () =>
    register({
      name: "Smoke Tester",
      email: `smoke-${stamp}@example.com`,
      password: "smoke-password-123",
    }),
  );

  await expectApiError("wrong password -> 401", 401, () =>
    login({ email: "admin@example.com", password: "definitely-wrong" }),
  );

  await expectApiError("getMe with no token -> 401", 401, () => getMe());

  const admin = await login({
    email: "admin@example.com",
    password: "admin123456",
  });
  check("admin login -> token + admin role", admin.token.length > 0 && admin.user.role === "admin");
  setApiToken(admin.token);

  const me = await getMe();
  check("getMe with token -> same admin", me.email === "admin@example.com");

  // -- courses ----------------------------------------------------------
  const created = await createCourse({
    title: `Smoke course ${stamp}`,
    description: "Created by scripts/smoke-api.ts",
    capacity: 1,
  });
  check("createCourse (admin) -> draft", created.status === "draft");

  const published = await updateCourse(created.id, { status: "published" });
  check("updateCourse (admin) -> published", published.status === "published");

  await expectApiError("capacity 0 -> 400", 400, () =>
    updateCourse(created.id, { capacity: 0 }),
  );

  const catalogPage = await listCourses({ status: "published", limit: 5 });
  check(
    "listCourses(published, limit 5) includes it + envelope intact",
    catalogPage.data.some((course: Course) => course.id === created.id) &&
      catalogPage.pagination.limit === 5,
  );

  const fetched = await getCourse(created.id);
  check("getCourse -> same course, capacity 1", fetched.id === created.id && fetched.capacity === 1);

  // -- students ---------------------------------------------------------
  const student = await createStudent({
    name: "Smoke Student",
    email: `smoke-student-${stamp}@example.com`,
  });
  const students = await listStudents({ limit: 100 });
  check("createStudent + listStudents includes it", students.data.some((s) => s.id === student.id));

  // -- enrollments ------------------------------------------------------
  const enrollment = await enroll({ studentId: student.id, courseId: created.id });
  check("enroll -> active", enrollment.status === "active");

  await expectApiError("second active enrollment -> 409", 409, () =>
    enroll({ studentId: student.id, courseId: created.id }),
  );

  const mine = await listEnrollments({ studentId: student.id });
  check("listEnrollments by student -> exactly it", mine.data.length === 1 && mine.data[0]?.id === enrollment.id);

  const roster = await listCourseEnrollments(created.id);
  check("listCourseEnrollments by course -> same row", roster.data.length === 1 && roster.data[0]?.id === enrollment.id);

  const cancelled = await cancelEnrollment(enrollment.id);
  check("cancel -> cancelled", cancelled.status === "cancelled");

  await expectApiError("cancel again -> 409", 409, () =>
    cancelEnrollment(enrollment.id),
  );

  const reEnrolled = await enroll({ studentId: student.id, courseId: created.id });
  check("re-enroll after cancel -> new active row", reEnrolled.status === "active" && reEnrolled.id !== enrollment.id);

  // -- delete ------------------------------------------------------------
  // Case 1: a course with NO enrollment history deletes cleanly.
  const deletable = await createCourse({
    title: `Smoke deletable ${stamp}`,
    capacity: 5,
  });
  await deleteCourse(deletable.id);
  check("deleteCourse (admin) -> 204", true);
  await expectApiError("getCourse after delete -> 404", 404, () =>
    getCourse(deletable.id),
  );

  // Case 2: a course with CANCELLED-only enrollment history must also
  // delete cleanly (rule 6 blocks only ACTIVE enrollments). This
  // exact sequence used to answer a raw 500 - it is the bug the
  // smoke test found, since fixed in the API (docs/api-findings.md,
  // F-1). Kept here as the permanent regression check.
  const history = await createCourse({
    title: `Smoke history ${stamp}`,
    capacity: 5,
  });
  await updateCourse(history.id, { status: "published" });
  const historyEnrollment = await enroll({
    studentId: student.id,
    courseId: history.id,
  });
  await cancelEnrollment(historyEnrollment.id);
  await deleteCourse(history.id);
  check("deleteCourse with cancelled-only history -> 204", true);
  await expectApiError("getCourse after history delete -> 404", 404, () =>
    getCourse(history.id),
  );

  console.log(`\nAll ${passed} checks passed.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
