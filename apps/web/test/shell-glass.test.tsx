import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Menu } from "../components/ui/Menu";
import { GlassSurface } from "../components/ui/GlassSurface";
import { UserMenu } from "../components/UserMenu";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("../lib/supabase/browser", () => ({
  getBrowserClient: () => ({ auth: { signOut: vi.fn() } }),
}));

describe("GlassSurface", () => {
  it("maps level to the glass utility", () => {
    render(<GlassSurface level="strong" data-testid="g" />);
    expect(screen.getByTestId("g").className).toContain("glass-strong");
  });
});

describe("Menu switch row", () => {
  it("is a menuitemcheckbox, stays open on select, and sits on glass-strong", async () => {
    const onSelect = vi.fn();
    render(
      <Menu
        label="m"
        items={[
          { key: "t", label: "Reduce transparency", checked: false, stateLabel: "Off", onSelect },
        ]}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "m" }));
    expect(screen.getByRole("menu").className).toContain("glass-strong");
    const row = screen.getByRole("menuitemcheckbox", { name: /Reduce transparency/ });
    expect(row).toHaveAttribute("aria-checked", "false");
    await userEvent.click(row);
    expect(onSelect).toHaveBeenCalled();
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });
});

describe("UserMenu reduce transparency row", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute("data-transparency");
  });
  it("toggles the persisted setting and the <html> attribute", async () => {
    render(<UserMenu name="Lan" links={[]} />);
    await userEvent.click(screen.getByTestId("user-menu"));
    const row = screen.getByTestId("menu-reduce-transparency");
    expect(row).toHaveAttribute("aria-checked", "false");
    await userEvent.click(row);
    expect(window.localStorage.getItem("bsn_reduce_transparency")).toBe("1");
    expect(document.documentElement.getAttribute("data-transparency")).toBe("reduced");
    expect(screen.getByTestId("menu-reduce-transparency")).toHaveAttribute("aria-checked", "true");
    await userEvent.click(screen.getByTestId("menu-reduce-transparency"));
    expect(window.localStorage.getItem("bsn_reduce_transparency")).toBeNull();
  });
});
