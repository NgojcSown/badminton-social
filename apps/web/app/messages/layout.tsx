import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { MessagesShell } from "../../components/chat/MessagesShell";
import { getServerClient } from "../../lib/supabase/server";

export default async function Layout({ children }: { children: ReactNode }) {
  const {
    data: { user },
  } = await (await getServerClient()).auth.getUser();
  if (!user) redirect("/sign-in");
  return <MessagesShell userId={user.id}>{children}</MessagesShell>;
}
