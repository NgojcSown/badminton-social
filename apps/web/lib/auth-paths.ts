/** Routes reachable without a session. Everything else redirects to /sign-in. */
const PUBLIC_PREFIXES = [
  "/sign-in",
  "/sign-up",
  "/forgot-password",
  "/reset-password",
  "/auth",
  "/dev",
  // Sandbox checkout: opened from the mobile in-app browser, which has no web session. The payment id is the capability.
  "/pay",
];

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** Pages that only make sense when signed out (signed-in users are sent to the app). */
export function isGuestOnlyPath(pathname: string): boolean {
  return ["/sign-in", "/sign-up", "/forgot-password"].includes(pathname);
}

export const DEFAULT_AFTER_LOGIN = "/feed";

/** Accepts only same-origin absolute paths, so `?next=` cannot be used as an open redirect. */
export function safeNext(next: string | null | undefined, fallback = DEFAULT_AFTER_LOGIN): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\"))
    return fallback;
  return next;
}
