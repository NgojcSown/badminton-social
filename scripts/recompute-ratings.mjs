// Manual run of the idempotent ratings job: replays every confirmed match from scratch (public.recompute_ratings()).
// The same function runs from triggers whenever a result is confirmed. Needs the local stack.
// Usage: pnpm ratings:recompute   (env: DB_CONTAINER=supabase_db_badminton-social)
import { execFileSync } from "node:child_process";

const container = process.env.DB_CONTAINER ?? "supabase_db_badminton-social";
const out = execFileSync(
  "docker",
  ["exec", container, "psql", "-U", "postgres", "-tA", "-c", "select public.recompute_ratings()"],
  { encoding: "utf8" },
);
console.log(`Recomputed ratings from ${out.trim()} confirmed matches.`);
