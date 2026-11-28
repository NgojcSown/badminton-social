"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button, TextInput } from "@bsn/ui/web";
import {
  DAYS,
  findDuplicateCourts,
  saveCourt,
  validateCourtInput,
  type CourtField,
  type CourtInput,
  type CourtRow,
  type Day,
  type OpeningHours,
} from "@bsn/core";
import { useTranslation } from "@bsn/i18n";
import { useFocusFirstInvalid } from "../../lib/focus-invalid";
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
const DEFAULT_DAY = { open: "06:00", close: "22:00" };

export function CourtForm({ court, regions }: { court?: CourtRow; regions: RegionRow[] }) {
  const { t, i18n } = useTranslation("courts");
  const router = useRouter();
  const vi = i18n.language === "vi";
  const [name, setName] = useState(court?.name ?? "");
  const [address, setAddress] = useState(court?.address ?? "");
  const [district, setDistrict] = useState(court?.district_code ?? "");
  const [lat, setLat] = useState(court ? String(court.lat) : "");
  const [lng, setLng] = useState(court ? String(court.lng) : "");
  const [min, setMin] = useState(court?.price_min_vnd != null ? String(court.price_min_vnd) : "");
  const [max, setMax] = useState(court?.price_max_vnd != null ? String(court.price_max_vnd) : "");
  const [phone, setPhone] = useState(court?.phone ?? "");
  const [zalo, setZalo] = useState(court?.zalo ?? "");
  const [count, setCount] = useState(String(court?.court_count ?? 1));
  const [hours, setHours] = useState<OpeningHours>((court?.opening_hours as OpeningHours) ?? {});
  const [errors, setErrors] = useState<Partial<Record<CourtField, string>>>({});
  const [duplicates, setDuplicates] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstInvalid(formRef, errors);

  const provinces = [...new Map(regions.map((r) => [r.province_code, r])).values()];
  const selected = regions.find((r) => r.district_code === district);

  async function submit(skipDuplicateCheck: boolean) {
    const input: CourtInput = {
      name: name.trim(),
      address: address.trim(),
      province_code: selected?.province_code ?? "",
      district_code: district,
      lat: Number(lat),
      lng: Number(lng),
      opening_hours: hours,
      price_min_vnd: num(min),
      price_max_vnd: num(max),
      phone: text(phone),
      zalo: text(zalo),
      court_count: Number(count),
    };
    const found = validateCourtInput(input);
    setErrors(found);
    setFailed(false);
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    const client = getBrowserClient();
    if (!skipDuplicateCheck) {
      const dupes = await findDuplicateCourts(client, input, court?.id);
      if (dupes.length > 0) {
        setDuplicates(dupes.map((d) => `${d.name} (${d.address})`));
        setBusy(false);
        return;
      }
    }
    setDuplicates([]);
    const result = await saveCourt(client, input, court?.id);
    setBusy(false);
    if (!result.ok) return setFailed(true);
    router.push("/admin/courts");
    router.refresh();
  }

  const err = (f: CourtField) => (errors[f] ? t(`error.${errors[f]}` as "error.name") : undefined);

  function setDay(day: Day, value: { open: string; close: string } | null) {
    setHours((h) => ({ ...h, [day]: value }));
  }

  return (
    <form
      ref={formRef}
      className="flex max-w-xl flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        void submit(false);
      }}
      noValidate
    >
      <TextInput
        label={t("field.name")}
        value={name}
        onChangeText={setName}
        error={err("name")}
        testID="court-name"
      />
      <TextInput
        label={t("field.address")}
        value={address}
        onChangeText={setAddress}
        error={err("address")}
        testID="court-address"
      />
      <label className="flex flex-col gap-1 text-body font-medium">
        {t("field.district")}
        <select
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          data-testid="court-district"
          aria-invalid={errors.district_code ? true : undefined}
          aria-describedby={errors.district_code ? "court-district-error" : undefined}
          className="min-h-touch rounded-md border border-control bg-background px-3 text-body"
        >
          <option value="" />
          {provinces.map((p) => (
            <optgroup key={p.province_code} label={vi ? p.province_name_vi : p.province_name_en}>
              {regions
                .filter((r) => r.province_code === p.province_code)
                .map((r) => (
                  <option key={r.district_code} value={r.district_code}>
                    {vi ? r.district_name_vi : r.district_name_en}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        {err("district_code") ? (
          <span
            id="court-district-error"
            role="alert"
            className="text-[14px] leading-5 text-danger"
          >
            {err("district_code")}
          </span>
        ) : null}
      </label>
      <div className="grid grid-cols-2 gap-3">
        <TextInput
          label={t("field.lat")}
          value={lat}
          onChangeText={setLat}
          error={err("lat")}
          testID="court-lat"
        />
        <TextInput
          label={t("field.lng")}
          value={lng}
          onChangeText={setLng}
          error={err("lng")}
          testID="court-lng"
        />
        <TextInput
          label={t("field.priceMin")}
          value={min}
          onChangeText={setMin}
          error={err("price_min_vnd")}
          testID="court-price-min"
        />
        <TextInput
          label={t("field.priceMax")}
          value={max}
          onChangeText={setMax}
          error={err("price_max_vnd")}
          testID="court-price-max"
        />
        <TextInput
          label={t("field.phone")}
          value={phone}
          onChangeText={setPhone}
          testID="court-phone"
        />
        <TextInput
          label={t("field.zalo")}
          value={zalo}
          onChangeText={setZalo}
          testID="court-zalo"
        />
      </div>
      <TextInput
        label={t("field.courtCount")}
        value={count}
        onChangeText={setCount}
        error={err("court_count")}
        testID="court-count"
      />
      <fieldset className="flex flex-col gap-2">
        <legend className="text-body font-medium">{t("field.hours")}</legend>
        {DAYS.map((day) => {
          const h = hours[day];
          return (
            <div key={day} className="flex flex-wrap items-center gap-2">
              <span className="w-20 text-body">{t(`day.${day}`)}</span>
              <label className="flex items-center gap-1 text-caption">
                <input
                  type="checkbox"
                  checked={!h}
                  onChange={(e) => setDay(day, e.target.checked ? null : DEFAULT_DAY)}
                />
                {t("field.closed")}
              </label>
              {h ? (
                <>
                  <input
                    type="time"
                    aria-label={`${t(`day.${day}`)} ${t("field.open")}`}
                    value={h.open}
                    onChange={(e) => setDay(day, { ...h, open: e.target.value })}
                    className="min-h-touch rounded-md border border-control bg-background px-2"
                  />
                  <input
                    type="time"
                    aria-label={`${t(`day.${day}`)} ${t("field.close")}`}
                    value={h.close}
                    onChange={(e) => setDay(day, { ...h, close: e.target.value })}
                    className="min-h-touch rounded-md border border-control bg-background px-2"
                  />
                </>
              ) : null}
            </div>
          );
        })}
        {err("opening_hours") ? (
          <p role="alert" className="text-caption text-danger">
            {err("opening_hours")}
          </p>
        ) : null}
      </fieldset>
      {duplicates.length > 0 ? (
        <p role="alert" className="text-body text-danger" data-testid="duplicate-warning">
          {t("duplicateWarning", { names: duplicates.join("; ") })}
        </p>
      ) : null}
      {failed ? (
        <p role="alert" className="text-body text-danger">
          {t("saveFailed")}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button submit loading={busy} loadingLabel={t("save")} testID="court-save">
          {t("save")}
        </Button>
        {duplicates.length > 0 ? (
          <Button variant="secondary" onPress={() => void submit(true)} testID="court-save-anyway">
            {t("saveAnyway")}
          </Button>
        ) : null}
      </div>
    </form>
  );
}
