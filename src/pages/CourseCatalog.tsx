// The course catalog - the student's home page (Task 10).
//
// Shows PUBLISHED courses only: students cannot enroll in drafts
// (the API's rule 2), so the catalog does not even show them. All
// fetching lives in the useCourses hook; this file only decides what
// to RENDER for each state - loading, error, empty, results - and
// every state flows through the StatusMessage live region.

import { useSearchParams } from "react-router-dom";

import { CourseCard } from "../components/CourseCard";
import { Pagination } from "../components/Pagination";
import { StatusMessage } from "../components/StatusMessage";
import { useCourses } from "../hooks/useCourses";
import { usePageTitle } from "../hooks/usePageTitle";

const PAGE_SIZE = 9;

/** "?page=7" -> 7; missing, malformed or out-of-range -> page 1. */
function parsePage(raw: string | null): number {
  const parsed = Number(raw);
  return raw !== null && Number.isInteger(parsed) && parsed >= 1
    ? parsed
    : 1;
}

export function CourseCatalog() {
  usePageTitle("Courses");
  const [searchParams] = useSearchParams();
  const page = parsePage(searchParams.get("page"));

  const { loading, error, courses, total, pageCount } = useCourses(
    "published",
    page,
    PAGE_SIZE,
  );

  return (
    <section>
      <h1>Courses</h1>

      <StatusMessage tone={error !== null ? "error" : "info"}>
        {loading
          ? "Loading courses…"
          : error !== null
            ? `Something went wrong: ${error}`
            : total === 0
              ? "No published courses yet. Please check back soon!"
              : `Found ${total} published courses. Showing page ${page} of ${pageCount}.`}
      </StatusMessage>

      {!loading && error === null && total > 0 && (
        <ul className="course-list">
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </ul>
      )}

      {!loading && error === null && pageCount > 1 && (
        <Pagination
          page={page}
          pageCount={pageCount}
          hrefFor={(target) =>
            target === 1 ? "/courses" : `/courses?page=${target}`
          }
        />
      )}
    </section>
  );
}
