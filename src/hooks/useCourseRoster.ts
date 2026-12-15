// The roster of ONE course (Task 11): who is enrolled, how many
// seats are taken, and whether the logged-in student already has an
// active enrollment. The detail page derives everything it displays
// from this list, and calls refresh() after every enroll/cancel so
// the seat count stays truthful.
//
// HONEST LIMIT (documented on purpose - demo-scale): the API offers
// no "count active enrollments" endpoint and no status filter, so
// the seat count is computed from the FIRST 100 roster rows (the
// pagination cap). A course with more than 100 enrollment rows would
// show a wrong count. Flagged here so a future API change (or a v3
// endpoint) can replace the workaround.

import { useCallback, useEffect, useState } from "react";

import { ApiError } from "../api/client";
import { listCourseEnrollments } from "../api/courses";
import type { Enrollment } from "../types/api";

interface LoadedRoster {
  key: number;
  roster: Enrollment[];
  total: number;
  error: string | null;
}

export function useCourseRoster(courseId: string, studentId: string | null) {
  // refreshKey: bumped by refresh() to force a refetch. Like page in
  // useCourses, loading is DERIVED: "the roster you have is not the
  // roster you asked for".
  const [refreshKey, setRefreshKey] = useState(0);
  const [loaded, setLoaded] = useState<LoadedRoster>({
    key: -1,
    roster: [],
    total: 0,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    listCourseEnrollments(courseId, { limit: 100 })
      .then((page) => {
        if (!cancelled) {
          setLoaded({
            key: refreshKey,
            roster: page.data,
            total: page.pagination.total,
            error: null,
          });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoaded({
            key: refreshKey,
            roster: [],
            total: 0,
            error:
              error instanceof ApiError
                ? error.message
                : "Unexpected error while loading the roster.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [courseId, refreshKey]);

  const loading = loaded.key !== refreshKey;
  const roster = loading ? [] : loaded.roster;

  const refresh = useCallback(() => {
    setRefreshKey((key) => key + 1);
  }, []);

  const myEnrollment =
    studentId === null
      ? undefined
      : roster.find(
          (candidate) =>
            candidate.studentId === studentId &&
            candidate.status === "active",
        );

  return {
    loading,
    error: loading ? null : loaded.error,
    activeCount: roster.filter((row) => row.status === "active").length,
    myEnrollmentId: myEnrollment?.id ?? null,
    refresh,
  };
}
