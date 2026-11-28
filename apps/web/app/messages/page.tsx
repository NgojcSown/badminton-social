import { redirect } from "next/navigation";
import { ChatInbox } from "../../components/chat/ChatInbox";
import { getServerClient } from "../../lib/supabase/server";

export default async function Page() {
  const {
    data: { user },
  } = await (await getServerClient()).auth.getUser();
  if (!user) redirect("/sign-in");
  return <ChatInbox userId={user.id} />;
}
