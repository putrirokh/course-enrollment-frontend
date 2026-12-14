// /courses endpoints: the catalog everyone reads, and the admin's
// create/update/delete. Which calls need the admin token is the
// API's decision (rule 8) - from here every call simply carries the
// token that was set, and a non-admin gets a 403 ApiError back.

import { apiRequest, buildQuery, type PageParams } from "./client";

import type {
  Course,
  CourseInput,
  CourseStatus,
  CourseUpdates,
  Enrollment,
  Paginated,
} from "../types/api";

export interface CourseListOptions extends PageParams {
  /** Omit for "all courses"; set for one state only. */
  status?: CourseStatus;
}

/** GET /courses - the paginated catalog. */
export function listCourses(
  options: CourseListOptions = {},
): Promise<Paginated<Course>> {
  return apiRequest(
    `/courses${buildQuery({
      status: options.status,
      limit: options.limit,
      offset: options.offset,
    })}`,
  );
}

/** GET /courses/:id - one course, or a 404 ApiError. */
export function getCourse(id: string): Promise<Course> {
  return apiRequest(`/courses/${id}`);
}

/** POST /courses (admin) - new courses always start as "draft". */
export function createCourse(input: CourseInput): Promise<Course> {
  return apiRequest("/courses", { method: "POST", body: input });
}

/** PATCH /courses/:id (admin) - publish, edit, resize capacity. */
export function updateCourse(
  id: string,
  updates: CourseUpdates,
): Promise<Course> {
  return apiRequest(`/courses/${id}`, { method: "PATCH", body: updates });
}

/** DELETE /courses/:id (admin) - 204, empty body. 409 if anyone is enrolled. */
export function deleteCourse(id: string): Promise<void> {
  return apiRequest(`/courses/${id}`, { method: "DELETE" });
}

/** GET /courses/:id/enrollments - the roster (active AND cancelled rows). */
export function listCourseEnrollments(
  courseId: string,
  page: PageParams = {},
): Promise<Paginated<Enrollment>> {
  return apiRequest(
    `/courses/${courseId}/enrollments${buildQuery({
      limit: page.limit,
      offset: page.offset,
    })}`,
  );
}
