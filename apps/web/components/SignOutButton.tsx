"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../lib/supabase/browser";

export function SignOutButton({ name }: { name: string }) {
  const { t } = useTranslation("auth");
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    await getBrowserClient().auth.signOut();
    router.replace("/sign-in");
    router.refresh();
  }

  return (
    <div className="flex items-center gap-2">
      <span className="hidden text-body text-muted sm:inline" data-testid="user-name">
        {name}
      </span>
      <Button
        variant="secondary"
        loading={busy}
        loadingLabel={t("signOut")}
        onPress={() => void signOut()}
        testID="sign-out"
      >
        {t("signOut")}
      </Button>
    </div>
  );
}
