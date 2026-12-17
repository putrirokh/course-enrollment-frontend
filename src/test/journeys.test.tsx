// Task 18: journey tests - whole user stories, start to finish,
// driven the way a user drives them: typing into labeled fields,
// clicking real buttons. Task 17 asked "does every rendered page
// pass axe?"; this file asks "does every JOURNEY work, and does the
// user SEE and HEAR the outcome?" - the messages, and where focus
// lands after each step.
//
// Two ideas worth knowing:
// - user-event: simulates real keyboard/mouse input (focus, typing,
//   clicks), unlike fireEvent which only dispatches one event.
// - The fake API's route bodies can be FUNCTIONS: a mocked POST then
//   mutates the fake server's state, so the page's refresh GET sees
//   the change - exactly how a real backend behaves.

import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import {
  ADMIN_USER,
  STUDENT_USER,
  makeCourse,
  makeEnrollment,
  makeStudent,
  mockApiRoutes,
  pageOf,
  renderPage,
  seedAuth,
} from "./helpers";

describe("Login journey", () => {
  it("submitting empty shows the error summary and focus moves to it", async () => {
    const user = userEvent.setup();
    renderPage("/login");

    await user.click(screen.getByRole("button", { name: "Log in" }));

    // The summary lists every problem and received focus (WCAG form
    // pattern) - the summary DIV is document.activeElement, and its
    // content is the two problem links.
    expect(
      screen.getByRole("heading", { name: "There is a problem" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Enter your email address." }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Enter your password." }),
    ).toBeInTheDocument();
    expect(document.activeElement).toHaveTextContent(
      "Enter your email address.",
    );
  });

  it("wrong credentials show the API's message, focused", async () => {
    const user = userEvent.setup();
    mockApiRoutes([
      {
        method: "POST",
        path: "/api/auth/login",
        status: 401,
        body: { error: "Unknown email or wrong password. Please try again." },
      },
    ]);
    renderPage("/login");

    await user.type(screen.getByLabelText("Email"), "sam@example.com");
    await user.type(screen.getByLabelText("Password"), "not-the-password");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    const message = await screen.findByText(
      "Unknown email or wrong password. Please try again.",
    );
    expect(message).toHaveFocus();
  });

  it("guest at /admin/courses is bounced to login, then returned after logging in", async () => {
    const user = userEvent.setup();
    mockApiRoutes([
      { path: "/api/auth/me", body: ADMIN_USER },
      {
        method: "POST",
        path: "/api/auth/login",
        body: { token: "test-token", user: ADMIN_USER },
      },
      {
        path: "/api/courses",
        body: pageOf([makeCourse({ id: "c-1" })]),
      },
      { path: "/api/enrollments", body: pageOf([]) },
    ]);
    // A guest requesting the guarded page...
    renderPage("/admin/courses");

    // ...lands on the login page instead (the guard's redirect).
    expect(
      await screen.findByRole("heading", { name: "Log in" }),
    ).toBeInTheDocument();

    // Logging in returns them to the page they actually wanted.
    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(screen.getByLabelText("Password"), "admin-pass-123");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(
      await screen.findByRole("table", {
        name: "All courses - drafts and published",
      }),
    ).toBeInTheDocument();
  });
});

describe("Route-change focus (Task 22, M-1)", () => {
  it("initial page load does NOT move focus: the skip link stays first", async () => {
    mockApiRoutes([
      { path: "/api/courses", body: pageOf([makeCourse({ id: "c-1" })]) },
    ]);
    renderPage("/courses");

    await screen.findByRole("heading", { name: "Introduction to SQL" });

    expect(screen.getByRole("main")).not.toHaveFocus();
    expect(document.activeElement).toBe(document.body);
  });

  it('"/" serves the catalog directly - no redirect firing a focus move on first load', async () => {
    mockApiRoutes([
      { path: "/api/courses", body: pageOf([makeCourse({ id: "c-1" })]) },
    ]);
    renderPage("/");

    await screen.findByRole("heading", { name: "Introduction to SQL" });

    expect(screen.getByRole("main")).not.toHaveFocus();
    expect(document.activeElement).toBe(document.body);
  });

  it("following an in-app link moves focus to <main>", async () => {
    const user = userEvent.setup();
    mockApiRoutes([
      { path: "/api/courses", body: pageOf([makeCourse({ id: "c-1" })]) },
      { path: "/api/courses/c-1", body: makeCourse({ id: "c-1" }) },
      { path: "/api/courses/c-1/enrollments", body: pageOf([]) },
    ]);
    renderPage("/courses");

    await screen.findByRole("heading", { name: "Introduction to SQL" });

    await user.click(
      screen.getByRole("link", { name: "Introduction to SQL" }),
    );

    // The detail page's level-1 heading proves the navigation happened...
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Introduction to SQL",
      }),
    ).toBeInTheDocument();
    // ...and focus followed the user INTO the new page (the M-1 fix).
    expect(screen.getByRole("main")).toHaveFocus();
  });
});

