"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export const dangerButtonClass =
  "inline-flex min-h-touch min-w-touch items-center justify-center gap-2 rounded-md bg-danger px-4 text-body font-semibold text-danger-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger disabled:cursor-not-allowed disabled:opacity-50";
export const dangerOutlineClass =
  "inline-flex min-h-touch min-w-touch items-center justify-center rounded-md border border-danger px-4 text-body font-semibold text-danger focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger disabled:opacity-50";
const cancelClass =
  "inline-flex min-h-touch min-w-touch items-center justify-center rounded-md bg-secondary px-4 text-body font-semibold text-secondary-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface ConfirmDialogProps {
  open: boolean;
  /** Names the object being acted on, e.g. `Hủy buổi chơi "Tối thứ 3"?`. */
  title: string;
  description?: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  /** Receives the trimmed reason when `reason` is set. */
  onConfirm: (reason?: string) => void;
  onCancel: () => void;
  /** Adds a reason textarea; `required` keeps Confirm disabled until it has text. */
  reason?: { label: string; hint?: string; required?: boolean; maxLength?: number };
  /** Disables Confirm and shows it busy while the action runs. */
  busy?: boolean;
  /** Danger-coloured confirm button (default true). */
  danger?: boolean;
  testID?: string;
}

/** Modal confirmation: Cancel is focused first, Esc cancels, Tab is trapped, focus returns to the opener. */
export function ConfirmDialog(props: ConfirmDialogProps) {
  if (!props.open || typeof document === "undefined") return null;
  return createPortal(<DialogBody {...props} />, document.body);
}

function DialogBody({
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  reason,
  busy = false,
  danger = true,
  testID = "confirm-dialog",
}: ConfirmDialogProps) {
  const titleId = useId();
  const descId = useId();
  const root = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [text, setText] = useState("");
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();
    return () => {
      if (opener && opener.isConnected) opener.focus();
    };
  }, []);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      e.stopPropagation();
      onCancelRef.current();
      return;
    }
    if (e.key !== "Tab" || !root.current) return;
    const items = [...root.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  const trimmed = text.trim();
  const blocked = busy || (reason?.required === true && trimmed === "");

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        ref={root}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        data-testid={testID}
        onKeyDown={onKeyDown}
        className="flex w-full max-w-md flex-col gap-3 rounded-lg border border-border bg-background p-5 shadow-lg"
      >
        <h2 id={titleId} className="text-h3 font-bold text-foreground">
          {title}
        </h2>
        {description ? (
          <div id={descId} className="text-body text-muted">
            {description}
          </div>
        ) : null}
        {reason ? (
          <label className="flex flex-col gap-1 text-body text-foreground">
            {reason.label}
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={reason.maxLength ?? 500}
              rows={3}
              required={reason.required}
              className="rounded-md border border-control bg-background p-2"
              data-testid="reason-input"
            />
            {reason.hint ? <span className="text-caption text-muted">{reason.hint}</span> : null}
          </label>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            className={cancelClass}
            onClick={onCancel}
            data-testid="confirm-cancel"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={
              danger
                ? dangerButtonClass
                : "inline-flex min-h-touch min-w-touch items-center justify-center rounded-md bg-primary px-4 text-body font-semibold text-primary-foreground disabled:opacity-50"
            }
            disabled={blocked}
            aria-busy={busy || undefined}
            onClick={() => onConfirm(reason ? trimmed : undefined)}
            data-testid="confirm-action"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
