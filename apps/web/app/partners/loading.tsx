import { SkeletonCard, SkeletonScreen, Skeleton } from "../../components/states/Skeleton";
import { getServerI18n } from "../../lib/i18n-server";

export default async function Loading() {
  const { t } = await getServerI18n();
  return (
    <SkeletonScreen label={t("common:loading")} testID="loading-partners">
      <Skeleton className="h-8 w-48" />
      <div className="flex gap-2">
        <Skeleton className="h-11 w-28" />
        <Skeleton className="h-11 w-28" />
      </div>
      <SkeletonCard />
      <SkeletonCard />
      <SkeletonCard />
    </SkeletonScreen>
  );
}
