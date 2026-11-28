import { SkeletonCard, SkeletonScreen, Skeleton } from "../../components/states/Skeleton";
import { getServerI18n } from "../../lib/i18n-server";

export default async function Loading() {
  const { t } = await getServerI18n();
  return (
    <SkeletonScreen label={t("common:loading")} testID="loading-messages">
      <Skeleton className="h-8 w-40" />
      <SkeletonCard lines={1} />
      <SkeletonCard lines={1} />
      <SkeletonCard lines={1} />
      <SkeletonCard lines={1} />
    </SkeletonScreen>
  );
}
