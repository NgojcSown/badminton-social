"use client";

import { useState } from "react";
import { bookingErrorKey, ownerSaveUnit } from "@bsn/core";
import { Button } from "@bsn/ui/web";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { cardClass, type T } from "./format";
import type { OwnerData } from "./OwnerVenue";
import { fieldClass } from "../ui/SelectField";
import { Checkbox } from "../ui/Checkbox";

export function OwnerUnits({ data, reload }: { data: OwnerData; reload: () => Promise<void> }) {
  const { t } = useTranslation("booking");
  const tt = t as unknown as T;
  const client = getBrowserClient();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function save(id: string | null, n: string, active: boolean) {
    const res = await ownerSaveUnit(client, data.venue.id, id, n, active);
    setError(res.ok ? null : tt(bookingErrorKey(res.error)));
    if (res.ok && !id) setName("");
    await reload();
  }

  return (
    <div className="flex flex-col gap-3" data-testid="owner-units">
      {error ? (
        <p role="alert" className="text-body text-danger">
          {error}
        </p>
      ) : null}
      <ul className="flex flex-col gap-2">
        {data.units.map((u) => (
          <li key={u.id} className={cardClass} data-testid="unit-row">
            <label className="flex flex-col gap-1 text-body">
              {t("owner.unitName")}
              <input
                defaultValue={u.name}
                maxLength={60}
                onBlur={(e) =>
                  e.target.value.trim() &&
                  e.target.value !== u.name &&
                  void save(u.id, e.target.value, u.active)
                }
                className={fieldClass}
              />
            </label>
            <label className="flex min-h-touch items-center gap-2 text-body">
              <Checkbox
                checked={u.active}
                onChange={(e) => void save(u.id, u.name, e.target.checked)}
              />
              {t("owner.unitActive")}
            </label>
          </li>
        ))}
      </ul>
      <form
        className={cardClass}
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) void save(null, name, true);
        }}
      >
        <label className="flex flex-col gap-1 text-body">
          {t("owner.unitName")}
          <input
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
            className={fieldClass}
            data-testid="new-unit-name"
          />
        </label>
        <Button
          testID="add-unit"
          onPress={() => (name.trim() ? save(null, name, true) : undefined)}
        >
          {t("owner.addUnit")}
        </Button>
      </form>
    </div>
  );
}
