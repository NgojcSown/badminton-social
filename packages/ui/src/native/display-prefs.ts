import { elevation, glass, type GlassLevel } from "../tokens";

/** Display preferences: reduce transparency / reduce motion (OS flag OR user setting). */
export type DisplayPref = "transparency" | "motion";

export const PREF_STORAGE_KEY: Record<DisplayPref, string> = {
  transparency: "bsn_reduce_transparency",
  motion: "bsn_reduce_motion",
};

/** Chrome text (tab labels, header title, badges) scales with Dynamic Type up to this factor. */
export const CHROME_MAX_FONT_SCALE = 1.35;

/**
 * Tab labels sit in a 1/5-width slot, so a single word like "Messages" must not break mid-word at the
 * largest Dynamic Type: they scale less than the rest of the chrome (mockups shell-*-mobile-ax.png).
 */
export const TAB_LABEL_MAX_FONT_SCALE = 1.15;

/** Filter chips: one line in a pill, so they scale like tab labels (ITA-197, audit E M6). */
export const CHIP_MAX_FONT_SCALE = 1.15;

export function parseStoredPref(value: string | null | undefined): boolean {
  return value === "1";
}

/** The effective flag: on when the OS asks for it or the user turned it on in Settings. */
export function resolveReduced(os: boolean, user: boolean): boolean {
  return os || user;
}

export type GlassMode = "native" | "blur" | "opaque" | "solid";

/**
 * Which renderer a glass surface uses.
 * solid: reduced transparency, or any non-iOS platform (Android is solid by default).
 * opaque: strong tint without blur (over the map).
 * native: iOS 26 liquid glass, only for the levels that carry no small text.
 * blur: iOS BlurView with the strong tint on top.
 */
export function pickGlassMode(opts: {
  platform: string;
  reducedTransparency: boolean;
  nativeGlassAvailable: boolean;
  level: GlassLevel;
  opaque?: boolean;
}): GlassMode {
  if (opts.reducedTransparency || opts.platform !== "ios") return "solid";
  if (opts.opaque) return "opaque";
  if (opts.nativeGlassAvailable && opts.level !== "strong") return "native";
  return "blur";
}

/** "R G B" triplet + alpha to an RN colour string. */
export function rgba(triplet: string, alpha: number): string {
  const [r, g, b] = triplet.split(" ");
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const blurIntensity = (level: GlassLevel): number => glass.level[level].iosIntensity;

export interface NativeShadow {
  shadowColor: string;
  shadowOffset: { width: number; height: number };
  shadowOpacity: number;
  shadowRadius: number;
  elevation: number;
}

/**
 * RN shadow props from an `elevation` token: the first (ambient, largest) layer of the CSS string,
 * "0 8px 24px rgb(15 23 42/.12), ..." → offset 0/8, blur 24 (RN radius = blur / 2), colour rgb, alpha .12.
 */
export function elevationShadow(
  level: keyof typeof elevation,
  scheme: "light" | "dark",
): NativeShadow {
  const token = elevation[level];
  const first = token[scheme].split("),")[0]!;
  const m =
    /^\s*(-?\d+)(?:px)?\s+(-?\d+)(?:px)?\s+(\d+)(?:px)?\s+rgb\((\d+)\s+(\d+)\s+(\d+)\/([\d.]+)/.exec(
      first,
    );
  if (!m) throw new Error(`Unparseable elevation token: ${first}`);
  return {
    shadowColor: `rgb(${m[4]}, ${m[5]}, ${m[6]})`,
    shadowOffset: { width: Number(m[1]), height: Number(m[2]) },
    shadowOpacity: Number(m[7]),
    shadowRadius: Number(m[3]) / 2,
    elevation: token.android,
  };
}
