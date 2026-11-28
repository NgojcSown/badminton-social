/** Read-only stars for a 0–5 rating. */
export function Stars({ value, label }: { value: number; label: string }) {
  return (
    <span role="img" aria-label={label} className="text-body text-primary">
      {[1, 2, 3, 4, 5].map((n) => (n <= Math.round(value) ? "★" : "☆")).join("")}
    </span>
  );
}
