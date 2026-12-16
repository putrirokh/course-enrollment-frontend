// Helpers for rendering REAL pages against a FAKE API (Tasks 17-18).
//
// The pages get everything they get in the browser: the full route
// table (App), the auth provider, and data arriving from "the
// network". Only three things are fake:
// - fetch is replaced by a function that answers from a route table
//   (see mockApiRoutes) - no server, no delay, deterministic data;
// - the router is a MemoryRouter - it navigates in memory, since a
//   test has no address bar;
// - the logged-in user is seeded into localStorage - exactly where
//   the AuthProvider restores it from in the real app.

import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, vi } from "vitest";

import App from "../App";
// NOTE: the file is AuthProvider.tsx (renamed in Task 17). It used to
// be AuthContext.tsx, which differed from authContext.ts only by
// letter case - on a case-insensitive filesystem like Windows that
// ambiguity made vitest load the WRONG file (the raw context instead
// of the provider). Names that differ only in case are a landmine.
import { AuthProvider } from "../context/AuthProvider";
import type {
  Course,
  Enrollment,
  Paginated,
  PublicUser,
  Student,
} from "../types/api";

// ---- canned users -----------------------------------------------------

export const STUDENT_USER: PublicUser = {
  id: "user-1",
  name: "Sam Student",
  email: "sam@example.com",
  role: "student",
  createdAt: "2026-01-01T00:00:00.000Z",
};

export const ADMIN_USER: PublicUser = {
  id: "user-2",
  name: "Ada Admin",
  email: "ada@example.com",
  role: "admin",
  createdAt: "2026-01-01T00:00:00.000Z",
};

// ---- data builders ----------------------------------------------------

export function makeCourse(overrides: Partial<Course> = {}): Course {
  return {
    id: "c-1",
    title: "Introduction to SQL",
    description: "Relational databases from first principles.",
    capacity: 30,
    status: "published",
    createdAt: "2026-12-01T09:00:00.000Z",
    ...overrides,
  };
}

export function makeEnrollment(
  overrides: Partial<Enrollment> = {},
): Enrollment {
  return {
    id: "e-1",
    studentId: "student-1",
    courseId: "c-1",
    status: "active",
    createdAt: "2026-12-05T10:00:00.000Z",
    cancelledAt: null,
    ...overrides,
  };
}

/** Wrap rows in the pagination envelope every list endpoint uses. */
export function pageOf<T>(data: T[], total: number = data.length): Paginated<T> {
  return { data, pagination: { total, limit: 100, offset: 0 } };
}

export function makeStudent(overrides: Partial<Student> = {}): Student {
  return {
    id: "student-1",
    name: "Sam Student",
    email: "sam@example.com",
    ...overrides,
  };
}

// ---- the fake API -----------------------------------------------------

export interface MockRoute {
  /** HTTP method; defaults to GET. */
  method?: string;
  /** Path WITHOUT the query string, e.g. "/api/courses". */
  path: string;
  /**
   * The JSON body to answer with. A FUNCTION is also allowed: it runs
   * at request time, which is how a journey models server-side state
   * changes - e.g. a mocked POST that appends a row, so the NEXT GET
   * (the page's refresh) sees it, exactly like a real server.
   */
  body: unknown;
  /** HTTP status; defaults to 200. */
  status?: number;
}

/**
 * Replace global fetch with a router over `routes`. The app's client
 * builds URLs like "/api/courses?limit=9&offset=0" - the mock matches
 * on the pathname only, so query strings are ignored. An unmatched
 * request throws, so tests fail loudly instead of hanging.
 */
export function mockApiRoutes(routes: MockRoute[]): void {
  const fetchMock = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      const method = (init?.method ?? "GET").toUpperCase();
      const parsed = new URL(url, "http://localhost.test");
      for (const route of routes) {
        if ((route.method ?? "GET").toUpperCase() !== method) {
          continue;
        }
        if (route.path !== parsed.pathname) {
          continue;
        }
        const body =
          typeof route.body === "function"
            ? (route.body as () => unknown)()
            : route.body;
        // 204 (and 304) must carry NO body - the Response constructor
        // throws otherwise, exactly like a real server's behavior.
        const payload =
          route.status === 204 || route.status === 304
            ? null
            : JSON.stringify(body);
        return new Response(payload, {
          status: route.status ?? 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      throw new Error(
        `No mock route matched ${method} ${parsed.pathname}${parsed.search}`,
      );
    },
  );
  vi.stubGlobal("fetch", fetchMock);
}

// ---- auth seeding -----------------------------------------------------

const STORAGE_KEY = "course-enrollment.auth";

/**
 * Pretend the browser remembers a login: seed the same localStorage
 * key the AuthProvider restores from on startup. `studentId` is the
 * bridge between user and student records (null = no profile yet).
 */
export function seedAuth(
  user: PublicUser,
  studentId: string | null = null,
): void {
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ token: "test-token", user, studentId }),
  );
}

// ---- page rendering ---------------------------------------------------

/** Render a real route of the app: provider + fake router + routes. */
export function renderPage(route: string) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[route]}>
        <App />
      </MemoryRouter>
    </AuthProvider>,
  );
}

// Teardown for every test file that imports this helper: between
// tests, forget the seeded login and un-stub fetch.
afterEach(() => {
  window.localStorage.clear();
  vi.unstubAllGlobals();
});
