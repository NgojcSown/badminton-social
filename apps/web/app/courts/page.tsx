import { fetchCourts } from "@bsn/core";
import { EmptyState, Heading, Screen } from "@bsn/ui/web";
import { priceLine } from "../../components/courts/format";
import { getServerI18n } from "../../lib/i18n-server";
import { getServerClient } from "../../lib/supabase/server";

export default async function Page() {
  const { t, locale } = await getServerI18n();
  const courts = await fetchCourts(await getServerClient());
  return (
    <Screen>
      <Heading level={1}>{t("courts:title")}</Heading>
      {courts.length === 0 ? (
        <EmptyState title={t("courts:empty")} />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2" data-testid="court-list">
          {courts.map((c) => (
            <li key={c.id} className="rounded-md border border-border p-3" data-testid="court-item">
              <p className="text-body font-semibold">{c.name}</p>
              <p className="text-body text-muted">{c.address}</p>
              <p className="text-caption text-muted">
                {t("courts:courtCount", { count: c.court_count })}
                {priceLine(c, t as never, locale) ? ` · ${priceLine(c, t as never, locale)}` : ""}
                {c.phone ? ` · ${c.phone}` : ""}
              </p>
              {c.is_sample ? <p className="text-caption text-muted">{t("courts:sample")}</p> : null}
            </li>
          ))}
        </ul>
      )}
    </Screen>
  );
}
