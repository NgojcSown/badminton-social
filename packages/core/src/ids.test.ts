import { afterEach, describe, expect, it, vi } from "vitest";
import { newId } from "./ids";

const V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("newId", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("returns a v4 uuid", () => {
    expect(newId()).toMatch(V4);
  });
  it("falls back when crypto is undefined", () => {
    vi.stubGlobal("crypto", undefined);
    const a = newId();
    expect(a).toMatch(V4);
    expect(newId()).not.toBe(a);
  });
  it("falls back when only getRandomValues exists", () => {
    vi.stubGlobal("crypto", { getRandomValues: (b: Uint8Array) => b.fill(255) });
    expect(newId()).toMatch(V4);
  });
});
