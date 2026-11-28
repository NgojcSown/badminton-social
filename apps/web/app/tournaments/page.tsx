import { redirect } from "next/navigation";
import { TournamentsView } from "../../components/tournaments/TournamentsView";
import { getServerClient } from "../../lib/supabase/server";

export default async function Page() {
  const client = await getServerClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) redirect("/sign-in");
  return <TournamentsView userId={user.id} />;
}
