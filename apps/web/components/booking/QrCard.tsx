"use client";

import { useEffect, useState } from "react";
import {
  buildVietQrPayload,
  fetchPaymentInfo,
  markTransferred,
  vietQrSvg,
  type PaymentInfo,
  bookingErrorKey,
} from "@bsn/core";
import { Button, Text } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { cardClass, formatVnd, type T } from "./format";

/** Mock VietQR: the image is generated in the browser from the owner's sample account; nothing leaves the device. */
export function QrCard({
  bookingId,
  paymentStatus: initialStatus,
  onChanged,
}: {
  bookingId: string;
  paymentStatus: string;
  onChanged?: () => void;
}) {
  const { t } = useTranslation("booking");
  const tt = t as unknown as T;
  const client = getBrowserClient();
  const [info, setInfo] = useState<PaymentInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState(initialStatus);
  useEffect(() => {
    void fetchPaymentInfo(client, bookingId).then(setInfo);
  }, [client, bookingId]);
  if (!info) return null;
  const svg = vietQrSvg(
    buildVietQrPayload({
      bankBin: info.bank_bin,
      accountNo: info.account_no,
      amountVnd: info.amount_vnd,
      memo: info.memo,
    }),
  );
  return (
    <div className={cardClass} data-testid="vietqr-card">
      {/* QR left of the details from lg, a centred stack below, so text and code read as one
          block (audit E W16). The white tile stays for scanning, framed with padding. */}
      <div className="flex flex-col items-center gap-3 text-center lg:flex-row lg:items-start lg:gap-6 lg:text-left">
        <div
          role="img"
          aria-label={t("qrTitle")}
          className="aspect-square w-48 max-w-full shrink-0 rounded-md bg-white p-2"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <div className="flex min-w-0 flex-col items-center gap-2 lg:items-start">
          <Text>{t("qrTitle")}</Text>
          <p className="text-caption text-muted">
            {tt("qrAccount", { name: info.account_name, account: info.account_no })}
          </p>
          <p className="text-caption text-muted">
            {formatVnd(info.amount_vnd)} · {tt("qrMemo", { memo: info.memo })}
          </p>
          <p className="text-caption text-muted">{t("qrSample")}</p>
          {paymentStatus === "unpaid" ? (
            <Button
              testID="mark-transferred"
              onPress={async () => {
                const res = await markTransferred(client, bookingId);
                if (!res.ok) setError(tt(bookingErrorKey(res.error)));
                else {
                  setPaymentStatus("transferred");
                  onChanged?.();
                }
              }}
            >
              {t("transferred")}
            </Button>
          ) : (
            <p role="status" className="text-body font-semibold">
              {paymentStatus === "paid" ? t("payment.paid") : t("transferredDone")}
            </p>
          )}
        </div>
      </div>
      {error ? (
        <p role="alert" className="text-body text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
