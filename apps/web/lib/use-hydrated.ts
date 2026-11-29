import { useSyncExternalStore } from "react";

const noop = () => () => {};

/**
 * False in the server HTML and during hydration, true once React runs in the browser.
 * Auth forms disable their submit button until then: a click before hydration would otherwise
 * do a native GET submit and reload the page with an empty query (`/sign-in?`).
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}
