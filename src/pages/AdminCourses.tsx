// Placeholder - Task 14 replaces this with the real admin page
// (course table, create/edit form, publish toggle, delete dialog).
// This route is wrapped in RequireAdmin, so only admins reach it.

import { usePageTitle } from "../hooks/usePageTitle";

export function AdminCourses() {
  usePageTitle("Admin - courses");
  return (
    <section>
      <h1>Admin: manage courses</h1>
      <p>
        Task 14 builds this page. You are seeing it because you are
        logged in as an admin.
      </p>
    </section>
  );
}
