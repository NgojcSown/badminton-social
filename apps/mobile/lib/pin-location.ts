export type Pin = { lat: number; lng: number };

/** 6 decimals (~0.1 m) is plenty for a court pin and keeps the advanced fields readable. */
export const roundCoord = (n: number) => Math.round(n * 1e6) / 1e6;

/** Pin from the advanced text fields; null when either is blank or not a valid coordinate. */
export function pinFromFields(lat: string, lng: string): Pin | null {
  if (lat.trim() === "" || lng.trim() === "") return null;
  const la = Number(lat);
  const ln = Number(lng);
  if (!Number.isFinite(la) || !Number.isFinite(ln)) return null;
  if (Math.abs(la) > 90 || Math.abs(ln) > 180) return null;
  return { lat: la, lng: ln };
}

export const pinToFields = (p: Pin): { lat: string; lng: string } => ({
  lat: String(roundCoord(p.lat)),
  lng: String(roundCoord(p.lng)),
});
