/**
 * Maps the web route returned by `describeNotification().href` to the matching Expo Router path.
 * Returns null when there is nowhere to go.
 */
export function mobileNotificationRoute(href: string | null): string | null {
  if (!href) return null;
  const m = /^\/(sessions|tournaments|messages|clubs|posts|players)\/([^/]+)$/.exec(href);
  if (m) {
    const [, kind, id] = m;
    if (kind === "messages") return `/chat/${id}`;
    // The other detail screens use the singular: /sessions/x -> /session/x, /posts/x -> /post/x.
    return `/${kind!.slice(0, -1)}/${id}`;
  }
  if (href === "/partners") return "/find";
  return href;
}
