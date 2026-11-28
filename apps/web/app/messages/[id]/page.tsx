import { redirect } from "next/navigation";
import { ChatThread } from "../../../components/chat/ChatThread";
import { getServerClient } from "../../../lib/supabase/server";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const {
    data: { user },
  } = await (await getServerClient()).auth.getUser();
  if (!user) redirect("/sign-in");
  return <ChatThread conversationId={id} userId={user.id} />;
}
