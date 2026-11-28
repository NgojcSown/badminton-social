// Integration tests against the local Supabase stack (`supabase start` + `supabase functions serve`).
// Run with: SUPABASE_INTEGRATION=1 pnpm --filter @bsn/core test
import { createClient } from "@supabase/supabase-js";
import { newId } from "./ids";
import { describe, expect, it } from "vitest";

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

async function makeUser(label: string) {
  const email = `${label}-${newId().slice(0, 8)}@it.local`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) throw error;
  const client = createClient(url, anonKey);
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw signIn.error;
  return { id: data.user.id, email, client };
}

describe.skipIf(!process.env.SUPABASE_INTEGRATION)("safety (local stack)", () => {
  it("delivers a new notification to the Realtime inbox in under 2 s", async () => {
    const user = await makeUser("notif");
    await user.client.realtime.setAuth(
      (await user.client.auth.getSession()).data.session!.access_token,
    );
    const received = new Promise<number>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("no realtime event")), 12000);
      user.client
        .channel(`inbox-${user.id}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "notifications",
            filter: `user_id=eq.${user.id}`,
          },
          () => {
            clearTimeout(timer);
            resolve(Date.now());
          },
        )
        .subscribe(async (status) => {
          if (status === "SUBSCRIBED") {
            (globalThis as { __t0?: number }).__t0 = Date.now();
            await admin.rpc("create_notification", { p_user_id: user.id, p_type: "invite" });
          }
        });
    });
    const t1 = await received;
    expect(t1 - (globalThis as { __t0?: number }).__t0!).toBeLessThan(2000);
    await admin.auth.admin.deleteUser(user.id);
  }, 15000);

  it("a banned user cannot sign in", async () => {
    const mod = await makeUser("mod");
    const target = await makeUser("target");
    await admin.from("profiles").update({ role: "moderator" }).eq("id", mod.id);
    const { error } = await mod.client.rpc("moderate", {
      p_action: "ban_user",
      p_target_user_id: target.id,
    });
    expect(error).toBeNull();
    const retry = await createClient(url, anonKey).auth.signInWithPassword({
      email: target.email,
      password,
    });
    expect(retry.error).not.toBeNull();
    // Leave no rows behind: pgTAP and seed-based checks assume the seeded audit log / queue.
    await admin.from("admin_actions").delete().eq("actor_id", mod.id);
    await admin.auth.admin.deleteUser(mod.id);
    await admin.auth.admin.deleteUser(target.id);
  });

  it("account deletion removes the user, their data and storage objects", async () => {
    const user = await makeUser("del");
    const other = await makeUser("other");
    const path = `${user.id}/avatar.txt`;
    const up = await user.client.storage.from("avatars").upload(path, new Blob(["x"]));
    expect(up.error).toBeNull();
    await admin.rpc("create_notification", {
      p_user_id: user.id,
      p_type: "like",
      p_actor_id: other.id,
    });
    await other.client.from("reports").insert({
      reporter_id: other.id,
      target_type: "user",
      target_id: user.id,
      target_user_id: user.id,
      reason: "spam",
    });

    // Confirmation is required.
    const refused = await fetch(`${url}/functions/v1/delete-account`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${(await user.client.auth.getSession()).data.session!.access_token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({}),
    });
    expect(refused.status).toBe(400);

    const ok = await fetch(`${url}/functions/v1/delete-account`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${(await user.client.auth.getSession()).data.session!.access_token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ confirm: "DELETE" }),
    });
    expect(ok.status).toBe(200);

    const signIn = await createClient(url, anonKey).auth.signInWithPassword({
      email: user.email,
      password,
    });
    expect(signIn.error).not.toBeNull();
    expect((await admin.from("profiles").select("id").eq("id", user.id)).data).toEqual([]);
    expect((await admin.from("notifications").select("id").eq("user_id", user.id)).data).toEqual(
      [],
    );
    const { data: objs } = await admin.rpc("storage_objects_of", { p_user_id: user.id });
    expect(objs).toEqual([]);
    const { data: left } = await admin.storage.from("avatars").list(user.id);
    expect(left).toEqual([]);
    // Reports about the user are kept for moderation history, unlinked from the deleted user.
    const { data: rep } = await admin
      .from("reports")
      .select("target_user_id")
      .eq("target_id", user.id);
    expect(rep?.[0]?.target_user_id).toBeNull();

    await admin.from("reports").delete().eq("target_id", user.id);
    await admin.auth.admin.deleteUser(other.id);
  }, 30000);
});
