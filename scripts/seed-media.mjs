// Uploads placeholder PNGs for the image paths referenced by the seed rows (posts.images, the seeded chat image)
// so seeded posts/chats show real pictures. Runs after `supabase db reset` (see the db:reset script). Local stack only.
import { execFileSync } from "node:child_process";
import { deflateSync } from "node:zlib";

const status = JSON.parse(
  execFileSync("pnpm", ["exec", "supabase", "status", "-o", "json"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }),
);
const url = status.API_URL;
const key = status.SERVICE_ROLE_KEY;
if (!/^https?:\/\/(127\.0\.0\.1|localhost)/.test(url))
  throw new Error(`refusing to seed non-local stack: ${url}`);
const headers = { apikey: key, Authorization: `Bearer ${key}` };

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
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
};
// A 480x320 two-tone "court" picture; the hue depends on the seed so images differ.
function png(seed) {
  const w = 480,
    h = 320;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  const hue = (seed * 47) % 360;
  const rgb = (l) => {
    const a = 0.5 * Math.min(l, 1 - l);
    const f = (n) =>
      Math.round(
        255 *
          (l - a * Math.max(-1, Math.min(((n + hue / 30) % 12) - 3, 9 - ((n + hue / 30) % 12), 1))),
      );
    return [f(0), f(8), f(4)];
  };
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const line = x === 240 || y === 160 || x === 40 || x === 440 || y === 20 || y === 300;
      const [r, g, b] = line ? [245, 245, 245] : rgb(0.25 + 0.3 * (y / h));
      raw.set([r, g, b], y * (w * 3 + 1) + 1 + x * 3);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const rest = async (path) => (await fetch(`${url}/rest/v1/${path}`, { headers })).json();
const posts = await rest("posts?select=images&images=neq.%7B%7D&limit=1000");
const messages = await rest("messages?select=image_path&image_path=not.is.null");
const jobs = [
  ...posts.flatMap((p) => p.images.map((path) => ["post-images", path])),
  ...messages.map((m) => ["chat-media", m.image_path]),
];
let n = 0;
for (const [bucket, path] of [...new Set(jobs.map((j) => j.join("|")))].map((s) => s.split("|"))) {
  const res = await fetch(`${url}/storage/v1/object/${bucket}/${path}`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "image/png", "x-upsert": "true" },
    body: png(n++),
  });
  if (!res.ok) throw new Error(`upload ${bucket}/${path}: ${res.status} ${await res.text()}`);
}
console.log(`seed-media: uploaded ${n} placeholder images`);
