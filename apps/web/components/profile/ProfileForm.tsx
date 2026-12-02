"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button, Heading, TextInput } from "@bsn/ui/web";
import {
  BIO_MAX,
  HANDEDNESS,
  PLAY_STYLES,
  SKILL_LEVELS,
  VISIBILITIES,
  saveMyProfile,
  type PlayerProfile,
  type RegionRow,
} from "@bsn/core";
import { useTranslation } from "@bsn/i18n";
import { getBrowserClient } from "../../lib/supabase/browser";
import { useFocusFirstInvalid } from "../../lib/focus-invalid";
import { AvatarUploader } from "./AvatarUploader";
import { SelectField } from "../ui/SelectField";
import { ChevronDownIcon } from "../icons";
import { Checkbox } from "../ui/Checkbox";

const capitalise = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);

/** "Intermediate: good stroke control, …" → name and description. */
function splitLevel(text: string) {
  const at = text.indexOf(":");
  return at < 0
    ? { name: text, description: "" }
    : { name: text.slice(0, at), description: capitalise(text.slice(at + 1).trim()) };
}

/** Onboarding (level + district required) and edit share this form. */
export function ProfileForm({
  userId,
  profile,
  regions,
  mode,
}: {
  userId: string;
  profile: PlayerProfile | null;
  regions: RegionRow[];
  mode: "onboarding" | "edit";
}) {
  const { t, i18n } = useTranslation("player");
  const onboarding = mode === "onboarding";
  const levelText = (l: string | number) => splitLevel(t(`levels.${l}` as never));
  const router = useRouter();
  const vi = i18n.language === "vi";
  const [name, setName] = useState(profile?.display_name ?? "");
  const [level, setLevel] = useState(
    profile?.skill_level != null ? String(profile.skill_level) : "",
  );
  const [district, setDistrict] = useState(profile?.district_code ?? "");
  const [style, setStyle] = useState(profile?.play_style ?? "");
  const [hand, setHand] = useState(profile?.handedness ?? "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [visibility, setVisibility] = useState(profile?.visibility ?? "public");
  const [showDistrict, setShowDistrict] = useState(profile?.show_district ?? true);
  const [invalid, setInvalid] = useState<string[]>([]);
  const [status, setStatus] = useState<"idle" | "saved" | "failed">("idle");
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstInvalid(formRef, invalid);

  const provinces = [...new Map(regions.map((r) => [r.province_code, r])).values()];
  const selected = regions.find((r) => r.district_code === district);
  const levelNum = Number(level);
  const required = (f: string) => (invalid.includes(f) ? t("required") : undefined);

  async function submit() {
    setStatus("idle");
    setBusy(true);
    const result = await saveMyProfile(getBrowserClient(), userId, {
      display_name: name,
      skill_level: level === "" ? Number.NaN : levelNum,
      province_code: selected?.province_code ?? "",
      district_code: district,
      play_style: (style || null) as never,
      handedness: (hand || null) as never,
      bio: bio.trim() || null,
      visibility: visibility as "public",
      show_district: showDistrict,
    });
    setBusy(false);
    if (result.ok) {
      setInvalid([]);
      setStatus("saved");
      if (mode === "onboarding") {
        // Hard navigation: prefetched pages were redirected back here while onboarding was
        // incomplete, and the client router cache would replay that redirect.
        window.location.assign("/feed");
      } else {
        router.refresh();
      }
    } else {
      setInvalid(result.fields);
      if (result.fields.length === 0) setStatus("failed");
    }
  }

  const optionalFields = (
    <>
      <label className="flex min-w-0 flex-col gap-1 text-body font-medium">
        {t("playStyle")}
        <SelectField
          value={style}
          onChange={(e) => setStyle(e.target.value as typeof style)}
          data-testid="profile-style"
        >
          <option value="">{t("notSet")}</option>
          {PLAY_STYLES.map((s) => (
            <option key={s} value={s}>
              {t(`playStyles.${s}`)}
            </option>
          ))}
        </SelectField>
      </label>
      <label className="flex min-w-0 flex-col gap-1 text-body font-medium">
        {t("handedness")}
        <SelectField
          value={hand}
          onChange={(e) => setHand(e.target.value as typeof hand)}
          data-testid="profile-hand"
        >
          <option value="">{t("notSet")}</option>
          {HANDEDNESS.map((h) => (
            <option key={h} value={h}>
              {t(`handednesses.${h}`)}
            </option>
          ))}
        </SelectField>
      </label>
      <label className="flex min-w-0 flex-col gap-1 text-body font-medium">
        {t("bio")}
        <textarea
          value={bio}
          maxLength={BIO_MAX}
          rows={3}
          onChange={(e) => setBio(e.target.value)}
          data-testid="profile-bio"
          className="w-full min-w-0 rounded-md border border-control bg-background px-3 py-2 text-body"
        />
        <span className="text-label font-normal text-muted">{t("bioHint", { max: BIO_MAX })}</span>
      </label>
    </>
  );

  return (
    <form
      ref={formRef}
      className="flex min-w-0 max-w-xl flex-col gap-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      data-testid="profile-form"
    >
      {mode === "edit" ? (
        <AvatarUploader userId={userId} name={name} initialPath={profile?.avatar_path ?? null} />
      ) : null}
      {onboarding ? (
        <p className="text-label text-muted" data-testid="required-note">
          {t("requiredNote")}
        </p>
      ) : null}
      <TextInput
        label={t("displayName")}
        required={onboarding}
        value={name}
        onChangeText={setName}
        error={required("display_name")}
        testID="profile-name"
      />
      <label className="flex min-w-0 flex-col gap-1 text-body font-medium">
        <span>
          {t("level")}
          {onboarding ? <RequiredMark /> : null}
        </span>
        <SelectField
          value={level}
          aria-required={onboarding || undefined}
          onChange={(e) => setLevel(e.target.value)}
          aria-invalid={invalid.includes("skill_level") ? true : undefined}
          aria-describedby={invalid.includes("skill_level") ? "profile-level-error" : undefined}
          data-testid="profile-level"
        >
          <option value="">{t("selectPlaceholder")}</option>
          {SKILL_LEVELS.map((l) => (
            <option key={l} value={l}>
              {l} – {levelText(l).name}
            </option>
          ))}
        </SelectField>
        {/* The closed select shows "4 – Intermediate"; the long description reads here instead of
            being cut by the chevron at 375 (audit E W8). */}
        <span className="text-label font-normal text-muted" data-testid="profile-level-hint">
          {level ? levelText(level).description : t("levelHint")}
        </span>
        {required("skill_level") ? (
          <span id="profile-level-error" role="alert" className="text-[14px] leading-5 text-danger">
            {required("skill_level")}
          </span>
        ) : null}
      </label>
      <label className="flex min-w-0 flex-col gap-1 text-body font-medium">
        <span>
          {t("district")}
          {onboarding ? <RequiredMark /> : null}
        </span>
        <SelectField
          value={district}
          aria-required={onboarding || undefined}
          onChange={(e) => setDistrict(e.target.value)}
          aria-invalid={invalid.includes("district_code") ? true : undefined}
          aria-describedby={
            invalid.includes("district_code") ? "profile-district-error" : undefined
          }
          data-testid="profile-district"
        >
          <option value="">{t("selectPlaceholder")}</option>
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
        </SelectField>
        <span className="text-label font-normal text-muted">{t("locationNote")}</span>
        {required("district_code") ? (
          <span
            id="profile-district-error"
            role="alert"
            className="text-[14px] leading-5 text-danger"
          >
            {required("district_code")}
          </span>
        ) : null}
      </label>
      {onboarding ? (
        // UX-035: optional fields stay folded so a new player can skip them.
        <details
          data-testid="profile-optional"
          className="group rounded-card border border-border bg-card px-4 py-2"
        >
          <summary className="flex min-h-touch cursor-pointer list-none items-center justify-between gap-3 text-body font-semibold [&::-webkit-details-marker]:hidden">
            {t("optionalSummary")}
            <span
              aria-hidden="true"
              className="shrink-0 transition-transform group-open:rotate-180"
            >
              <ChevronDownIcon />
            </span>
          </summary>
          <div className="flex flex-col gap-4 pb-2 pt-2">{optionalFields}</div>
        </details>
      ) : (
        optionalFields
      )}
      <fieldset className="flex min-w-0 flex-col gap-2">
        <legend className="text-body font-medium">
          <Heading level={3}>{t("privacy")}</Heading>
        </legend>
        <label className="flex min-w-0 flex-col gap-1 text-body font-medium">
          {t("visibility")}
          <SelectField
            value={visibility}
            onChange={(e) => setVisibility(e.target.value as typeof visibility)}
            data-testid="profile-visibility"
          >
            {VISIBILITIES.map((v) => (
              <option key={v} value={v}>
                {t(`visibilityOptions.${v}`)}
              </option>
            ))}
          </SelectField>
        </label>
        <label className="-mx-2 flex min-h-touch cursor-pointer items-center gap-3 px-2 text-body">
          <Checkbox
            checked={showDistrict}
            onChange={(e) => setShowDistrict(e.target.checked)}
            data-testid="profile-show-district"
          />
          {t("showDistrict")}
        </label>
      </fieldset>
      {status === "saved" ? (
        <p role="status" className="text-body text-primary" data-testid="profile-saved">
          {t("saved")}
        </p>
      ) : null}
      {status === "failed" ? (
        <p role="alert" className="text-body text-danger">
          {t("saveFailed")}
        </p>
      ) : null}
      <Button submit loading={busy} loadingLabel={t("save")} testID="profile-save">
        {t("save")}
      </Button>
    </form>
  );
}

function RequiredMark() {
  return (
    <span aria-hidden="true" className="ml-1 text-danger">
      *
    </span>
  );
}
