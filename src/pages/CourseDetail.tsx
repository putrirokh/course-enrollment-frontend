// Placeholder - Task 11 replaces this with the real course detail
// page (fetch by id, enroll/cancel actions, seat count). The route is
// already dynamic: the id from the address bar is shown to prove the
// route works.

import { useParams } from "react-router-dom";

import { usePageTitle } from "../hooks/usePageTitle";

export function CourseDetail() {
  const { id } = useParams();
  usePageTitle("Course detail");
  return (
    <section>
      <h1>Course detail</h1>
      <p>
        Task 11 builds this page. The id in the address is:{" "}
        <code>{id}</code>
      </p>
    </section>
  );
}
