"use client";

import { EmptyState } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";

/** Right pane of the two-pane layout when no conversation is open. */
export function MessagesEmptyThread() {
  const { t } = useTranslation("chat");
  return (
    <div data-testid="messages-choose">
      <EmptyState title={t("choose")} description={t("chooseHint")} />
    </div>
  );
}
