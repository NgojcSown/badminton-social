/** Display preferences: reduce transparency / reduce motion (OS flag OR user setting). */
export type DisplayPref = "transparency" | "motion";

export const PREF_STORAGE_KEY: Record<DisplayPref, string> = {
  transparency: "bsn_reduce_transparency",
  motion: "bsn_reduce_motion",
};
export const PREF_ATTRIBUTE: Record<DisplayPref, string> = {
  transparency: "data-transparency",
  motion: "data-motion",
};
export const PREF_MEDIA_QUERY: Record<DisplayPref, string> = {
  transparency: "(prefers-reduced-transparency: reduce)",
  motion: "(prefers-reduced-motion: reduce)",
};
export const PREF_CHANGE_EVENT = "bsn:display-pref";

export function readUserPref(pref: DisplayPref): boolean {
  try {
    return window.localStorage.getItem(PREF_STORAGE_KEY[pref]) === "1";
  } catch {
    return false;
  }
}

export function writeUserPref(pref: DisplayPref, value: boolean): void {
  try {
    if (value) window.localStorage.setItem(PREF_STORAGE_KEY[pref], "1");
    else window.localStorage.removeItem(PREF_STORAGE_KEY[pref]);
  } catch {
    /* storage unavailable: the setting just does not persist */
  }
  window.dispatchEvent(new Event(PREF_CHANGE_EVENT));
}

export function readOsPref(pref: DisplayPref): boolean {
  return (
    typeof window.matchMedia === "function" && window.matchMedia(PREF_MEDIA_QUERY[pref]).matches
  );
}

/** Sets or removes the data attribute on <html>. */
export function applyPref(pref: DisplayPref, reduced: boolean): void {
  const el = document.documentElement;
  if (reduced) el.setAttribute(PREF_ATTRIBUTE[pref], "reduced");
  else el.removeAttribute(PREF_ATTRIBUTE[pref]);
}

/** Inline script run in <head> before first paint so there is no flash of glass. */
export const PRE_PAINT_SCRIPT =
  `(function(){try{var d=document.documentElement,s=window.localStorage,m=window.matchMedia;` +
  (["transparency", "motion"] as const)
    .map(
      (p) =>
        `if(s.getItem(${JSON.stringify(PREF_STORAGE_KEY[p])})==="1"||(m&&m(${JSON.stringify(PREF_MEDIA_QUERY[p])}).matches))d.setAttribute(${JSON.stringify(PREF_ATTRIBUTE[p])},"reduced");`,
    )
    .join("") +
  `}catch(e){}})();`;
