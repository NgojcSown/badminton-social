"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { MenuIcon } from "./icons";
import { Menu } from "./ui/Menu";

export interface NavLink {
  href: string;
  label: string;
}

export type NavEntry = NavLink | { label: string; children: NavLink[] };

const isGroup = (e: NavEntry): e is { label: string; children: NavLink[] } => "children" in e;

const LINK = "inline-flex h-full items-center px-3 text-body underline-offset-[10px] decoration-2";
const focus =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary";

/**
 * One fixed-height row from `lg` up (group entries open a small menu). Below that a menu button opens
 * a panel under the header, so the bar never grows taller.
 */
export function MainNav({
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
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const on = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const cls = (active: boolean) =>
    `${LINK} ${focus} ${active ? "text-primary underline" : "text-foreground"}`;

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open]);

  return (
    <>
      <nav aria-label={navLabel} className="hidden h-full lg:flex" data-testid="main-nav">
        {items.map((item) =>
          isGroup(item) ? (
            <div key={item.label} className="flex h-full items-center">
              <Menu
                label={item.label}
                align="left"
                testID="nav-group"
                triggerClassName={`${cls(item.children.some((c) => on(c.href)))} h-full`}
                trigger={<span>{item.label} ▾</span>}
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
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-nav"
        aria-label={open ? closeLabel : menuLabel}
        data-testid="menu-button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-md text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary lg:order-none lg:hidden order-last"
      >
        <MenuIcon open={open} />
      </button>
      {open ? (
        <nav
          id="mobile-nav"
          aria-label={navLabel}
          data-testid="mobile-nav"
          className="absolute inset-x-0 top-full z-30 max-h-[calc(100vh-4rem)] overflow-y-auto border-b border-border bg-surface px-4 py-2 shadow-md lg:hidden"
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
                  className={`flex min-h-touch items-center rounded-md px-3 text-body underline-offset-4 decoration-2 ${focus} ${on(l.href) ? "text-primary underline" : "text-foreground"}`}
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
