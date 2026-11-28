"use client";

import { useTranslation } from "@bsn/i18n";
import { colors, elevation, glass, rgb } from "@bsn/ui/tokens";
import { useReducedMotion, useReducedTransparency } from "./DisplayPrefs";

type Mode = "light" | "dark" | "reduced";
const MODES: Mode[] = ["light", "dark", "reduced"];
const LEVELS = ["subtle", "regular", "strong"] as const;
/** Literal class names so Tailwind's content scan emits them. */
const GLASS_CLASS = { subtle: "glass-subtle", regular: "glass-regular", strong: "glass-strong" };

/** CSS variables for a forced scheme so one page can show light, dark and reduced side by side. */
function scopeVars(scheme: "light" | "dark"): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [k, v] of Object.entries(colors[scheme])) vars[`--color-${k}`] = v;
  const fb = glass.fallbackEdge[scheme];
  vars["--glass-edge-alpha"] = String(glass.edgeAlpha[scheme]);
  vars["--glass-fallback-edge"] = `rgb(${fb.rgb} / ${fb.alpha})`;
  glass.washAlpha[scheme].forEach((a, i) => (vars[`--wash-${"abc"[i]}-alpha`] = String(a)));
  vars["--elevation-e1"] = elevation.e1[scheme];
  vars["--elevation-e2"] = elevation.e2[scheme];
  vars["--elevation-e3"] = elevation.e3[scheme];
  return vars;
}

/** Swatches for canvas, card and each glass level in light, dark and reduced-transparency. */
export function GlassSwatches() {
  const { t } = useTranslation("display");
  const transparency = useReducedTransparency();
  const motion = useReducedMotion();
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-4">
        <label className="flex min-h-touch items-center gap-2 text-label">
          <input
            type="checkbox"
            checked={transparency.user}
            onChange={(e) => transparency.setUser(e.target.checked)}
            data-testid="reduce-transparency-toggle"
          />
          {t("reduceTransparency")}
        </label>
        <label className="flex min-h-touch items-center gap-2 text-label">
          <input
            type="checkbox"
            checked={motion.user}
            onChange={(e) => motion.setUser(e.target.checked)}
            data-testid="reduce-motion-toggle"
          />
          {t("reduceMotion")}
        </label>
      </div>
      <p className="text-label text-muted">{t("reduceTransparencyHint")}</p>
      <div className="grid gap-4 md:grid-cols-3">
        {MODES.map((mode) => (
          <div
            key={mode}
            data-testid={`glass-swatch-${mode}`}
            data-transparency={mode === "reduced" ? "reduced" : undefined}
            style={scopeVars(mode === "dark" ? "dark" : "light") as React.CSSProperties}
            className="bg-canvas-wash flex flex-col gap-3 rounded-panel border border-border p-4 text-foreground"
          >
            <span className="text-label font-bold">{mode}</span>
            <div className="rounded-card bg-card p-3 shadow-e1 text-label">card</div>
            <div
              className="flex flex-col gap-3 rounded-card p-3"
              style={{
                background: `linear-gradient(135deg, ${rgb(colors[mode === "dark" ? "dark" : "light"].primary)}, ${rgb(colors[mode === "dark" ? "dark" : "light"].info)}, ${rgb(colors[mode === "dark" ? "dark" : "light"].warning)})`,
              }}
            >
              {LEVELS.map((l) => (
                <div key={l} className={`${GLASS_CLASS[l]} rounded-panel p-3 text-label`}>
                  <span>glass-{l}</span>
                  {l === "strong" && <span className="ml-2 text-muted">muted</span>}
                  <span className="ml-2 text-xs opacity-70">
                    {glass.level[l].alpha * 100}% / {glass.level[l].blur}px
                  </span>
                </div>
              ))}
            </div>
            <div className="flex h-8 overflow-hidden rounded-md">
              {(["canvas", "card", "card-rt"] as const).map((c) => (
                <div
                  key={c}
                  title={c}
                  className="flex-1"
                  style={{ background: rgb(colors[mode === "dark" ? "dark" : "light"][c]) }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
