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

const selectClass =
  "min-h-touch w-full min-w-0 max-w-full rounded-input border border-control bg-background px-3 text-body";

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
      <TextInput
        label={t("displayName")}
        value={name}
        onChangeText={setName}
        error={required("display_name")}
        testID="profile-name"
      />
      <label className="flex min-w-0 flex-col gap-1 text-body font-medium">
        {t("level")}
        <select
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          aria-invalid={invalid.includes("skill_level") ? true : undefined}
          aria-describedby={invalid.includes("skill_level") ? "profile-level-error" : undefined}
          data-testid="profile-level"
          className={selectClass}
        >
          <option value="">{t("selectPlaceholder")}</option>
          {SKILL_LEVELS.map((l) => (
            <option key={l} value={l}>
              {l} – {t(`levels.${l}` as never)}
            </option>
          ))}
        </select>
        <span className="text-caption font-normal text-muted">{t("levelHint")}</span>
        {required("skill_level") ? (
          <span id="profile-level-error" role="alert" className="text-[14px] leading-5 text-danger">
            {required("skill_level")}
          </span>
        ) : null}
      </label>
      <label className="flex min-w-0 flex-col gap-1 text-body font-medium">
        {t("district")}
        <select
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          aria-invalid={invalid.includes("district_code") ? true : undefined}
          aria-describedby={
            invalid.includes("district_code") ? "profile-district-error" : undefined
          }
          data-testid="profile-district"
          className={selectClass}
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
        </select>
        <span className="text-caption font-normal text-muted">{t("locationNote")}</span>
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
      <label className="flex min-w-0 flex-col gap-1 text-body font-medium">
        {t("playStyle")}
        <select
          value={style}
          onChange={(e) => setStyle(e.target.value as typeof style)}
          data-testid="profile-style"
          className={selectClass}
        >
          <option value="">{t("notSet")}</option>
          {PLAY_STYLES.map((s) => (
            <option key={s} value={s}>
              {t(`playStyles.${s}`)}
            </option>
          ))}
        </select>
      </label>
      <label className="flex min-w-0 flex-col gap-1 text-body font-medium">
        {t("handedness")}
        <select
          value={hand}
          onChange={(e) => setHand(e.target.value as typeof hand)}
          data-testid="profile-hand"
          className={selectClass}
        >
          <option value="">{t("notSet")}</option>
          {HANDEDNESS.map((h) => (
            <option key={h} value={h}>
              {t(`handednesses.${h}`)}
            </option>
          ))}
        </select>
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
        <span className="text-caption font-normal text-muted">
          {t("bioHint", { max: BIO_MAX })}
        </span>
      </label>
      <fieldset className="flex min-w-0 flex-col gap-2">
        <legend className="text-body font-medium">
          <Heading level={3}>{t("privacy")}</Heading>
        </legend>
        <label className="flex min-w-0 flex-col gap-1 text-body font-medium">
          {t("visibility")}
          <select
            value={visibility}
            onChange={(e) => setVisibility(e.target.value as typeof visibility)}
            data-testid="profile-visibility"
            className={selectClass}
          >
            {VISIBILITIES.map((v) => (
              <option key={v} value={v}>
                {t(`visibilityOptions.${v}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="-mx-2 flex min-h-touch cursor-pointer items-center gap-3 px-2 text-body">
          <input
            type="checkbox"
            checked={showDistrict}
            onChange={(e) => setShowDistrict(e.target.checked)}
            data-testid="profile-show-district"
            className="h-5 w-5 shrink-0"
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
