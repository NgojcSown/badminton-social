import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Button, TextInput } from "@bsn/ui/native";
import { fetchRegions, submitCourt, validateSubmission } from "@bsn/core";
import { useTranslation } from "@bsn/i18n";
import { LocationPicker } from "../../components/courts/LocationPicker";
import { pinFromFields, pinToFields } from "../../lib/pin-location";
import { useSession } from "../../lib/auth";
import { supabase } from "../../lib/supabase";

type Region = Awaited<ReturnType<typeof fetchRegions>>[number];
const num = (s: string) => (s.trim() === "" ? null : Number(s));
const text = (s: string) => (s.trim() === "" ? null : s.trim());

export default function SuggestCourtScreen() {
  const { t, i18n } = useTranslation("courts");
  const vi = i18n.language === "vi";
  const session = useSession();
  const [regions, setRegions] = useState<Region[]>([]);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [district, setDistrict] = useState<Region | null>(null);
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [advanced, setAdvanced] = useState(false);
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "failed">("idle");

  useEffect(() => {
    void fetchRegions(supabase).then(setRegions);
  }, []);

  async function submit() {
    if (!session) return;
    const input = {
      name: name.trim(),
      address: address.trim(),
      province_code: district?.province_code ?? "",
      district_code: district?.district_code ?? "",
      lat: num(lat),
      lng: num(lng),
      phone: text(phone),
      zalo: null,
      notes: text(notes),
    };
    if (validateSubmission(input).length > 0) return setState("failed");
    setState("busy");
    setState((await submitCourt(supabase, session.user.id, input)) ? "done" : "failed");
  }

  if (state === "done") {
    return (
      <Text className="p-4 text-body text-foreground" testID="suggest-done">
        {t("suggestDone")}
      </Text>
    );
  }
  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="gap-3 p-4">
      <Text className="text-body text-muted">{t("suggestIntro")}</Text>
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
      <Text className="text-body font-medium text-foreground">{t("field.district")}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row gap-2">
          {regions.map((r) => (
            <Button
              key={`${r.province_code}-${r.district_code}`}
              variant={
                district?.district_code === r.district_code &&
                district.province_code === r.province_code
                  ? "primary"
                  : "secondary"
              }
              onPress={() => setDistrict(r)}
            >
              {`${vi ? r.district_name_vi : r.district_name_en} (${vi ? r.province_name_vi : r.province_name_en})`}
            </Button>
          ))}
        </View>
      </ScrollView>
      <LocationPicker
        value={pinFromFields(lat, lng)}
        onChange={(pin) => {
          const f = pinToFields(pin);
          setLat(f.lat);
          setLng(f.lng);
        }}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: advanced }}
        onPress={() => setAdvanced((a) => !a)}
        className="min-h-touch justify-center"
        testID="suggest-advanced"
      >
        <Text className="text-caption font-semibold text-primary">
          {t("advancedLocation")} {advanced ? "▲" : "▼"}
        </Text>
      </Pressable>
      {advanced ? (
        <>
          <TextInput
            label={t("field.lat")}
            value={lat}
            onChangeText={setLat}
            testID="suggest-lat"
          />
          <TextInput
            label={t("field.lng")}
            value={lng}
            onChangeText={setLng}
            testID="suggest-lng"
          />
        </>
      ) : null}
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
        <Text className="text-body text-danger" accessibilityRole="alert">
          {t("suggestFailed")}
        </Text>
      ) : null}
      <Button
        loading={state === "busy"}
        loadingLabel={t("suggestSubmit")}
        onPress={() => void submit()}
        testID="suggest-submit"
      >
        {t("suggestSubmit")}
      </Button>
    </ScrollView>
  );
}
