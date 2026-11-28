import { redirect } from "next/navigation";
import { ClubsView } from "../../components/clubs/ClubsView";
import { getServerClient } from "../../lib/supabase/server";

export default async function Page() {
  const client = await getServerClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) redirect("/sign-in");
  return <ClubsView />;
}
