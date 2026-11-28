// Concurrency check for post likes (ITA-24): N parallel database connections, each a different player,
// like the same post at the same moment (plus one player liking 5x in parallel). like_count must end at
// exactly N + 1 distinct likers, i.e. no lost updates and no duplicate rows.
// Needs the local stack and the seed (players 5eed...01-30). Usage: node scripts/test-concurrent-likes.mjs
import { spawn } from "node:child_process";

const container = process.env.DB_CONTAINER ?? "supabase_db_badminton-social";
const AUTHOR = "11111111-1111-4111-8111-111111111111";
const LIKERS = 25;
const uid = (n) => `5eed0000-0000-4000-8000-${String(n).padStart(12, "0")}`;

function psql(sql) {
  return new Promise((resolve, reject) => {
    const p = spawn("docker", [
      "exec",
      "-i",
      container,
      "psql",
      "-U",
      "postgres",
      "-At",
      "-v",
      "ON_ERROR_STOP=1",
    ]);
    let out = "";
    let err = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err += d));
    p.on("close", (code) =>
      code === 0 ? resolve(out.trim()) : reject(new Error(err || `exit ${code}`)),
    );
    p.stdin.end(sql);
  });
}

const postId = (
  await psql(
    `insert into public.posts (author_id, body) values ('${AUTHOR}', 'concurrent likes ${Date.now()}') returning id;`,
  )
).split("\n")[0];

const asUser = (id, call) => `
  begin;
  set local role authenticated;
  select set_config('request.jwt.claims', '{"sub":"${id}","role":"authenticated"}', true);
  ${call}
  commit;`;
const like = (id) => psql(asUser(id, `select public.set_post_like('${postId}', true);`));

const jobs = [];
for (let n = 1; n <= LIKERS; n++) jobs.push(like(uid(n)));
for (let i = 0; i < 5; i++) jobs.push(like(uid(LIKERS + 1)));
await Promise.all(jobs);

const [count, rows] = (
  await psql(
    `select like_count, (select count(*) from public.post_likes where post_id = '${postId}') from public.posts where id = '${postId}';`,
  )
).split("|");
const expected = LIKERS + 1;
console.log(`like_count=${count} rows=${rows} expected=${expected}`);

// Unlike everyone in parallel: back to 0.
await Promise.all(
  Array.from({ length: expected }, (_, i) =>
    psql(asUser(uid(i + 1), `select public.set_post_like('${postId}', false);`)),
  ),
);
const after = await psql(`select like_count from public.posts where id = '${postId}';`);
await psql(`delete from public.posts where id = '${postId}';`);
console.log(`after unlike: like_count=${after}`);

if (Number(count) !== expected || Number(rows) !== expected || Number(after) !== 0) {
  console.error("FAIL: like counts are not consistent under concurrency");
  process.exit(1);
}
console.log("OK: counts are correct under concurrent likes/unlikes");
