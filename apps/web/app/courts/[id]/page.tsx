import Link from "next/link";
import {
  DAYS,
  fetchCourt,
  fetchReviews,
  isOpenNow,
  ratingLabel,
  vietnamClock,
  type OpeningHours,
} from "@bsn/core";
import { EmptyState, Heading, Screen } from "@bsn/ui/web";
import { BookingPanel } from "../../../components/booking/BookingPanel";
import { ContactButtons } from "../../../components/courts/ContactButtons";
import { ReviewSection } from "../../../components/courts/ReviewSection";
import { ShareButton } from "../../../components/courts/ShareButton";
import { Stars } from "../../../components/courts/StarRating";
import { priceFrom, priceLine } from "../../../components/courts/format";
import { StatusChip } from "../../../components/ui/Chip";
import { GlassSurface } from "../../../components/ui/GlassSurface";
import { getServerI18n } from "../../../lib/i18n-server";
import { getServerClient } from "../../../lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { t, locale } = await getServerI18n();
  const client = await getServerClient();
  const court = UUID.test(id) ? await fetchCourt(client, id) : null;
  if (!court) {
    return (
      <Screen>
        <EmptyState title={t("courts:notFound")} />
        <Link href="/courts" className="text-body font-semibold text-primary">
          {t("courts:back")}
        </Link>
      </Screen>
    );
  }
  const [reviews, { data: auth }, { data: bookable }] = await Promise.all([
    fetchReviews(client, court.id),
    client.auth.getUser(),
    client.from("courts").select("booking_enabled").eq("id", court.id).maybeSingle(),
  ]);
  const hours = court.opening_hours as OpeningHours;
  const rating = ratingLabel(court);
  const price = priceLine(court, t as never, locale);
  const from = priceFrom(court, locale);
  const todayKey = vietnamClock(new Date()).day;
  const today = hours[todayKey];
  const open = isOpenNow(hours);
  const facts = [
    t("courts:courtCount", { count: court.court_count }),
    court.is_sample ? t("courts:sample") : null,
  ].filter(Boolean);
  return (
    <Screen>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <div
            data-testid="court-hero"
            className="relative flex min-h-40 items-start justify-between gap-2 overflow-hidden rounded-panel border border-border bg-secondary p-3 shadow-e1 lg:min-h-72"
          >
            {court.photos[0] ? (
              <img
                src={court.photos[0]}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <CourtArt />
            )}
            {/* Hero chips sit on an image, not content: solid, so the page stays at 3 blurred layers. */}
            <Link
              href="/courts"
              className="relative inline-flex min-h-touch items-center rounded-full border border-border bg-card px-4 text-body font-semibold text-foreground shadow-e1"
            >
              {t("courts:back")}
            </Link>
            <span className="relative">
              <ShareButton title={court.name} />
            </span>
          </div>
          <div className="flex flex-col gap-2">
            <Heading level={1}>{court.name}</Heading>
            <p className="text-body text-muted">{court.address}</p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <StatusChip tone={open ? "success" : "danger"} size="md" testID="court-status">
                {open ? t("courts:openStatus") : t("courts:closedStatus")}
              </StatusChip>
              <p className="flex items-center gap-2 text-body" data-testid="rating-summary">
                {rating ? (
                  <>
                    <Stars value={Number(rating)} label={rating} />
                    {t("courts:ratingSummary", { avg: rating, count: court.rating_count })}
                  </>
                ) : (
                  t("courts:unrated")
                )}
              </p>
            </div>
          </div>
          <ContactButtons
            phone={court.phone}
            zalo={court.zalo ?? court.phone}
            callLabel={t("courts:call")}
            zaloLabel={t("courts:zalo")}
            noneLabel={t("courts:contactNone")}
          />

          <section
            aria-labelledby="info-heading"
            className="flex flex-col gap-2 rounded-panel border border-border bg-card p-4 shadow-e1"
          >
            <h2 id="info-heading" className="text-heading font-semibold">
              {t("courts:infoTitle")}
            </h2>
            <details className="group">
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 [&::-webkit-details-marker]:hidden">
                <span className="text-body" data-testid="hours-today">
                  <span className="sr-only">{t("courts:hoursTitle")}: </span>
                  {today
                    ? t("courts:hoursToday", { open: today.open, close: today.close })
                    : t("courts:hoursTodayClosed")}
                </span>
                <span className="inline-flex min-h-touch items-center rounded-full bg-secondary px-4 text-label font-semibold text-secondary-foreground">
                  <span className="group-open:hidden">{t("courts:hoursShowAll")}</span>
                  <span className="hidden group-open:inline">{t("courts:hoursHideAll")}</span>
                </span>
              </summary>
              <ul className="mt-2 flex flex-col gap-1 text-body" data-testid="hours-week">
                {DAYS.map((d) => {
                  const h = hours[d];
                  return (
                    <li key={d} className={d === todayKey ? "font-semibold" : undefined}>
                      {t(`courts:day.${d}`)}:{" "}
                      {h ? `${h.open} – ${h.close}` : t("courts:field.closed")}
                    </li>
                  );
                })}
              </ul>
            </details>
            <p className="text-label text-muted">
              {facts.join(" · ")}
              {price ? <span className="lg:hidden">{` · ${price}`}</span> : null}
            </p>
          </section>

          {bookable?.booking_enabled ? (
            <BookingPanel courtId={court.id} signedIn={auth.user !== null} />
          ) : null}

          <section aria-labelledby="photos-heading" className="flex flex-col gap-1">
            <h2 id="photos-heading" className="text-heading font-semibold">
              {t("courts:photos")}
            </h2>
            {court.photos.length === 0 ? (
              <p className="text-body text-muted">{t("courts:noPhotos")}</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {court.photos.map((src) => (
                  <img key={src} src={src} alt="" className="h-32 w-48 rounded-card object-cover" />
                ))}
              </div>
            )}
          </section>

          <ReviewSection courtId={court.id} userId={auth.user?.id ?? null} reviews={reviews} />
        </div>

        {/* Side card from lg: solid (it sits over page content), sticky under the fixed header. */}
        <aside
          data-testid="price-card"
          aria-label={t("courts:priceLabel")}
          className="sticky top-24 hidden flex-col gap-3 rounded-panel border border-border bg-card p-5 shadow-e2 lg:flex"
        >
          {from ? (
            <p className="flex flex-col">
              <span className="text-label text-muted">
                {from.range ? t("courts:priceFrom") : t("courts:priceLabel")}
              </span>
              <span className="text-h2 font-bold text-foreground">
                {t("courts:priceValue", { price: from.amount })}
              </span>
            </p>
          ) : (
            <p className="text-body text-muted">{t("courts:mapNoPrice")}</p>
          )}
          <hr className="border-border" />
          {bookable?.booking_enabled ? (
            <a
              href="#booking-heading"
              className="inline-flex min-h-touch items-center justify-center rounded-full bg-primary px-5 text-body font-semibold text-primary-foreground shadow-e1"
            >
              {t("courts:bookNow")}
            </a>
          ) : null}
          <a
            href="#reviews-heading"
            className="inline-flex min-h-touch items-center justify-center rounded-full border border-border bg-card px-5 text-body font-semibold text-foreground"
          >
            {t("courts:writeReview")}
          </a>
        </aside>
      </div>

      {bookable?.booking_enabled ? (
        <GlassSurface
          level="strong"
          data-testid="booking-bar"
          // The hold summary replaces this bar while a slot is selected or held (one sticky glass bar).
          // From lg the side price card carries "Đặt sân" instead.
          className="sticky bottom-3 z-10 [body:has([data-booking-active])_&]:hidden flex items-center justify-between gap-3 rounded-panel p-3 lg:hidden"
        >
          <span className="text-body font-semibold">{price ?? court.name}</span>
          <a
            href="#booking-heading"
            className="inline-flex min-h-touch items-center rounded-full bg-primary px-5 text-body font-semibold text-primary-foreground"
          >
            {t("courts:bookNow")}
          </a>
        </GlassSurface>
      ) : null}
    </Screen>
  );
}

/** No-photo hero: the court-line art from the mockup (teal gradient, white court lines, a light glow). */
function CourtArt() {
  return (
    <div
      aria-hidden="true"
      data-testid="court-hero-art"
      className="absolute inset-0 bg-[linear-gradient(135deg,#0e7490,#115e59,#164e63)]"
    >
      <div className="absolute inset-x-[8%] inset-y-[14%] rounded-md border-2 border-white/70" />
      <div className="absolute inset-y-[14%] left-1/2 w-0.5 bg-white/70" />
      <div className="absolute inset-x-[8%] top-1/2 h-0.5 bg-white/50" />
      <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-[radial-gradient(circle,rgba(253,224,71,.55),transparent_70%)]" />
    </div>
  );
}
