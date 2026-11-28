import { describe, expect, it } from "vitest";
import {
  AVATAR_MAX_BYTES,
  fitWithin,
  isOnboarded,
  profileInputSchema,
  validateAvatarFile,
} from "./player-profile";

describe("avatar rules", () => {
  it("accepts images up to 5 MB", () => {
    expect(validateAvatarFile({ size: AVATAR_MAX_BYTES, type: "image/png" })).toBeNull();
  });
  it("rejects oversize and non-image files", () => {
    expect(validateAvatarFile({ size: AVATAR_MAX_BYTES + 1, type: "image/jpeg" })).toBe("size");
    expect(validateAvatarFile({ size: 10, type: "application/pdf" })).toBe("type");
    expect(validateAvatarFile({ size: 10, type: "image/gif" })).toBe("type");
  });
  it("fits within 512px and never upscales", () => {
    expect(fitWithin(2048, 1024)).toEqual({ w: 512, h: 256 });
    expect(fitWithin(600, 1200)).toEqual({ w: 256, h: 512 });
    expect(fitWithin(100, 80)).toEqual({ w: 100, h: 80 });
  });
});

describe("profile input", () => {
  const valid = {
    display_name: " An ",
    skill_level: 4,
    province_code: "01",
    district_code: "005",
    play_style: "doubles" as const,
    handedness: null,
    bio: null,
    visibility: "public" as const,
    show_district: true,
  };
  it("accepts a valid profile and trims the name", () => {
    expect(profileInputSchema.parse(valid).display_name).toBe("An");
  });
  it("rejects level outside 1-7, long bio and missing district", () => {
    expect(profileInputSchema.safeParse({ ...valid, skill_level: 8 }).success).toBe(false);
    expect(profileInputSchema.safeParse({ ...valid, bio: "x".repeat(281) }).success).toBe(false);
    expect(profileInputSchema.safeParse({ ...valid, district_code: "" }).success).toBe(false);
  });
  it("onboarded needs level, district and name", () => {
    expect(isOnboarded({ skill_level: 3, district_code: "005", display_name: "An" })).toBe(true);
    expect(isOnboarded({ skill_level: null, district_code: "005", display_name: "An" })).toBe(
      false,
    );
    expect(isOnboarded({ skill_level: 3, district_code: null, display_name: "An" })).toBe(false);
    expect(isOnboarded(null)).toBe(false);
  });
});
