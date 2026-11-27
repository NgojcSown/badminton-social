import { describe, expect, it } from "vitest";
import { appInfo } from "@bsn/core";

describe("web", () => {
  it("resolves shared @bsn/core workspace package", () => {
    expect(appInfo.name).toBe("Badminton Social Network");
  });
});
