"use client";

import { useEffect, useId, useRef, useState } from "react";

export interface MenuItem {
  key: string;
  label: string;
  onSelect: () => void;
  danger?: boolean;
  testID?: string;
}

/** "⋯" actions menu: Enter/Space/ArrowDown opens, arrows and Home/End move, Esc closes and refocuses the trigger. */
export function Menu({
  label,
  items,
  testID,
}: {
  /** Accessible name of the trigger, e.g. "Actions for Lan". */
  label: string;
  items: MenuItem[];
  testID?: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (!open) return;
    refs.current[0]?.focus();
    const away = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [open]);

  function close(refocus: boolean) {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const n = items.length;
    const i = refs.current.findIndex((el) => el === document.activeElement);
    const go = (j: number) => {
      e.preventDefault();
      refs.current[(j + n) % n]?.focus();
    };
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close(true);
    } else if (e.key === "ArrowDown") go(i + 1);
    else if (e.key === "ArrowUp") go(i - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(n - 1);
    else if (e.key === "Tab") setOpen(false);
  }

  return (
    <div ref={wrap} className="relative" onKeyDown={open ? onKeyDown : undefined}>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={label}
        data-testid={testID}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-md border border-border text-body font-bold text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <span aria-hidden="true">⋯</span>
      </button>
      {open ? (
        <ul
          id={id}
          role="menu"
          aria-label={label}
          className="absolute right-0 z-20 mt-1 flex min-w-48 flex-col rounded-md border border-border bg-background p-1 shadow-md"
        >
          {items.map((item, i) => (
            <li key={item.key} role="none">
              <button
                ref={(el) => {
                  refs.current[i] = el;
                }}
                type="button"
                role="menuitem"
                tabIndex={-1}
                data-testid={item.testID}
                onClick={() => {
                  close(false);
                  item.onSelect();
                }}
                className={`flex min-h-touch w-full items-center rounded-md px-3 text-left text-body focus-visible:bg-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${item.danger ? "text-danger" : "text-foreground"}`}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
