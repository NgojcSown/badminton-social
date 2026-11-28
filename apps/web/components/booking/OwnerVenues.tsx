"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, EmptyState, Heading, Screen } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { cardClass } from "./format";

interface Venue {
  id: string;
  name: string;
  address: string;
  booking_enabled: boolean;
}

export function OwnerVenues({ userId }: { userId: string }) {
  const { t } = useTranslation("booking");
  const [venues, setVenues] = useState<Venue[] | null>(null);
  useEffect(() => {
    void getBrowserClient()
      .from("courts")
      .select("id,name,address,booking_enabled")
      .eq("owner_id", userId)
      .order("name")
      .then(({ data }) => setVenues(data ?? []));
  }, [userId]);
  return (
    <Screen>
      <Heading level={1}>{t("owner.title")}</Heading>
      {venues && venues.length === 0 ? <EmptyState title={t("owner.none")} /> : null}
      <ul className="flex flex-col gap-2" data-testid="owner-venues">
        {(venues ?? []).map((v) => (
          <li key={v.id} className={cardClass}>
            <p className="text-h3 font-bold">{v.name}</p>
            <p className="text-body text-muted">{v.address}</p>
            <Link href={`/owner/${v.id}`} data-testid="manage-venue">
              <Button variant="secondary">{t("owner.manage")}</Button>
            </Link>
          </li>
        ))}
      </ul>
    </Screen>
  );
}
