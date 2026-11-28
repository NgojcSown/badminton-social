import { notFound, redirect } from "next/navigation";
import { OwnerVenue } from "../../../components/booking/OwnerVenue";
import { getServerClient } from "../../../lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function Page({ params }: { params: Promise<{ courtId: string }> }) {
  const { courtId } = await params;
  const client = await getServerClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) redirect("/sign-in");
  if (!UUID.test(courtId)) notFound();
  // Only the venue's owner gets the console (the RPCs enforce this again server-side).
  const { data } = await client
    .from("courts")
    .select("id")
    .eq("id", courtId)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!data) notFound();
  return <OwnerVenue courtId={courtId} />;
}
