"use client";

import { useRouter } from "next/navigation";
import { LOCALES, useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../lib/supabase/browser";
import { useLocaleChoice } from "./LanguageSwitcher";
import { Menu, type MenuItem } from "./ui/Menu";

export interface UserMenuLink {
  href: string;
  label: string;
  testID?: string;
}

/** Avatar menu: account links, language and sign out. Keyboard behaviour comes from the shared Menu. */
export function UserMenu({ name, links }: { name: string; links: UserMenuLink[] }) {
  const { t } = useTranslation("common");
  const { t: tNav } = useTranslation("nav");
  const { t: tAuth } = useTranslation("auth");
  const router = useRouter();
  const { current, choose } = useLocaleChoice();

  async function signOut() {
    await getBrowserClient().auth.signOut();
    router.replace("/sign-in");
    router.refresh();
  }

  const items: MenuItem[] = [
    ...links.map((l) => ({
      key: l.href,
      label: l.label,
      testID: l.testID,
      onSelect: () => router.push(l.href),
    })),
    ...LOCALES.map((l) => ({
      key: `lang-${l}`,
      label: `${t(`language.${l}`)}${l === current ? " ✓" : ""}`,
      testID: `language-${l}`,
      onSelect: () => choose(l),
    })),
    {
      key: "sign-out",
      label: tAuth("signOut"),
      testID: "sign-out",
      onSelect: () => void signOut(),
      danger: true,
    },
  ];

  return (
    <Menu
      label={tNav("account")}
      testID="user-menu"
      items={items}
      header={<span data-testid="user-name">{name}</span>}
      trigger={
        <span
          aria-hidden="true"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-body font-bold uppercase text-primary-foreground"
        >
          {Array.from(name.trim())[0] ?? "?"}
        </span>
      }
      triggerClassName="inline-flex min-h-touch min-w-touch items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    />
  );
}
