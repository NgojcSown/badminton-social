"use client";

import Link from "next/link";
import { sessionAction, type SessionListItem } from "@bsn/core";
import { Text } from "@bsn/ui/web";
import { StatusChip, type StatusTone } from "../ui/Chip";

export const selectClass =
  "min-h-touch rounded-input border border-control bg-background px-3 text-body";
export const cardClass =
  "flex flex-col gap-2 rounded-card border border-border bg-card shadow-e1 p-4";
export type T = (key: string, opts?: Record<string, unknown>) => string;

const VN_OFFSET = "+07:00";

/** `datetime-local` value (wall clock in Viet Nam) -> ISO string. */
export function vnLocalToIso(value: string): string {
  return new Date(`${value}:00${VN_OFFSET}`).toISOString();
}

export function formatWhen(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatVnd(amount: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(amount)} ₫`;
}

export function SessionCard({ s, locale, t }: { s: SessionListItem; locale: string; t: T }) {
  const action = sessionAction(s);
  const badge: { tone: StatusTone; label: string } | null =
    s.status === "cancelled"
      ? { tone: "danger", label: t("cancelled") }
      : s.my_status === "joined"
        ? { tone: "success", label: t("statusJoined") }
        : s.my_status === "waitlist"
          ? { tone: "warning", label: t("statusWaitlist") }
          : action === "closed"
            ? { tone: "info", label: t("closed") }
            : null;
  return (
    <li className={cardClass} data-testid="session-card">
      <Link href={`/sessions/${s.id}`} className="text-h3 font-bold text-primary">
        {s.title || s.court_name}
      </Link>
      <Text variant="muted">
        {formatWhen(s.starts_at, locale)} · {s.court_name}
        {s.club_name ? ` · ${s.club_name}` : ""}
      </Text>
      <Text>
        {t("joined", { joined: s.joined_count, max: s.max_slots })}
        {s.waitlist_count > 0 ? ` · ${t("waitlistCount", { count: s.waitlist_count })}` : ""}
        {s.min_level != null || s.max_level != null
          ? ` · ${t("levelRange", { min: s.min_level ?? 1, max: s.max_level ?? 7 })}`
          : ""}
      </Text>
      <Text variant="muted">
        {s.total_cost_vnd === 0
          ? t("free")
          : s.joined_count >= s.max_slots
            ? t("perPerson", { amount: formatVnd(s.cost_per_person_vnd) })
            : t("perPersonFull", { amount: formatVnd(s.cost_if_full_vnd), max: s.max_slots })}
      </Text>
      {badge ? <StatusChip tone={badge.tone}>{badge.label}</StatusChip> : null}
    </li>
  );
}
