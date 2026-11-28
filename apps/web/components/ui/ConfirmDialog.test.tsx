import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ConfirmDialog } from "./ConfirmDialog";
import { Menu } from "./Menu";

function Harness({
  onConfirm = vi.fn(),
  required = false,
}: {
  onConfirm?: (r?: string) => void;
  required?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>opener</button>
      <ConfirmDialog
        open={open}
        title='Cancel session "Tue"?'
        confirmLabel="Yes, cancel"
        cancelLabel="Keep"
        reason={required ? { label: "Reason", required: true } : undefined}
        onConfirm={(r) => {
          onConfirm(r);
          setOpen(false);
        }}
        onCancel={() => setOpen(false)}
      />
    </>
  );
}

describe("ConfirmDialog", () => {
  it("is named by its title and focuses Cancel first", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByText("opener"));
    expect(screen.getByRole("alertdialog", { name: 'Cancel session "Tue"?' })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByText("Keep"));
  });

  it("Esc cancels and returns focus to the opener", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<Harness onConfirm={onConfirm} />);
    await user.click(screen.getByText("opener"));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(document.activeElement).toBe(screen.getByText("opener"));
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("traps Tab between Cancel and Confirm", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByText("opener"));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByText("Yes, cancel"));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByText("Keep"));
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(screen.getByText("Yes, cancel"));
  });

  it("keeps Confirm disabled until a required reason is typed, then passes it trimmed", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<Harness onConfirm={onConfirm} required />);
    await user.click(screen.getByText("opener"));
    const confirm = screen.getByText("Yes, cancel") as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    await user.type(screen.getByLabelText("Reason"), "  spam  ");
    expect(confirm.disabled).toBe(false);
    await user.click(confirm);
    expect(onConfirm).toHaveBeenCalledWith("spam");
  });
});

describe("Menu", () => {
  it("exposes aria-haspopup/expanded, runs an item, and Esc refocuses the trigger", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <Menu
        label="Actions for Lan"
        items={[
          { key: "a", label: "Promote", onSelect: vi.fn() },
          { key: "b", label: "Remove", onSelect, danger: true },
        ]}
      />,
    );
    const trigger = screen.getByRole("button", { name: "Actions for Lan" });
    expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    await user.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Promote" }));
    await user.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Remove" }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(trigger);
    await user.click(trigger);
    await user.click(screen.getByRole("menuitem", { name: "Remove" }));
    expect(onSelect).toHaveBeenCalledOnce();
  });
});
