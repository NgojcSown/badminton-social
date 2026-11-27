import type { Config } from "tailwindcss";
import preset from "@bsn/ui/tailwind-preset";

// nativewind ships no types for its preset entry point.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const nativewind = require("nativewind/preset") as Config;

export default {
  presets: [nativewind, preset],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "../../packages/ui/src/**/*.{ts,tsx}",
  ],
} satisfies Config;
