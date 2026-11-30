"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDownIcon, MenuIcon } from "./icons";
import { Menu } from "./ui/Menu";

export interface NavLink {
  href: string;
  label: string;
}

export type NavEntry = NavLink | { label: string; children: NavLink[] };

const isGroup = (e: NavEntry): e is { label: string; children: NavLink[] } => "children" in e;

const LINK = "inline-flex min-h-touch items-center self-center rounded-full px-3 text-body";
const focus =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

function useIsOn() {
  const pathname = usePathname();
  return (href: string) => pathname === href || pathname.startsWith(`${href}/`);
}

/** One fixed-height row from `lg` up (group entries open a small menu). Below that see `MobileNav`. */
export function MainNav({ items, navLabel }: { items: NavEntry[]; navLabel: string }) {
  const router = useRouter();
  const on = useIsOn();
  const cls = (active: boolean) =>
    `${LINK} ${focus} ${active ? "bg-primary text-primary-foreground" : "text-foreground"}`;

  return (
    <nav aria-label={navLabel} className="hidden h-full gap-1 lg:flex" data-testid="main-nav">
      {items.map((item) =>
        isGroup(item) ? (
          <div key={item.label} className="flex h-full items-center">
            <Menu
              label={item.label}
              align="left"
              testID="nav-group"
              triggerClassName={`${cls(item.children.some((c) => on(c.href)))}`}
              trigger={
                <span className="inline-flex items-center gap-1">
                  {item.label}
                  <ChevronDownIcon />
                </span>
              }
              items={item.children.map((c) => ({
                key: c.href,
                label: c.label,
                current: on(c.href),
                onSelect: () => router.push(c.href),
              }))}
            />
          </div>
        ) : (
          <Link
            key={item.href}
            href={item.href}
            aria-current={on(item.href) ? "page" : undefined}
            className={cls(on(item.href))}
          >
            {item.label}
          </Link>
        ),
      )}
    </nav>
  );
}

/**
 * Below `lg`: a menu button that opens a panel under the header, so the bar never grows taller.
 * Render it last in the header so DOM, tab and visual order match (WCAG 2.4.3); the panel follows
 * its trigger in the DOM.
 */
export function MobileNav({
  items,
  menuLabel,
  closeLabel,
  navLabel,
}: {
  items: NavEntry[];
  menuLabel: string;
  closeLabel: string;
  navLabel: string;
}) {
  const pathname = usePathname();
  const on = useIsOn();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-nav"
        aria-label={open ? closeLabel : menuLabel}
        data-testid="menu-button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-full text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary lg:hidden"
      >
        <MenuIcon open={open} />
      </button>
      {open ? (
        <nav
          id="mobile-nav"
          aria-label={navLabel}
          data-testid="mobile-nav"
          className="glass-strong absolute inset-x-0 top-full z-30 mt-2 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-card px-2 py-2 lg:hidden"
        >
          {items.map((item) => (
            <div key={isGroup(item) ? item.label : item.href}>
              {isGroup(item) ? (
                <p className="px-3 pt-2 text-caption font-semibold uppercase text-muted">
                  {item.label}
                </p>
              ) : null}
              {(isGroup(item) ? item.children : [item]).map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={on(l.href) ? "page" : undefined}
                  // The pathname effect only closes on navigation; tapping the current page must close too.
                  onClick={() => setOpen(false)}
                  className={`flex min-h-touch items-center rounded-md px-3 text-body ${focus} ${on(l.href) ? "bg-primary text-primary-foreground" : "text-foreground"}`}
                >
                  {l.label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
      ) : null}
    </>
  );
}
