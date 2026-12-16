// Task 17: the axe engine runs against EVERY page, in a meaningful
// state (data loaded, the right kind of user logged in). This is the
// automated half of the accessibility story: the linter checks the
// SOURCE, axe checks the RENDERED result, and the manual audits
// (Tasks 19-20) check the lived experience.
//
// Each test follows the same three beats:
// 1. arrange - fake API routes (+ seeded login, when the page needs
//    a user), then render the real route;
// 2. act - WAIT until the page has actually loaded its data (the
//    findBy* queries retry until the element appears), so axe judges
//    the finished page, not a loading skeleton;
// 3. assert - zero axe violations.

import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  ADMIN_USER,
  STUDENT_USER,
  makeCourse,
  makeEnrollment,
  mockApiRoutes,
  pageOf,
  renderPage,
  seedAuth,
} from "./helpers";
import { runAxe } from "./axe";

// The dev-only login probe is not part of the user-facing UI - it
// would add noise to every scan and fire its own requests. Mocking
// it to nothing keeps the tests about the real pages.
vi.mock("../components/DevAuthPanel", () => ({ DevAuthPanel: () => null }));

describe("Every page under axe (Task 17)", () => {
  it("catalog: guest, data loaded, pagination visible", async () => {
    mockApiRoutes([
      {
        path: "/api/courses",
        body: pageOf(
          [makeCourse({ id: "c-1" }), makeCourse({ id: "c-2" })],
          // total 10 -> "page 1 of 2" -> the Pagination landmark renders
          10,
        ),
      },
    ]);
    const { container } = renderPage("/courses");

    // Wait for the loaded state, not the loading state.
    expect(
      await screen.findByText(
        "Found 10 published courses. Showing page 1 of 2.",
      ),
    ).toBeInTheDocument();

    expect(await runAxe(container)).toHaveNoViolations();
  });

  it("course detail: student with a profile, not yet enrolled", async () => {
    seedAuth(STUDENT_USER, "student-1");
    mockApiRoutes([
      { path: "/api/auth/me", body: STUDENT_USER },
      { path: "/api/courses/c-1", body: makeCourse({ id: "c-1" }) },
      {
        path: "/api/courses/c-1/enrollments",
        body: pageOf([
          // One OTHER student's active enrollment -> 1 of 30 seats.
          makeEnrollment({
            id: "e-9",
            studentId: "student-9",
            courseId: "c-1",
            status: "active",
          }),
        ]),
      },
    ]);
    const { container } = renderPage("/courses/c-1");

    expect(
      await screen.findByRole("button", { name: "Enroll" }),
    ).toBeInTheDocument();
    expect(await screen.findByText("1 of 30 seats taken")).toBeInTheDocument();

    expect(await runAxe(container)).toHaveNoViolations();
  });

  it("login: guest", async () => {
    const { container } = renderPage("/login");

    expect(
      screen.getByRole("heading", { name: "Log in" }),
    ).toBeInTheDocument();

    expect(await runAxe(container)).toHaveNoViolations();
  });

  it("profile: student without a profile yet", async () => {
    seedAuth(STUDENT_USER);
    mockApiRoutes([{ path: "/api/auth/me", body: STUDENT_USER }]);
    const { container } = renderPage("/profile");

    expect(
      screen.getByRole("heading", { name: "Profile" }),
    ).toBeInTheDocument();

    expect(await runAxe(container)).toHaveNoViolations();
  });

  it("my enrollments: student with one active and one cancelled row", async () => {
    seedAuth(STUDENT_USER, "student-1");
    mockApiRoutes([
      { path: "/api/auth/me", body: STUDENT_USER },
      {
        path: "/api/enrollments",
        body: pageOf([
          makeEnrollment({ id: "e-1", courseId: "c-1", status: "active" }),
          makeEnrollment({
            id: "e-2",
            courseId: "c-2",
            status: "cancelled",
            cancelledAt: "2026-12-10T09:00:00.000Z",
          }),
        ]),
      },
      {
        path: "/api/courses",
        body: pageOf([
          makeCourse({ id: "c-1" }),
          makeCourse({
            id: "c-2",
            title: "TypeScript Fundamentals",
            description: "",
            capacity: 20,
          }),
        ]),
      },
    ]);
    const { container } = renderPage("/my-enrollments");

    // The table is named by its caption - finding it by role AND name
    // doubles as a check that the caption really names it.
    expect(
      await screen.findByRole("table", { name: "Your enrollments" }),
    ).toBeInTheDocument();

    expect(await runAxe(container)).toHaveNoViolations();
  });

  it("admin courses: admin, three courses, one seat taken", async () => {
    seedAuth(ADMIN_USER);
    mockApiRoutes([
      { path: "/api/auth/me", body: ADMIN_USER },
      {
        path: "/api/courses",
        body: pageOf([
          makeCourse({ id: "c-1" }),
          makeCourse({
            id: "c-2",
            title: "TypeScript Fundamentals",
            description: "",
            capacity: 20,
          }),
          makeCourse({
            id: "c-3",
            title: "Advanced React Patterns",
            description: "",
            capacity: 20,
            status: "draft",
          }),
        ]),
      },
      {
        path: "/api/enrollments",
        body: pageOf([
          makeEnrollment({ id: "e-3", courseId: "c-1", status: "active" }),
        ]),
      },
    ]);
    const { container } = renderPage("/admin/courses");

    expect(
      await screen.findByRole("table", {
        name: "All courses - drafts and published",
      }),
    ).toBeInTheDocument();

    expect(await runAxe(container)).toHaveNoViolations();
  });

  it("404 page: any unknown address", async () => {
    const { container } = renderPage("/no-such-page");

    expect(
      screen.getByRole("heading", { name: "Page not found" }),
    ).toBeInTheDocument();

    expect(await runAxe(container)).toHaveNoViolations();
  });
});
