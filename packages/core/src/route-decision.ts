export type SignedInRoute = "/sign-in" | "/onboarding" | "/feed";

/**
 * Single source of truth for where a user belongs after any auth event (launch, sign-in,
 * confirm deep link, password reset). Must stay in sync with the `Stack.Protected` guards in
 * the mobile root layout: redirecting to a guarded route loops forever.
 * Returns `null` while the session or onboarding state is still being resolved.
 */
export function homeRouteFor(
  signedIn: boolean | undefined,
  onboarded: boolean | undefined,
): SignedInRoute | null {
  if (signedIn === undefined) return null;
  if (!signedIn) return "/sign-in";
  if (onboarded === undefined) return null;
  return onboarded ? "/feed" : "/onboarding";
}
