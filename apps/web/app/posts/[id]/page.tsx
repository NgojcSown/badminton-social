import Link from "next/link";
import { redirect } from "next/navigation";
import { fetchPost } from "@bsn/core";
import { EmptyState, Screen } from "@bsn/ui/web";
import { PostDetail } from "../../../components/feed/PostDetail";
import { getServerI18n } from "../../../lib/i18n-server";
import { getServerClient } from "../../../lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** One post with its comments open: where a like / comment notification leads. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { t } = await getServerI18n();
  const client = await getServerClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) redirect("/sign-in");
  const post = UUID.test(id) ? await fetchPost(client, id, user.id) : null;
  if (!post) {
    return (
      <Screen>
        <EmptyState title={t("feed:postNotFound")} description={t("feed:postNotFoundHint")} />
        <Link href="/feed" className="text-body font-semibold text-primary">
          {t("feed:backToFeed")}
        </Link>
      </Screen>
    );
  }
  return <PostDetail post={post} userId={user.id} />;
}
