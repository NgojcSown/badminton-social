import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PartnerResult } from "@bsn/core";
import { I18nextProvider, createI18n } from "@bsn/i18n";

const client = {};
vi.mock("../lib/supabase/browser", () => ({ getBrowserClient: () => client }));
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

const partners: PartnerResult[] = [
  {
    id: "p1",
    display_name: "Lan",
    avatar_path: null,
    skill_level: 4,
    play_style: null,
    province_code: "01",
    district_code: "005",
    distance_km: 2,
    overlap_slots: 0,
  },
  {
    id: "p2",
    display_name: "Hùng",
    avatar_path: null,
    skill_level: 5,
    play_style: null,
    province_code: "01",
    district_code: "006",
    distance_km: 4,
    overlap_slots: 0,
  },
];
let discoverable: boolean | null = true;
let pending: Promise<boolean | null> | null = null;
const setDiscoverable = vi.fn(async () => true);

vi.mock("@bsn/core", async (orig) => ({
  ...(await orig<typeof import("@bsn/core")>()),
  hasHomeLocation: async () => true,
  fetchRegions: async () => [],
  searchPartners: async () => ({ partners, hasMore: false }),
  getDiscoverable: async () => (pending ? await pending : discoverable),
  setDiscoverable: (...a: unknown[]) => setDiscoverable(...(a as [])),
}));

import { PartnersView } from "../components/partners/PartnersView";

function renderView(locale: "vi" | "en" = "vi") {
  render(
    <I18nextProvider i18n={createI18n(locale)}>
      <PartnersView userId="me" />
    </I18nextProvider>,
  );
}

async function ready() {
  await screen.findByTestId("filter-radius");
  await waitFor(() => expect(screen.getByTestId("partners-list").children).toHaveLength(2));
}

describe("Find partners layout and discoverability (UX-030, UX-034)", () => {
  beforeEach(() => {
    discoverable = true;
    pending = null;
    setDiscoverable.mockClear();
  });

  it("UX-030: before the flag loads the toggle is disabled and no state is claimed", async () => {
    let resolve!: (v: boolean | null) => void;
    pending = new Promise((r) => (resolve = r));
    renderView();
    await ready();
    expect(screen.getByTestId("discoverable")).toBeDisabled();
    expect(screen.getByTestId("discoverable-status").textContent?.trim()).toBe("");
    resolve(false);
    await waitFor(() => expect(screen.getByTestId("discoverable")).toBeEnabled());
    expect(screen.getByTestId("discoverable")).not.toBeChecked();
    expect(screen.getByTestId("discoverable-status")).toHaveTextContent(
      "Bạn đang ẩn khỏi tìm kiếm",
    );
  });

  it("UX-030: a failed read claims nothing but still lets the player choose", async () => {
    discoverable = null;
    renderView();
    await ready();
    await waitFor(() => expect(screen.getByTestId("discoverable")).toBeEnabled());
    expect(screen.getByTestId("discoverable-status").textContent?.trim()).toBe("");
  });

  it("UX-030: the discoverable checkbox comes before the filters", async () => {
    renderView();
    await ready();
    const box = screen.getByTestId("discoverable");
    const radius = screen.getByTestId("filter-radius");
    expect(box.compareDocumentPosition(radius) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("UX-030: the status line says you are visible when discoverable is on (vi)", async () => {
    renderView();
    await ready();
    await waitFor(() =>
      expect(screen.getByTestId("discoverable-status")).toHaveTextContent(
        "Bạn đang hiển thị với người chơi khác",
      ),
    );
  });

  it("UX-030: the status line says you are hidden when discoverable is stored off (vi)", async () => {
    discoverable = false;
    renderView();
    await ready();
    await waitFor(() =>
      expect(screen.getByTestId("discoverable-status")).toHaveTextContent(
        "Bạn đang ẩn khỏi tìm kiếm",
      ),
    );
  });

  it("UX-030: toggling the checkbox flips the status line", async () => {
    renderView();
    await ready();
    const status = await screen.findByTestId("discoverable-status");
    await waitFor(() => expect(status).toHaveTextContent("Bạn đang hiển thị với người chơi khác"));
    await userEvent.click(screen.getByTestId("discoverable"));
    await waitFor(() =>
      expect(screen.getByTestId("discoverable-status")).toHaveTextContent(
        "Bạn đang ẩn khỏi tìm kiếm",
      ),
    );
    expect(setDiscoverable).toHaveBeenCalledWith(client, "me", false);
    await userEvent.click(screen.getByTestId("discoverable"));
    await waitFor(() =>
      expect(screen.getByTestId("discoverable-status")).toHaveTextContent(
        "Bạn đang hiển thị với người chơi khác",
      ),
    );
  });

  it("UX-030: English status lines", async () => {
    renderView("en");
    await ready();
    await waitFor(() =>
      expect(screen.getByTestId("discoverable-status")).toHaveTextContent(
        "You are visible to other players",
      ),
    );
    await userEvent.click(screen.getByTestId("discoverable"));
    await waitFor(() =>
      expect(screen.getByTestId("discoverable-status")).toHaveTextContent(
        "You are hidden from search",
      ),
    );
  });

  it("UX-034: the filter grid is one select per row on phones, two from sm", async () => {
    renderView();
    await ready();
    const grid = screen.getByTestId("filter-radius").closest(".grid");
    expect(grid).not.toBeNull();
    const classes = grid!.className.split(/\s+/);
    expect(classes).toContain("grid-cols-1");
    expect(classes).toContain("sm:grid-cols-2");
  });

  it("UX-034: the partner results are a grid, two columns from lg", async () => {
    renderView();
    await ready();
    const classes = screen.getByTestId("partners-list").className.split(/\s+/);
    expect(classes).toContain("grid");
    expect(classes).toContain("lg:grid-cols-2");
  });
});
