import { useId } from "react";

/** Radio-group style segmented control on a solid card track. */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const name = useId();
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex gap-1 rounded-full border border-border bg-card p-1"
    >
      {options.map((o) => (
        <label
          key={o.value}
          className={`inline-flex min-h-touch cursor-pointer items-center rounded-full px-4 text-label font-semibold has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary ${o.value === value ? "bg-primary text-primary-foreground" : "text-foreground"}`}
        >
          <input
            type="radio"
            name={name}
            className="sr-only"
            checked={o.value === value}
            onChange={() => onChange(o.value)}
          />
          {o.label}
        </label>
      ))}
    </div>
  );
}
