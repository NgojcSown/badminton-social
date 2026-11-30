import { describe, expect, it } from "vitest";
import { createI18n } from "../src/config";

const en = createI18n("en");
const vi = createI18n("vi");

// ITA-180: English court counts must use the singular for 1 ("1 court", not "1 courts").
describe("court count plurals", () => {
  it.each([
    ["courts:courtCount", "1 court", "2 courts"],
    ["courts:resultCount", "1 court", "2 courts"],
    [
      "courts:mapCluster",
      "Cluster of 1 court, press to zoom in",
      "Cluster of 2 courts, press to zoom in",
    ],
    ["manage:courts.results", "1 court", "2 courts"],
  ] as const)("en %s", (key, one, two) => {
    expect(en.t(key, { count: 1 })).toBe(one);
    expect(en.t(key, { count: 2 })).toBe(two);
  });

  it("vi has no plural form", () => {
    expect(vi.t("courts:courtCount", { count: 1 })).toBe("1 sân");
    expect(vi.t("courts:courtCount", { count: 6 })).toBe("6 sân");
    expect(vi.t("manage:courts.results", { count: 1 })).toBe("1 sân");
  });
});
