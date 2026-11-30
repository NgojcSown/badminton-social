import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import {
  Alert,
  Animated,
  Image,
  Linking,
  Pressable,
  ScrollView,
  Share,
  Text,
  TextInput,
  View,
  useColorScheme,
  useWindowDimensions,
} from "react-native";
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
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
import { colors } from "@bsn/ui";
import {
  Button,
  CHROME_MAX_FONT_SCALE,
  EmptyState,
  GlassView,
  rgba,
  useReducedMotion,
} from "@bsn/ui/native";
import { useTranslation } from "@bsn/i18n";
import { ReportAction } from "../../components/feed/ReportAction";
import { BookingSection } from "../../components/booking/BookingSection";
import { useSession } from "../../lib/auth";
import {
  COURT_HEADER_ROW,
  COURT_HERO_HEIGHT,
  courtHeaderPinned,
  stickyBarStacked,
} from "../../lib/court-header";
import {
  COURT_DETAIL_TEXT_MAX_FONT_SCALE,
  COURT_TITLE_MAX_FONT_SCALE,
  courtHeroLayout,
} from "../../lib/large-text";
import { formatVnd, stickyPrice } from "../../lib/booking-format";
import { useThemeColors } from "../../lib/theme";
import { photoToJpeg } from "../../lib/photo-to-jpeg";
import { supabase } from "../../lib/supabase";

/** tel: opens the dialer; Zalo opens https://zalo.me/<number>, which hands over to the Zalo app. */
function openLink(url: string, failed: string) {
  void Linking.openURL(url).catch(() => Alert.alert(failed));
}

/** Back/share circle: a fixed 44 pt glass disc with a vector icon, so Dynamic Type never clips it. */
function HeroButton({
  icon,
  label,
  onPress,
  testID,
  glass = true,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  testID: string;
  glass?: boolean;
}) {
  const theme = useThemeColors();
  const glyph = (
    <View className="h-11 w-11 items-center justify-center">
      <Ionicons name={icon} size={22} color={theme.foreground} />
    </View>
  );
  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="h-11 w-11"
    >
      {glass ? (
        <GlassView level="strong" radius="full" style={{ flex: 1 }}>
          {glyph}
        </GlassView>
      ) : (
        glyph
      )}
    </Pressable>
  );
}

/** Status-bar scrim height below the inset: tall enough that the clock and battery sit on canvas. */
const SCRIM_EXTRA = 44;

/**
 * Hero backdrop built from tokens only: a canvas base with a wash tint, a scrim under the status bar
 * so its text reads (foreground on canvas), and court lines when the court has no photo.
 */
function HeroBackdrop({ insetTop, hasPhoto }: { insetTop: number; hasPhoto: boolean }) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const c = colors[scheme];
  const line = rgba(c.foreground, 0.28);
  const scrimH = insetTop + SCRIM_EXTRA;
  return (
    <View pointerEvents="none" className="absolute inset-0 overflow-hidden" testID="court-hero-bg">
      {hasPhoto ? null : (
        <>
          <View className="absolute inset-0 bg-card" />
          <View className="absolute inset-0" style={{ backgroundColor: rgba(c["wash-a"], 0.22) }} />
          <View
            className="absolute inset-x-6 bottom-4 border-2"
            style={{ borderColor: line, top: insetTop + COURT_HEADER_ROW + 12 }}
            testID="court-hero-lines"
          >
            <View className="absolute inset-x-0 top-1/2 h-0.5" style={{ backgroundColor: line }} />
            <View className="absolute inset-y-0 left-1/2 w-0.5" style={{ backgroundColor: line }} />
          </View>
        </>
      )}
      {hasPhoto ? (
        <View
          className="absolute inset-x-0 top-0"
          style={{ height: scrimH, backgroundColor: rgba(c.canvas, 0.72) }}
          testID="court-status-scrim"
        />
      ) : null}
    </View>
  );
}

/** Rating and open-now chip shown on the hero. */
function HeroChip({ children, testID }: { children: string; testID?: string }) {
  return (
    <View className="min-h-8 justify-center rounded-full border border-border bg-card px-3">
      <Text className="text-label font-semibold text-foreground" testID={testID}>
        {children}
      </Text>
    </View>
  );
}

