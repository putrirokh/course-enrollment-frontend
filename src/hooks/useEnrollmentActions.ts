// The enroll/cancel actions with shared "pending" state (Task 11).
//
// The hook tracks WHICH action is running so buttons can disable
// themselves and show progress ("Enrolling…" / "Cancelling…").
// Errors are deliberately NOT swallowed: they propagate to the
// component, which knows how to display them (live region) and
// refresh the roster - the hook stays dumb, the page stays in
// control of the feedback.

import { useCallback, useState } from "react";

import { cancelEnrollment, enroll } from "../api/enrollments";
import type { EnrollmentInput } from "../types/api";

export type EnrollmentAction = "enroll" | "cancel";

export function useEnrollmentActions() {
  const [pending, setPending] = useState<EnrollmentAction | null>(null);

  const enrollIn = useCallback(
    async (input: EnrollmentInput): Promise<void> => {
      setPending("enroll");
      try {
        await enroll(input);
      } finally {
        setPending(null);
      }
    },
    [],
  );

  const cancelOne = useCallback(
    async (enrollmentId: string): Promise<void> => {
      setPending("cancel");
      try {
        await cancelEnrollment(enrollmentId);
      } finally {
        setPending(null);
      }
    },
    [],
  );

  return { pending, enrollIn, cancelOne };
}
