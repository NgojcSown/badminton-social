import { telUrl, zaloUrl } from "@bsn/core";

const link =
  "inline-flex min-h-touch items-center justify-center rounded-full px-4 text-body font-semibold";

/** Call (tel:) and Zalo (https://zalo.me/<number>) links; on phones these open the dialer / Zalo app. */
export function ContactButtons({
  phone,
  zalo,
  callLabel,
  zaloLabel,
  noneLabel,
}: {
  phone: string | null;
  zalo: string | null;
  callLabel: string;
  zaloLabel: string;
  noneLabel: string;
}) {
  const tel = telUrl(phone);
  const zl = zaloUrl(zalo);
  if (!tel && !zl) return <p className="text-body text-muted">{noneLabel}</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {tel ? (
        <a
          href={tel}
          data-testid="call-button"
          className={`${link} bg-primary text-primary-foreground`}
        >
          {callLabel}
        </a>
      ) : null}
      {zl ? (
        <a
          href={zl}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="zalo-button"
          className={`${link} bg-secondary text-secondary-foreground`}
        >
          {zaloLabel}
        </a>
      ) : null}
    </div>
  );
}
