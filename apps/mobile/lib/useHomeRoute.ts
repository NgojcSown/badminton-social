import { homeRouteFor } from "@bsn/core";
import { useSession } from "./auth";
import { useOnboarding } from "./onboarding";

/** Where the current user belongs right now; `null` while still resolving. */
export function useHomeRoute() {
  const session = useSession();
  const { onboarded } = useOnboarding();
  return homeRouteFor(session === undefined ? undefined : session !== null, onboarded);
}
