import { redirect } from "next/navigation";
import { fetchMyProfile } from "@bsn/core";
import { RankingsView } from "../../components/ratings/RankingsView";
import { getServerClient } from "../../lib/supabase/server";

export default async function Page() {
  const client = await getServerClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) redirect("/sign-in");
  const me = await fetchMyProfile(client);
  return <RankingsView defaultProvince={me?.province_code ?? null} />;
}
