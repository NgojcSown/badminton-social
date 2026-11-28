"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button, TextInput } from "@bsn/ui/web";
import { submitCourt, validateSubmission } from "@bsn/core";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";

interface RegionRow {
  province_code: string;
  province_name_vi: string;
  province_name_en: string;
  district_code: string;
  district_name_vi: string;
  district_name_en: string;
}

const num = (s: string) => (s.trim() === "" ? null : Number(s));
const text = (s: string) => (s.trim() === "" ? null : s.trim());

export function SuggestCourtForm({ regions }: { regions: RegionRow[] }) {
  const { t, i18n } = useTranslation("courts");
  const vi = i18n.language === "vi";
  const [userId, setUserId] = useState<string | null | undefined>(undefined);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [district, setDistrict] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "failed">("idle");

  useEffect(() => {
    void getBrowserClient()
      .auth.getUser()
      .then(({ data }) => setUserId(data.user?.id ?? null));
  }, []);

  const selected = regions.find((r) => r.district_code === district);

  async function submit() {
    if (!userId) return;
    const input = {
      name: name.trim(),
      address: address.trim(),
      province_code: selected?.province_code ?? "",
      district_code: district,
      lat: num(lat),
      lng: num(lng),
      phone: text(phone),
      zalo: null,
      notes: text(notes),
    };
    if (validateSubmission(input).length > 0) return setState("failed");
    setState("busy");
    setState((await submitCourt(getBrowserClient(), userId, input)) ? "done" : "failed");
  }

  if (userId === null) {
    return (
      <p className="text-body">
        <Link href="/sign-in" className="font-semibold text-primary">
          {t("suggestSignIn")}
        </Link>
      </p>
    );
  }
  if (state === "done") {
    return (
      <p role="status" data-testid="suggest-done" className="text-body">
        {t("suggestDone")}
      </p>
    );
  }
  return (
    <form
      className="flex max-w-xl flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <p className="text-body text-muted">{t("suggestIntro")}</p>
      <TextInput
        label={t("field.name")}
        value={name}
        onChangeText={setName}
        testID="suggest-name"
      />
      <TextInput
        label={t("field.address")}
        value={address}
        onChangeText={setAddress}
        testID="suggest-address"
      />
      <label className="flex flex-col gap-1 text-body font-medium">
        {t("field.district")}
        <select
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          data-testid="suggest-district"
          className="min-h-touch rounded-md border border-control bg-background px-2 text-body"
        >
          <option value="" />
          {regions.map((r) => (
            <option key={`${r.province_code}-${r.district_code}`} value={r.district_code}>
              {vi ? r.district_name_vi : r.district_name_en} (
              {vi ? r.province_name_vi : r.province_name_en})
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-2">
        <TextInput label={t("field.lat")} value={lat} onChangeText={setLat} testID="suggest-lat" />
        <TextInput label={t("field.lng")} value={lng} onChangeText={setLng} testID="suggest-lng" />
      </div>
      <TextInput
        label={t("field.phone")}
        value={phone}
        onChangeText={setPhone}
        testID="suggest-phone"
      />
      <TextInput
        label={t("suggestNotes")}
        value={notes}
        onChangeText={setNotes}
        testID="suggest-notes"
      />
      {state === "failed" ? (
        <p role="alert" className="text-body text-danger">
          {t("suggestFailed")}
        </p>
      ) : null}
      <Button
        submit
        loading={state === "busy"}
        loadingLabel={t("suggestSubmit")}
        testID="suggest-submit"
      >
        {t("suggestSubmit")}
      </Button>
    </form>
  );
}
