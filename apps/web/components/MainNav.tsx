"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

export interface NavItem {
  href: string;
  label: string;
  /** Count shown next to the label when greater than zero. */
  badge?: number;
}

/** Inline links from `md` up; below that a menu button toggles a stacked list. */
export function MainNav({
  items,
  menuLabel,
  navLabel,
}: {
  items: NavItem[];
  menuLabel: string;
  navLabel: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="main-nav"
        onClick={() => setOpen((o) => !o)}
        className="order-last ml-auto min-h-touch min-w-touch rounded-md px-3 text-body font-semibold text-foreground md:hidden"
      >
        {menuLabel}
      </button>
      <nav
        id="main-nav"
        aria-label={navLabel}
        className={`${open ? "flex" : "hidden"} order-last w-full flex-col md:order-none md:flex md:w-auto md:flex-row md:gap-1`}
      >
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              onClick={() => setOpen(false)}
              className={`inline-flex min-h-touch items-center rounded-md px-3 text-body ${active ? "font-bold text-primary" : "text-foreground"}`}
            >
              {item.label}
              {item.badge ? (
                <span
                  data-testid="nav-badge"
                  className="ml-1 rounded-full bg-danger px-2 text-caption font-bold text-danger-foreground"
                >
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
