import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { fetchPayment } from "@bsn/core";
import { Button } from "@bsn/ui/native";
import { useTranslation } from "@bsn/i18n";
import {
  outcomeMessageKey,
  parsePaymentReturn,
  resolvePaymentOutcome,
  type PaymentOutcome,
} from "../../lib/payment-return";
import { supabase } from "../../lib/supabase";

type T = (k: string, o?: Record<string, unknown>) => string;

/**
 * Deep link target of the sandbox checkout (`badminton-social://pay/result?payment=<id>&status=<status>`) when the
 * system opens the app instead of the in-app browser session handling the redirect. The status shown is the
 * database's, not the link's.
 */
export default function PayResultScreen() {
  const { t } = useTranslation("booking");
  const { t: tCommon } = useTranslation("common");
  const tt = t as unknown as T;
  const router = useRouter();
  const { payment, status } = useLocalSearchParams<{ payment?: string; status?: string }>();
  const [outcome, setOutcome] = useState<PaymentOutcome | null>(null);

  useEffect(() => {
    const ret = parsePaymentReturn(`x://y?payment=${payment ?? ""}&status=${status ?? ""}`);
    if (!ret) return setOutcome("unknown");
    void fetchPayment(supabase, ret.paymentId).then((row) =>
      setOutcome(resolvePaymentOutcome(row, ret.status)),
    );
  }, [payment, status]);

  return (
    <View className="flex-1 gap-3 bg-background p-4">
      {outcome === null ? (
        <ActivityIndicator accessibilityLabel={tCommon("loading")} />
      ) : (
        <Text
          accessibilityRole="alert"
          className="text-heading font-semibold text-foreground"
          testID="pay-result"
        >
          {tt(outcomeMessageKey(outcome))}
        </Text>
      )}
      <Button onPress={() => router.replace("/bookings")} testID="pay-result-bookings">
        {tt("pay.openBookings")}
      </Button>
    </View>
  );
}
