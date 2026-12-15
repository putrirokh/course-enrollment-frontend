// One course in the catalog list (Task 10).
//
// The card's TITLE is the link (a generous click target, and the way
// screen-reader users see it in the links list), and it is a heading
// at the right level: the page's h1 is "Courses", so card titles are
// h2. Browsing by headings (NVDA+F7) then gives a per-course outline
// of the whole catalog.

import { Link } from "react-router-dom";

import type { Course } from "../types/api";

export function CourseCard({ course }: { course: Course }) {
  return (
    <li className="course-card">
      <h2 className="course-title">
        <Link to={`/courses/${course.id}`}>{course.title}</Link>
      </h2>
      {course.description !== "" && <p>{course.description}</p>}
      <p className="course-meta">Capacity: {course.capacity} seats</p>
    </li>
  );
}