export default function CourtScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation("courts");
  const { t: tBooking } = useTranslation("booking");
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useThemeColors();
  const [pinned, setPinned] = useState(false);
  const reduceMotion = useReducedMotion();
  const pinFade = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion) pinFade.setValue(pinned ? 1 : 0);
    else
      Animated.timing(pinFade, {
        toValue: pinned ? 1 : 0,
        duration: 160,
        useNativeDriver: true,
      }).start();
  }, [pinned, reduceMotion, pinFade]);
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
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [bookingY, setBookingY] = useState(0);
  const [barHeight, setBarHeight] = useState(0);
  const [selected, setSelected] = useState({ total: 0, panelOpen: false });
  const [bookable, setBookable] = useState(false);
  const { fontScale } = useWindowDimensions();
  const stacked = stickyBarStacked(fontScale);
  const onSelectionChange = useCallback(
    (total: number, panelOpen: boolean) =>
      setSelected((cur) =>
        cur.total === total && cur.panelOpen === panelOpen ? cur : { total, panelOpen },
      ),
    [],
  );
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

  if (court === undefined) return null;
  if (court === null) {
    return <Text className="p-4 text-body text-muted">{t("notFound")}</Text>;
  }
  const tel = telUrl(court.phone);
  const zalo = zaloUrl(court.zalo ?? court.phone);
  const hours = court.opening_hours as OpeningHours;
  const avg = ratingLabel(court);
  const showForm = userId && (!mine || editing);

  const lowest = court.price_min_vnd ?? court.price_max_vnd;
  const price = stickyPrice(lowest, selected.total);
  const heroLayout = courtHeroLayout(fontScale);
  const chips = (
    <View className="flex-row flex-wrap gap-2">
      <HeroChip testID="rating-summary">
        {avg ? `★ ${t("ratingSummary", { avg, count: court.rating_count })}` : t("unrated")}
      </HeroChip>
      <HeroChip>{isOpenNow(hours) ? t("openStatus") : t("closedStatus")}</HeroChip>
    </View>
  );
  const share = () =>
    void Share.share({ message: `${court.name} · ${court.address}` }).catch(() => {});

  return (
    <View className="flex-1 bg-canvas">
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView
        ref={scrollRef}
        className="flex-1"
        contentContainerClassName="gap-3"
        contentContainerStyle={{ paddingBottom: userId ? barHeight + 24 : 24 }}
        scrollEventThrottle={16}
        onScroll={(e) => {
          const next = courtHeaderPinned(e.nativeEvent.contentOffset.y, insets.top);
          if (next !== pinned) setPinned(next);
        }}
      >
        <View
          className="justify-start bg-canvas px-4 pb-8"
          style={{ minHeight: COURT_HERO_HEIGHT, paddingTop: insets.top + 4 }}
        >
          {court.photos[0] ? (
            <Image
              source={{ uri: court.photos[0] }}
              className="absolute inset-0 h-full w-full"
              accessibilityIgnoresInvertColors
            />
          ) : null}
          <HeroBackdrop insetTop={insets.top} hasPhoto={Boolean(court.photos[0])} />
          <View className="flex-row justify-between">
            <HeroButton
              icon="chevron-back"
              label={t("back")}
              onPress={() => router.back()}
              testID="court-back"
            />
            <HeroButton
              icon="share-outline"
              label={t("share")}
              onPress={share}
              testID="court-share"
            />
          </View>
          {heroLayout.chipsInHero ? <View className="mt-auto pt-4">{chips}</View> : null}
        </View>
        <View className="-mt-6 gap-4 rounded-t-sheet bg-canvas px-4 pt-6">
          <View className="gap-1">
            <Text
              className="text-h2 font-bold leading-tight text-foreground"
              accessibilityRole="header"
              maxFontSizeMultiplier={COURT_TITLE_MAX_FONT_SCALE}
              testID="court-title"
            >
              {court.name}
            </Text>
            <Text
              className="text-body text-muted"
              maxFontSizeMultiplier={COURT_DETAIL_TEXT_MAX_FONT_SCALE}
            >
              {court.address}
            </Text>
            <Text
              className="text-caption text-muted"
              maxFontSizeMultiplier={COURT_DETAIL_TEXT_MAX_FONT_SCALE}
            >
              {t("courtCount", { count: court.court_count })}
            </Text>
          </View>
          {heroLayout.chipsInSheet ? chips : null}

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

          <Text className="text-heading font-semibold text-foreground" accessibilityRole="header">
            {t("hoursTitle")}
          </Text>
          {(() => {
            const today = hours[vietnamClock(new Date()).day];
            return (
              <Pressable
                onPress={() => setHoursOpen((o) => !o)}
                testID="hours-toggle"
                accessibilityRole="button"
                accessibilityState={{ expanded: hoursOpen }}
                hitSlop={{ top: 12, bottom: 12 }}
                className="flex-row flex-wrap items-center justify-between gap-x-3"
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

          {userId ? (
            <View onLayout={(e) => setBookingY(e.nativeEvent.layout.y)}>
              <BookingSection
                courtId={id}
                onSelectionChange={onSelectionChange}
                onBookableChange={setBookable}
              />
            </View>
          ) : null}

          <Text className="text-heading font-semibold text-foreground" accessibilityRole="header">
            {t("photos")}
          </Text>
          {court.photos.length === 0 ? (
            <Text className="text-body text-muted">{t("noPhotos")}</Text>
          ) : (
            <ScrollView horizontal>
              {court.photos.map((src) => (
                <Image key={src} source={{ uri: src }} className="mr-2 h-32 w-48 rounded-card" />
              ))}
            </ScrollView>
          )}

          <Text className="text-heading font-semibold text-foreground" accessibilityRole="header">
            {t("reviews")}
          </Text>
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
            <View
              className="gap-2 rounded-card border border-border bg-card p-4"
              testID="review-form"
            >
              <Text className="text-body font-medium text-foreground">
                {mine ? t("editReview") : t("writeReview")}
              </Text>
              <View className="-ml-2 flex-row gap-1" accessibilityRole="radiogroup">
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
                    <Ionicons
                      name={n <= rating ? "star" : "star-outline"}
                      size={28}
                      color={theme.primary}
                    />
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
                className="min-h-[80px] rounded-input border border-control bg-card p-2 text-body text-foreground"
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
            <EmptyState title={t("noReviews")} />
          ) : (
            reviews.map((r) => (
              <View
                key={r.id}
                className="gap-1 rounded-card border border-border bg-card p-4"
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
                  <ReportAction
                    testID="report-review"
                    onReport={(reason) =>
                      reportContent(supabase, {
                        reporterId: userId,
                        targetType: "review",
                        targetId: r.id,
                        targetUserId: r.user_id,
                        reason,
                      })
                    }
                  />
                ) : null}
              </View>
            ))
          )}
        </View>
      </ScrollView>
      <Animated.View
        pointerEvents={pinned ? "auto" : "none"}
        style={{ position: "absolute", top: 0, left: 0, right: 0, opacity: pinFade }}
      >
        <GlassView
          level="strong"
          radius="none"
          style={{ borderBottomWidth: 1 }}
          testID="court-pinned-header"
        >
          <View className="flex-row items-center gap-2 px-2" style={{ paddingTop: insets.top }}>
            <HeroButton
              icon="chevron-back"
              label={t("back")}
              onPress={() => router.back()}
              testID="court-pinned-back"
              glass={false}
            />
            <Text
              accessibilityRole="header"
              numberOfLines={1}
              maxFontSizeMultiplier={CHROME_MAX_FONT_SCALE}
              className="flex-1 text-center text-body font-semibold text-foreground"
            >
              {court.name}
            </Text>
            <HeroButton
              icon="share-outline"
              label={t("share")}
              onPress={share}
              testID="court-pinned-share"
              glass={false}
            />
          </View>
        </GlassView>
      </Animated.View>
      {userId ? (
        <GlassView
          level="strong"
          radius="none"
          style={{ borderTopWidth: 1 }}
          testID="court-book-bar"
        >
          <View
            className="gap-2 px-4 pt-3"
            style={{ paddingBottom: Math.max(insets.bottom, 12) }}
            onLayout={(e) => setBarHeight(e.nativeEvent.layout.height)}
            testID="court-book-bar-content"
          >
            <View
              className={`gap-2 ${stacked ? "" : "flex-row items-center justify-between gap-3"}`}
            >
              <Text
                className={`text-body font-semibold text-foreground ${stacked ? "" : "flex-1"}`}
                numberOfLines={stacked ? 2 : 1}
                maxFontSizeMultiplier={CHROME_MAX_FONT_SCALE}
                testID="court-book-price"
              >
                {price != null ? formatVnd(price) : t("mapNoPrice")}
              </Text>
              <Button
                variant={selected.panelOpen ? "secondary" : "primary"}
                onPress={() => scrollRef.current?.scrollTo({ y: bookingY, animated: true })}
                testID="court-book-cta"
                accessibilityLabel={tBooking("panelTitle")}
              >
                <Text
                  numberOfLines={1}
                  maxFontSizeMultiplier={CHROME_MAX_FONT_SCALE}
                  className={`text-body font-semibold ${selected.panelOpen ? "text-secondary-foreground" : "text-primary-foreground"}`}
                >
                  {tBooking("panelTitle")}
                </Text>
              </Button>
            </View>
            {bookable ? (
              <Text
                className="text-caption text-muted"
                maxFontSizeMultiplier={CHROME_MAX_FONT_SCALE}
                testID="court-book-hint"
              >
                {tBooking(selected.panelOpen ? "stickyContinue" : "stickyPickSlot")}
              </Text>
            ) : null}
          </View>
        </GlassView>
      ) : null}
    </View>
  );
}
