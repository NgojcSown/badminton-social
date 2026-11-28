import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Button, TextInput } from "@bsn/ui/web";

describe("Button", () => {
  it("calls onPress and defaults to primary", () => {
    const onPress = vi.fn();
    render(<Button onPress={onPress}>Save</Button>);
    const btn = screen.getByRole("button", { name: "Save" });
    expect(btn.className).toContain("bg-primary");
    fireEvent.click(btn);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["secondary", "bg-secondary"],
    ["ghost", "bg-transparent"],
  ] as const)("renders %s variant", (variant, cls) => {
    render(<Button variant={variant}>X</Button>);
    expect(screen.getByRole("button").className).toContain(cls);
  });

  it("is disabled and ignores clicks when disabled", () => {
    const onPress = vi.fn();
    render(
      <Button disabled onPress={onPress}>
        Save
      </Button>,
    );
    const btn = screen.getByRole("button");
    expect(btn).toBeDisabled();
    fireEvent.click(btn);
    expect(onPress).not.toHaveBeenCalled();
  });

  it("is busy, disabled and shows a status while loading", () => {
    const onPress = vi.fn();
    render(
      <Button loading loadingLabel="Loading" onPress={onPress}>
        Save
      </Button>,
    );
    const btn = screen.getByRole("button");
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
    fireEvent.click(btn);
    expect(onPress).not.toHaveBeenCalled();
  });

  it("meets the 44px touch target class", () => {
    render(<Button>X</Button>);
    expect(screen.getByRole("button").className).toContain("min-h-touch");
  });
});

describe("TextInput", () => {
  it("associates the label with the input", () => {
    render(<TextInput label="Email" />);
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
  });

  it("renders the error accessibly", () => {
    render(<TextInput label="Email" error="Invalid email" />);
    const input = screen.getByLabelText("Email");
    expect(screen.getByRole("alert")).toHaveTextContent("Invalid email");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Invalid email");
    expect(screen.getByRole("alert").className).toContain("text-[14px]");
  });

  it("has no alert without error and reports changes", () => {
    const onChangeText = vi.fn();
    render(<TextInput label="Name" onChangeText={onChangeText} />);
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "An" } });
    expect(onChangeText).toHaveBeenCalledWith("An");
  });
});
