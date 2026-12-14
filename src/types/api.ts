// The shapes of everything that crosses the network between this app
// and the Course Enrollment API.
//
// WHY A HAND-WRITTEN COPY?
// The API is a separate project in a separate repository, so we
// cannot import its types. Instead we mirror only the shapes a
// CLIENT actually sees - and TypeScript then checks our code against
// them. A typo like `course.capacitty` becomes a red underline before
// the app even runs.
//
// WHAT IS DELIBERATELY NOT HERE:
// - The User type WITH passwordHash - the hash never leaves the
//   server; clients only ever receive PublicUser.
// - Session / PageRequest - internal to the API, never sent to us.
//
// If the API's shapes change, this file is updated to match (its
// types.ts is the source of truth).

// ---- Status unions ---------------------------------------------------
//
// A "union type" allows ONE of a fixed list of values - nothing else.
// `status: "publshed"` or `status: 3` fails to compile; only the exact
// strings below are legal.

export type CourseStatus = "draft" | "published";

export type EnrollmentStatus = "active" | "cancelled";

export type UserRole = "admin" | "student";

// ---- Entities --------------------------------------------------------
//
// An "interface" describes the shape of an object: which fields exist
// and what type each has. These mirror the JSON the API returns.

export interface Course {
  id: string;
  title: string;
  description: string;
  /** Maximum number of ACTIVE enrollments (the API's rule 4). */
  capacity: number;
  status: CourseStatus;
  /** ISO 8601 timestamp string, e.g. "2026-12-14T10:00:00.000Z". */
  createdAt: string;
}

export interface Student {
  id: string;
  name: string;
  email: string;
}

export interface Enrollment {
  id: string;
  studentId: string;
  courseId: string;
  status: EnrollmentStatus;
  createdAt: string;
  /** null while the enrollment is active; set when cancelled. */
  cancelledAt: string | null;
}

/**
 * The client-safe shape of a logged-in user: everything EXCEPT the
 * password hash. This is what /auth/login and /auth/me return.
 */
export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

/** Successful register/login response: the bearer token + the user. */
export interface AuthResult {
  token: string;
  user: PublicUser;
}

// ---- Request inputs --------------------------------------------------
//
// What WE send to the API. A "?" field is optional - the caller may
// leave it out. The server validates all of this again (never trust
// the client), but these types make our calls correct BEFORE that.

/** POST /courses (admin) - new courses always start as "draft". */
export interface CourseInput {
  title: string;
  description?: string;
  capacity: number;
}

/** PATCH /courses/:id (admin) - any subset of the updatable fields. */
export interface CourseUpdates {
  title?: string;
  description?: string;
  capacity?: number;
  status?: CourseStatus;
}

/** POST /students. */
export interface StudentInput {
  name: string;
  email: string;
}

/** POST /enrollments. */
export interface EnrollmentInput {
  studentId: string;
  courseId: string;
}

/** POST /auth/login. */
export interface LoginInput {
  email: string;
  password: string;
}

/** POST /auth/register - password must be at least 8 characters. */
export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

// ---- Pagination envelope ---------------------------------------------
//
// EVERY list endpoint wraps its page in this envelope. The "T" makes
// the interface GENERIC: Paginated<Course> is the shape of a course
// list response, Paginated<Student> of a student list - same envelope,
// different contents. `total` counts EVERYTHING matching the filters,
// not just this page, so the UI can show "page 2 of 3" truthfully.

export interface Paginated<T> {
  data: T[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
  };
}

// ---- Errors -----------------------------------------------------------
//
// The API always answers failures as { "error": "human readable
// message" } with a 4xx/5xx status. Task 5's client.ts parses that
// into this normalized shape (and throws it), so UI code can catch
// ONE error type and show `message` to the user directly.

export interface ApiError {
  /** HTTP status code, e.g. 400, 401, 409. */
  status: number;
  /** The API's human-readable message - safe to display as-is. */
  message: string;
}
