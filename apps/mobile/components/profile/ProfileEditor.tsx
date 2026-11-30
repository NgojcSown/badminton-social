import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Image, ScrollView, Text, TextInput as RNTextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useThemeColors } from "../../lib/theme";
import { Avatar, Button, Heading, TextInput } from "@bsn/ui/native";
import {
  BIO_MAX,
  HANDEDNESS,
  PLAY_STYLES,
  SKILL_LEVELS,
  VISIBILITIES,
  avatarUrl,
  fetchMyProfile,
  fetchRegions,
  saveMyProfile,
} from "@bsn/core";
import { useTranslation } from "@bsn/i18n";
import { pickAndUploadAvatar } from "../../lib/avatar";
import { useSession } from "../../lib/auth";
import { useOnboarding } from "../../lib/onboarding";
import { supabase } from "../../lib/supabase";

type Region = Awaited<ReturnType<typeof fetchRegions>>[number];

function Choice<T extends string | number>({
  label,
  value,
  options,
  onChange,
  testID,
  help,
}: {
  help?: string;
  label: string;
  value: T | null;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  testID: string;
}) {
  return (
    <View className="gap-2" testID={testID}>
      <Text className="text-body font-medium text-foreground">{label}</Text>
      <View className="flex-row flex-wrap gap-2">
        {options.map((o) => (
          <Button
            key={String(o.value)}
            variant={value === o.value ? "primary" : "secondary"}
            onPress={() => onChange(o.value)}
            testID={`${testID}-${o.value}`}
          >
            {o.label}
          </Button>
        ))}
      </View>
      {help ? <Text className="text-caption text-muted">{help}</Text> : null}
    </View>
  );
}

