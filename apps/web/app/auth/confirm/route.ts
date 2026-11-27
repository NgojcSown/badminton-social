import { NextResponse, type NextRequest } from "next/server";
import { fetchProfileLocale, type EmailOtpType } from "@bsn/core";
import { LOCALE_COOKIE } from "@bsn/i18n";
import { DEFAULT_AFTER_LOGIN, safeNext } from "../../../lib/auth-paths";
import { getServerClient } from "../../../lib/supabase/server";

const ONE_YEAR = 60 * 60 * 24 * 365;
const TYPES: readonly EmailOtpType[] = ["signup", "recovery", "email", "email_change", "invite"];

/** Target of the links in the confirmation and reset emails: exchanges the token hash for a session. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const failure = NextResponse.redirect(`${origin}/sign-in?error=confirm`);

  if (!tokenHash || !type || !TYPES.includes(type)) return failure;

  const supabase = await getServerClient();
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error) {
    return type === "recovery"
      ? NextResponse.redirect(`${origin}/reset-password?error=link`)
      : failure;
  }

  const target =
    type === "recovery"
      ? "/reset-password"
      : safeNext(searchParams.get("next"), DEFAULT_AFTER_LOGIN);
  const response = NextResponse.redirect(`${origin}${target}`);
  // Apply the saved language of the account.
  const locale = await fetchProfileLocale(supabase);
  if (locale) {
    response.cookies.set(LOCALE_COOKIE, locale, { path: "/", maxAge: ONE_YEAR, sameSite: "lax" });
  }
  return response;
}
