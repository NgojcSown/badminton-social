"use client";

import { useRouter } from "next/navigation";
import { LOCALES, useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../lib/supabase/browser";
import { useReducedTransparency } from "./DisplayPrefs";
import { useLocaleChoice } from "./LanguageSwitcher";
import { Menu, type MenuItem } from "./ui/Menu";

export interface UserMenuLink {
  href: string;
  label: string;
  testID?: string;
}

/** Avatar menu: account links, language and sign out. Keyboard behaviour comes from the shared Menu. */
export function UserMenu({
  name,
  email,
  links,
}: {
  name: string;
  email?: string;
  links: UserMenuLink[];
}) {
  const { t } = useTranslation("common");
  const { t: tNav } = useTranslation("nav");
  const { t: tAuth } = useTranslation("auth");
  const router = useRouter();
  const { current, choose } = useLocaleChoice();
  const { t: tDisplay } = useTranslation("display");
  const transparency = useReducedTransparency();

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
      group: tDisplay("title"),
      onSelect: () => choose(l),
    })),
    {
      key: "reduce-transparency",
      group: tDisplay("title"),
      label: tDisplay("reduceTransparency"),
      testID: "menu-reduce-transparency",
      checked: transparency.reduced,
      stateLabel: transparency.reduced ? tDisplay("on") : tDisplay("off"),
      // The OS flag cannot be switched off from here; the row then stays on.
      onSelect: () => transparency.setUser(!transparency.user),
    },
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
      header={
        <>
          <span data-testid="user-name" className="block">
            {name}
          </span>
          {email && email !== name ? (
            <span data-testid="user-email" className="block text-caption">
              {email}
            </span>
          ) : null}
        </>
      }
      // 10 px clear of the bar at every width (the bar is 64 px, the trigger 44 px).
      listClassName="mt-5"
      trigger={
        <span
          aria-hidden="true"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-body font-bold uppercase text-primary-foreground"
        >
          {Array.from(name.trim())[0] ?? "?"}
        </span>
      }
      triggerClassName="inline-flex min-h-touch min-w-touch items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    />
  );
}
