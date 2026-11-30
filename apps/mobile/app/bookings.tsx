import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import {
  bookingErrorKey,
  canCancelBooking,
  cancelBooking,
  listMyBookings,
  type MyBooking,
} from "@bsn/core";
import { Button } from "@bsn/ui/native";
import { useTranslation } from "@bsn/i18n";
import { QrCard } from "../components/booking/QrCard";
import { dayLabel, formatVnd, hhmm, splitBookings } from "../lib/booking-format";
import { refundsByBooking } from "../lib/payment-return";
import { supabase } from "../lib/supabase";

type T = (k: string, o?: Record<string, unknown>) => string;

export default function BookingsScreen() {
  const { t, i18n } = useTranslation("booking");
  const { t: tCommon } = useTranslation("common");
  const tt = t as unknown as T;
  const router = useRouter();
  const [rows, setRows] = useState<MyBooking[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [refunds, setRefunds] = useState<Map<string, number>>(new Map());

  const load = useCallback(async () => {
    const [list, pays] = await Promise.all([
      listMyBookings(supabase),
      supabase.from("payments").select("booking_id,status,refund_amount_vnd,refunded_at"),
    ]);
    setRefunds(refundsByBooking(pays.data ?? []));
    setRows(list);
  }, []);
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );
  const { upcoming, past } = useMemo(() => splitBookings(rows ?? []), [rows]);

  async function cancel(id: string) {
    setBusyId(id);
    setMessage(null);
    const res = await cancelBooking(supabase, id);
    setBusyId(null);
    setMessage(res.ok ? tt("cancelled") : tt(bookingErrorKey(res.error)));
    await load();
  }

  function card(b: MyBooking) {
    const cancellable = canCancelBooking(b);
    return (
      <View
        key={b.id}
        className="gap-1 rounded-card border border-border bg-card p-4"
        testID="booking-item"
      >
        <Text className="text-body font-semibold text-foreground">{b.court_name}</Text>
        <Text className="text-body text-foreground">
          {b.unit_name} · {dayLabel(b.starts_at, i18n.language)} {hhmm(b.starts_at)}–
          {hhmm(b.ends_at)}
        </Text>
        <Text className="text-body text-foreground">{formatVnd(b.price_vnd)}</Text>
        <Text className="text-caption text-muted" testID="booking-status">
          {tt(`status.${b.status}`)} · {tt(`payment.${b.payment_method}`)} ·{" "}
          {tt(`payment.${b.payment_status}`)}
        </Text>
        {refunds.has(b.id) ? (
          <Text className="text-caption font-semibold text-foreground" testID="booking-refunded">
            {tt("pay.statusRefunded", { amount: formatVnd(refunds.get(b.id) ?? 0) })}
          </Text>
        ) : null}
        {b.status === "confirmed" &&
        b.payment_method === "vietqr" &&
        b.payment_status === "unpaid" ? (
          <QrCard bookingId={b.id} paymentStatus={b.payment_status} onChanged={() => void load()} />
        ) : null}
        {cancellable ? (
          <>
            {b.status === "confirmed" ? (
              <Text className="text-caption text-muted">
                {tt("cancelRule", { hours: b.cancel_cutoff_hours })}
              </Text>
            ) : null}
            <Button
              variant="secondary"
              loading={busyId === b.id}
              loadingLabel={tt("cancel")}
              onPress={() => void cancel(b.id)}
              testID="cancel-booking"
            >
              {tt("cancel")}
            </Button>
          </>
        ) : b.status === "confirmed" && new Date(b.ends_at) > new Date() ? (
          // Past the cutoff the server refuses; let the player try so they see its translated message.
          <Button
            variant="ghost"
            loading={busyId === b.id}
            loadingLabel={tt("cancel")}
            onPress={() => void cancel(b.id)}
            testID="cancel-booking"
          >
            {tt("cancel")}
          </Button>
        ) : null}
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-canvas" contentContainerClassName="gap-3 p-4">
      <Text className="text-heading font-bold text-foreground" accessibilityRole="header">
        {tt("myBookings")}
      </Text>
      {message ? (
        <Text
          accessibilityRole="alert"
          className="text-body text-foreground"
          testID="bookings-message"
        >
          {message}
        </Text>
      ) : null}
      {rows === null ? (
        <ActivityIndicator accessibilityLabel={tCommon("loading")} testID="bookings-loading" />
      ) : rows.length === 0 ? (
        <View className="gap-2">
          <Text className="text-body text-muted" testID="bookings-empty">
            {tt("myEmpty")}
          </Text>
          <Button variant="secondary" onPress={() => router.push("/courts")} testID="find-court">
            {tt("findCourt")}
          </Button>
        </View>
      ) : (
        <>
          {upcoming.length > 0 ? (
            <Text className="text-body font-semibold text-foreground">{tt("upcoming")}</Text>
          ) : null}
          {upcoming.map(card)}
          {past.length > 0 ? (
            <Text className="text-body font-semibold text-foreground">{tt("past")}</Text>
          ) : null}
          {past.map(card)}
        </>
      )}
    </ScrollView>
  );
}
