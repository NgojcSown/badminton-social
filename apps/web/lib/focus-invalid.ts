import { useEffect, type RefObject } from "react";

/** Focus the first invalid field of a form, else its form-level alert (UX-019). */
export function focusFirstInvalid(form: HTMLElement | null): void {
  const target = form?.querySelector<HTMLElement>('[aria-invalid="true"], [data-form-alert]');
  target?.focus();
}

/**
 * Re-runs whenever `trigger` changes identity (pass the errors object / error message), so each
 * failed submit moves focus to the first invalid field or the alert.
 */
export function useFocusFirstInvalid(ref: RefObject<HTMLElement | null>, ...trigger: unknown[]) {
  useEffect(() => {
    focusFirstInvalid(ref.current);
  }, trigger);
}
