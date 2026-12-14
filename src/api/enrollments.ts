// /enrollments endpoints: enroll, cancel, list.
//
// The business rules (published course, no duplicate active
// enrollment, capacity) are enforced by the API - our functions just
// pass the request through and the UI shows the 409 message when a
// rule rejects the action.

import { apiRequest, buildQuery, type PageParams } from "./client";

import type { Enrollment, EnrollmentInput, Paginated } from "../types/api";

export interface EnrollmentListOptions extends PageParams {
  studentId?: string;
  courseId?: string;
}

/** POST /enrollments - or a 404/409 ApiError when a rule says no. */
export function enroll(input: EnrollmentInput): Promise<Enrollment> {
  return apiRequest("/enrollments", { method: "POST", body: input });
}

/**
 * POST /enrollments/:id/cancel - POST, not DELETE: cancelling keeps
 * the record as history (status "cancelled"), it erases nothing.
 */
export function cancelEnrollment(id: string): Promise<Enrollment> {
  return apiRequest(`/enrollments/${id}/cancel`, { method: "POST" });
}

/** GET /enrollments - filter by student, by course, or both. */
export function listEnrollments(
  options: EnrollmentListOptions = {},
): Promise<Paginated<Enrollment>> {
  return apiRequest(
    `/enrollments${buildQuery({
      studentId: options.studentId,
      courseId: options.courseId,
      limit: options.limit,
      offset: options.offset,
    })}`,
  );
}
