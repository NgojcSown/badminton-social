"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import {
  applyPref,
  PREF_CHANGE_EVENT,
  PREF_MEDIA_QUERY,
  readOsPref,
  readUserPref,
  writeUserPref,
  type DisplayPref,
} from "../lib/display-prefs";

function subscribe(pref: DisplayPref) {
  return (onChange: () => void) => {
    const mq =
      typeof window.matchMedia === "function" ? window.matchMedia(PREF_MEDIA_QUERY[pref]) : null;
    mq?.addEventListener("change", onChange);
    window.addEventListener(PREF_CHANGE_EVENT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      mq?.removeEventListener("change", onChange);
      window.removeEventListener(PREF_CHANGE_EVENT, onChange);
      window.removeEventListener("storage", onChange);
    };
  };
}

function useDisplayPref(pref: DisplayPref) {
  const sub = useCallback(subscribe(pref), [pref]);
  const os = useSyncExternalStore(
    sub,
    () => readOsPref(pref),
    () => false,
  );
  const user = useSyncExternalStore(
    sub,
    () => readUserPref(pref),
    () => false,
  );
  const reduced = os || user;
  useEffect(() => applyPref(pref, reduced), [pref, reduced]);
  const setUser = useCallback((v: boolean) => writeUserPref(pref, v), [pref]);
  return { reduced, os, user, setUser };
}

/** OS "Reduce transparency" OR the user's setting; mirrored as `data-transparency` on <html>. */
export function useReducedTransparency() {
  return useDisplayPref("transparency");
}

/** OS "Reduce motion" OR the user's setting; mirrored as `data-motion` on <html>. */
export function useReducedMotion() {
  return useDisplayPref("motion");
}

/** Mount once in the root layout so the attributes stay in sync after hydration. */
export function DisplayPrefsSync() {
  useReducedTransparency();
  useReducedMotion();
  return null;
}
