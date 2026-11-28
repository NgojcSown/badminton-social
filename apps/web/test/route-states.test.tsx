import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { I18nextProvider, createI18n } from "@bsn/i18n";
import { RouteError } from "../components/states/RouteError";
import { Skeleton } from "../components/states/Skeleton";

describe("RouteError", () => {
  it.each([
    ["vi", "Đã có lỗi xảy ra", "Thử lại", "Về trang chủ"],
    ["en", "Something went wrong", "Try again", "Go home"],
  ] as const)(
    "shows the %s error page with retry and a home link",
    (locale, title, retry, home) => {
      const reset = vi.fn();
      render(
        <I18nextProvider i18n={createI18n(locale)}>
          <RouteError reset={reset} />
        </I18nextProvider>,
      );
      expect(screen.getByRole("alert")).toHaveTextContent(title);
      fireEvent.click(screen.getByRole("button", { name: retry }));
      expect(reset).toHaveBeenCalledTimes(1);
      expect(screen.getByRole("link", { name: home })).toHaveAttribute("href", "/");
    },
  );
});

describe("Skeleton", () => {
  it("stops pulsing under reduced motion", () => {
    const { container } = render(<Skeleton />);
    const cls = container.firstElementChild!.className;
    expect(cls).toContain("animate-pulse");
    expect(cls).toContain("motion-reduce:animate-none");
  });
});
