const BCP47 = { vi: "vi-VN", en: "en-US" } as const;

/** "2026-12-08" (a calendar date, no zone) as a localised date in Asia/Ho_Chi_Minh, like formatDate. */
export function formatStartsOn(startsOn: string, locale: "vi" | "en"): string {
  return new Intl.DateTimeFormat(BCP47[locale], {
    dateStyle: "medium",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(`${startsOn.slice(0, 10)}T12:00:00+07:00`));
}
