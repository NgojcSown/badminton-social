import Link from "next/link";
import { getServerI18n } from "../lib/i18n-server";

export default async function NotFound() {
  const { t } = await getServerI18n();
  return (
    <div
      data-testid="not-found"
      className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 px-4 py-16 text-center"
    >
      <h1 className="text-h2 font-bold">{t("errors:pageNotFound.title")}</h1>
      <p className="text-body text-muted-foreground">{t("errors:pageNotFound.description")}</p>
      <Link
        href="/"
        data-testid="not-found-home"
        className="inline-flex min-h-touch items-center rounded-md bg-primary px-4 text-body font-semibold text-primary-foreground"
      >
        {t("errors:pageNotFound.home")}
      </Link>
    </div>
  );
}
