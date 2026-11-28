/**
 * Maps the web route returned by `describeNotification().href` to the matching Expo Router path.
 * Returns null when there is nowhere to go.
 */
export function mobileNotificationRoute(href: string | null): string | null {
  if (!href) return null;
  const m = /^\/(sessions|tournaments|messages|clubs)\/([^/]+)$/.exec(href);
  if (m) {
    const [, kind, id] = m;
    if (kind === "sessions") return `/session/${id}`;
    if (kind === "tournaments") return `/tournament/${id}`;
    if (kind === "messages") return `/chat/${id}`;
    return "/clubs";
  }
  if (href === "/partners") return "/find";
  return href;
}
