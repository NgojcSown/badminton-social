"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Heading, TextInput } from "@bsn/ui/web";
import { DELETE_ACCOUNT_CONFIRMATION, deleteAccount } from "@bsn/core";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";

export function DeleteAccountSection() {
  const { t } = useTranslation("safety");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // The visible confirmation word is localised; the API always receives the canonical word.
  const word = t("deleteAccountWord");
  const confirmed = typed.trim().toUpperCase() === word;

  async function onDelete() {
    setBusy(true);
    setFailed(false);
    const ok = await deleteAccount(getBrowserClient(), DELETE_ACCOUNT_CONFIRMATION);
    if (ok) {
      router.replace("/sign-in");
      router.refresh();
    } else {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <section
      className="mt-8 flex flex-col gap-3 border-t border-border pt-4"
      data-testid="delete-account"
    >
      <Heading level={2}>{t("deleteAccount")}</Heading>
      <p className="text-body text-muted">{t("deleteAccountWarning")}</p>
      {open ? (
        <>
          <TextInput
            label={t("deleteAccountPrompt", { word })}
            value={typed}
            onChangeText={setTyped}
            testID="delete-confirm-input"
          />
          {failed ? (
            <p role="alert" className="text-body text-danger">
              {t("deleteAccountFailed")}
            </p>
          ) : null}
          <Button
            variant="secondary"
            disabled={!confirmed}
            loading={busy}
            loadingLabel={t("deleteAccountConfirm")}
            onPress={() => void onDelete()}
            testID="delete-confirm"
          >
            {t("deleteAccountConfirm")}
          </Button>
        </>
      ) : (
        <Button variant="secondary" onPress={() => setOpen(true)} testID="delete-open">
          {t("deleteAccount")}
        </Button>
      )}
    </section>
  );
}
