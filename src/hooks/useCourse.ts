// Data hook for ONE course, addressed by its id (Task 11).
//
// Same derived-loading pattern as useCourses: "loading" simply means
// the id you asked for is not the id the loaded data belongs to. A
// 404 is its own outcome (notFound) - the page renders a friendly
// "course not found" view instead of an error banner.

import { useEffect, useState } from "react";

import { ApiError } from "../api/client";
import { getCourse } from "../api/courses";
import type { Course } from "../types/api";

interface LoadedCourse {
  id: string | undefined;
  course: Course | null;
  notFound: boolean;
  error: string | null;
}

export function useCourse(id: string | undefined) {
  const [loaded, setLoaded] = useState<LoadedCourse>({
    id: undefined,
    course: null,
    notFound: false,
    error: null,
  });

  useEffect(() => {
    if (id === undefined) {
      // The route guarantees an id; nothing to fetch without one.
      return;
    }
    let cancelled = false;
    getCourse(id)
      .then((course) => {
        if (!cancelled) {
          setLoaded({ id, course, notFound: false, error: null });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          const notFound = error instanceof ApiError && error.status === 404;
          setLoaded({
            id,
            course: null,
            notFound,
            error: notFound
              ? null
              : error instanceof ApiError
                ? error.message
                : "Unexpected error while loading the course.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const loading = loaded.id !== id;
  return {
    loading,
    notFound: loading ? false : loaded.notFound,
    error: loading ? null : loaded.error,
    course: loading ? null : loaded.course,
  };
}
