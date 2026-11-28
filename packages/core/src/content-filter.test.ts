import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { FLAG_TERMS, contentNorm, flagHits, isFlagged } from "./content-filter";

describe("contentNorm", () => {
  it("strips diacritics and the d-stroke, in precomposed and decomposed form", () => {
    expect(contentNorm("Địt mẹ")).toBe("dit me");
    expect(contentNorm("Địt mẹ")).toBe("dit me");
  });
  it("splits on punctuation, collapses repeats and undoes leetspeak", () => {
    expect(contentNorm("d1t, me!!!")).toBe("dit me");
    expect(contentNorm("vclllll")).toBe("vcl");
    expect(contentNorm("k0")).toBe("ko");
  });
  it("keeps diacritics in strict mode", () => {
    expect(contentNorm("Lồn", true)).toBe("lồn");
  });
});

describe("flagHits", () => {
  it("flags terms with diacritics", () => {
    expect(flagHits("Mày bị địt à")).toEqual(["địt"]);
    expect(flagHits("Kèo CÁ ĐỘ bóng đá")).toEqual(["cá độ"]);
  });
  it("flags accent-less variants", () => {
    expect(flagHits("may bi dit a")).toEqual(["địt"]);
    expect(flagHits("ca do bong da, nha cai uy tin")).toEqual(["cá độ", "nhà cái"]);
    expect(flagHits("tin dung den, vay nong")).toEqual(["tín dụng đen", "vay nóng"]);
  });
  it("flags teencode and leetspeak variants", () => {
    expect(flagHits("vcl")).toEqual(["vcl"]);
    expect(flagHits("VKLLLL luôn")).toEqual(["vkl"]);
    expect(flagHits("dkm thằng này")).toEqual(["dkm"]);
    expect(flagHits("đcm")).toEqual(["dcm"]);
    expect(flagHits("d1t m3")).toEqual(["địt", "địt mẹ"]);
    expect(flagHits("ĐM!!!")).toEqual(["đm"]);
  });
  it("matches multi-word terms across spacing and punctuation", () => {
    expect(flagHits("kiem tien online... uy tin")).toEqual(["kiếm tiền online"]);
    expect(flagHits("Việc nhẹ, lương cao")).toEqual(["việc nhẹ lương cao"]);
  });
  it("matches whole words only", () => {
    expect(flagHits("hackathon vui quá")).toEqual([]);
    expect(flagHits("sexy")).toEqual([]);
  });
  it("does not flag ordinary badminton chat, including accent-less look-alikes", () => {
    for (const text of [
      "Sáng nay đánh đôi rất vui, ai muốn giao lưu cuối tuần?",
      "San rong lon, den sang, gia hop ly",
      "Sân rộng lớn lắm",
      "Cuoi tuan di danh cau long khong",
      "Đeo băng cổ tay khi đánh cầu",
      "Ai muon dung vot yonex",
    ]) {
      expect(isFlagged(text), text).toBe(false);
    }
  });
  it("only flags ambiguous terms when they carry their diacritics", () => {
    expect(flagHits("lồn")).toEqual(["lồn"]);
    expect(flagHits("lon")).toEqual([]);
    expect(flagHits("đéo")).toEqual(["đéo"]);
    expect(flagHits("deo")).toEqual([]);
  });
});

describe("term list parity with the database", () => {
  it("every FLAG_TERMS entry is seeded by the feed migration, and vice versa", () => {
    const dir = resolve(__dirname, "../../../supabase/migrations");
    const file = readdirSync(dir).find((f) => f.endsWith("_feed.sql"))!;
    const sql = readFileSync(resolve(dir, file), "utf8");
    const block = sql.slice(sql.indexOf("insert into public.content_flag_terms"));
    const seeded = [...block.matchAll(/\('([^']+)', (true|false), '(profanity|spam)'\)/g)].map(
      (m) => `${m[1]}|${m[2]}|${m[3]}`,
    );
    const mine = FLAG_TERMS.map((f) => `${f.term}|${f.strict ? "true" : "false"}|${f.category}`);
    expect(seeded.sort()).toEqual(mine.sort());
  });
});
