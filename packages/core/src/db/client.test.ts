import { describe, expect, it } from "vitest";
import { readSupabaseConfig } from "./env";

describe("readSupabaseConfig", () => {
  it("prefers explicit config", () => {
    expect(readSupabaseConfig({ url: "http://x", anonKey: "k" })).toEqual({
      url: "http://x",
      anonKey: "k",
    });
  });

  it("throws a helpful error when env is missing", () => {
    const saved = { ...process.env };
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    try {
      expect(() => readSupabaseConfig()).toThrow(/Missing Supabase config/);
    } finally {
      process.env = saved;
    }
  });
});
