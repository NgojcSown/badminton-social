import { expect, test, type APIRequestContext } from "@playwright/test";
import { SEED_PASSWORD } from "./helpers";

// ITA-105: goes through PostgREST (safeupdate preloaded), which pgTAP/psql do not. recompute_ratings() used to fail
// there with 21000 "DELETE requires a WHERE clause". Needs the seeded pending result ae7c4000-...-0002 (db reset).
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const MATCH = "ae7c4000-0000-4000-8000-000000000002";

async function token(request: APIRequestContext, email: string) {
  const res = await request.post(`${URL}/auth/v1/token?grant_type=password`, {
    headers: { apikey: KEY },
    data: { email, password: SEED_PASSWORD },
  });
  expect(res.ok()).toBe(true);
  return ((await res.json()) as { access_token: string }).access_token;
}

test("confirming a match over REST succeeds and updates ratings", async ({ request }) => {
  const jwt = await token(request, "seed3@test.local");
  const h = { apikey: KEY, Authorization: `Bearer ${jwt}` };
  const get = async (path: string) => {
    const res = await request.get(`${URL}/rest/v1/${path}`, { headers: h });
    expect(res.ok()).toBe(true);
    return (await res.json()) as Array<Record<string, unknown>>;
  };

  const before = await get(`match_players?match_id=eq.${MATCH}&select=user_id`);
  const players = before.map((r) => r.user_id as string);
  expect(players).toHaveLength(4);
  // Ratings are readable only through the privacy-aware RPCs (ITA-72).
  const snapshot = async () => {
    const out: Record<string, Array<Record<string, unknown>>> = {};
    for (const u of players) {
      const res = await request.post(`${URL}/rest/v1/rpc/player_rating_summary`, {
        headers: h,
        data: { p_user: u },
      });
      expect(res.ok()).toBe(true);
      out[u] = ((await res.json()) as Array<Record<string, unknown>>).map((r) => ({
        discipline: r.discipline,
        rating: r.rating,
        matches_played: r.matches_played,
      }));
    }
    return out;
  };
  const pre = await snapshot();

  const res = await request.post(`${URL}/rest/v1/rpc/resolve_match`, {
    headers: h,
    data: { p_match: MATCH, p_confirm: true },
  });
  expect(res.status(), await res.text()).toBeLessThan(300);

  const post = await snapshot();
  expect(post).not.toEqual(pre);
  for (const u of players) {
    const played = (s: typeof pre) => s[u]!.reduce((n, r) => n + Number(r.matches_played), 0);
    expect(played(post)).toBe(played(pre) + 1);
  }
});
