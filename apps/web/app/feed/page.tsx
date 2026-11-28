import { redirect } from "next/navigation";
import { FeedView } from "../../components/feed/FeedView";
import { getServerClient } from "../../lib/supabase/server";

export default async function Page() {
  const client = await getServerClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) redirect("/sign-in");
  return <FeedView userId={user.id} />;
}
