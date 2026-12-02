import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { CourtRow } from "@bsn/core";
import { I18nextProvider, createI18n } from "@bsn/i18n";

vi.mock("../lib/supabase/browser", () => ({ getBrowserClient: () => ({}) }));
vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("../components/courts/CourtMap", () => ({ CourtMap: () => <div data-testid="map" /> }));

import { CourtExplorer } from "../components/courts/CourtExplorer";

const HOURS = Object.fromEntries(
  ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((d) => [
    d,
    { open: "05:00", close: "22:00" },
  ]),
);

function court(id: string, is_sample: boolean): CourtRow {
  return {
    id,
    name: `Sân ${id}`,
    address: `${id} Trần Duy Hưng`,
    booking_enabled: false,
    cancel_cutoff_hours: 2,
    court_count: 4,
    created_at: "2026-01-01T00:00:00Z",
    created_by: null,
    district_code: "005",
    province_code: "01",
    is_sample,
    lat: 21,
    lng: 105.8,
    opening_hours: HOURS,
    owner_id: null,
    phone: null,
    photos: [],
    price_max_vnd: 120000,
    price_min_vnd: 80000,
    rating_avg: null,
    rating_count: 0,
    slot_minutes: 60,
    status: "approved",
    updated_at: "2026-01-01T00:00:00Z",
    zalo: null,
  } as unknown as CourtRow;
}

const regions = [
  {
    province_code: "01",
    province_name_vi: "Hà Nội",
    province_name_en: "Hanoi",
    district_code: "005",
    district_name_vi: "Cầu Giấy",
    district_name_en: "Cau Giay",
  },
];

function renderExplorer(courts: CourtRow[], locale: "vi" | "en" = "vi") {
  render(
    <I18nextProvider i18n={createI18n(locale)}>
      <CourtExplorer courts={courts} regions={regions} />
    </I18nextProvider>,
  );
}

describe("CourtExplorer sample-data notice (UX-025)", () => {
  it("UX-025: one notice above the list when some courts are sample data (vi)", () => {
    renderExplorer([court("a", true), court("b", true), court("c", false)]);
    const notices = screen.getAllByTestId("sample-notice");
    expect(notices).toHaveLength(1);
    expect(notices[0]).toHaveTextContent("Một số sân là dữ liệu mẫu, chưa được xác minh.");
    const list = screen.getByTestId("court-list");
    expect(
      notices[0]!.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("UX-025: the notice reads in English for en", () => {
    renderExplorer([court("a", true)], "en");
    expect(screen.getByTestId("sample-notice")).toHaveTextContent(
      "Some courts are sample data and not yet verified.",
    );
  });

  it("UX-025: no court card repeats the 'Dữ liệu mẫu' label", () => {
    renderExplorer([court("a", true), court("b", true), court("c", false)]);
    for (const item of screen.getAllByTestId("court-item")) {
      expect(within(item).queryByText(/Dữ liệu mẫu/)).toBeNull();
      expect(item.textContent).not.toContain("Dữ liệu mẫu");
    }
  });

  it("UX-025: no notice when no court is sample data", () => {
    renderExplorer([court("a", false), court("b", false)]);
    expect(screen.queryByTestId("sample-notice")).toBeNull();
  });
});
