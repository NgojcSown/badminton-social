import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, fetchMyProfile, isOnboarded } from "@bsn/core";
import { isGuestOnlyPath, isPublicPath, DEFAULT_AFTER_LOGIN } from "./lib/auth-paths";

const ONBOARDED_COOKIE = "bsn_onboarded";

/** Refreshes the Supabase session cookies and protects every route except the public ones. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
    {
      url: process.env.NEXT_PUBLIC_SUPABASE_URL,
      anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { pathname, search } = request.nextUrl;

  if (!user && !isPublicPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/sign-in";
    url.search = "";
    if (pathname !== "/") url.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(url);
  }
  if (user && isGuestOnlyPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = DEFAULT_AFTER_LOGIN;
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Signed-in users must finish onboarding (level + district). The cookie remembers the answer
  // per user so the profile is only queried until they have completed it.
  if (user && !isPublicPath(pathname) && pathname !== "/onboarding") {
    if (request.cookies.get(ONBOARDED_COOKIE)?.value !== user.id) {
      if (isOnboarded(await fetchMyProfile(supabase))) {
        response.cookies.set(ONBOARDED_COOKIE, user.id, { path: "/", sameSite: "lax" });
      } else {
        const url = request.nextUrl.clone();
        url.pathname = "/onboarding";
        url.search = "";
        return NextResponse.redirect(url);
      }
    }
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
