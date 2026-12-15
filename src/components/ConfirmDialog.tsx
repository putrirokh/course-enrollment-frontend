// A real modal dialog (Task 14) - for destructive confirmations.
//
// The accessibility contract, in full:
// - role="dialog" with aria-modal="true", NAMED by its title
//   (aria-labelledby) and DESCRIBED by its message
//   (aria-describedby) - screen readers announce all three.
// - OPENING: focus lands on the NON-destructive button ("Keep it") -
//   an accidental Enter must never delete anything.
// - Tab / Shift+Tab are TRAPPED: focus cycles among the dialog's own
//   focusable elements. (Simplification, noted for the audit: the
//   background stays in the accessibility tree - aria-modal makes
//   most screen readers confine browsing to the dialog, and the trap
//   holds keyboard focus, but a full implementation would also set
//   `inert` on the background.)
// - Escape closes; clicking the backdrop closes.
// - CLOSING: the PAGE returns focus to the button that opened the
//   dialog (see AdminCourses' deleteTriggerRef).
//
// Outcome feedback is the page's job (live region), like every
// async action.

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";

const FOCUSABLE_SELECTOR =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

interface ConfirmDialogProps {
  title: string;
  /** The explanatory message, rendered under the title. */
  children: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  pending?: boolean;
}

export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  onConfirm,
  onClose,
  pending = false,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  // Focus the SAFE button once the dialog is in the DOM.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) {
      return;
    }
    const safeFocus = dialog.querySelector<HTMLElement>(
      "[data-dialog-safe-focus]",
    );
    if (safeFocus !== null) {
      safeFocus.focus();
    }
  }, []);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== "Tab") {
      return;
    }
    // THE FOCUS TRAP: on Tab from the last focusable, wrap to the
    // first; on Shift+Tab from the first, wrap to the last.
    const dialog = dialogRef.current;
    if (dialog === null) {
      return;
    }
    const focusables = Array.from(
      dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
    ).filter((element) => !element.hasAttribute("disabled"));
    if (focusables.length === 0) {
      event.preventDefault();
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div
      className="dialog-backdrop"
      onMouseDown={(event) => {
        // Clicking the dimmed background dismisses; clicks INSIDE the
        // dialog box (event.target !== backdrop) pass through.
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        aria-describedby="dialog-message"
        onKeyDown={handleKeyDown}
      >
        <h2 id="dialog-title">{title}</h2>
        <div id="dialog-message">{children}</div>
        <div className="dialog-actions">
          <button
            type="button"
            className="button-danger"
            onClick={onConfirm}
            disabled={pending}
          >
            {pending ? "Working…" : confirmLabel}
          </button>
          <button
            type="button"
            className="button-secondary"
            onClick={onClose}
            data-dialog-safe-focus
          >
            Keep it
          </button>
        </div>
      </div>
    </div>
  );
}
