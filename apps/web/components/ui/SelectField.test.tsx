import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SelectField, fieldClass, selectClass } from "./SelectField";

describe("SelectField", () => {
  it("drops the native arrow and draws a token chevron clear of the rounded edge", () => {
    render(
      <SelectField aria-label="Level" data-testid="level" defaultValue="b">
        <option value="a">A</option>
        <option value="b">B</option>
      </SelectField>,
    );
    const select = screen.getByTestId("level");
    expect(select.className).toContain("appearance-none");
    expect(select.className).toContain("pl-3");
    expect(select.className).toContain("pr-9");
    const chevron = select.parentElement!.querySelector("svg")!;
    expect(chevron.getAttribute("aria-hidden")).toBe("true");
    expect(chevron.getAttribute("class")).toContain("pointer-events-none");
    expect(chevron.getAttribute("class")).toContain("right-3");
    expect(chevron.getAttribute("class")).toContain("text-muted");
    expect(screen.getByRole("combobox", { name: "Level" })).toHaveValue("b");
  });

  it("forwards change and disabled, puts layout classes on the wrapper", async () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <SelectField aria-label="Court" className="self-start" onChange={onChange} value="a">
        <option value="a">A</option>
        <option value="b">B</option>
      </SelectField>,
    );
    const select = screen.getByRole("combobox", { name: "Court" });
    expect(select.parentElement!.className).toContain("self-start");
    expect(select.className).not.toContain("self-start");
    await userEvent.selectOptions(select, "b");
    expect(onChange).toHaveBeenCalled();
    rerender(
      <SelectField aria-label="Court" disabled value="a" onChange={onChange}>
        <option value="a">A</option>
      </SelectField>,
    );
    expect(screen.getByRole("combobox", { name: "Court" })).toBeDisabled();
    expect(select.parentElement!.querySelector("svg")!.getAttribute("class")).toContain(
      "peer-disabled:opacity-50",
    );
  });

  it("shares one field look with text inputs, select only adds chevron room", () => {
    const base = fieldClass.replace(" px-3", "");
    expect(selectClass.startsWith(base)).toBe(true);
    expect(selectClass).not.toContain("px-3");
    expect(fieldClass).toContain("border-control");
  });
});