/** Onboarding (level + district required) and profile edit. */
export function ProfileEditor({
  mode,
  onSaved,
  footer,
}: {
  mode: "onboarding" | "edit";
  onSaved?: () => void;
  footer?: ReactNode;
}) {
  const { t, i18n } = useTranslation("player");
  const vi = i18n.language === "vi";
  const theme = useThemeColors();
  const session = useSession();
  const { markOnboarded } = useOnboarding();
  const userId = session?.user.id;
  const [regions, setRegions] = useState<Region[]>([]);
  const [name, setName] = useState("");
  const [level, setLevel] = useState<number | null>(null);
  const [district, setDistrict] = useState<Region | null>(null);
  const [style, setStyle] = useState<(typeof PLAY_STYLES)[number] | null>(null);
  const [hand, setHand] = useState<(typeof HANDEDNESS)[number] | null>(null);
  const [bio, setBio] = useState("");
  const [visibility, setVisibility] = useState<(typeof VISIBILITIES)[number]>("public");
  const [districtQuery, setDistrictQuery] = useState("");
  const [showDistrict, setShowDistrict] = useState(true);
  const [invalid, setInvalid] = useState<string[]>([]);
  const [status, setStatus] = useState<"idle" | "busy" | "saved" | "failed">("idle");
  const [avatarPath, setAvatarPath] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  // R2-18: ~50 districts grouped under their province, filtered by the search field.
  const districtGroups = useMemo(() => {
    const needle = districtQuery.trim().toLowerCase();
    const groups = new Map<string, { code: string; name: string; districts: Region[] }>();
    for (const r of regions) {
      const name = vi ? r.district_name_vi : r.district_name_en;
      if (needle && !name.toLowerCase().includes(needle)) continue;
      const g = groups.get(r.province_code) ?? {
        code: r.province_code,
        name: vi ? r.province_name_vi : r.province_name_en,
        districts: [],
      };
      g.districts.push(r);
      groups.set(r.province_code, g);
    }
    return [...groups.values()];
  }, [regions, districtQuery, vi]);

  useEffect(() => {
    void Promise.all([fetchMyProfile(supabase), fetchRegions(supabase)]).then(([p, r]) => {
      setRegions(r);
      if (!p) return;
      setName(p.display_name ?? session?.user.user_metadata?.display_name ?? "");
      setLevel(p.skill_level);
      setDistrict(r.find((x) => x.district_code === p.district_code) ?? null);
      setStyle(p.play_style as typeof style);
      setHand(p.handedness as typeof hand);
      setBio(p.bio ?? "");
      setVisibility((p.visibility as typeof visibility) ?? "public");
      setShowDistrict(p.show_district ?? true);
      setAvatarPath(p.avatar_path);
    });
  }, []);

  async function save() {
    if (!userId) return;
    setStatus("busy");
    const result = await saveMyProfile(supabase, userId, {
      display_name: name,
      skill_level: level ?? Number.NaN,
      province_code: district?.province_code ?? "",
      district_code: district?.district_code ?? "",
      play_style: style,
      handedness: hand,
      bio: bio.trim() || null,
      visibility,
      show_district: showDistrict,
    });
    if (result.ok) {
      setInvalid([]);
      setStatus("saved");
      markOnboarded();
      onSaved?.();
    } else {
      setInvalid(result.fields);
      setStatus(result.fields.length === 0 ? "failed" : "idle");
    }
  }

  async function changeAvatar() {
    if (!userId) return;
    setAvatarError(null);
    const res = await pickAndUploadAvatar(userId, avatarPath);
    if (res.ok) setAvatarPath(res.path);
    else if (res.reason === "type") setAvatarError(t("avatarErrorType"));
    else if (res.reason === "size") setAvatarError(t("avatarErrorSize"));
    else if (res.reason === "upload") setAvatarError(t("avatarErrorUpload"));
  }

  const req = (f: string) => invalid.includes(f);
  const avatarSrc = avatarUrl(supabase, avatarPath);
  return (
    <ScrollView className="flex-1 bg-canvas" contentContainerClassName="gap-4 p-4">
      {mode === "onboarding" ? (
        <>
          <Heading level={1}>{t("onboardingTitle")}</Heading>
          <Text className="text-body text-muted">{t("onboardingIntro")}</Text>
        </>
      ) : (
        <View className="flex-row items-center gap-4">
          {avatarSrc ? (
            <Image
              source={{ uri: avatarSrc }}
              accessibilityLabel={name}
              className="h-16 w-16 rounded-full"
              testID="avatar-image"
            />
          ) : (
            <Avatar name={name} size="lg" />
          )}
          <View className="flex-1 gap-1">
            <Button variant="secondary" onPress={() => void changeAvatar()} testID="avatar-change">
              {t("avatarChange")}
            </Button>
            <Text className="text-caption text-muted">{t("avatarHint")}</Text>
            {avatarError ? (
              <Text className="text-caption text-danger" accessibilityRole="alert">
                {avatarError}
              </Text>
            ) : null}
          </View>
        </View>
      )}
      <TextInput
        label={t("displayName")}
        value={name}
        onChangeText={setName}
        error={req("display_name") ? t("required") : undefined}
        testID="profile-name"
      />
      <Choice
        label={`${t("level")} · ${t("levelHint")}`}
        value={level}
        options={SKILL_LEVELS.map((l) => ({ value: l, label: String(l) }))}
        onChange={setLevel}
        testID="profile-level"
      />
      {level != null ? (
        <Text className="text-caption text-muted">{t(`levels.${level}` as never)}</Text>
      ) : null}
      {req("skill_level") ? (
        <Text className="text-caption text-danger" accessibilityRole="alert">
          {t("required")}
        </Text>
      ) : null}
      <Text className="text-body font-medium text-foreground">{t("district")}</Text>
      <View className="min-h-touch flex-row items-center gap-2 rounded-md border border-control bg-background px-3">
        <Ionicons name="search-outline" size={20} color={theme.muted} />
        <RNTextInput
          value={districtQuery}
          onChangeText={setDistrictQuery}
          placeholder={t("districtSearch")}
          placeholderTextColor={theme.muted}
          accessibilityLabel={t("districtSearch")}
          autoCorrect={false}
          testID="profile-district-search"
          className="min-h-touch flex-1 text-body text-foreground"
        />
      </View>
      <View className="gap-3" testID="profile-district">
        {districtGroups.map((g) => (
          <View key={g.code} className="gap-2" testID={`profile-province-${g.code}`}>
            <Text
              accessibilityRole="header"
              className="text-caption font-semibold uppercase text-muted"
            >
              {g.name}
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {g.districts.map((r) => (
                <Button
                  key={r.district_code}
                  variant={district?.district_code === r.district_code ? "primary" : "secondary"}
                  onPress={() => setDistrict(r)}
                  testID={`profile-district-${r.district_code}`}
                >
                  {vi ? r.district_name_vi : r.district_name_en}
                </Button>
              ))}
            </View>
          </View>
        ))}
        {districtGroups.length === 0 ? (
          <Text className="text-body text-muted">{t("districtNone")}</Text>
        ) : null}
      </View>
      <Text className="text-caption text-muted">{t("locationNote")}</Text>
      {req("district_code") ? (
        <Text className="text-caption text-danger" accessibilityRole="alert">
          {t("required")}
        </Text>
      ) : null}
      <Choice
        label={t("playStyle")}
        value={style}
        options={PLAY_STYLES.map((s) => ({ value: s, label: t(`playStyles.${s}`) }))}
        onChange={setStyle}
        testID="profile-style"
      />
      <Choice
        label={t("handedness")}
        value={hand}
        options={HANDEDNESS.map((h) => ({ value: h, label: t(`handednesses.${h}`) }))}
        onChange={setHand}
        testID="profile-hand"
      />
      <TextInput
        label={`${t("bio")} (${t("bioHint", { max: BIO_MAX })})`}
        value={bio}
        onChangeText={(v) => setBio(v.slice(0, BIO_MAX))}
        testID="profile-bio"
      />
      <Heading level={3}>{t("privacy")}</Heading>
      <Choice
        label={t("visibility")}
        value={visibility}
        options={VISIBILITIES.map((v) => ({ value: v, label: t(`visibilityChip.${v}`) }))}
        help={t(`visibilityHelp.${visibility}`)}
        onChange={setVisibility}
        testID="profile-visibility"
      />
      <Button
        variant={showDistrict ? "primary" : "secondary"}
        onPress={() => setShowDistrict((v) => !v)}
        testID="profile-show-district"
      >
        {`${showDistrict ? "✓ " : ""}${t("showDistrict")}`}
      </Button>
      {status === "saved" ? (
        <Text className="text-body text-primary" testID="profile-saved">
          {t("saved")}
        </Text>
      ) : null}
      {status === "failed" ? (
        <Text className="text-body text-danger" accessibilityRole="alert">
          {t("saveFailed")}
        </Text>
      ) : null}
      <Button
        loading={status === "busy"}
        loadingLabel={t("save")}
        onPress={() => void save()}
        testID="profile-save"
      >
        {t("save")}
      </Button>
      {footer}
    </ScrollView>
  );
}
