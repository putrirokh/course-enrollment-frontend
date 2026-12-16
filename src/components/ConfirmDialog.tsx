// A real modal dialog for destructive confirmations.
//
// Task 16 note: this started as a hand-rolled modal (a div with
// role="dialog" and a manual Tab focus trap). The a11y linter then
// suggested the NATIVE <dialog> element - which does more than our
// code did, with less code:
//
// - showModal() renders it in the browser's TOP LAYER, above
//   everything, and centers it.
// - The rest of the page becomes INERT while it is open: not
//   focusable and hidden from assistive technology. (The hand-rolled
//   version only trapped Tab; a screen reader in browse mode could
//   still wander the background - a gap we had documented. The
//   element closes it for free.)
// - Tab cycles inside the dialog by browser rule - the manual trap
//   is gone.
// - Escape arrives as a `cancel` event - no keydown listener needed.
// - When a modal dialog closes THROUGH the browser, focus returns to
//   the element focused before it opened. AdminCourses still returns
//   focus explicitly, because React REMOVING the element (unmount)
//   is not a browser close and restores nothing.
//
// Still ours to do:
// - NAMING: aria-labelledby + aria-describedby point at the title and
//   message so screen readers announce what the dialog is about.
// - The SAFE-FOCUS rule: focus lands on the non-destructive button
//   ("Keep it") - an accidental Enter must never delete anything.
//   showModal() would focus the FIRST focusable element (the danger
//   button), so we move focus deliberately after opening.
// - Backdrop click: the ::backdrop pseudo-element is not a DOM node,
//   so its clicks register on the <dialog> itself. target === dialog
//   means the click fell outside the dialog box. It is a mouse-only
//   convenience - keyboard and screen-reader users have Escape and
//   the "Keep it" button - which is the only reason a click handler
//   lives on this non-interactive element at all.
//
// Outcome feedback is the page's job (live region), like every
// async action.

import { useEffect, useRef, type ReactNode } from "react";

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
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Open it as a MODAL (top layer + inert background) once React has
  // committed it, then move focus to the SAFE button. StrictMode runs
  // effects twice in development, so each step tolerates re-running
  // on an already-open dialog.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) {
      return;
    }
    if (!dialog.open) {
      dialog.showModal();
    }
    const safeFocus = dialog.querySelector<HTMLElement>(
      "[data-dialog-safe-focus]",
    );
    if (safeFocus !== null) {
      safeFocus.focus();
    }
    // Closing on unmount keeps the browser's dialog bookkeeping in
    // step with React removing the element (a no-op if already
    // closed, e.g. when Escape was handled natively).
    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  // Backdrop-click dismissal (in the JSX below) is a MOUSE-ONLY
  // convenience: keyboard and screen-reader users dismiss via Escape
  // or the "Keep it" button, both always reachable. The linter's two
  // asks - a keyboard-handler sibling, or an interactive element to
  // hold the click - cannot be met honestly: the ::backdrop is a
  // pseudo-element, so no interactive element exists to carry it, and
  // a fake key listener would silence the rule without serving any
  // user. The suppression is the project's one documented a11y-rule
  // exception. (Both rules anchor to the element's opening line,
  // which is why the directive sits there.)
  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-modal="true"
      aria-labelledby="dialog-title"
      aria-describedby="dialog-message"
      onCancel={(event) => {
        // Escape. Cancel the BROWSER's close so that React's unmount
        // stays the single path (the parent removes the component,
        // the cleanup above tidies the element).
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        // A click that lands on the <dialog> element itself, rather
        // than on something inside it, hit the ::backdrop - the
        // dimmed area around the dialog box.
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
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
    </dialog>
  );
}
