import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { I18nextProvider, createI18n } from "@bsn/i18n";

const signInWithPassword = vi.fn();
const replace = vi.fn();

vi.mock("../lib/supabase/browser", () => ({
  getBrowserClient: () => ({
    auth: {
      signInWithPassword,
      getSession: async () => ({ data: { session: null } }),
    },
  }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, refresh: vi.fn() }) }));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

import { SignInForm } from "../components/auth/SignInForm";

function renderForm(locale: "vi" | "en", next?: string) {
  render(
    <I18nextProvider i18n={createI18n(locale)}>
      <SignInForm next={next} />
    </I18nextProvider>,
  );
}

describe("SignInForm", () => {
  beforeEach(() => {
    signInWithPassword.mockReset();
    replace.mockReset();
  });

  it("shows a translated error for a wrong password (vi)", async () => {
    signInWithPassword.mockResolvedValue({ error: { code: "invalid_credentials", status: 400 } });
    renderForm("vi");
    await userEvent.type(screen.getByLabelText("Email"), "a@test.local");
    await userEvent.type(screen.getByLabelText("Mật khẩu"), "wrong-password");
    await userEvent.click(screen.getByRole("button", { name: "Đăng nhập" }));
    expect(await screen.findByText("Email hoặc mật khẩu không đúng.")).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it("shows the english error (en)", async () => {
    signInWithPassword.mockResolvedValue({ error: { code: "invalid_credentials", status: 400 } });
    renderForm("en");
    await userEvent.type(screen.getByLabelText("Email"), "a@test.local");
    await userEvent.type(screen.getByLabelText("Password"), "wrong-password");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Incorrect email or password.")).toBeInTheDocument();
  });

  it("validates before calling Supabase", async () => {
    renderForm("en");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Please enter your email.")).toBeInTheDocument();
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  it("returns to the requested route after sign-in", async () => {
    signInWithPassword.mockResolvedValue({ error: null });
    renderForm("en", "/courts");
    await userEvent.type(screen.getByLabelText("Email"), "a@test.local");
    await userEvent.type(screen.getByLabelText("Password"), "password123");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/courts"));
  });
});
