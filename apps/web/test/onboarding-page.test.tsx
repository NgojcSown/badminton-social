import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { I18nextProvider, createI18n } from "@bsn/i18n";

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("../lib/i18n-server", async () => {
  const i18n = createI18n("vi");
  return { getServerI18n: async () => ({ locale: "vi", i18n, t: i18n.t.bind(i18n) }) };
});
vi.mock("../lib/supabase/server", () => ({
  getServerClient: async () => ({
    auth: { getUser: async () => ({ data: { user: { id: "u1" } } }) },
  }),
}));
vi.mock("../lib/supabase/browser", () => ({ getBrowserClient: () => ({}) }));
vi.mock("@bsn/core", async (orig) => ({
  ...(await orig<typeof import("@bsn/core")>()),
  fetchMyProfile: async () => null,
  fetchRegions: async () => [],
  isOnboarded: () => false,
}));

import Page from "../app/onboarding/page";

describe("Onboarding page (UX-035)", () => {
  it("centres one column with the page title as the only h1", async () => {
    const ui = await Page();
    render(<I18nextProvider i18n={createI18n("vi")}>{ui}</I18nextProvider>);
    const column = screen.getByTestId("onboarding");
    expect(column.className).toContain("mx-auto");
    expect(column.className).toContain("max-w-xl");
    const h1 = screen.getAllByRole("heading", { level: 1 });
    expect(h1).toHaveLength(1);
    expect(column).toContainElement(h1[0]!);
    expect(column).toContainElement(screen.getByTestId("profile-form"));
  });
});
