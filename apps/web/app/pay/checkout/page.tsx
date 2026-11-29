import Link from "next/link";
import { fetchCheckout } from "@bsn/core";
import { EmptyState, Heading, Screen } from "@bsn/ui/web";
import { isAllowedReturnTo, paymentDeepLink } from "../../../lib/payment-link";
import { getServerI18n } from "../../../lib/i18n-server";
import { getServerClient } from "../../../lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const vnd = (n: number) => `${new Intl.NumberFormat("vi-VN").format(n)} ₫`;
const tz = "Asia/Ho_Chi_Minh";

type Search = { payment?: string; to?: string; error?: string };

/**
 * SANDBOX checkout (mock payment, no real money). Public on purpose: the mobile in-app browser has no web session, so the
 * unguessable payment id in the URL is the capability. Format: /pay/checkout?payment=<id>[&to=<allow-listed deep link>].
 */
export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const { t: translate, locale } = await getServerI18n();
  const t = translate as unknown as (key: string, opts?: Record<string, unknown>) => string;
  const id = sp.payment ?? "";
  const checkout = UUID.test(id) ? await fetchCheckout(await getServerClient(), id) : null;
  if (!checkout) {
    return (
      <Screen>
        <EmptyState title={t("booking:pay.notFound")} />
      </Screen>
    );
  }
  const to = isAllowedReturnTo(sp.to) ? (sp.to as string) : "";
  const when = new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", {
    timeZone: tz,
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
  const hhmm = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const pending = checkout.status === "pending";
  const statusKey = `booking:pay.status${checkout.status[0]!.toUpperCase()}${checkout.status.slice(1)}`;
  const appLink = to ? paymentDeepLink(to, id, checkout.status) : null;
  const btn = "min-h-touch rounded-full px-4 text-body font-semibold";

  return (
    <Screen>
      <p
        role="note"
        data-testid="sandbox-banner"
        className="rounded-md border-2 border-dashed border-danger p-2 text-center text-body font-bold text-danger"
      >
        {t("booking:pay.sandbox")}
      </p>
      <Heading level={1}>{t("booking:pay.title")}</Heading>
      <dl className="flex flex-col gap-1 rounded-card border border-border bg-card p-4 text-body shadow-e1">
        <div className="flex justify-between gap-4">
          <dt className="text-muted">{t("booking:pay.court")}</dt>
          <dd className="text-right font-semibold">
            {checkout.court_name} · {checkout.unit_name}
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">{t("booking:pay.time")}</dt>
          <dd className="text-right">
            {when.format(new Date(checkout.starts_at))}–{hhmm.format(new Date(checkout.ends_at))}
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">{t("booking:pay.bookingTotal")}</dt>
          <dd>{vnd(checkout.booking_total_vnd)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">
            {t("booking:pay.amount")} (
            {t(checkout.type === "full" ? "booking:pay.typeFull" : "booking:pay.typeDeposit")})
          </dt>
          <dd className="text-heading font-bold" data-testid="pay-amount">
            {vnd(checkout.amount_vnd)}
          </dd>
        </div>
      </dl>

      {sp.error ? (
        <p role="alert" className="text-body text-danger">
          {t("booking:pay.error")}
        </p>
      ) : null}

      {pending ? (
        <form
          method="post"
          action="/pay/action"
          className="flex flex-col gap-2"
          data-testid="sandbox-form"
        >
          <input type="hidden" name="payment" value={id} />
          <input type="hidden" name="to" value={to} />
          <button
            type="submit"
            name="outcome"
            value="succeeded"
            data-testid="pay-success"
            className={`${btn} bg-primary text-primary-foreground`}
          >
            {t("booking:pay.success")}
          </button>
          <button
            type="submit"
            name="outcome"
            value="failed"
            data-testid="pay-fail"
            className={`${btn} border border-danger text-danger`}
          >
            {t("booking:pay.fail")}
          </button>
          <button
            type="submit"
            name="outcome"
            value="cancelled"
            data-testid="pay-cancel"
            className={`${btn} border border-border`}
          >
            {t("booking:pay.cancel")}
          </button>
          <p className="text-caption text-muted">{t("booking:pay.hint")}</p>
        </form>
      ) : (
        <div className="flex flex-col gap-2" data-testid="pay-done">
          <p role="status" className="text-body font-semibold">
            {t(statusKey, { amount: vnd(checkout.refund_amount_vnd) })}
          </p>
          {appLink ? (
            <a href={appLink} className="text-body font-semibold text-primary">
              {t("booking:pay.openApp")}
            </a>
          ) : (
            <Link href="/bookings" className="text-body font-semibold text-primary">
              {t("booking:pay.openBookings")}
            </Link>
          )}
        </div>
      )}
    </Screen>
  );
}
