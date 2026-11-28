// Integration tests against the local Supabase stack (`supabase start`, seeded by `pnpm db:reset`).
// Run with: SUPABASE_INTEGRATION=1 pnpm --filter @bsn/core test
import { createClient } from "@supabase/supabase-js";
import { afterAll, describe, expect, it } from "vitest";
import { cancelBooking, confirmBooking, fetchAvailability, holdBooking, vnDay } from "./booking";
import { newId } from "./ids";

const url = process.env.SUPABASE_URL ?? "http://127.0.0.1:54321";
// Well-known public keys of the local Supabase demo stack.
const anonKey =
  process.env.SUPABASE_ANON_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0";
const serviceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";

const admin = createClient(url, serviceKey);
const password = "Password123!";
const COURT = "b00c0000-0000-4000-8000-000000000001";
const UNIT = "b00d0000-0000-4000-8000-000000000011";
const created: string[] = [];

async function makeUser(label: string) {
  const email = `${label}-${newId().slice(0, 8)}@it.local`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) throw error;
  created.push(data.user.id);
  const client = createClient(url, anonKey);
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw signIn.error;
  return { id: data.user.id, client };
}

/** A whole-hour slot 20-40 days ahead at a random hour, so repeated runs rarely collide. */
function randomSlot() {
  const day = vnDay(new Date(Date.now() + (20 + Math.floor(Math.random() * 20)) * 86_400_000));
  const hour = 6 + Math.floor(Math.random() * 15);
  const hh = (h: number) => String(h).padStart(2, "0");
  return {
    day,
    start: `${day}T${hh(hour)}:00:00+07:00`,
    end: `${day}T${hh(hour + 1)}:00:00+07:00`,
  };
}

describe.skipIf(!process.env.SUPABASE_INTEGRATION)("court booking (local stack)", () => {
  afterAll(async () => {
    await admin.from("court_bookings").delete().in("user_id", created);
    for (const id of created) await admin.auth.admin.deleteUser(id);
  });

  it("lets exactly one of several simultaneous clients book the same unit and slot", async () => {
    const users = await Promise.all(Array.from({ length: 6 }, (_, i) => makeUser(`race${i}`)));
    const slot = randomSlot();
    const results = await Promise.all(
      users.map((u) => holdBooking(u.client, UNIT, slot.start, slot.end)),
    );
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    const lost = results.filter((r) => !r.ok);
    expect(lost).toHaveLength(5);
    for (const r of lost) expect(r.ok === false && r.error).toBe("slot_taken");
    const { count } = await admin
      .from("court_bookings")
      .select("id", { count: "exact", head: true })
      .eq("court_unit_id", UNIT)
      .eq("starts_at", new Date(slot.start).toISOString())
      .neq("status", "cancelled");
    expect(count).toBe(1);
  });

  it("frees an expired hold, and a released slot can be booked again", async () => {
    const [a, b] = await Promise.all([makeUser("holdA"), makeUser("holdB")]);
    const slot = randomSlot();
    const held = await holdBooking(a.client, UNIT, slot.start, slot.end);
    expect(held.ok).toBe(true);
    if (!held.ok) return;
    expect((await holdBooking(b.client, UNIT, slot.start, slot.end)).ok).toBe(false);
    await admin
      .from("court_bookings")
      .update({ hold_expires_at: new Date(Date.now() - 60_000).toISOString() })
      .eq("id", held.value);
    const grid = await fetchAvailability(b.client, COURT, slot.day);
    expect(
      grid.find(
        (s) =>
          s.unit_id === UNIT && new Date(s.slot_start).getTime() === new Date(slot.start).getTime(),
      )?.state,
    ).toBe("free");
    expect((await holdBooking(b.client, UNIT, slot.start, slot.end)).ok).toBe(true);
    const late = await confirmBooking(a.client, held.value, "cash");
    expect(late.ok).toBe(false);
  });

  it("refuses cancelling a confirmed booking inside the cutoff", async () => {
    const u = await makeUser("cutoff");
    const start = new Date(Date.now() + 3 * 3_600_000);
    const { data } = await admin
      .from("court_bookings")
      .insert({
        court_id: COURT,
        court_unit_id: "b00d0000-0000-4000-8000-000000000013",
        user_id: u.id,
        starts_at: start.toISOString(),
        ends_at: new Date(start.getTime() + 3_600_000).toISOString(),
        status: "confirmed",
        payment_method: "cash",
        price_vnd: 70000,
      })
      .select("id")
      .single();
    const res = await cancelBooking(u.client, data!.id);
    expect(res).toEqual({ ok: false, error: "cancel_after_cutoff" });
    await admin.from("court_bookings").delete().eq("id", data!.id);
  });
});
