import { afterEach, describe, expect, it, vi as vitest } from "vitest";
import {
  detectLocale,
  formatCurrencyVND,
  formatDate,
  formatDateTime,
  formatNumber,
  formatRelative,
  localeFromAcceptLanguage,
} from "../src";

const NBSP = new RegExp("[\\u00a0\\u202f]", "g");
const norm = (s: string) => s.replace(NBSP, " ");
// 2026-01-31T18:30Z == 2026-02-01 01:30 in Asia/Ho_Chi_Minh (UTC+7): checks the timezone is applied.
const d = new Date("2026-01-31T18:30:00Z");

describe("formatters", () => {
  it("currency vi", () => expect(norm(formatCurrencyVND(150000, "vi"))).toBe("150.000 ₫"));
  it("currency en", () => expect(norm(formatCurrencyVND(150000, "en"))).toBe("₫150,000"));
  it("number", () => {
    expect(formatNumber(1234567.5, "vi")).toBe("1.234.567,5");
    expect(formatNumber(1234567.5, "en")).toBe("1,234,567.5");
  });
  it("date uses Asia/Ho_Chi_Minh", () => {
    expect(formatDate(d, "vi")).toBe("1 thg 2, 2026");
    expect(formatDate(d, "en")).toBe("Feb 1, 2026");
  });
  it("dateTime uses Asia/Ho_Chi_Minh", () => {
    expect(norm(formatDateTime(d, "vi"))).toContain("01:30");
    expect(norm(formatDateTime(d, "en"))).toBe("Feb 1, 2026, 1:30 AM");
  });
  it("relative", () => {
    const now = new Date("2026-01-31T18:30:00Z");
    expect(formatRelative(new Date(now.getTime() - 3 * 3600_000), "en", now)).toBe("3 hours ago");
    expect(formatRelative(new Date(now.getTime() - 3 * 3600_000), "vi", now)).toBe("3 giờ trước");
    expect(formatRelative(new Date(now.getTime() + 2 * 86400_000), "en", now)).toBe("in 2 days");
  });
});

describe("relative without Intl.RelativeTimeFormat (Hermes)", () => {
  afterEach(() => vitest.unstubAllGlobals());
  const now = new Date("2026-01-31T18:30:00Z");
  const ago = (sec: number) => new Date(now.getTime() - sec * 1000);
  const run = (sec: number, locale: "en" | "vi") => {
    const native = formatRelative(ago(sec), locale, now);
    vitest.stubGlobal("Intl", { ...Intl, RelativeTimeFormat: undefined });
    const fallback = formatRelative(ago(sec), locale, now);
    vitest.unstubAllGlobals();
    return { native, fallback };
  };
  it("vi/en strings", () => {
    vitest.stubGlobal("Intl", { ...Intl, RelativeTimeFormat: undefined });
    expect(formatRelative(ago(300), "vi", now)).toBe("5 phút trước");
    expect(formatRelative(ago(300), "en", now)).toBe("5 minutes ago");
    expect(formatRelative(ago(86400), "vi", now)).toBe("hôm qua");
    expect(formatRelative(ago(86400), "en", now)).toBe("yesterday");
    expect(formatRelative(ago(-2 * 86400), "en", now)).toBe("in 2 days");
    expect(formatRelative(ago(-2 * 86400), "vi", now)).toBe("ngày kia");
    expect(formatRelative(ago(3600), "en", now)).toBe("1 hour ago");
  });
  it("matches native output for common offsets", () => {
    for (const sec of [
      0,
      30,
      60,
      300,
      3600,
      3 * 3600,
      86400,
      3 * 86400,
      7 * 86400,
      40 * 86400,
      400 * 86400,
      -86400,
      -7200,
    ]) {
      for (const l of ["en", "vi"] as const) {
        const { native, fallback } = run(sec, l);
        expect(fallback, `${l} ${sec}`).toBe(native);
      }
    }
  });
});

const proc = (globalThis as unknown as { process: { env: Record<string, string | undefined> } })
  .process;

describe("process TZ independence", () => {
  const original = proc.env.TZ;
  afterEach(() => {
    if (original === undefined) delete proc.env.TZ;
    else proc.env.TZ = original;
  });
  // 2026-03-10T11:00Z is 18:00 in Vietnam (UTC+7, no DST).
  const evening = new Date("2026-03-10T11:00:00Z");
  it.each(["UTC", "America/Los_Angeles", "Asia/Tokyo"])("formats 18:00 with TZ=%s", (tz) => {
    proc.env.TZ = tz;
    expect(norm(formatDateTime(evening, "vi"))).toContain("18:00");
    expect(norm(formatDateTime(evening, "en"))).toBe("Mar 10, 2026, 6:00 PM");
  });
});

describe("locale detection", () => {
  it("only en* maps to en", () => {
    expect(detectLocale(["en-GB"])).toBe("en");
    expect(detectLocale(["en"])).toBe("en");
    expect(detectLocale(["fr-FR"])).toBe("vi");
    expect(detectLocale(["vi-VN"])).toBe("vi");
    expect(detectLocale([])).toBe("vi");
  });
  it("Accept-Language", () => {
    expect(localeFromAcceptLanguage("en-US,en;q=0.9,vi;q=0.8")).toBe("en");
    expect(localeFromAcceptLanguage("de,en;q=0.5")).toBe("vi");
    expect(localeFromAcceptLanguage(null)).toBe("vi");
  });
});
