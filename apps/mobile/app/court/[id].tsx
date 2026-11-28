import { useCallback, useState } from "react";
import { Alert, Image, Linking, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import {
  DAYS,
  MAX_REVIEW_PHOTOS,
  POST_IMAGE_MAX_PX,
  deleteReview,
  fetchCourt,
  fetchReviews,
  isOpenNow,
  ratingLabel,
  reportContent,
  reviewPhotoUrl,
  saveReview,
  telUrl,
  vietnamClock,
  uploadReviewPhoto,
  validatePostImageFile,
  validateReview,
  zaloUrl,
  type CourtRow,
  type OpeningHours,
  type ReviewWithAuthor,
} from "@bsn/core";
import { Button } from "@bsn/ui/native";
import { useTranslation } from "@bsn/i18n";
import { BookingSection } from "../../components/booking/BookingSection";
import { useSession } from "../../lib/auth";
import { photoToJpeg } from "../../lib/photo-to-jpeg";
import { supabase } from "../../lib/supabase";

/** tel: opens the dialer; Zalo opens https://zalo.me/<number>, which hands over to the Zalo app. */
function openLink(url: string, failed: string) {
  void Linking.openURL(url).catch(() => Alert.alert(failed));
}

export default function CourtScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation("courts");
  const session = useSession();
  const userId = session?.user.id ?? null;
  const [court, setCourt] = useState<CourtRow | null | undefined>(undefined);
  const [reviews, setReviews] = useState<ReviewWithAuthor[]>([]);
  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [hoursOpen, setHoursOpen] = useState(false);
  const [reported, setReported] = useState<Set<string>>(new Set());
  const mine = reviews.find((r) => r.user_id === userId);

  const load = useCallback(async () => {
    const [c, r] = await Promise.all([fetchCourt(supabase, id), fetchReviews(supabase, id)]);
    setCourt(c);
    setReviews(r);
    const own = r.find((x) => x.user_id === userId);
    setRating(own?.rating ?? 0);
    setBody(own?.body ?? "");
    setPhotos(own?.photos ?? []);
  }, [id, userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function submit() {
    if (!userId) return;
    if (validateReview({ rating, body, photos })) return setMessage(t("reviewInvalid"));
    setBusy(true);
    const ok = await saveReview(supabase, id, userId, { rating, body, photos }, mine?.id);
    setBusy(false);
    setMessage(ok ? t("reviewSaved") : t("reviewFailed"));
    if (ok) {
      setEditing(false);
      await load();
    }
  }

  async function pickPhoto() {
    if (!userId || photos.length >= MAX_REVIEW_PHOTOS) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.7,
    });
    const asset = res.canceled ? null : res.assets[0];
    if (!asset) return;
    const jpeg = await photoToJpeg(asset, POST_IMAGE_MAX_PX);
    if (
      typeof jpeg === "string" ||
      validatePostImageFile({ size: jpeg.size, type: "image/jpeg" })
    ) {
      setMessage(t("reviewFailed"));
      return;
    }
    const path = await uploadReviewPhoto(supabase, userId, jpeg.body, "jpg", "image/jpeg");
    if (path) setPhotos((p) => [...p, path]);
    else setMessage(t("reviewFailed"));
  }

  async function report(r: ReviewWithAuthor) {
    if (!userId) return;
    const ok = await reportContent(supabase, {
      reporterId: userId,
      targetType: "review",
      targetId: r.id,
      targetUserId: r.user_id,
      reason: "inappropriate",
    });
    setMessage(ok ? t("reportSent") : t("reportFailed"));
    if (ok) setReported((s) => new Set(s).add(r.id));
  }

  if (court === undefined) return null;
  if (court === null) {
    return <Text className="p-4 text-body text-muted">{t("notFound")}</Text>;
  }
  const tel = telUrl(court.phone);
  const zalo = zaloUrl(court.zalo ?? court.phone);
  const hours = court.opening_hours as OpeningHours;
  const avg = ratingLabel(court);
  const showForm = userId && (!mine || editing);

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="gap-3 p-4">
      <Text className="text-heading font-bold text-foreground" accessibilityRole="header">
        {court.name}
      </Text>
      <Text className="text-body text-muted">{court.address}</Text>
      <Text className="text-body text-foreground" testID="rating-summary">
        {avg ? `★ ${t("ratingSummary", { avg, count: court.rating_count })}` : t("unrated")}
      </Text>
      <Text className="text-caption text-muted">
        {t("courtCount", { count: court.court_count })} ·{" "}
        {isOpenNow(hours) ? t("openStatus") : t("closedStatus")}
      </Text>

      {tel || zalo ? (
        <View className="flex-row flex-wrap gap-2">
          {tel ? (
            <Button onPress={() => openLink(tel, t("reviewFailed"))} testID="call-button">
              {t("call")}
            </Button>
          ) : null}
          {zalo ? (
            <Button
              variant="secondary"
              onPress={() => openLink(zalo, t("reviewFailed"))}
              testID="zalo-button"
            >
              {t("zalo")}
            </Button>
          ) : null}
        </View>
      ) : (
        <Text className="text-body text-muted">{t("contactNone")}</Text>
      )}

      <Text className="text-heading font-semibold text-foreground">{t("hoursTitle")}</Text>
      {(() => {
        const today = hours[vietnamClock(new Date()).day];
        return (
          <Pressable
            onPress={() => setHoursOpen((o) => !o)}
            testID="hours-toggle"
            accessibilityRole="button"
            accessibilityState={{ expanded: hoursOpen }}
            className="min-h-touch flex-row items-center justify-between"
          >
            <Text className="text-body text-foreground">
              {today
                ? t("hoursToday", { open: today.open, close: today.close })
                : t("hoursTodayClosed")}
            </Text>
            <Text className="text-caption font-semibold text-primary">
              {hoursOpen ? t("hoursHideAll") : t("hoursShowAll")}
            </Text>
          </Pressable>
        );
      })()}
      {hoursOpen
        ? DAYS.map((d) => (
            <Text key={d} className="text-body text-foreground">
              {t(`day.${d}`)}:{" "}
              {hours[d] ? `${hours[d]!.open} – ${hours[d]!.close}` : t("field.closed")}
            </Text>
          ))
        : null}

      {userId ? <BookingSection courtId={id} /> : null}

      <Text className="text-heading font-semibold text-foreground">{t("photos")}</Text>
      {court.photos.length === 0 ? (
        <Text className="text-body text-muted">{t("noPhotos")}</Text>
      ) : (
        <ScrollView horizontal>
          {court.photos.map((src) => (
            <Image key={src} source={{ uri: src }} className="mr-2 h-32 w-48 rounded-md" />
          ))}
        </ScrollView>
      )}

      <Text className="text-heading font-semibold text-foreground">{t("reviews")}</Text>
      {message ? (
        <Text className="text-body text-muted" testID="review-message">
          {message}
        </Text>
      ) : null}
      {!userId ? <Text className="text-body text-muted">{t("signInToReview")}</Text> : null}

      {userId && mine && !editing ? (
        <View className="flex-row gap-2">
          <Button variant="secondary" onPress={() => setEditing(true)} testID="edit-review">
            {t("editReview")}
          </Button>
          <Button
            variant="ghost"
            testID="delete-review"
            onPress={() => void deleteReview(supabase, mine.id).then(load)}
          >
            {t("deleteReview")}
          </Button>
        </View>
      ) : null}

      {showForm ? (
        <View className="gap-2 rounded-md border border-border p-3" testID="review-form">
          <Text className="text-body font-medium text-foreground">
            {mine ? t("editReview") : t("writeReview")}
          </Text>
          <View className="flex-row gap-1" accessibilityRole="radiogroup">
            {[1, 2, 3, 4, 5].map((n) => (
              <Pressable
                key={n}
                onPress={() => setRating(n)}
                testID={`rating-${n}`}
                accessibilityRole="radio"
                accessibilityState={{ checked: rating === n }}
                accessibilityLabel={t("starOf", { count: n })}
                className="min-h-touch min-w-touch items-center justify-center"
              >
                <Text className="text-heading text-primary">{n <= rating ? "★" : "☆"}</Text>
              </Pressable>
            ))}
          </View>
          <TextInput
            value={body}
            onChangeText={setBody}
            multiline
            maxLength={2000}
            placeholder={t("reviewBody")}
            accessibilityLabel={t("reviewBody")}
            testID="review-body"
            className="min-h-[80px] rounded-md border border-border p-2 text-body text-foreground"
          />
          <View className="flex-row flex-wrap items-center gap-2">
            {photos.map((p) => (
              <Pressable
                key={p}
                accessibilityLabel={t("removePhoto")}
                onPress={() => setPhotos((all) => all.filter((x) => x !== p))}
              >
                <Image
                  source={{ uri: reviewPhotoUrl(supabase, p) }}
                  className="h-16 w-16 rounded-md"
                />
              </Pressable>
            ))}
            {photos.length < MAX_REVIEW_PHOTOS ? (
              <Button
                variant="secondary"
                onPress={() => void pickPhoto()}
                testID="review-add-photo"
              >
                {t("addPhoto")}
              </Button>
            ) : null}
          </View>
          <Button
            loading={busy}
            loadingLabel={t("submitReview")}
            onPress={() => void submit()}
            testID="review-submit"
          >
            {t("submitReview")}
          </Button>
        </View>
      ) : null}

      {reviews.length === 0 ? (
        <Text className="text-body text-muted">{t("noReviews")}</Text>
      ) : (
        reviews.map((r) => (
          <View
            key={r.id}
            className="gap-1 rounded-md border border-border p-3"
            testID="review-item"
          >
            <View className="flex-row items-center justify-between">
              <Text className="text-body font-semibold text-foreground">
                {r.user_id === userId ? t("yourReview") : (r.author_name ?? t("anonymous"))}
              </Text>
              <Text
                className="text-body text-primary"
                accessibilityLabel={t("starOf", { count: r.rating })}
              >
                {"★".repeat(r.rating)}
                {"☆".repeat(5 - r.rating)}
              </Text>
            </View>
            {r.body ? <Text className="text-body text-foreground">{r.body}</Text> : null}
            {r.photos.length > 0 ? (
              <ScrollView horizontal>
                {r.photos.map((p) => (
                  <Image
                    key={p}
                    source={{ uri: reviewPhotoUrl(supabase, p) }}
                    className="mr-2 h-20 w-20 rounded-md"
                  />
                ))}
              </ScrollView>
            ) : null}
            <Text className="text-caption text-muted">
              {new Date(r.created_at).toLocaleDateString(
                i18n.language === "vi" ? "vi-VN" : "en-US",
              )}
            </Text>
            {userId && r.user_id !== userId ? (
              <Pressable
                disabled={reported.has(r.id)}
                onPress={() => void report(r)}
                testID="report-review"
                accessibilityRole="button"
                className="min-h-touch justify-center"
              >
                <Text className="text-caption font-semibold text-primary">
                  {reported.has(r.id) ? t("reportSent") : t("reportReview")}
                </Text>
              </Pressable>
            ) : null}
          </View>
        ))
      )}
    </ScrollView>
  );
}