describe("Profile journey", () => {
  it("creating a profile announces success and moves focus to the message", async () => {
    const user = userEvent.setup();
    seedAuth(STUDENT_USER); // logged in, studentId null
    mockApiRoutes([
      { path: "/api/auth/me", body: STUDENT_USER },
      {
        method: "POST",
        path: "/api/students",
        status: 201,
        body: makeStudent({ id: "student-5" }),
      },
    ]);
    renderPage("/profile");

    // Name and email are prefilled from the login - just submit.
    await user.click(screen.getByRole("button", { name: "Create profile" }));

    const message = await screen.findByText(
      "Profile created for Sam Student. You can now enroll in any published course.",
    );
    expect(message).toHaveFocus();
  });

  it("a duplicate email is adopted, not dead-ended (the 409 bridge)", async () => {
    const user = userEvent.setup();
    seedAuth(STUDENT_USER);
    mockApiRoutes([
      { path: "/api/auth/me", body: STUDENT_USER },
      {
        method: "POST",
        path: "/api/students",
        status: 409,
        body: { error: "A student with this email already exists." },
      },
      {
        path: "/api/students",
        body: pageOf([
          makeStudent({ id: "student-7", name: "Sam Student" }),
        ]),
      },
    ]);
    renderPage("/profile");

    await user.click(screen.getByRole("button", { name: "Create profile" }));

    const message = await screen.findByText(
      "You already have a student record (Sam Student) - it is now linked to your login.",
    );
    expect(message).toHaveFocus();
  });
});

