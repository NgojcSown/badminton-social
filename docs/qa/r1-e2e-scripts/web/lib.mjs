import { chromium } from "@playwright/test";
import fs from "node:fs";
export const BASE = "http://localhost:3000";
export const MAILPIT = "http://127.0.0.1:54324";
export const PW = "Password123!";
export const SHOTS = process.env.SHOTS ?? "/tmp/qc/shots";
fs.mkdirSync(SHOTS, { recursive: true });
export const results = [];
export function rec(id, flow, locale, status, note = "", shot = "") {
  results.push({ id, flow, locale, status, note, shot });
  console.log(`[${status}] ${id} (${locale}) ${note}`);
}
export async function browser() {
  return chromium.launch({ channel: "chrome", headless: true });
}
export async function ctx(b, locale, viewport = { width: 1280, height: 900 }) {
  const c = await b.newContext({ locale: locale === "vi" ? "vi-VN" : "en-US", viewport });
  await c.addCookies([{ name: "bsn_locale", value: locale, url: BASE }]);
  return c;
}
export async function shot(page, name) {
  const p = `${SHOTS}/${name}.png`;
  await page.screenshot({ path: p });
  return `${name}.png`;
}
export async function signIn(page, email, pw = PW) {
  await page.goto(BASE + "/sign-in");
  await page.waitForLoadState("networkidle");
  await page.getByTestId("email").fill(email);
  await page.getByTestId("password").fill(pw);
  await page.getByTestId("submit").click({ force: true });
}
export async function mailLink(to, subject) {
  for (let i = 0; i < 20; i++) {
    const r = await (
      await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent("to:" + to)}`)
    ).json();
    const m = r.messages.find((x) => x.Subject.includes(subject));
    if (m) {
      const f = await (await fetch(`${MAILPIT}/api/v1/message/${m.ID}`)).json();
      const x = /href="([^"]+)"/.exec(f.HTML);
      return { link: x[1].replaceAll("&amp;", "&"), subject: m.Subject };
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("no mail " + subject);
}
export async function step(id, flow, locale, fn) {
  try {
    const r = await fn();
    rec(id, flow, locale, "PASS", r?.note ?? "", r?.shot ?? "");
  } catch (e) {
    rec(id, flow, locale, "FAIL", String(e.message).split("\n")[0].slice(0, 300));
  }
}
export function save(name) {
  fs.writeFileSync(`${SHOTS}/${name}.json`, JSON.stringify(results, null, 2));
}
import { deflateSync } from "node:zlib";
export function png(w = 64, h = 48, v = 0x7f) {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc(body), 8 + data.length);
    return out;
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(w * 3, v)]);
  const raw = Buffer.concat(Array.from({ length: h }, () => row));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
export async function register(b, loc, prefix = "qc") {
  const c = await ctx(b, loc);
  const p = await c.newPage();
  const email = `${prefix}-${loc}-${Date.now()}@test.local`;
  await p.goto(BASE + "/sign-up");
  await p.waitForLoadState("networkidle");
  await p.locator("input").first().fill(`QC ${prefix} ${loc}`);
  await p.getByTestId("email").fill(email);
  await p.locator("input[type=password]").first().fill(PW);
  await p.getByTestId("submit").click({ force: true });
  await p.getByTestId("check-email").waitFor();
  const m = await mailLink(email, "Confirm");
  await p.goto(m.link);
  await p.waitForURL(/onboarding/);
  await p.waitForLoadState("networkidle");
  await p.getByTestId("profile-level").selectOption("4");
  await p.getByTestId("profile-district").selectOption("005");
  await p.getByTestId("profile-save").click({ force: true });
  await p.waitForURL(/\/feed$/);
  return { c, p, email };
}
export async function login(b, loc, email, viewport) {
  const c = await ctx(b, loc, viewport);
  const p = await c.newPage();
  await signIn(p, email);
  await p.waitForURL(/\/feed$/);
  await p.waitForLoadState("networkidle");
  return { c, p };
}
export const PLAYER1 = "11111111-1111-4111-8111-111111111111";
export const PLAYER2 = "22222222-2222-4222-8222-222222222222";
export async function setLocale(p, loc) {
  const sw = p.getByTestId("language-switcher");
  if ((await sw.inputValue()) !== loc) {
    await sw.selectOption(loc);
    await p.waitForTimeout(1500);
    await p.reload();
    await p.waitForLoadState("networkidle");
  }
}
