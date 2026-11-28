import { redirect } from "next/navigation";
import { TournamentDetail } from "../../../components/tournaments/TournamentDetail";
import { getServerClient } from "../../../lib/supabase/server";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const client = await getServerClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) redirect("/sign-in");
  return <TournamentDetail tournamentId={id} userId={user.id} />;
}
