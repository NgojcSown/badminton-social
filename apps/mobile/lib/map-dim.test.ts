import assert from "node:assert/strict";
import test from "node:test";
import { colors } from "../../../packages/ui/src/tokens.ts";
import { MAP_DIM_ALPHA, mapDimFill } from "./map-dim.ts";

test("mapDimFill: no dimming in light mode", () => {
  assert.equal(mapDimFill("light", colors.light.canvas), null);
});

test("mapDimFill: dark mode dims with the canvas token", () => {
  const [r, g, b] = colors.dark.canvas.split(" ");
  assert.equal(mapDimFill("dark", colors.dark.canvas), `rgba(${r}, ${g}, ${b}, ${MAP_DIM_ALPHA})`);
});
