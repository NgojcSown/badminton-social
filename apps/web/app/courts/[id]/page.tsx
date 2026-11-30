import Link from "next/link";
import {
  DAYS,
  fetchCourt,
  fetchReviews,
  isOpenNow,
  ratingLabel,
  type OpeningHours,
} from "@bsn/core";
import { EmptyState, Heading, Screen } from "@bsn/ui/web";
import { BookingPanel } from "../../../components/booking/BookingPanel";
import { ContactButtons } from "../../../components/courts/ContactButtons";
import { ReviewSection } from "../../../components/courts/ReviewSection";
import { ShareButton } from "../../../components/courts/ShareButton";
import { Stars } from "../../../components/courts/StarRating";
import { priceLine } from "../../../components/courts/format";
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
  return (
    <Screen>
      <div className="relative flex min-h-40 items-start justify-between gap-2 overflow-hidden rounded-panel border border-border bg-secondary p-3 shadow-e1">
        {court.photos[0] ? (
          <img
            src={court.photos[0]}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : null}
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
      <Heading level={1}>{court.name}</Heading>
      <p className="text-body text-muted">{court.address}</p>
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
      <p className="text-caption text-muted">
        {t("courts:courtCount", { count: court.court_count })}
        {price ? ` · ${price}` : ""}
        {" · "}
        {isOpenNow(hours) ? t("courts:openStatus") : t("courts:closedStatus")}
        {court.is_sample ? ` · ${t("courts:sample")}` : ""}
      </p>
      <ContactButtons
        phone={court.phone}
        zalo={court.zalo ?? court.phone}
        callLabel={t("courts:call")}
        zaloLabel={t("courts:zalo")}
        noneLabel={t("courts:contactNone")}
      />

      {bookable?.booking_enabled ? (
        <BookingPanel courtId={court.id} signedIn={auth.user !== null} />
      ) : null}

      <section aria-labelledby="hours-heading" className="flex flex-col gap-1">
        <h2 id="hours-heading" className="text-heading font-semibold">
          {t("courts:hoursTitle")}
        </h2>
        <ul className="text-body">
          {DAYS.map((d) => {
            const h = hours[d];
            return (
              <li key={d}>
                {t(`courts:day.${d}`)}: {h ? `${h.open} – ${h.close}` : t("courts:field.closed")}
              </li>
            );
          })}
        </ul>
      </section>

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

      {bookable?.booking_enabled ? (
        <GlassSurface
          level="strong"
          data-testid="booking-bar"
          // The hold summary replaces this bar while a slot is selected or held (one sticky glass bar).
          className="sticky bottom-3 z-10 [body:has([data-booking-active])_&]:hidden flex items-center justify-between gap-3 rounded-panel p-3"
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
