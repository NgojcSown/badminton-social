import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { RegionRow } from "@bsn/core";
import { I18nextProvider, createI18n } from "@bsn/i18n";

vi.mock("../lib/supabase/browser", () => ({ getBrowserClient: () => ({}) }));
vi.mock("../lib/resize-image", () => ({ resizeAvatar: async (f: File) => f }));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@bsn/core", async (orig) => ({
  ...(await orig<typeof import("@bsn/core")>()),
  avatarUrl: () => null,
  saveMyProfile: vi.fn(async () => ({ ok: true, fields: [] })),
}));

import { ProfileForm } from "../components/profile/ProfileForm";

const regions = [
  {
    province_code: "01",
    province_name_vi: "Hà Nội",
    province_name_en: "Hanoi",
    district_code: "005",
    district_name_vi: "Cầu Giấy",
    district_name_en: "Cau Giay",
  },
] as unknown as RegionRow[];

function renderForm(mode: "onboarding" | "edit", locale: "vi" | "en" = "vi") {
  render(
    <I18nextProvider i18n={createI18n(locale)}>
      <ProfileForm userId="me" profile={null} regions={regions} mode={mode} />
    </I18nextProvider>,
  );
}

function labelOf(el: HTMLElement): HTMLElement {
  const label = (el as HTMLSelectElement).labels?.[0] ?? el.closest("label");
  expect(label).not.toBeNull();
  return label as HTMLElement;
}

describe("Onboarding profile form (UX-035)", () => {
  it("UX-035: level and district are marked aria-required in onboarding", () => {
    renderForm("onboarding");
    expect(screen.getByTestId("profile-level")).toHaveAttribute("aria-required", "true");
    expect(screen.getByTestId("profile-district")).toHaveAttribute("aria-required", "true");
  });

  it("UX-035: the level and district labels carry a visible * marker", () => {
    renderForm("onboarding");
    for (const id of ["profile-level", "profile-district"]) {
      const label = labelOf(screen.getByTestId(id));
      expect(label.textContent).toContain("*");
      const marker = Array.from(label.querySelectorAll("*")).find(
        (n) => n.children.length === 0 && n.textContent?.includes("*"),
      );
      // A visible marker that screen readers skip (aria-required carries the meaning).
      expect(marker).toBeDefined();
      expect(marker!.className).not.toMatch(/\bsr-only\b|\bhidden\b/);
      expect(marker).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("UX-035: a required-fields note reads * Bắt buộc (vi)", () => {
    renderForm("onboarding");
    expect(screen.getByTestId("required-note")).toHaveTextContent("* Bắt buộc");
  });

  it("UX-035: a required-fields note reads * Required (en)", () => {
    renderForm("onboarding", "en");
    expect(screen.getByTestId("required-note")).toHaveTextContent("* Required");
  });

  it("UX-035: optional fields sit in a closed details labelled không bắt buộc (vi)", () => {
    renderForm("onboarding");
    const details = screen.getByTestId("profile-optional");
    expect(details.tagName).toBe("DETAILS");
    expect(details).not.toHaveAttribute("open");
    const summary = details.querySelector("summary");
    expect(summary).not.toBeNull();
    expect(summary!.textContent).toContain("không bắt buộc");
    for (const id of ["profile-style", "profile-hand", "profile-bio"]) {
      expect(details).toContainElement(screen.getByTestId(id));
    }
  });

  it("UX-035: the optional summary says optional in English", () => {
    renderForm("onboarding", "en");
    const summary = screen.getByTestId("profile-optional").querySelector("summary");
    expect(summary?.textContent ?? "").toMatch(/optional/i);
  });

  it("UX-035: required fields stay outside the optional details", () => {
    renderForm("onboarding");
    const details = screen.getByTestId("profile-optional");
    expect(details).not.toContainElement(screen.getByTestId("profile-level"));
    expect(details).not.toContainElement(screen.getByTestId("profile-district"));
  });

  it("UX-035: the display name is required too, with the same hidden marker", () => {
    renderForm("onboarding");
    const name = screen.getByTestId("profile-name");
    expect(name).toHaveAttribute("aria-required", "true");
    const label = document.querySelector(`label[for="${name.id}"]`)!;
    expect(label.querySelector('[aria-hidden="true"]')).toHaveTextContent("*");
  });

  it("UX-035: edit mode does not mark the display name", () => {
    renderForm("edit");
    expect(screen.getByTestId("profile-name")).not.toHaveAttribute("aria-required");
  });

  it("UX-035: edit mode has no optional details and shows play style directly", () => {
    renderForm("edit");
    expect(screen.queryByTestId("profile-optional")).toBeNull();
    const style = screen.getByTestId("profile-style");
    expect(style.closest("details")).toBeNull();
  });
});
