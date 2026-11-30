import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, Text, useWindowDimensions, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import {
  HOLD_MINUTES,
  MAX_BOOKING_SLOTS,
  bookingErrorKey,
  cancelBooking,
  confirmBooking,
  extendSelection,
  fetchAvailability,
  fetchPayment,
  newId,
  holdBooking,
  MockPaymentProvider,
  paymentAmount,
  startOnlinePayment,
  selectionRange,
  vnDay,
  type CourtSlot,
  type PaymentMethod,
  type PaymentType,
  type SlotRef,
} from "@bsn/core";
import { Button, CHROME_MAX_FONT_SCALE, GlassView } from "@bsn/ui/native";
import { useTranslation } from "@bsn/i18n";
import {
  addDays,
  dayLabel,
  formatVnd,
  groupByUnit,
  hhmm,
  mmss,
  selectionTotal,
} from "../../lib/booking-format";
import {
  PAY_RESULT_PATH,
  isFinalOutcome,
  outcomeMessageKey,
  resolvePaymentOutcome,
  slotReleased,
  webBaseUrl,
  type PaymentOutcome,
} from "../../lib/payment-return";
import { supabase } from "../../lib/supabase";
import { useThemeColors } from "../../lib/theme";
import { ChipRow } from "../Chip";
import { slotRowFade, slotRowWraps } from "../../lib/large-text";
import { QrCard } from "./QrCard";

const slotStyle: Record<string, string> = {
  free: "border-control bg-card",
  selected: "border-primary bg-primary",
  taken: "border-border bg-secondary",
  blocked: "border-border bg-secondary",
  mine: "border-primary bg-card",
  past: "border-border bg-card opacity-60",
  unavailable: "border-border bg-card opacity-60",
};

/** Every slot state carries an icon and its text, never colour alone. */
const slotIcon: Record<string, string> = {
  free: "✓",
  selected: "✓",
  taken: "✕",
  blocked: "✕",
  mine: "★",
  past: "–",
  unavailable: "–",
};

interface Hold {
  id: string;
  expiresAt: number;
  range: { unit_id: string; start: string; end: string };
  total: number;
}

/** `online` is paid through the sandbox checkout; the others are confirmed straight away. */
type Method = PaymentMethod | "online";

type T = (k: string, o?: Record<string, unknown>) => string;

/** Player booking flow on the court screen: date, availability grid, price, hold, pay option, QR. */
/** Slot chips: a scrolling row normally, a wrapping block at accessibility sizes (R4-5). */
function SlotRow({
  wrap,
  fade,
  snapToOffsets,
  children,
}: {
  wrap: boolean;
  fade: boolean;
  snapToOffsets: number[];
  children: ReactNode;
}) {
  if (wrap) return <View className="flex-row flex-wrap gap-2">{children}</View>;
  return (
    <ChipRow fade={fade} snapToOffsets={snapToOffsets}>
      <View className="flex-row gap-2">{children}</View>
    </ChipRow>
  );
}

