// An INLINE confirmation for destructive actions (Task 12).
//
// The browser's confirm() popup is a poor fit for accessibility:
// screen readers announce it unpredictably, it cannot be styled, and
// it freezes the page's flow. This component instead swaps the
// trigger button for a small inline question with two real buttons -
// a pattern screen readers handle like any other content.
//
// Focus rules (WCAG 2.4.3):
// - OPENING: focus lands on the CONFIRM button. The user just
//   expressed intent; hearing "Yes, cancel it, button" confirms the
//   swap actually happened.
// - DISMISSING (Escape or "Keep it"): focus returns to the trigger
//   button, where the user came from.
//
// Outcome feedback is NOT handled here: onConfirm is async and the
// PAGE reports success/error in its live region.

import { useEffect, useRef, useState, type KeyboardEvent } from "react";

interface InlineConfirmProps {
  /** The trigger's label, e.g. "Cancel enrollment". */
  label: string;
  /** The visible question, e.g. "Cancel your enrollment in SQL?" */
  question: string;
  confirmLabel?: string;
  dismissLabel?: string;
  /** Shown on the confirm button while the action is running. */
  pending?: boolean;
  onConfirm: () => void | Promise<void>;
}

export function InlineConfirm({
  label,
  question,
  confirmLabel = "Yes, confirm",
  dismissLabel = "Keep it",
  pending = false,
  onConfirm,
}: InlineConfirmProps) {
  const [confirming, setConfirming] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  // Flag so the effect knows WHEN to refocus the trigger: only after
  // a dismissal, never on the component's first render. (A ref, not
  // state - it must not cause a render.)
  const returnFocusAfterDismiss = useRef(false);

  useEffect(() => {
    if (confirming) {
      confirmRef.current?.focus();
    } else if (returnFocusAfterDismiss.current) {
      returnFocusAfterDismiss.current = false;
      // Runs after the commit, so the trigger is mounted again.
      triggerRef.current?.focus();
    }
  }, [confirming]);

  function dismiss() {
    returnFocusAfterDismiss.current = true;
    setConfirming(false);
  }

  // Escape is the expected undo for a popped-up context. Attached to
  // BOTH buttons below: keyboard events originate from the focused
  // button, so the handler belongs there - not on the static wrapper
  // span (the a11y linter rightly objects to handlers on elements
  // that cannot receive focus).
  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "Escape") {
      dismiss();
    }
  }

  if (!confirming) {
    return (
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setConfirming(true)}
      >
        {label}
      </button>
    );
  }

  return (
    <span className="inline-confirm">
      <span className="inline-confirm-question">{question}</span>
      <button
        ref={confirmRef}
        type="button"
        className="button-danger"
        onClick={() => {
          setConfirming(false);
          void onConfirm();
        }}
        onKeyDown={handleKeyDown}
        disabled={pending}
      >
        {pending ? "Working…" : confirmLabel}
      </button>
      <button
        type="button"
        className="button-secondary"
        onClick={dismiss}
        onKeyDown={handleKeyDown}
      >
        {dismissLabel}
      </button>
    </span>
  );
}
