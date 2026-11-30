"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

export interface MenuItem {
  key: string;
  label: string;
  onSelect: () => void;
  danger?: boolean;
  testID?: string;
  /** Marks the item for the page being viewed (aria-current). */
  current?: boolean;
  /** Renders a menuitemcheckbox (switch row) with this state; the menu stays open on select. */
  checked?: boolean;
  /** Small text under the label (switch rows). */
  hint?: string;
  /** Visible state text of a switch row, e.g. "On"/"Off" (translated by the caller). */
  stateLabel?: string;
  /** Small label above the first item of a run of items with the same group; a divider separates runs. */
  group?: string;
}

/** "⋯" actions menu: Enter/Space/ArrowDown opens, arrows and Home/End move, Esc closes and refocuses the trigger. */
export function Menu({
  label,
  items,
  testID,
  trigger: triggerContent,
  triggerClassName,
  header,
  align = "right",
  listClassName = "mt-2",
}: {
  /** Accessible name of the trigger, e.g. "Actions for Lan". */
  label: string;
  items: MenuItem[];
  testID?: string;
  /** Replaces the "⋯" glyph in the trigger. */
  trigger?: ReactNode;
  /** Replaces the default bordered square trigger styling. */
  triggerClassName?: string;
  /** Non-interactive content at the top of the open list (e.g. the signed-in name). */
  header?: ReactNode;
  align?: "left" | "right";
  /** Vertical offset of the open list below the trigger. */
  listClassName?: string;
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
        className={
          triggerClassName ??
          "inline-flex min-h-touch min-w-touch items-center justify-center rounded-md border border-border text-body font-bold text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        }
      >
        {triggerContent ?? <span aria-hidden="true">⋯</span>}
      </button>
      {open ? (
        <ul
          id={id}
          role="menu"
          aria-label={label}
          className={`glass-strong absolute ${align === "right" ? "right-0" : "left-0"} z-40 ${listClassName} flex w-max min-w-48 max-w-[calc(100vw-2rem)] flex-col rounded-lg p-1`}
        >
          {header ? (
            <li
              role="presentation"
              className="border-b border-border px-3 py-2 text-body text-muted"
            >
              {header}
            </li>
          ) : null}
          {items.map((item, i) => (
            <li key={item.key} role="none">
              {i > 0 && item.group !== items[i - 1]?.group ? (
                <div role="presentation" className="my-1 border-t border-border" />
              ) : null}
              {item.group && item.group !== items[i - 1]?.group ? (
                <div
                  role="presentation"
                  data-testid="menu-group-label"
                  className="px-3 pb-1 pt-1 text-caption font-semibold uppercase text-muted"
                >
                  {item.group}
                </div>
              ) : null}
              <button
                ref={(el) => {
                  refs.current[i] = el;
                }}
                type="button"
                role={item.checked === undefined ? "menuitem" : "menuitemcheckbox"}
                aria-checked={item.checked}
                tabIndex={-1}
                data-testid={item.testID}
                aria-current={item.current ? "page" : undefined}
                onClick={() => {
                  if (item.checked === undefined) close(false);
                  item.onSelect();
                }}
                className={`flex min-h-touch w-full items-center gap-4 rounded-md px-3 text-left text-body focus-visible:bg-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${item.danger ? "text-danger" : "text-foreground"}`}
              >
                <span className="flex min-w-0 flex-1 flex-col py-1">
                  <span className={item.checked === undefined ? undefined : "whitespace-nowrap"}>
                    {item.label}
                  </span>
                  {item.hint ? <span className="text-caption text-muted">{item.hint}</span> : null}
                </span>
                {item.checked === undefined ? null : (
                  <span
                    aria-hidden="true"
                    className={`shrink-0 rounded-full border px-3 text-caption font-semibold ${item.checked ? "border-primary bg-primary text-primary-foreground" : "border-control text-foreground"}`}
                  >
                    {item.stateLabel}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
