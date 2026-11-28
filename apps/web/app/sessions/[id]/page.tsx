import { redirect } from "next/navigation";
import { SessionDetail } from "../../../components/clubs/SessionDetail";
import { getServerClient } from "../../../lib/supabase/server";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const client = await getServerClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) redirect("/sign-in");
  return <SessionDetail sessionId={id} userId={user.id} />;
}
