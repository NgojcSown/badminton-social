import { describe, expect, it } from "vitest";
import { resources } from "../src/config";

function flatten(obj: object, prefix = ""): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object") Object.assign(out, flatten(v, key));
    else out[key] = v;
  }
  return out;
}

const vi = flatten(resources.vi);
const en = flatten(resources.en);

describe("locale key parity", () => {
  it("en has every vi key", () => {
    const missing = Object.keys(vi).filter((k) => !(k in en));
    expect(missing, `Keys missing from en: ${missing.join(", ")}`).toEqual([]);
  });
  it("vi has every en key", () => {
    const missing = Object.keys(en).filter((k) => !(k in vi));
    expect(missing, `Keys missing from vi: ${missing.join(", ")}`).toEqual([]);
  });
  it.each([
    ["vi", vi],
    ["en", en],
  ] as const)("%s has no empty strings", (name, res) => {
    const empty = Object.entries(res)
      .filter(([, v]) => typeof v !== "string" || v.trim() === "")
      .map(([k]) => k);
    expect(empty, `Empty values in ${name}: ${empty.join(", ")}`).toEqual([]);
  });
});