describe("Enrollment journey", () => {
  it("enrolling succeeds: message, seats update, button becomes Cancel", async () => {
    const user = userEvent.setup();
    // The fake server's roster: one OTHER student's active enrollment.
    const roster = [
      makeEnrollment({ id: "e-9", studentId: "student-9" }),
    ];
    seedAuth(STUDENT_USER, "student-1");
    mockApiRoutes([
      { path: "/api/auth/me", body: STUDENT_USER },
      { path: "/api/courses/c-1", body: makeCourse({ id: "c-1" }) },
      { path: "/api/courses/c-1/enrollments", body: () => pageOf(roster) },
      {
        method: "POST",
        path: "/api/enrollments",
        status: 201,
        // The server-side effect: the new row joins the roster.
        body: () => {
          const created = makeEnrollment({
            id: "e-own",
            studentId: "student-1",
          });
          roster.push(created);
          return created;
        },
      },
    ]);
    renderPage("/courses/c-1");

    await user.click(await screen.findByRole("button", { name: "Enroll" }));

    expect(
      await screen.findByText("You are now enrolled in Introduction to SQL."),
    ).toBeInTheDocument();
    // The page refreshed: seats went 1 -> 2, and the button changed.
    expect(
      await screen.findByText("2 of 30 seats taken"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Cancel enrollment" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Enroll" })).toBeNull();
  });

  it("cancelling from My enrollments asks first, then succeeds", async () => {
    const user = userEvent.setup();
    // The fake server's history: this student's ACTIVE enrollment.
    const rows = [makeEnrollment({ id: "e-1", courseId: "c-1" })];
    seedAuth(STUDENT_USER, "student-1");
    mockApiRoutes([
      { path: "/api/auth/me", body: STUDENT_USER },
      { path: "/api/enrollments", body: () => pageOf(rows) },
      { path: "/api/courses", body: pageOf([makeCourse({ id: "c-1" })]) },
      {
        method: "POST",
        path: "/api/enrollments/e-1/cancel",
        // Cancelling keeps history: the row stays, status flips.
        body: () => {
          rows[0] = {
            ...rows[0],
            status: "cancelled",
            cancelledAt: "2026-12-16T09:00:00.000Z",
          };
          return rows[0];
        },
      },
    ]);
    renderPage("/my-enrollments");

    await user.click(await screen.findByRole("button", { name: "Cancel enrollment" }));
    // The INLINE confirm - a question with two real buttons.
    expect(
      screen.getByText("Cancel your enrollment in Introduction to SQL?"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Yes, cancel it" }));

    expect(
      await screen.findByText(
        "Your enrollment in Introduction to SQL has been cancelled.",
      ),
    ).toBeInTheDocument();
    // The row now shows history; the confirm flow is gone.
    expect(screen.getByText(/Cancelled/)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Cancel enrollment" }),
    ).toBeNull();
  });

  it("a full course shows a disabled 'Course full' button (rule 4)", async () => {
    seedAuth(STUDENT_USER, "student-1");
    mockApiRoutes([
      { path: "/api/auth/me", body: STUDENT_USER },
      {
        path: "/api/courses/c-1",
        body: makeCourse({ id: "c-1", capacity: 2 }),
      },
      {
        path: "/api/courses/c-1/enrollments",
        body: pageOf([
          makeEnrollment({ id: "e-9", studentId: "student-9" }),
          makeEnrollment({ id: "e-8", studentId: "student-8" }),
        ]),
      },
    ]);
    renderPage("/courses/c-1");

    expect(
      await screen.findByText("2 of 2 seats taken - this course is full"),
    ).toBeInTheDocument();
    const button = screen.getByRole("button", { name: "Course full" });
    expect(button).toBeDisabled();
  });

  it("a draft course offers no enrollment at all (rule 2)", async () => {
    seedAuth(STUDENT_USER, "student-1");
    mockApiRoutes([
      { path: "/api/auth/me", body: STUDENT_USER },
      {
        path: "/api/courses/c-1",
        body: makeCourse({ id: "c-1", status: "draft" }),
      },
      { path: "/api/courses/c-1/enrollments", body: pageOf([]) },
    ]);
    renderPage("/courses/c-1");

    expect(
      await screen.findByText(
        "This course has not been published yet, so enrollment is closed.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Enroll" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Cancel enrollment" }),
    ).toBeNull();
  });
});

describe("Admin journey", () => {
  it("creating a course announces it, resets the form, and adds the row", async () => {
    const user = userEvent.setup();
    const courses = [makeCourse({ id: "c-1" })];
    seedAuth(ADMIN_USER);
    mockApiRoutes([
      { path: "/api/auth/me", body: ADMIN_USER },
      { path: "/api/courses", body: () => pageOf(courses) },
      { path: "/api/enrollments", body: pageOf([]) },
      {
        method: "POST",
        path: "/api/courses",
        status: 201,
        body: () => {
          const created = makeCourse({
            id: "c-new",
            title: "TypeScript for Beginners",
            capacity: 15,
            status: "draft",
          });
          courses.push(created);
          return created;
        },
      },
    ]);
    renderPage("/admin/courses");

    await screen.findByRole("table", {
      name: "All courses - drafts and published",
    });
    await user.type(screen.getByLabelText("Title"), "TypeScript for Beginners");
    await user.type(screen.getByLabelText("Capacity (seats)"), "15");
    await user.click(screen.getByRole("button", { name: "Create course" }));

    expect(
      await screen.findByText(
        'Course "TypeScript for Beginners" created as a draft. Publish it from the table when it is ready.',
      ),
    ).toBeInTheDocument();
    // The form reset (the parent remounts it via `key`)...
    expect(screen.getByLabelText("Title")).toHaveValue("");
    // ...and the refresh added the row.
    expect(
      screen.getByText("TypeScript for Beginners"),
    ).toBeInTheDocument();
  });

  it("publishing a draft flips it to published with a confirmation", async () => {
    const user = userEvent.setup();
    const courses = [
      makeCourse({ id: "c-1" }),
      makeCourse({
        id: "c-3",
        title: "Advanced React Patterns",
        status: "draft",
      }),
    ];
    seedAuth(ADMIN_USER);
    mockApiRoutes([
      { path: "/api/auth/me", body: ADMIN_USER },
      { path: "/api/courses", body: () => pageOf(courses) },
      { path: "/api/enrollments", body: pageOf([]) },
      {
        method: "PATCH",
        path: "/api/courses/c-3",
        body: () => {
          courses[1] = { ...courses[1], status: "published" };
          return courses[1];
        },
      },
    ]);
    renderPage("/admin/courses");

    await user.click(
      await screen.findByRole("button", {
        name: "Publish Advanced React Patterns",
      }),
    );

    expect(
      await screen.findByText('"Advanced React Patterns" is now published.'),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("button", {
        name: "Unpublish Advanced React Patterns",
      }),
    ).toBeInTheDocument();
  });

  it("rule 6: deleting a course with active enrollments is refused", async () => {
    const user = userEvent.setup();
    seedAuth(ADMIN_USER);
    mockApiRoutes([
      { path: "/api/auth/me", body: ADMIN_USER },
      { path: "/api/courses", body: pageOf([makeCourse({ id: "c-1" })]) },
      {
        path: "/api/enrollments",
        body: pageOf([makeEnrollment({ id: "e-9", studentId: "student-9" })]),
      },
      {
        method: "DELETE",
        path: "/api/courses/c-1",
        status: 409,
        body: {
          error: "course has 1 active enrollment(s) and cannot be deleted",
        },
      },
    ]);
    renderPage("/admin/courses");

    await user.click(
      await screen.findByRole("button", { name: "Delete Introduction to SQL" }),
    );
    // The dialog opens, focus lands on the SAFE button...
    expect(
      await screen.findByRole("dialog", { name: "Delete course" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Keep it" })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Yes, delete it" }));

    // ...the dialog closes, the API's rule-6 message lands in the live
    // region, focus RETURNS to the trigger, and the row survives.
    expect(
      await screen.findByText(
        "course has 1 active enrollment(s) and cannot be deleted",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Delete Introduction to SQL" }),
    ).toHaveFocus();
    expect(screen.getByText("Introduction to SQL")).toBeInTheDocument();
  });

  it("deleting an unenrolled course succeeds and focus lands on the heading", async () => {
    const user = userEvent.setup();
    // Stateful fake server: DELETE removes the course, so the page's
    // refresh GET no longer returns it - like a real backend.
    const courses = [makeCourse({ id: "c-1" })];
    seedAuth(ADMIN_USER);
    mockApiRoutes([
      { path: "/api/auth/me", body: ADMIN_USER },
      { path: "/api/courses", body: () => pageOf(courses) },
      { path: "/api/enrollments", body: pageOf([]) },
      {
        method: "DELETE",
        path: "/api/courses/c-1",
        status: 204,
        body: () => {
          courses.length = 0;
          return null;
        },
      },
    ]);
    renderPage("/admin/courses");

    await user.click(
      await screen.findByRole("button", { name: "Delete Introduction to SQL" }),
    );
    await user.click(screen.getByRole("button", { name: "Yes, delete it" }));

    expect(
      await screen.findByText('Course "Introduction to SQL" deleted.'),
    ).toBeInTheDocument();
    // The refresh must SETTLE first - the heading refocus happens when
    // loading finishes, and the empty state only renders then.
    expect(
      await screen.findByText("No courses yet - create the first one above."),
    ).toBeInTheDocument();
    // The row (and its buttons) are gone...
    expect(screen.queryByText("Introduction to SQL")).toBeNull();
    // ...and focus went to the table heading, not to <body>.
    expect(
      screen.getByRole("heading", { name: "All courses" }),
    ).toHaveFocus();
  });

  it("rule 7: capacity below active enrollments is refused; the form keeps values", async () => {
    const user = userEvent.setup();
    seedAuth(ADMIN_USER);
    mockApiRoutes([
      { path: "/api/auth/me", body: ADMIN_USER },
      { path: "/api/courses", body: pageOf([makeCourse({ id: "c-1" })]) },
      {
        path: "/api/enrollments",
        body: pageOf([makeEnrollment({ id: "e-9", studentId: "student-9" })]),
      },
      {
        method: "PATCH",
        path: "/api/courses/c-1",
        status: 409,
        body: {
          error:
            "capacity cannot be lower than the number of active enrollments (1)",
        },
      },
    ]);
    renderPage("/admin/courses");

    await user.click(
      await screen.findByRole("button", { name: "Edit Introduction to SQL" }),
    );
    // The edit form opens focused on its heading and prefilled.
    const heading = screen.getByRole("heading", {
      name: "Edit course: Introduction to SQL",
    });
    expect(heading).toHaveFocus();
    expect(screen.getByLabelText("Title")).toHaveValue("Introduction to SQL");
    // jest-dom returns NUMBER inputs as numbers, not strings.
    expect(screen.getByLabelText("Capacity (seats)")).toHaveValue(30);
    expect(
      screen.getByRole("checkbox", { name: "Published - students can enroll" }),
    ).toBeChecked();

    await user.clear(screen.getByLabelText("Capacity (seats)"));
    await user.type(screen.getByLabelText("Capacity (seats)"), "1");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(
      await screen.findByText(
        "capacity cannot be lower than the number of active enrollments (1)",
      ),
    ).toBeInTheDocument();
    // Nothing was lost: the form is still open with the typed value.
    expect(screen.getByLabelText("Capacity (seats)")).toHaveValue(1);
  });
});
