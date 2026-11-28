import { redirect } from "next/navigation";
import { NotificationInbox } from "../../components/safety/NotificationInbox";
import { getServerClient } from "../../lib/supabase/server";

export default async function Page() {
  const {
    data: { user },
  } = await (await getServerClient()).auth.getUser();
  if (!user) redirect("/sign-in");
  return <NotificationInbox userId={user.id} />;
}
