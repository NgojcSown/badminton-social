import type { CourtRow } from "@bsn/core";

type T = (key: never, options?: Record<string, unknown>) => string;

/** "60.000 – 100.000 đ/giờ" style price line, or null when no price is set. */
export function priceLine(
  court: Pick<CourtRow, "price_min_vnd" | "price_max_vnd">,
  t: T,
  locale: string,
) {
  const { price_min_vnd: min, price_max_vnd: max } = court;
  if (min === null && max === null) return null;
  const fmt = (n: number | null) =>
    n === null ? "?" : n.toLocaleString(locale === "vi" ? "vi-VN" : "en-US");
  return t("courts:perHour" as never, { min: fmt(min ?? max), max: fmt(max ?? min) });
}

/** Cheapest hourly price for the court page price card ("Từ 120.000 đ/giờ"), or null when no price is set. */
export function priceFrom(
  court: Pick<CourtRow, "price_min_vnd" | "price_max_vnd">,
  locale: string,
): { amount: string; range: boolean } | null {
  const { price_min_vnd: min, price_max_vnd: max } = court;
  const low = min ?? max;
  if (low === null) return null;
  return {
    amount: low.toLocaleString(locale === "vi" ? "vi-VN" : "en-US"),
    range: min !== null && max !== null && max > min,
  };
}
