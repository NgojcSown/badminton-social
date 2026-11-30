import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { I18nextProvider, createI18n } from "@bsn/i18n";

vi.mock("../lib/supabase/browser", () => ({ getBrowserClient: () => ({}) }));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

const slot = (start: string, state: string) => ({
  unit_id: "u1",
  unit_name: "Sân 1",
  slot_start: `2026-12-01T${start}:00+07:00`,
  slot_end: `2026-12-01T${start.replace(":00", ":30")}:00+07:00`,
  price_vnd: 80_000,
  state,
});

vi.mock("@bsn/core", async (orig) => ({
  ...(await orig<typeof import("@bsn/core")>()),
  fetchAvailability: async () => [slot("06:00", "past"), slot("07:00", "free")],
}));

import { BookingPanel } from "../components/booking/BookingPanel";

async function renderPanel() {
  render(
    <I18nextProvider i18n={createI18n("vi")}>
      <BookingPanel courtId="c1" signedIn />
    </I18nextProvider>,
  );
  return screen.findAllByTestId("slot");
}

describe("BookingPanel (Liquid Glass G2)", () => {
  it("state labels are 14 px and cells are at least 64 x 56, 4 per row on narrow screens", async () => {
    const [past, free] = await renderPanel();
    for (const cell of [past!, free!]) {
      expect(cell.className).toContain("min-h-14");
      expect(cell.className).toContain("min-w-16");
      expect(cell.querySelector("[data-slot-state]")!.className).toContain("text-label");
    }
    expect(free!.closest("ul")!.className).toContain("grid-cols-4");
  });

  it("past slot is text only, struck through, no icon", async () => {
    const [past, free] = await renderPanel();
    const label = past!.querySelector("[data-slot-state]")!;
    expect(label).toHaveTextContent("Đã qua");
    expect(label.className).toContain("line-through");
    expect(label.querySelector("svg")).toBeNull();
    expect(free!.querySelector("[data-slot-state] svg")).not.toBeNull();
  });

  it("date strip uses 14 px labels and fades its edge on narrow screens", () => {
    render(
      <I18nextProvider i18n={createI18n("vi")}>
        <BookingPanel courtId="c1" signedIn />
      </I18nextProvider>,
    );
    const strip = screen.getByTestId("date-strip");
    expect(strip.className).toMatch(/mask-image/);
    for (const btn of strip.querySelectorAll("button")) {
      expect(btn.className).toContain("text-label");
      expect(btn.className).not.toContain("text-caption");
    }
  });
});
