import type { InputHTMLAttributes } from "react";

/**
 * The one checkbox for the web app (design audit E, W6). The native box ignored dark tokens (a bright
 * white square); this one is a 24 px token box (the WCAG 2.5.8 minimum, ITA-209) with a drawn check.
 * `className` places the wrapper; every other prop goes to the `<input>`, so wrap it in a `<label>`
 * with the text as before.
 */
export function Checkbox({
  className = "",
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  return (
    <span className={`relative inline-grid size-6 shrink-0 place-items-center ${className}`}>
      <input
        {...props}
        type="checkbox"
        className="peer col-start-1 row-start-1 size-6 cursor-pointer appearance-none rounded-[6px] border-2 border-control bg-background checked:border-primary checked:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
      />
      <svg
        aria-hidden
        focusable={false}
        width={16}
        height={16}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={3.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="pointer-events-none col-start-1 row-start-1 hidden text-primary-foreground peer-checked:block"
      >
        <path d="m5 12.5 4.5 4.5L19 7.5" />
      </svg>
    </span>
  );
}
