import { describe, expect, it } from "vitest";
import { glass } from "../src/tokens";
import {
  CHROME_MAX_FONT_SCALE,
  TAB_LABEL_MAX_FONT_SCALE,
  blurIntensity,
  elevationShadow,
  parseStoredPref,
  pickGlassMode,
  resolveReduced,
  rgba,
} from "../src/native/display-prefs";

const base = {
  platform: "ios",
  reducedTransparency: false,
  nativeGlassAvailable: true,
  level: "strong",
} as const;

describe("resolveReduced / parseStoredPref", () => {
  it("is on when the OS flag or the setting is on", () => {
    expect(resolveReduced(false, false)).toBe(false);
    expect(resolveReduced(true, false)).toBe(true);
    expect(resolveReduced(false, true)).toBe(true);
  });
  it("reads only '1' as on", () => {
    expect(parseStoredPref("1")).toBe(true);
    expect(parseStoredPref("0")).toBe(false);
    expect(parseStoredPref(null)).toBe(false);
  });
});

describe("pickGlassMode", () => {
  it("uses blur for strong on iOS, native glass for regular/clear when available", () => {
    expect(pickGlassMode(base)).toBe("blur");
    expect(pickGlassMode({ ...base, level: "regular" })).toBe("native");
    expect(pickGlassMode({ ...base, level: "regular", nativeGlassAvailable: false })).toBe("blur");
  });
  it("is solid on Android and when transparency is reduced, even if opaque is asked", () => {
    expect(pickGlassMode({ ...base, platform: "android" })).toBe("solid");
    expect(pickGlassMode({ ...base, reducedTransparency: true })).toBe("solid");
    expect(pickGlassMode({ ...base, reducedTransparency: true, opaque: true })).toBe("solid");
  });
  it("is opaque (no blur) over the map", () => {
    expect(pickGlassMode({ ...base, opaque: true })).toBe("opaque");
  });
});

describe("helpers", () => {
  it("rgba converts triplets", () =>
    expect(rgba("15 118 110", 0.5)).toBe("rgba(15, 118, 110, 0.5)"));
  it("blur intensity comes from the tokens", () =>
    expect(blurIntensity("strong")).toBe(glass.level.strong.iosIntensity));
  it("caps chrome text at 1.35 and tab labels below it", () => {
    expect(CHROME_MAX_FONT_SCALE).toBe(1.35);
    expect(TAB_LABEL_MAX_FONT_SCALE).toBeLessThan(CHROME_MAX_FONT_SCALE);
  });
});

describe("elevationShadow", () => {
  it("maps e2 light to the first layer: offset 0/8, blur 24 → radius 12, alpha .12", () => {
    expect(elevationShadow("e2", "light")).toEqual({
      shadowColor: "rgb(15, 23, 42)",
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.12,
      shadowRadius: 12,
      elevation: 6,
    });
  });
  it("maps e2 dark to the black ambient layer", () => {
    const s = elevationShadow("e2", "dark");
    expect(s.shadowColor).toBe("rgb(0, 0, 0)");
    expect(s.shadowOpacity).toBe(0.45);
  });
});
