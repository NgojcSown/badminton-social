import { redirect } from "next/navigation";
import { OwnerVenues } from "../../components/booking/OwnerVenues";
import { getServerClient } from "../../lib/supabase/server";

export default async function Page() {
  const {
    data: { user },
  } = await (await getServerClient()).auth.getUser();
  if (!user) redirect("/sign-in");
  return <OwnerVenues userId={user.id} />;
}
