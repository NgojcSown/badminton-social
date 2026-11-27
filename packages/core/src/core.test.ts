import { describe, expect, it } from "vitest";
import { appInfo, appInfoSchema, isFeatureEnabled } from "./index";

describe("@bsn/core", () => {
  it("exports valid app info", () => {
    expect(appInfoSchema.safeParse(appInfo).success).toBe(true);
  });

  it("rejects an unknown player level", () => {
    expect(appInfoSchema.safeParse({ ...appInfo, defaultLevel: "pro" }).success).toBe(false);
  });

  it("reads feature flags", () => {
    expect(isFeatureEnabled("sharedFlagsDemo")).toBe(true);
  });
});
