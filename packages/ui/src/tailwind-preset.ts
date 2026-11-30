import plugin from "tailwindcss/plugin";
import type { Config } from "tailwindcss";
import {
  colorNames,
  colors,
  elevation,
  fontSize,
  glass,
  MIN_TOUCH_TARGET,
  motion,
  radius,
  spacing,
} from "./tokens";

const vars = (scheme: "light" | "dark") =>
  Object.fromEntries(colorNames.map((n) => [`--color-${n}`, colors[scheme][n]]));

const glassLevels = ["subtle", "regular", "strong"] as const;

/** Per-scheme CSS variables beyond colours: glass alpha/blur, edge, wash alphas, elevation. */
const extraVars = (scheme: "light" | "dark") => {
  const fb = glass.fallbackEdge[scheme];
  const [wa, wb, wc] = glass.washAlpha[scheme];
  return {
    "--glass-edge-alpha": String(glass.edgeAlpha[scheme]),
    "--glass-fallback-edge": `rgb(${fb.rgb} / ${fb.alpha})`,
    "--wash-a-alpha": String(wa),
    "--wash-b-alpha": String(wb),
    "--wash-c-alpha": String(wc),
    "--elevation-e1": elevation.e1[scheme],
    "--elevation-e2": elevation.e2[scheme],
    "--elevation-e3": elevation.e3[scheme],
  };
};

const levelVars = Object.fromEntries(
  glassLevels.flatMap((l) => [
    [`--glass-${l}-alpha`, String(glass.level[l].alpha)],
    [`--glass-${l}-blur`, `${glass.level[l].blur}px`],
    [`--glass-${l}-saturate`, String(glass.level[l].saturate)],
  ]),
);

// Prefixed before unprefixed, as in .glass-*: the production minifier (lightningcss) merges the
// pair into whichever comes last, so the reverse order dropped `backdrop-filter: none` (ITA-188).
const reducedRule = {
  "background-color": "rgb(var(--color-card-rt))",
  "border-color": "var(--glass-fallback-edge)",
  "-webkit-backdrop-filter": "none",
  "backdrop-filter": "none",
  "box-shadow": "var(--glass-shadow)",
};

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
      boxShadow: {
        e1: "var(--elevation-e1)",
        e2: "var(--elevation-e2)",
        e3: "var(--elevation-e3)",
      },
      transitionDuration: Object.fromEntries(
        Object.entries(motion.duration).map(([k, v]) => [`m-${k}`, `${v}ms`]),
      ),
      transitionTimingFunction: { glass: motion.easing },
      minHeight: { touch: `${MIN_TOUCH_TARGET}px` },
      minWidth: { touch: `${MIN_TOUCH_TARGET}px` },
    },
  },
  plugins: [
    plugin(({ addBase }) => {
      addBase({
        ":root": { ...vars("light"), ...extraVars("light"), ...levelVars },
        "@media (prefers-color-scheme: dark)": {
          ":root": { ...vars("dark"), ...extraVars("dark") },
        },
      });
    }),
    plugin(({ addComponents }) => {
      // Any ancestor (normally <html>) carrying data-transparency="reduced" switches to solid.
      const fallbackSelectors = ['[data-transparency="reduced"] .glass-%'];
      const level = (l: (typeof glassLevels)[number], shadow: string) => ({
        [`.glass-${l}`]: {
          "--glass-shadow": shadow,
          "background-color": `rgb(var(--color-glass-tint) / var(--glass-${l}-alpha))`,
          "-webkit-backdrop-filter": `blur(var(--glass-${l}-blur)) saturate(var(--glass-${l}-saturate))`,
          "backdrop-filter": `blur(var(--glass-${l}-blur)) saturate(var(--glass-${l}-saturate))`,
          border: "1px solid rgb(var(--color-glass-edge) / var(--glass-edge-alpha))",
          "box-shadow": `inset 0 1px 0 rgb(var(--color-glass-edge) / var(--glass-edge-alpha)), ${shadow}`,
        },
        // Solid fallbacks: no blur support, OS flag, or user setting (data-transparency).
        "@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))": {
          [`.glass-${l}`]: reducedRule,
        },
        "@media (prefers-reduced-transparency: reduce)": { [`.glass-${l}`]: reducedRule },
        [fallbackSelectors[0]!.replace("%", l)]: reducedRule,
      });
      addComponents([
        level("subtle", "var(--elevation-e1)"),
        level("regular", "var(--elevation-e2)"),
        level("strong", "var(--elevation-e3)"),
        {
          /** Layer 0: canvas colour plus the three-colour wash. */
          ".bg-canvas-wash": {
            "background-color": "rgb(var(--color-canvas))",
            "background-image": [
              "radial-gradient(60% 50% at 10% 0%, rgb(var(--color-wash-a) / var(--wash-a-alpha)), transparent 70%)",
              "radial-gradient(50% 45% at 100% 10%, rgb(var(--color-wash-b) / var(--wash-b-alpha)), transparent 70%)",
              "radial-gradient(60% 50% at 70% 100%, rgb(var(--color-wash-c) / var(--wash-c-alpha)), transparent 70%)",
            ].join(", "),
          },
          '[data-transparency="reduced"] .bg-canvas-wash': { "background-image": "none" },
        },
      ]);
    }),
  ],
} satisfies Config;

export default preset;
