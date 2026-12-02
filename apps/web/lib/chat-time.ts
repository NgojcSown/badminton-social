const TZ = "Asia/Ho_Chi_Minh";
const DAY_MS = 86_400_000;

function intlLocale(locale: string) {
  return locale === "vi" ? "vi-VN" : "en-GB";
}

/** 24-hour "HH:mm" in Vietnam time, the same in both languages. */
export function messageTime(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(intlLocale(locale), {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: TZ,
  }).format(new Date(iso));
}

/** "YYYY-MM-DD" of the Vietnam calendar day. */
export function dayKey(iso: string | Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(iso));
}

/** Full date and time for a message's tooltip, in Vietnam time. */
export function messageTitle(iso: string, locale: string): string {
  return new Date(iso).toLocaleString(intlLocale(locale), { timeZone: TZ });
}

function capitalize(s: string) {
  return s.charAt(0).toLocaleUpperCase() + s.slice(1);
}

/** Day separator text: today / yesterday (from Intl, so no extra strings), else "weekday, dd/mm". */
export function dayLabel(iso: string, now: Date, locale: string): string {
  const key = dayKey(iso);
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  if (key === dayKey(now)) return capitalize(relative.format(0, "day"));
  if (key === dayKey(new Date(now.getTime() - DAY_MS)))
    return capitalize(relative.format(-1, "day"));
  const date = new Date(iso);
  const weekday = new Intl.DateTimeFormat(intlLocale(locale), {
    weekday: "long",
    timeZone: TZ,
  }).format(date);
  const otherYear = key.slice(0, 4) !== dayKey(now).slice(0, 4);
  const ddmm = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    ...(otherYear ? { year: "numeric" } : {}),
    timeZone: TZ,
  }).format(date);
  return `${capitalize(weekday)}, ${ddmm}`;
}
