// The logged-in student's enrollment history (Task 12).
//
// Two independent lookups in one go: my enrollment rows AND the
// course catalog - enrollment records carry only a courseId, but the
// UI should show course TITLES, so we join them client-side into a
// Map (courseId -> title).
//
// HONEST LIMIT (demo-scale, same as the other roster hooks): the
// first 100 enrollments and the first 100 courses are used; more
// would need pagination-aware joining or an API-side join.

import { useCallback, useEffect, useState } from "react";

import { ApiError } from "../api/client";
import { listCourses } from "../api/courses";
import { listEnrollments } from "../api/enrollments";
import type { Enrollment } from "../types/api";

interface LoadedHistory {
  key: number;
  enrollments: Enrollment[];
  courseTitles: Map<string, string>;
  error: string | null;
}

export function useMyEnrollments(studentId: string | null) {
  const [refreshKey, setRefreshKey] = useState(0);
  const [loaded, setLoaded] = useState<LoadedHistory>({
    key: -1,
    enrollments: [],
    courseTitles: new Map(),
    error: null,
  });

  useEffect(() => {
    if (studentId === null) {
      // The page renders guidance instead of the list in this state.
      return;
    }
    let cancelled = false;
    Promise.all([
      listEnrollments({ studentId, limit: 100 }),
      listCourses({ limit: 100 }),
    ])
      .then(([enrollmentPage, coursePage]) => {
        if (!cancelled) {
          const courseTitles = new Map(
            coursePage.data.map((course) => [course.id, course.title]),
          );
          setLoaded({
            key: refreshKey,
            enrollments: enrollmentPage.data,
            courseTitles,
            error: null,
          });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoaded({
            key: refreshKey,
            enrollments: [],
            courseTitles: new Map(),
            error:
              error instanceof ApiError
                ? error.message
                : "Unexpected error while loading your enrollments.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [studentId, refreshKey]);

  const loading = loaded.key !== refreshKey;
  const refresh = useCallback(() => {
    setRefreshKey((key) => key + 1);
  }, []);

  return {
    loading,
    error: loading ? null : loaded.error,
    enrollments: loading ? [] : loaded.enrollments,
    courseTitles: loading ? new Map<string, string>() : loaded.courseTitles,
    refresh,
  };
}
