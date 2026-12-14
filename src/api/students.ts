// /students endpoints.
//
// A Student is the enrollment-system's identity - separate from a
// logged-in User (the API's known v3 gap). The frontend bridges the
// two in Task 11: after login, the user creates their Student record
// here and the app remembers its id.

import { apiRequest, buildQuery, type PageParams } from "./client";

import type { Paginated, Student, StudentInput } from "../types/api";

/** GET /students - paginated. */
export function listStudents(page: PageParams = {}): Promise<Paginated<Student>> {
  return apiRequest(
    `/students${buildQuery({ limit: page.limit, offset: page.offset })}`,
  );
}

/** POST /students - duplicate email fails with a 409 ApiError. */
export function createStudent(input: StudentInput): Promise<Student> {
  return apiRequest("/students", { method: "POST", body: input });
}
