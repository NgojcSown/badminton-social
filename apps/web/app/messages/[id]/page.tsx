import { notFound, redirect } from "next/navigation";
import { fetchConversation, isConversationMember } from "@bsn/core";
import { ChatThread } from "../../../components/chat/ChatThread";
import { getServerClient } from "../../../lib/supabase/server";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const client = await getServerClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) redirect("/sign-in");
  // Unknown id, or a conversation the user is not part of: not found, before any chat RPC fires.
  if (!isConversationMember(await fetchConversation(client, id), user.id)) notFound();
  return <ChatThread conversationId={id} userId={user.id} />;
}
