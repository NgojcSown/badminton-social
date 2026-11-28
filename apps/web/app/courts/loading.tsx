import { SkeletonCard, SkeletonScreen, Skeleton } from "../../components/states/Skeleton";
import { getServerI18n } from "../../lib/i18n-server";

export default async function Loading() {
  const { t } = await getServerI18n();
  return (
    <SkeletonScreen label={t("common:loading")} testID="loading-courts">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-11 w-full" />
      <SkeletonCard lines={2} />
      <SkeletonCard lines={2} />
      <SkeletonCard lines={2} />
    </SkeletonScreen>
  );
}
