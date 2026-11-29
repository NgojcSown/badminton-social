import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { AccessibilityInfo, Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  DisplayPrefsContext,
  PREF_STORAGE_KEY,
  parseStoredPref,
  resolveReduced,
  type DisplayPref,
  type DisplayPrefsValue,
} from "@bsn/ui/native";

/** Reduce transparency / reduce motion: OS flag OR the Settings switch, the switch persisted in AsyncStorage. */
export function DisplayPrefsProvider({ children }: { children: ReactNode }) {
  const [osTransparency, setOsTransparency] = useState(false);
  const [osMotion, setOsMotion] = useState(false);
  const [userTransparency, setUserTransparency] = useState(false);
  const [userMotion, setUserMotion] = useState(false);

  useEffect(() => {
    let alive = true;
    void AsyncStorage.getItem(PREF_STORAGE_KEY.transparency).then(
      (v) => alive && setUserTransparency(parseStoredPref(v)),
      () => {},
    );
    void AsyncStorage.getItem(PREF_STORAGE_KEY.motion).then(
      (v) => alive && setUserMotion(parseStoredPref(v)),
      () => {},
    );
    // The transparency flag exists on iOS only; Android is solid anyway.
    if (Platform.OS === "ios") {
      void AccessibilityInfo.isReduceTransparencyEnabled().then(
        (v) => alive && setOsTransparency(v),
        () => {},
      );
    }
    void AccessibilityInfo.isReduceMotionEnabled().then(
      (v) => alive && setOsMotion(v),
      () => {},
    );
    const subs = [
      AccessibilityInfo.addEventListener("reduceMotionChanged", setOsMotion),
      ...(Platform.OS === "ios"
        ? [AccessibilityInfo.addEventListener("reduceTransparencyChanged", setOsTransparency)]
        : []),
    ];
    return () => {
      alive = false;
      subs.forEach((s) => s.remove());
    };
  }, []);

  const persist = useCallback((pref: DisplayPref, value: boolean) => {
    (pref === "transparency" ? setUserTransparency : setUserMotion)(value);
    const key = PREF_STORAGE_KEY[pref];
    void (value ? AsyncStorage.setItem(key, "1") : AsyncStorage.removeItem(key)).catch(() => {});
  }, []);

  const value = useMemo<DisplayPrefsValue>(
    () => ({
      reduceTransparency: resolveReduced(osTransparency, userTransparency),
      reduceMotion: resolveReduced(osMotion, userMotion),
      osReduceTransparency: osTransparency,
      osReduceMotion: osMotion,
      setReduceTransparency: (v) => persist("transparency", v),
      setReduceMotion: (v) => persist("motion", v),
    }),
    [osTransparency, osMotion, userTransparency, userMotion, persist],
  );
  return <DisplayPrefsContext.Provider value={value}>{children}</DisplayPrefsContext.Provider>;
}
