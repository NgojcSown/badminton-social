import { useEffect, useMemo, useState } from "react";
import { Text, View } from "react-native";
import {
  bookingErrorKey,
  buildVietQrPayload,
  fetchPaymentInfo,
  markTransferred,
  vietQrSvg,
  type PaymentInfo,
} from "@bsn/core";
import { Button } from "@bsn/ui/native";
import { useTranslation } from "@bsn/i18n";
import { formatVnd, parseQrCells } from "../../lib/booking-format";
import { supabase } from "../../lib/supabase";

const QR_PX = 192;

/** Mock VietQR: built on the device from the owner's sample account, same payload as web. */
export function QrCard({
  bookingId,
  paymentStatus: initial,
  onChanged,
}: {
  bookingId: string;
  paymentStatus: string;
  onChanged?: () => void;
}) {
  const { t } = useTranslation("booking");
  const { t: tCommon } = useTranslation("common");
  const tt = t as unknown as (k: string, o?: Record<string, unknown>) => string;
  const [info, setInfo] = useState<PaymentInfo | null | undefined>(undefined);
  const [status, setStatus] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void fetchPaymentInfo(supabase, bookingId).then(setInfo);
  }, [bookingId]);
  const qr = useMemo(
    () =>
      info
        ? parseQrCells(
            vietQrSvg(
              buildVietQrPayload({
                bankBin: info.bank_bin,
                accountNo: info.account_no,
                amountVnd: info.amount_vnd,
                memo: info.memo,
              }),
            ),
          )
        : null,
    [info],
  );
  if (info === undefined) return <Text className="text-body text-muted">{tCommon("loading")}</Text>;
  if (!info || !qr) return <Text className="text-body text-danger">{tt("error.unknown")}</Text>;
  const cell = QR_PX / qr.size;

  async function transferred() {
    setBusy(true);
    setError(null);
    const res = await markTransferred(supabase, bookingId);
    setBusy(false);
    if (!res.ok) return setError(tt(bookingErrorKey(res.error)));
    setStatus("transferred");
    onChanged?.();
  }

  return (
    <View className="gap-2 rounded-md border border-border p-3" testID="vietqr-card">
      <Text className="text-body font-semibold text-foreground">{tt("qrTitle")}</Text>
      <View
        accessibilityRole="image"
        accessibilityLabel={tt("qrTitle")}
        testID="vietqr-image"
        className="self-center bg-white"
        style={{ width: QR_PX, height: QR_PX }}
      >
        {qr.cells.map((c) => (
          <View
            key={`${c.x}-${c.y}`}
            style={{
              position: "absolute",
              left: c.x * cell,
              top: c.y * cell,
              width: cell + 0.5,
              height: cell + 0.5,
              backgroundColor: "#000",
            }}
          />
        ))}
      </View>
      <Text className="text-caption text-muted">
        {tt("qrAccount", { name: info.account_name, account: info.account_no })}
      </Text>
      <Text className="text-caption text-muted">
        {formatVnd(info.amount_vnd)} · {tt("qrMemo", { memo: info.memo })}
      </Text>
      <Text className="text-caption text-muted">{tt("qrSample")}</Text>
      {status === "unpaid" ? (
        <Button
          loading={busy}
          loadingLabel={tt("transferred")}
          onPress={() => void transferred()}
          testID="mark-transferred"
        >
          {tt("transferred")}
        </Button>
      ) : (
        <Text accessibilityRole="text" className="text-body font-semibold text-foreground">
          {status === "paid" ? tt("payment.paid") : tt("transferredDone")}
        </Text>
      )}
      {error ? (
        <Text accessibilityRole="alert" className="text-body text-danger">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
