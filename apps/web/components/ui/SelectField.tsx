import type { SelectHTMLAttributes } from "react";

const base =
  "min-h-touch rounded-input border border-control bg-background text-body font-normal text-foreground disabled:cursor-not-allowed disabled:opacity-50";

/** Text, number, date and time inputs that sit next to a SelectField. */
export const fieldClass = `${base} px-3`;

/**
 * The native arrow is dropped (it sat on the rounded edge and ignored dark tokens); pr-9 leaves room
 * for the chevron SelectField draws 12 px inside the right edge.
 */
export const selectClass = `${base} peer w-full min-w-0 appearance-none pl-3 pr-9`;

/**
 * The one select for the web app (design audit E, W1-W3). `className` sizes and places the wrapper
 * (w-20, self-start, ...); every other prop goes to the `<select>`.
 */
export function SelectField({ className = "", ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={`relative inline-flex min-w-0 ${className}`}>
      <select {...props} className={selectClass} />
      <svg
        aria-hidden
        focusable={false}
        width={16}
        height={16}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted peer-disabled:opacity-50"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </span>
  );
}
