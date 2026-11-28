import type { Widen } from "../../types";
import type { display as vi } from "../vi/display";

export const display: Widen<typeof vi> = {
  reduceTransparency: "Reduce transparency",
  reduceTransparencyHint: "Use solid backgrounds instead of frosted glass.",
  on: "On",
  off: "Off",
  reduceMotion: "Reduce motion",
};
