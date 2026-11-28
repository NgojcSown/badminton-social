import { redirect } from "next/navigation";
import { ClubDetail } from "../../../components/clubs/ClubDetail";
import { getServerClient } from "../../../lib/supabase/server";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const client = await getServerClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) redirect("/sign-in");
  return <ClubDetail clubId={id} userId={user.id} />;
}