export function BookingSection({
  courtId,
  onSelectionChange,
  onBookableChange,
}: {
  /** Whether the court takes online bookings, so the sticky bar only explains a slot step when there is one. */
  onBookableChange?: (bookable: boolean) => void;
  courtId: string;
  /** Total of the selected slots and whether the panel (summary or hold) already has the primary action. */
  onSelectionChange?: (total: number, panelOpen: boolean) => void;
}) {
  const { fontScale } = useWindowDimensions();
  const theme = useThemeColors();
  const { t, i18n } = useTranslation("booking");
  const { t: tCommon } = useTranslation("common");
  const tt = t as unknown as T;
  const router = useRouter();
  const today = vnDay();
  // `fetchCourt` does not select this column, so read it here.
  const [bookingEnabled, setBookingEnabled] = useState<boolean | null>(null);
  useEffect(() => {
    void supabase
      .from("courts")
      .select("booking_enabled")
      .eq("id", courtId)
      .maybeSingle()
      .then(({ data }) => setBookingEnabled(data?.booking_enabled ?? false));
  }, [courtId]);
  useEffect(() => {
    if (bookingEnabled !== null) onBookableChange?.(bookingEnabled);
  }, [bookingEnabled, onBookableChange]);
  const [day, setDay] = useState(today);
  const [slots, setSlots] = useState<CourtSlot[] | null>(null);
  const [sel, setSel] = useState<SlotRef[]>([]);
  const [hold, setHold] = useState<Hold | null>(null);
  const [method, setMethod] = useState<Method>("cash");
  const [done, setDone] = useState<{ id: string; method: Method } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [payType, setPayType] = useState<PaymentType>("deposit");
  // The sandbox checkout of the current hold and its last known result (null until the browser was opened).
  const [checkout, setCheckout] = useState<{ paymentId: string; url: string } | null>(null);
  const [payOutcome, setPayOutcome] = useState<PaymentOutcome | null>(null);
  const [now, setNow] = useState(() => Date.now());
  // One idempotency key per hold and payment type, so a retry after a flaky network returns the same payment.
  const payKeys = useRef(new Map<string, string>());

  // Slot chip start offsets for snapping (R2-7): chips differ in width at large text.
  const chipX = useRef(new Map<string, number>());
  const [, setChipLayoutTick] = useState(0);

  // Only the latest request may set the grid, so a slow answer for a previous day cannot overwrite it.
  const loadSeq = useRef(0);
  const load = useCallback(
    async (d: string = day) => {
      const seq = ++loadSeq.current;
      const rows = await fetchAvailability(supabase, courtId, d);
      if (seq === loadSeq.current) setSlots(rows);
    },
    [courtId, day],
  );
  useEffect(() => {
    if (bookingEnabled === true) void load();
  }, [bookingEnabled, load]);
  useEffect(() => {
    if (!hold) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [hold]);

  const units = useMemo(() => groupByUnit(slots ?? []), [slots]);
  const range = selectionRange(sel);
  const total = selectionTotal(slots ?? [], sel);
  const unitName = range ? units.find((u) => u.unitId === range.unit_id)?.name : "";
  const holdLeft = hold ? hold.expiresAt - now : 0;
  const panelOpen = hold !== null || range !== null;
  useEffect(() => {
    onSelectionChange?.(hold ? hold.total : total, panelOpen);
  }, [onSelectionChange, hold, total, panelOpen]);

  // An expired hold is gone on the server; drop it locally and refresh the grid.
  useEffect(() => {
    // While a checkout is pending the server has extended the hold, so its outcome decides, not this clock.
    if (hold && !checkout && holdLeft <= 0) {
      setHold(null);
      setSel([]);
      setError(tt("holdExpired"));
      void load();
    }
  }, [hold, checkout, holdLeft, load, tt]);

  if (bookingEnabled === null) {
    return <ActivityIndicator accessibilityLabel={tCommon("loading")} />;
  }
  if (!bookingEnabled) {
    return <Text className="text-body text-muted">{tt("notBookable")}</Text>;
  }

  async function startHold() {
    if (!range) return;
    setError(null);
    setDone(null);
    setMethod("cash");
    setPayType("deposit");
    setCheckout(null);
    setPayOutcome(null);
    setBusy(true);
    const res = await holdBooking(supabase, range.unit_id, range.start, range.end);
    setBusy(false);
    if (!res.ok) {
      setError(tt(bookingErrorKey(res.error)));
      setSel([]);
      await load();
      return;
    }
    setNow(Date.now());
    setHold({ id: res.value, expiresAt: Date.now() + HOLD_MINUTES * 60_000, range, total });
    await load();
  }

  /** Opens the sandbox checkout in the in-app browser, then re-reads the payment when it closes. */
  async function openCheckout(c: { paymentId: string; url: string }) {
    const returnTo = Linking.createURL(PAY_RESULT_PATH);
    try {
      await WebBrowser.openAuthSessionAsync(c.url, returnTo);
    } catch {
      // Browser unavailable or closed abnormally: the database still tells what happened.
    }
    const row = await fetchPayment(supabase, c.paymentId);
    const outcome = resolvePaymentOutcome(row);
    setPayOutcome(outcome);
    if (!isFinalOutcome(outcome)) return;
    setCheckout(null);
    const finished = hold;
    setHold(null);
    setSel([]);
    if (outcome === "succeeded" && finished) setDone({ id: finished.id, method: "online" });
    else if (slotReleased(outcome)) setError(tt(outcomeMessageKey(outcome)));
    await load();
  }

  async function payOnline() {
    if (!hold) return;
    setError(null);
    setBusy(true);
    const keyId = `${hold.id}:${payType}`;
    const idempotencyKey = payKeys.current.get(keyId) ?? newId();
    payKeys.current.set(keyId, idempotencyKey);
    const started = await startOnlinePayment(supabase, new MockPaymentProvider(), {
      bookingId: hold.id,
      type: payType,
      idempotencyKey,
      checkoutBaseUrl: webBaseUrl(process.env.EXPO_PUBLIC_WEB_URL, Constants.expoConfig?.hostUri),
      returnTo: Linking.createURL(PAY_RESULT_PATH),
    });
    if (!started.ok) {
      setBusy(false);
      setError(tt(bookingErrorKey(started.error)));
      if (started.error === "hold_expired" || started.error === "invalid_state") {
        setHold(null);
        setSel([]);
        await load();
      }
      return;
    }
    const c = { paymentId: started.value.payment.id, url: started.value.checkoutUrl };
    setCheckout(c);
    setPayOutcome("pending");
    await openCheckout(c);
    setBusy(false);
  }

  async function confirm() {
    if (!hold) return;
    if (method === "online") return payOnline();
    const chosen = method;
    setError(null);
    setBusy(true);
    const res = await confirmBooking(supabase, hold.id, chosen);
    setBusy(false);
    if (!res.ok) {
      setError(tt(bookingErrorKey(res.error)));
      if (res.error === "hold_expired" || res.error === "invalid_state") {
        setHold(null);
        setSel([]);
        await load();
      }
      return;
    }
    setDone({ id: hold.id, method: chosen });
    setHold(null);
    setSel([]);
    await load();
  }

  async function release() {
    if (!hold) return;
    setCheckout(null);
    setPayOutcome(null);
    await cancelBooking(supabase, hold.id);
    setHold(null);
    setSel([]);
    await load();
  }

  function changeDay(delta: number) {
    const next = addDays(day, delta);
    if (next < today || hold) return;
    setDay(next);
    setSel([]);
    setDone(null);
    setError(null);
    setSlots(null);
  }

  const chipOffsets = (unitId: string, starts: string[]) =>
    starts.flatMap((st) => {
      const x = chipX.current.get(`${unitId}:${st}`);
      return x === undefined ? [] : [x];
    });
  const dayIso = `${day}T12:00:00+07:00`;

  return (
    <View className="gap-3" testID="booking-section">
      <Text className="text-heading font-semibold text-foreground" accessibilityRole="header">
        {tt("panelTitle")}
      </Text>

      <View className="flex-row items-center justify-between">
        <Pressable
          onPress={() => changeDay(-1)}
          disabled={day <= today || hold !== null}
          accessibilityRole="button"
          accessibilityLabel={tt("prevDay")}
          testID="day-prev"
          className="h-11 w-11 items-center justify-center"
        >
          <Ionicons
            name="chevron-back"
            size={24}
            color={day <= today || hold !== null ? theme.muted : theme.primary}
          />
        </Pressable>
        <Text
          className="flex-1 text-center text-body font-semibold text-foreground"
          numberOfLines={2}
          maxFontSizeMultiplier={CHROME_MAX_FONT_SCALE}
          accessibilityLabel={`${tt("pickDate")}: ${dayLabel(dayIso, i18n.language)}`}
          testID="booking-day"
        >
          {dayLabel(dayIso, i18n.language)}
        </Text>
        <Pressable
          onPress={() => changeDay(1)}
          disabled={hold !== null}
          accessibilityRole="button"
          accessibilityLabel={tt("nextDay")}
          testID="day-next"
          className="h-11 w-11 items-center justify-center"
        >
          <Ionicons
            name="chevron-forward"
            size={24}
            color={hold !== null ? theme.muted : theme.primary}
          />
        </Pressable>
      </View>

      {slots === null ? (
        <ActivityIndicator accessibilityLabel={tCommon("loading")} testID="booking-loading" />
      ) : units.length === 0 ? (
        <Text className="text-body text-muted" testID="booking-closed">
          {tt("closed")}
        </Text>
      ) : (
        <View className="gap-3" accessibilityLabel={tt("gridLabel")} testID="availability-grid">
          {units.map((u) => (
            <View key={u.unitId} className="gap-1">
              <Text className="text-body font-semibold text-foreground">{u.name}</Text>
              <SlotRow
                wrap={slotRowWraps(fontScale)}
                fade={slotRowFade(fontScale)}
                snapToOffsets={chipOffsets(
                  u.unitId,
                  u.slots.map((s) => s.slot_start),
                )}
              >
                {u.slots.map((s) => {
                  const picked = sel.some(
                    (r) => r.unit_id === u.unitId && r.start === s.slot_start,
                  );
                  const state = picked ? "selected" : s.state;
                  const free = s.state === "free" && hold === null;
                  return (
                    <Pressable
                      key={s.slot_start}
                      onLayout={(e) => {
                        const x = e.nativeEvent.layout.x;
                        if (chipX.current.get(`${u.unitId}:${s.slot_start}`) === x) return;
                        chipX.current.set(`${u.unitId}:${s.slot_start}`, x);
                        setChipLayoutTick((n) => n + 1);
                      }}
                      disabled={!free}
                      testID={`slot-${u.name}-${hhmm(s.slot_start)}`}
                      accessibilityRole="button"
                      accessibilityState={{ selected: picked, disabled: !free }}
                      accessibilityLabel={`${u.name} ${hhmm(s.slot_start)} ${tt(`legend.${s.state}`)}`}
                      onPress={() => {
                        setError(null);
                        setSel((cur) =>
                          extendSelection(cur, {
                            unit_id: u.unitId,
                            start: s.slot_start,
                            end: s.slot_end,
                          }),
                        );
                      }}
                      className={`min-h-touch min-w-touch items-center justify-center rounded-input border px-3 py-1 ${slotStyle[state]}`}
                    >
                      <Text
                        className={`text-caption font-semibold ${picked ? "text-primary-foreground" : s.state === "free" ? "text-foreground" : "text-muted"} ${s.state === "blocked" ? "line-through" : ""}`}
                      >
                        {hhmm(s.slot_start)}
                      </Text>
                      <Text
                        className={`text-caption ${picked ? "text-primary-foreground" : "text-muted"}`}
                      >
                        {s.price_vnd !== null ? formatVnd(s.price_vnd) : "–"}
                      </Text>
                      <Text
                        className={`text-caption ${picked ? "text-primary-foreground" : "text-muted"}`}
                      >
                        {slotIcon[state]} {tt(`legend.${state}`)}
                      </Text>
                    </Pressable>
                  );
                })}
              </SlotRow>
            </View>
          ))}
          <View className="flex-row flex-wrap gap-3">
            {(["free", "taken", "blocked", "mine"] as const).map((k) => (
              <View
                key={k}
                className={`flex-row items-center gap-1 rounded-input border px-2 py-1 ${slotStyle[k]}`}
              >
                <Text className="text-caption text-foreground">
                  {slotIcon[k]} {tt(`legend.${k}`)}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {error ? (
        <Text accessibilityRole="alert" className="text-body text-danger" testID="booking-error">
          {error}
        </Text>
      ) : null}

      {!hold && range ? (
        <GlassView level="strong" radius="panel" testID="booking-summary">
          <View className="gap-2 p-4">
            <Text className="text-body text-foreground">
              {tt("summary", { unit: unitName, from: hhmm(range.start), to: hhmm(range.end) })}
            </Text>
            <Text className="text-heading font-semibold text-foreground" testID="booking-total">
              {tt("total", { amount: formatVnd(total) })}
            </Text>
            <Button
              loading={busy}
              loadingLabel={tt("holdButton", { minutes: HOLD_MINUTES })}
              onPress={() => void startHold()}
              testID="hold-slot"
            >
              {tt("holdButton", { minutes: HOLD_MINUTES })}
            </Button>
          </View>
        </GlassView>
      ) : null}
      {!hold && !range && !done && slots !== null && units.length > 0 ? (
        <Text className="text-caption text-muted">
          {tt("selectHint", { max: MAX_BOOKING_SLOTS })}
        </Text>
      ) : null}

      {hold ? (
        <GlassView level="strong" radius="panel" testID="booking-hold">
          <View className="gap-2 p-4">
            <Text accessibilityRole="timer" className="text-body font-semibold text-foreground">
              {tt("holding", { time: mmss(holdLeft) })}
            </Text>
            <Text className="text-body text-foreground">
              {dayLabel(hold.range.start, i18n.language)} {hhmm(hold.range.start)}–
              {hhmm(hold.range.end)} · {formatVnd(hold.total)}
            </Text>
            <Text className="text-body font-medium text-foreground">{tt("chooseMethod")}</Text>
            <View accessibilityRole="radiogroup" className="gap-1">
              {(["cash", "vietqr", "online"] as const).map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setMethod(m)}
                  testID={`pay-${m}`}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: method === m }}
                  className={`min-h-touch flex-row items-center gap-2 rounded-card border px-3 py-1 ${method === m ? "border-primary bg-card" : "border-border bg-card"}`}
                >
                  <Ionicons
                    name={method === m ? "radio-button-on" : "radio-button-off"}
                    size={24}
                    color={theme.primary}
                  />
                  <Text className="text-body text-foreground">
                    {m === "cash"
                      ? tt("payAtCourt")
                      : m === "vietqr"
                        ? tt("vietqr")
                        : tt("payOnline")}
                  </Text>
                </Pressable>
              ))}
            </View>
            {method === "online" ? (
              <View className="gap-1" testID="pay-online-options">
                <Text className="text-caption text-muted">{tt("payOnlineHint")}</Text>
                <View accessibilityRole="radiogroup" className="gap-1">
                  {(["deposit", "full"] as const).map((k) => (
                    <Pressable
                      key={k}
                      onPress={() => setPayType(k)}
                      testID={`pay-type-${k}`}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: payType === k }}
                      className="min-h-touch flex-row items-center gap-2 pl-6"
                    >
                      <Ionicons
                        name={payType === k ? "radio-button-on" : "radio-button-off"}
                        size={24}
                        color={theme.primary}
                      />
                      <Text className="text-body text-foreground">
                        {tt(k === "deposit" ? "payDeposit" : "payFull", {
                          amount: formatVnd(paymentAmount(hold.total, k)),
                        })}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}
            {payOutcome === "pending" && checkout ? (
              <Text
                accessibilityRole="alert"
                className="text-body text-foreground"
                testID="pay-status"
              >
                {tt(outcomeMessageKey(payOutcome))}
              </Text>
            ) : null}
            <View className="flex-row flex-wrap gap-2">
              <Button
                loading={busy}
                loadingLabel={method === "online" ? tt("payRedirect") : tt("confirm")}
                onPress={() => void (checkout ? openCheckout(checkout) : confirm())}
                testID="confirm-booking"
              >
                {method === "online" ? tt("payStart") : tt("confirm")}
              </Button>
              <Button variant="secondary" onPress={() => void release()} testID="release-hold">
                {tt("release")}
              </Button>
            </View>
          </View>
        </GlassView>
      ) : null}

      {done ? (
        <View className="gap-2 rounded-card border border-border bg-card p-4" testID="booking-done">
          <Text accessibilityRole="alert" className="text-heading font-semibold text-foreground">
            {tt("confirmed")}
          </Text>
          {done.method === "online" ? (
            <Text className="text-body text-foreground" testID="pay-status">
              {tt("pay.resultSucceeded")}
            </Text>
          ) : null}
          {done.method === "vietqr" ? <QrCard bookingId={done.id} paymentStatus="unpaid" /> : null}
          <Button variant="secondary" onPress={() => router.push("/bookings")} testID="view-mine">
            {tt("viewMine")}
          </Button>
        </View>
      ) : null}
    </View>
  );
}
