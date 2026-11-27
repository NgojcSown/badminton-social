import plugin from "tailwindcss/plugin";
import type { Config } from "tailwindcss";
import { colorNames, colors, fontSize, MIN_TOUCH_TARGET, radius, spacing } from "./tokens";

const vars = (scheme: "light" | "dark") =>
  Object.fromEntries(colorNames.map((n) => [`--color-${n}`, colors[scheme][n]]));

/**
 * Shared preset for web (Tailwind) and mobile (NativeWind). Colors are CSS variables set
 * on :root, switched by prefers-color-scheme, so one token edit updates both platforms.
 */
const preset = {
  content: [],
  darkMode: "media",
  theme: {
    extend: {
      colors: Object.fromEntries(
        colorNames.map((n) => [n, `rgb(var(--color-${n}) / <alpha-value>)`]),
      ),
      spacing: Object.fromEntries(Object.entries(spacing).map(([k, v]) => [k, `${v}px`])),
      borderRadius: Object.fromEntries(Object.entries(radius).map(([k, v]) => [k, `${v}px`])),
      fontSize: Object.fromEntries(
        Object.entries(fontSize).map(([k, [s, l]]) => [k, [`${s}px`, { lineHeight: `${l}px` }]]),
      ),
      minHeight: { touch: `${MIN_TOUCH_TARGET}px` },
      minWidth: { touch: `${MIN_TOUCH_TARGET}px` },
    },
  },
  plugins: [
    plugin(({ addBase }) => {
      addBase({
        ":root": vars("light"),
        "@media (prefers-color-scheme: dark)": { ":root": vars("dark") },
      });
    }),
  ],
} satisfies Config;

export default preset;
