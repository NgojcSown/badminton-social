import { cookies } from "next/headers";
import { createServerClient } from "@bsn/core";

/** Supabase client for server components and route handlers, bound to the request cookies. */
export async function getServerClient() {
  const store = await cookies();
  return createServerClient({
    getAll: () => store.getAll(),
    setAll: (toSet) => {
      try {
        toSet.forEach(({ name, value, options }) => store.set(name, value, options));
      } catch {
        // Called from a Server Component: cookies are read-only there. The proxy refreshes the session.
      }
    },
  });
}
