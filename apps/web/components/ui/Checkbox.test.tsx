import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Checkbox } from "./Checkbox";

describe("Checkbox", () => {
  it("drops the native box for token border, fill, check and focus ring", () => {
    render(
      <label>
        <Checkbox data-testid="open-now" defaultChecked />
        Open now
      </label>,
    );
    const box = screen.getByRole("checkbox", { name: "Open now" });
    expect(box).toBe(screen.getByTestId("open-now"));
    expect(box).toBeChecked();
    for (const c of [
      "appearance-none",
      "border-control",
      "bg-background",
      "checked:bg-primary",
      "checked:border-primary",
      "focus-visible:outline-primary",
      "disabled:opacity-50",
    ])
      expect(box.className).toContain(c);
    // WCAG 2.5.8 / ITA-87: the box itself is at least 24 px (ITA-209); the label row carries the 44 px aim.
    expect(box.className).toContain("size-6");
    expect(box.parentElement!.className).toContain("size-6");
    const check = box.parentElement!.querySelector("svg")!;
    expect(check.getAttribute("aria-hidden")).toBe("true");
    expect(check.getAttribute("class")).toContain("peer-checked:block");
    expect(check.getAttribute("class")).toContain("text-primary-foreground");
  });

  it("forwards change and disabled, puts layout classes on the wrapper", async () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <Checkbox aria-label="Closed" className="mt-1" checked={false} onChange={onChange} />,
    );
    const box = screen.getByRole("checkbox", { name: "Closed" });
    expect(box.getAttribute("type")).toBe("checkbox");
    expect(box.parentElement!.className).toContain("mt-1");
    expect(box.className).not.toContain("mt-1");
    await userEvent.click(box);
    expect(onChange).toHaveBeenCalledTimes(1);
    rerender(<Checkbox aria-label="Closed" disabled checked={false} onChange={onChange} />);
    expect(screen.getByRole("checkbox", { name: "Closed" })).toBeDisabled();
  });
});
