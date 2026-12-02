const TYPES = ["signup", "recovery", "email", "email_change", "invite"];

/** Hosts a dev machine / phone on the same network can have: loopback, private ranges, `.local`. */
export function isLocalHost(host: string): boolean {
  if (host === "localhost" || host === "127.0.0.1" || host.endsWith(".local")) return true;
  const m = /^(\d{1,3})\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/.exec(host);
  if (!m) return false;
  const a = Number(m[1]);
  const b = Number(m[2]);
  return a === 10 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31);
}

/** Expo Go links are a dev convenience: off in production unless ALLOW_EXPO_LINKS=1 is set explicitly. */
export function expoLinksAllowed(
  env: { NODE_ENV?: string; ALLOW_EXPO_LINKS?: string } = process.env,
): boolean {
  return env.ALLOW_EXPO_LINKS === "1" || env.NODE_ENV !== "production";
}

/**
 * Builds the deep link the mobile bridge page forwards to, or null when the target is not allowed.
 * Allow-list: `badminton-social://auth/confirm` and `exp://<local host>:<port>/--/auth/confirm` (Expo Go),
 * so the page cannot be used to send tokens to an arbitrary app or host.
 */
export function mobileDeepLink(
  redirect: string | null,
  tokenHash: string | null,
  type: string | null,
  allowExpo: boolean = expoLinksAllowed(),
): string | null {
  if (!redirect || !tokenHash || !type || !TYPES.includes(type)) return null;
  let url: URL;
  try {
    url = new URL(redirect);
  } catch {
    return null;
  }
  if (url.search || url.hash || url.username || url.password) return null;
  const okApp =
    url.protocol === "badminton-social:" && url.host === "auth" && url.pathname === "/confirm";
  const okExpo =
    allowExpo &&
    url.protocol === "exp:" &&
    isLocalHost(url.hostname) &&
    url.pathname === "/--/auth/confirm";
  if (!okApp && !okExpo) return null;
  const q = new URLSearchParams({ token_hash: tokenHash, type });
  return `${url.protocol}//${url.host}${url.pathname}?${q.toString()}`;
}
