// Integration tests against the local Supabase stack (`supabase start`).
// Run with: SUPABASE_INTEGRATION=1 pnpm --filter @bsn/core test
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { newId } from "./ids";
import { fetchNotificationPage, NOTIFICATION_PAGE_SIZE } from "./notifications";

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

async function makeUser(label: string, displayName: string) {
  const email = `${label}-${newId().slice(0, 8)}@it.local`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: displayName },
  });
  if (error || !data.user) throw error;
  await admin.from("profiles").update({ display_name: displayName }).eq("id", data.user.id);
  const client = createClient(url, anonKey);
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw signIn.error;
  return { id: data.user.id, client };
}

describe.skipIf(!process.env.SUPABASE_INTEGRATION)("notifications actor join (local stack)", () => {
  it("returns the actor's name for a like, a null actor for a system warning, and pages by 30", async () => {
    const me = await makeUser("nj-me", "Me Reader");
    const lan = await makeUser("nj-lan", "Lan Tester");
    const postId = newId();
    const base = Date.now();
    const rows = [
      {
        user_id: me.id,
        actor_id: lan.id,
        type: "like",
        data: { post_id: postId },
        created_at: new Date(base).toISOString(),
      },
      {
        user_id: me.id,
        actor_id: null,
        type: "warning",
        data: { note: "x" },
        created_at: new Date(base - 1000).toISOString(),
      },
      ...Array.from({ length: 34 }, (_, i) => ({
        user_id: me.id,
        actor_id: lan.id,
        type: "message",
        data: { conversation_id: newId() },
        created_at: new Date(base - (i + 2) * 1000).toISOString(),
      })),
    ];
    const ins = await admin.from("notifications").insert(rows);
    expect(ins.error).toBeNull();

    const page1 = await fetchNotificationPage(me.client);
    expect(page1.items).toHaveLength(NOTIFICATION_PAGE_SIZE);
    expect(page1.hasMore).toBe(true);
    expect(page1.items[0]!.type).toBe("like");
    expect(page1.items[0]!.actor).toMatchObject({
      id: lan.id,
      name: "Lan Tester",
      avatarUrl: null,
    });
    expect(page1.items[1]!.type).toBe("warning");
    expect(page1.items[1]!.actor).toBeNull();

    const page2 = await fetchNotificationPage(me.client, {
      before: page1.items[page1.items.length - 1]!.created_at,
    });
    expect(page2.items).toHaveLength(36 - NOTIFICATION_PAGE_SIZE);
    expect(page2.hasMore).toBe(false);
    expect(page2.items[0]!.actor?.name).toBe("Lan Tester");
  });
});
