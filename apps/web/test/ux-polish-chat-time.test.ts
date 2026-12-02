import { describe, expect, it } from "vitest";
import { dayKey, dayLabel, messageTime } from "../lib/chat-time";

// UX-023: chat timestamps and day separators are computed in Viet Nam time (UTC+7).

describe("messageTime (UX-023)", () => {
  it("UX-023: formats 24-hour HH:mm in Asia/Ho_Chi_Minh for vi", () => {
    expect(messageTime("2026-12-01T13:05:00Z", "vi")).toBe("20:05");
  });

  it("UX-023: formats 24-hour HH:mm in Asia/Ho_Chi_Minh for en (no AM/PM)", () => {
    expect(messageTime("2026-12-01T13:05:00Z", "en")).toBe("20:05");
  });

  it("UX-023: zero-pads single-digit hours", () => {
    expect(messageTime("2026-12-01T01:07:00Z", "vi")).toBe("08:07");
  });

  it("UX-023: Vietnam midnight is 00:00, not 24:00", () => {
    expect(messageTime("2026-11-30T17:00:00Z", "vi")).toBe("00:00");
    expect(messageTime("2026-11-30T17:00:00Z", "en")).toBe("00:00");
  });
});

describe("dayKey (UX-023)", () => {
  it("UX-023: rolls over to the next date once it is past midnight in Viet Nam", () => {
    expect(dayKey("2026-11-30T18:30:00Z")).toBe("2026-12-01");
  });

  it("UX-023: one second before Vietnam midnight is still the previous date", () => {
    expect(dayKey("2026-11-30T16:59:59Z")).toBe("2026-11-30");
  });

  it("UX-023: Vietnam midnight exactly is the new date", () => {
    expect(dayKey("2026-11-30T17:00:00Z")).toBe("2026-12-01");
  });
});

describe("dayLabel (UX-023)", () => {
  // 22:00 on 1 Dec in Viet Nam.
  const now = new Date("2026-12-01T15:00:00Z");

  it("UX-023: same Vietnam day as now → Hôm nay / Today", () => {
    expect(dayLabel("2026-12-01T01:00:00Z", now, "vi")).toBe("Hôm nay");
    expect(dayLabel("2026-12-01T01:00:00Z", now, "en")).toBe("Today");
  });

  it("UX-023: 00:30 Vietnam time (previous UTC date) still counts as today", () => {
    expect(dayLabel("2026-11-30T17:30:00Z", now, "vi")).toBe("Hôm nay");
  });

  it("UX-023: previous Vietnam day → Hôm qua / Yesterday", () => {
    expect(dayLabel("2026-11-30T16:30:00Z", now, "vi")).toBe("Hôm qua");
    expect(dayLabel("2026-11-30T16:30:00Z", now, "en")).toBe("Yesterday");
  });

  it("UX-023: yesterday is decided by Vietnam day even when UTC dates are equal", () => {
    // now = 00:30 on 1 Dec VN (30 Nov UTC); message = 23:00 on 30 Nov VN (same UTC date).
    const justAfterMidnight = new Date("2026-11-30T17:30:00Z");
    expect(dayLabel("2026-11-30T16:00:00Z", justAfterMidnight, "vi")).toBe("Hôm qua");
  });

  it("UX-023: yesterday works across a year boundary", () => {
    const newYear = new Date("2027-01-01T03:00:00Z");
    expect(dayLabel("2026-12-31T10:00:00Z", newYear, "en")).toBe("Yesterday");
  });

  it("UX-023: older days show a dd/mm date in vi and en", () => {
    const later = new Date("2026-12-05T05:00:00Z");
    const vi = dayLabel("2026-12-01T05:00:00Z", later, "vi");
    const en = dayLabel("2026-12-01T05:00:00Z", later, "en");
    expect(vi).toContain("01/12");
    expect(en).toContain("01/12");
    expect(vi).not.toMatch(/Hôm nay|Hôm qua/);
    expect(en).not.toMatch(/Today|Yesterday/);
  });

  it("UX-023: two days ago is a date, not Yesterday", () => {
    expect(dayLabel("2026-11-29T05:00:00Z", now, "vi")).toContain("29/11");
  });
});

describe("dayLabel across years", () => {
  it("adds the year when the day is in another year", () => {
    const now = new Date("2026-12-01T05:00:00Z");
    expect(dayLabel("2025-11-29T05:00:00Z", now, "vi")).toContain("29/11/2025");
    expect(dayLabel("2026-11-29T05:00:00Z", now, "vi")).not.toContain("2026");
  });
});

describe("dayLabel weekday language", () => {
  it("names the weekday in the UI language", () => {
    const now = new Date("2026-12-01T05:00:00Z");
    // 2026-11-29 is a Sunday in Vietnam.
    expect(dayLabel("2026-11-29T05:00:00Z", now, "vi")).toBe("Chủ Nhật, 29/11");
    expect(dayLabel("2026-11-29T05:00:00Z", now, "en")).toBe("Sunday, 29/11");
  });
});
