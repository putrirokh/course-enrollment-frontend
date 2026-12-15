// Data hook for the admin course table (Task 14): ALL courses plus
// every course's ACTIVE enrollment count.
//
// The counts come from one /enrollments request (all rows), grouped
// client-side per courseId - far cheaper than one roster request per
// course. refresh() re-runs both after every mutation.
//
// HONEST LIMIT (demo-scale): the first 100 courses and the first
// 100 enrollment rows; beyond that the table or counts would be
// truncated. Same caveat as the other roster hooks.

import { useCallback, useEffect, useState } from "react";

import { ApiError } from "../api/client";
import { listCourses } from "../api/courses";
import { listEnrollments } from "../api/enrollments";
import type { Course } from "../types/api";

interface LoadedAdminData {
  key: number;
  courses: Course[];
  activeCounts: Map<string, number>;
  error: string | null;
}

export function useAdminCourses() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [loaded, setLoaded] = useState<LoadedAdminData>({
    key: -1,
    courses: [],
    activeCounts: new Map(),
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      listCourses({ limit: 100 }),
      listEnrollments({ limit: 100 }),
    ])
      .then(([coursePage, enrollmentPage]) => {
        if (!cancelled) {
          const activeCounts = new Map<string, number>();
          for (const row of enrollmentPage.data) {
            if (row.status === "active") {
              activeCounts.set(
                row.courseId,
                (activeCounts.get(row.courseId) ?? 0) + 1,
              );
            }
          }
          setLoaded({
            key: refreshKey,
            courses: coursePage.data,
            activeCounts,
            error: null,
          });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoaded({
            key: refreshKey,
            courses: [],
            activeCounts: new Map(),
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
  }, [refreshKey]);

  const loading = loaded.key !== refreshKey;
  const refresh = useCallback(() => {
    setRefreshKey((key) => key + 1);
  }, []);

  return {
    loading,
    error: loading ? null : loaded.error,
    courses: loading ? [] : loaded.courses,
    activeCounts: loading ? new Map<string, number>() : loaded.activeCounts,
    refresh,
  };
}
