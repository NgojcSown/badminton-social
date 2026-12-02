import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { I18nextProvider, createI18n } from "@bsn/i18n";

const signUp = vi.fn();

vi.mock("../lib/supabase/browser", () => ({
  getBrowserClient: () => ({
    auth: {
      signUp,
      resend: vi.fn(async () => ({ error: null })),
      getSession: async () => ({ data: { session: null } }),
    },
  }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

import { SignUpForm } from "../components/auth/SignUpForm";

function renderForm(locale: "vi" | "en") {
  render(
    <I18nextProvider i18n={createI18n(locale)}>
      <SignUpForm />
    </I18nextProvider>,
  );
}

const L = {
  vi: { name: "Tên hiển thị", email: "Email", password: "Mật khẩu", submit: "Đăng ký" },
  en: { name: "Display name", email: "Email", password: "Password", submit: "Sign up" },
};

async function fillAndSubmit(locale: "vi" | "en") {
  const l = L[locale];
  await userEvent.type(screen.getByLabelText(l.name), "Nguyễn Minh");
  await userEvent.type(screen.getByLabelText(l.email), "minh@test.local");
  await userEvent.type(screen.getByLabelText(l.password), "password123");
  await userEvent.click(screen.getByRole("button", { name: l.submit }));
}

describe("SignUpForm without a language field (UX-036)", () => {
  beforeEach(() => {
    signUp.mockReset();
    signUp.mockResolvedValue({ error: null });
  });

  it("UX-036: there is no locale select (vi)", () => {
    renderForm("vi");
    expect(screen.queryByTestId("locale")).toBeNull();
    expect(screen.queryByLabelText("Ngôn ngữ")).toBeNull();
    expect(screen.queryByText("Ngôn ngữ")).toBeNull();
  });

  it("UX-036: there is no Language field (en)", () => {
    renderForm("en");
    expect(screen.queryByTestId("locale")).toBeNull();
    expect(screen.queryByLabelText("Language")).toBeNull();
    expect(screen.queryByText("Language")).toBeNull();
  });

  it("UX-036: the form has no select control at all", () => {
    renderForm("vi");
    expect(screen.getByTestId("sign-up-form").querySelector("select")).toBeNull();
  });

  it("UX-036: sign-up sends locale en when the UI is English", async () => {
    renderForm("en");
    await fillAndSubmit("en");
    await waitFor(() => expect(signUp).toHaveBeenCalledOnce());
    const arg = signUp.mock.calls[0]![0] as { options: { data: { locale: string } } };
    expect(arg.options.data.locale).toBe("en");
  });

  it("UX-036: sign-up sends locale vi when the UI is Vietnamese", async () => {
    renderForm("vi");
    await fillAndSubmit("vi");
    await waitFor(() => expect(signUp).toHaveBeenCalledOnce());
    const arg = signUp.mock.calls[0]![0] as { options: { data: { locale: string } } };
    expect(arg.options.data.locale).toBe("vi");
  });
});
