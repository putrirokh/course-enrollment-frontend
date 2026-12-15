// Data hook for the course catalog (Task 10).
//
// Owns one concern: fetching ONE page of courses and reporting
// loading/error/empty state. Pages render with it; they never talk
// to the API layer directly.
//
// The trick worth understanding here is how "loading" works: there
// is NO loading flag set by hand. The hook stores WHICH page the
// loaded data belongs to, and "loading" simply means "the page you
// asked for is not the page you have". Derived state like this can't
// get stuck: a spinner never outlives its request, because the
// state can only settle to the requested page number.
//
// The `cancelled` flag handles fast page-clicking: a slow response
// for page 2 that lands after the user already clicked to page 3 is
// dropped instead of overwriting newer data.

import { useEffect, useState } from "react";

import { ApiError } from "../api/client";
import { listCourses } from "../api/courses";
import type { Course, CourseStatus } from "../types/api";

interface LoadedPage {
  page: number;
  courses: Course[];
  total: number;
  error: string | null;
}

export function useCourses(
  status: CourseStatus | undefined,
  page: number,
  limit: number,
) {
  // page 0 = "nothing loaded yet" - never a real page number, so the
  // first render is always a loading render.
  const [loaded, setLoaded] = useState<LoadedPage>({
    page: 0,
    courses: [],
    total: 0,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    listCourses({ status, limit, offset: (page - 1) * limit })
      .then((result) => {
        if (!cancelled) {
          setLoaded({
            page,
            courses: result.data,
            total: result.pagination.total,
            error: null,
          });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoaded({
            page,
            courses: [],
            total: 0,
            error:
              error instanceof ApiError
                ? error.message
                : "Unexpected error while loading courses.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [status, page, limit]);

  const loading = loaded.page !== page;
  // While loading, the PREVIOUS page's error would be stale - hide it.
  const error = loading ? null : loaded.error;
  const courses = loading ? [] : loaded.courses;
  const total = loading ? 0 : loaded.total;

  return {
    loading,
    error,
    courses,
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / limit)),
  };
}
