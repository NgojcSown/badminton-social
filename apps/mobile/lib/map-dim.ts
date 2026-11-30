/** Share of the canvas colour laid over the bright raster tiles in dark mode (markers stay above it). */
export const MAP_DIM_ALPHA = 0.65;

/** Whole-world rectangle (Web-Mercator latitude limits) for the dimming polygon. */
export const WORLD_RING = [
  { latitude: 80, longitude: -179 },
  { latitude: 80, longitude: -60 },
  { latitude: 80, longitude: 60 },
  { latitude: 80, longitude: 179 },
  { latitude: -80, longitude: 179 },
  { latitude: -80, longitude: 60 },
  { latitude: -80, longitude: -60 },
  { latitude: -80, longitude: -179 },
];

/** Fill for the dim polygon: none in light, the canvas token ("R G B") at MAP_DIM_ALPHA in dark. */
export function mapDimFill(scheme: "light" | "dark", canvas: string): string | null {
  if (scheme !== "dark") return null;
  const [r, g, b] = canvas.split(" ");
  return `rgba(${r}, ${g}, ${b}, ${MAP_DIM_ALPHA})`;
}
