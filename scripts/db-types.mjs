// Regenerates packages/core/src/db/types.ts from the local database.
// `--check` regenerates in memory and fails if the committed file differs (stale types).
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const target = resolve(root, "packages/core/src/db/types.ts");
const check = process.argv.includes("--check");

const generated = execFileSync(
  resolve(root, "node_modules/.bin/supabase"),
  ["gen", "types", "typescript", "--local"],
  { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
);

if (check) {
  let current = "";
  try {
    current = readFileSync(target, "utf8");
  } catch {}
  if (current !== generated) {
    console.error(
      "packages/core/src/db/types.ts is stale. Run `pnpm db:types` and commit the result.",
    );
    process.exit(1);
  }
  console.log("DB types are up to date.");
} else {
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, generated);
  console.log(`Wrote ${target}`);
}
