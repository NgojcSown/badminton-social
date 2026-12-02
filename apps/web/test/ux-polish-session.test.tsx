import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionListItem, SessionMatch, SessionParticipant } from "@bsn/core";
import { I18nextProvider, createI18n } from "@bsn/i18n";

const client = {};
vi.mock("../lib/supabase/browser", () => ({ getBrowserClient: () => client }));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
}));

let session: SessionListItem;
let people: SessionParticipant[] = [];
let matches: SessionMatch[] = [];

vi.mock("@bsn/core", async (orig) => ({
  ...(await orig<typeof import("@bsn/core")>()),
  getSession: async () => session,
  fetchParticipants: async () => people,
  fetchSessionMatches: async () => matches,
}));

import { SessionDetail } from "../components/clubs/SessionDetail";
import { costLine, type T as Translate } from "../components/clubs/shared";

function base(over: Partial<SessionListItem> = {}): SessionListItem {
  return {
    id: "s1",
    club_id: null,
    club_name: null,
    host_id: "host",
    host_name: "Host",
    court_id: "court",
    court_name: "Sân Cầu Giấy",
    title: "Giao lưu tối thứ 5",
    notes: null,
    starts_at: "2030-12-10T12:00:00Z",
    ends_at: "2030-12-10T14:00:00Z",
    max_slots: 4,
    min_level: null,
    max_level: null,
    total_cost_vnd: 280000,
    visibility: "public",
    status: "open",
    cancel_cutoff_minutes: 60,
    joined_count: 2,
    waitlist_count: 0,
    cost_per_person_vnd: 140000,
    cost_if_full_vnd: 70000,
    my_status: null,
    can_manage: false,
    ...over,
  };
}

function renderDetail(locale: "vi" | "en" = "vi") {
  render(
    <I18nextProvider i18n={createI18n(locale)}>
      <SessionDetail sessionId="s1" userId="me" />
    </I18nextProvider>,
  );
}

const tVi = createI18n("vi").getFixedT("vi", "clubs") as unknown as Translate;
const tEn = createI18n("en").getFixedT("en", "clubs") as unknown as Translate;

describe("costLine (UX-024)", () => {
  it("UX-024: a free session shows only Miễn phí", () => {
    expect(
      costLine(
        { total_cost_vnd: 0, cost_per_person_vnd: 0, cost_if_full_vnd: 0, max_slots: 4 },
        tVi,
      ),
    ).toBe("Miễn phí");
  });

  it("UX-024: when the current share equals the full share only the per-person line is shown", () => {
    const line = costLine(
      { total_cost_vnd: 280000, cost_per_person_vnd: 70000, cost_if_full_vnd: 70000, max_slots: 4 },
      tVi,
    );
    expect(line).toBe("70.000 ₫ / người");
    expect(line).not.toContain("khi đủ");
  });

  it("UX-024: otherwise per-person · per-person-when-full (vi)", () => {
    const line = costLine(
      {
        total_cost_vnd: 280000,
        cost_per_person_vnd: 140000,
        cost_if_full_vnd: 70000,
        max_slots: 4,
      },
      tVi,
    );
    expect(line).toBe("140.000 ₫ / người · 70.000 ₫ / người khi đủ 4 người");
  });

  it("UX-024: otherwise per-person · per-person-when-full (en)", () => {
    const line = costLine(
      {
        total_cost_vnd: 280000,
        cost_per_person_vnd: 140000,
        cost_if_full_vnd: 70000,
        max_slots: 4,
      },
      tEn,
    );
    expect(line).toBe("140.000 ₫ / person · 70.000 ₫ / person when all 4 slots are filled");
  });
});

describe("SessionDetail cost, status and match chips (UX-024)", () => {
  beforeEach(() => {
    session = base();
    people = [
      { user_id: "me", status: "joined", display_name: "Minh" },
      { user_id: "u2", status: "joined", display_name: "Lan" },
    ];
    matches = [];
  });

  it("UX-024: the cost element omits 'khi đủ' when the share is already the full share", async () => {
    session = base({ joined_count: 4, cost_per_person_vnd: 70000, cost_if_full_vnd: 70000 });
    renderDetail();
    const cost = await screen.findByTestId("cost");
    expect(cost).toHaveTextContent("70.000 ₫ / người");
    expect(cost.textContent).not.toContain("khi đủ");
  });

  it("UX-024: the cost element shows both lines when the shares differ", async () => {
    renderDetail();
    const cost = await screen.findByTestId("cost");
    expect(cost.textContent?.trim()).toBe("140.000 ₫ / người · 70.000 ₫ / người khi đủ 4 người");
  });

  it("UX-024: the cost element shows only Miễn phí for a free session", async () => {
    session = base({ total_cost_vnd: 0, cost_per_person_vnd: 0, cost_if_full_vnd: 0 });
    renderDetail();
    expect((await screen.findByTestId("cost")).textContent?.trim()).toBe("Miễn phí");
  });

  it("UX-024: a joined viewer sees a status chip with an icon and Bạn đã đăng ký", async () => {
    session = base({ my_status: "joined" });
    renderDetail();
    const chip = await screen.findByTestId("session-status");
    expect(chip).toHaveTextContent("Bạn đã đăng ký");
    expect(chip.className).toContain("rounded-full");
    expect(chip.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });

  it("UX-024: a waitlisted viewer sees the waitlist status chip", async () => {
    session = base({ my_status: "waitlist" });
    renderDetail();
    const chip = await screen.findByTestId("session-status");
    expect(chip).toHaveTextContent("Bạn đang trong danh sách chờ");
    expect(chip.className).toContain("rounded-full");
    expect(chip.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });

  it("UX-024: a cancelled session shows a cancelled status chip", async () => {
    session = base({ status: "cancelled" });
    renderDetail();
    const chip = await screen.findByTestId("session-status");
    expect(chip.textContent).toMatch(/hủy/i);
    expect(chip.className).toContain("rounded-full");
    expect(chip.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });

  it("UX-024: no status chip when the viewer has no status and the session is open", async () => {
    renderDetail();
    await screen.findByTestId("cost");
    expect(screen.queryByTestId("session-status")).toBeNull();
  });

  it("UX-024: each match result shows its status as a rounded chip", async () => {
    const m = (id: string, status: SessionMatch["status"]): SessionMatch => ({
      id,
      session_id: "s1",
      recorded_by: "u2",
      status,
      created_at: "2030-12-10T13:00:00Z",
      players: [
        { user_id: "me", side: "a", display_name: "Minh" },
        { user_id: "u2", side: "b", display_name: "Lan" },
      ],
      games: [{ a: 21, b: 15 }],
    });
    matches = [m("x1", "pending"), m("x2", "confirmed"), m("x3", "disputed")];
    renderDetail();
    const list = await screen.findByTestId("matches");
    await within(list).findAllByRole("listitem");
    const chips = within(list).getAllByTestId("match-status");
    expect(chips.map((c) => c.textContent)).toEqual([
      expect.stringContaining("Chờ xác nhận"),
      expect.stringContaining("Đã xác nhận"),
      expect.stringContaining("Có tranh chấp"),
    ]);
    for (const c of chips) expect(c.className).toContain("rounded-full");
  });
});
