// Deletes the calling user's account (Apple 5.1.1(v)). Requires a valid user JWT and an explicit
// confirmation body {"confirm":"DELETE"}. Order: storage objects -> auth user. Everything else
// (profile, notifications, blocks, preferences) cascades from auth.users; reports and the audit log
// keep their rows but lose the link to the user.
import { createClient } from "npm:@supabase/supabase-js@2";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" });

  const url = Deno.env.get("SUPABASE_URL")!;
  const authHeader = req.headers.get("Authorization") ?? "";
  const caller = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userError } = await caller.auth.getUser();
  if (userError || !userData.user) return json(401, { error: "unauthorized" });

  const body = await req.json().catch(() => null);
  if (body?.confirm !== "DELETE") return json(400, { error: "confirmation_required" });

  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const userId = userData.user.id;

  const { data: objects, error: listError } = await admin.rpc("storage_objects_of", {
    p_user_id: userId,
  });
  if (listError) return json(500, { error: "storage_list_failed" });

  const byBucket = new Map<string, string[]>();
  for (const o of (objects ?? []) as { bucket_id: string; name: string }[]) {
    byBucket.set(o.bucket_id, [...(byBucket.get(o.bucket_id) ?? []), o.name]);
  }
  for (const [bucket, names] of byBucket) {
    const { error } = await admin.storage.from(bucket).remove(names);
    if (error) return json(500, { error: "storage_remove_failed" });
  }

  const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
  if (deleteError) return json(500, { error: "delete_failed" });
  return json(200, { deleted: true });
});
