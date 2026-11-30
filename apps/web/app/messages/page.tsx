import { redirect } from "next/navigation";
import { MessagesEmptyThread } from "../../components/chat/MessagesEmptyThread";
import { getServerClient } from "../../lib/supabase/server";

export default async function Page() {
  const {
    data: { user },
  } = await (await getServerClient()).auth.getUser();
  if (!user) redirect("/sign-in");
  return <MessagesEmptyThread />;
}
