import { describe, expect, it } from "vitest";
import { homeRouteFor } from "./route-decision";

describe("homeRouteFor", () => {
  it("sends signed-out users to sign-in", () => {
    expect(homeRouteFor(false, undefined)).toBe("/sign-in");
  });
  it("sends signed-in, not onboarded users to onboarding", () => {
    expect(homeRouteFor(true, false)).toBe("/onboarding");
  });
  it("sends signed-in, onboarded users to the feed", () => {
    expect(homeRouteFor(true, true)).toBe("/feed");
  });
  it("waits while state is unresolved", () => {
    expect(homeRouteFor(undefined, undefined)).toBeNull();
    expect(homeRouteFor(true, undefined)).toBeNull();
  });
});
