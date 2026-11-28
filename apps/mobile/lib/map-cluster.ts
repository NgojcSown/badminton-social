export type LatLng = { latitude: number; longitude: number };
export type Region = LatLng & { latitudeDelta: number; longitudeDelta: number };
export type MapPoint = { id: string; lat: number; lng: number };
export type Cluster = {
  /** Stable key: the court id for a single marker, `c:<cell>` for a group. */
  key: string;
  latitude: number;
  longitude: number;
  ids: string[];
};

/** Single-result zoom (degrees): about a neighbourhood. */
export const SINGLE_DELTA = 0.02;
export const FIT_EDGE_PADDING = { top: 40, right: 40, bottom: 40, left: 40 };
/** Hanoi, used when there is nothing to fit. */
export const DEFAULT_REGION: Region = {
  latitude: 21.0278,
  longitude: 105.8342,
  latitudeDelta: 0.2,
  longitudeDelta: 0.2,
};

export function toCoordinates(points: MapPoint[]): LatLng[] {
  return points.map((p) => ({ latitude: p.lat, longitude: p.lng }));
}

/** Region that frames all points; one point (or a tiny spread) gets a neighbourhood-level zoom. */
export function regionForPoints(points: MapPoint[]): Region {
  if (points.length === 0) return DEFAULT_REGION;
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max(SINGLE_DELTA, (maxLat - minLat) * 1.4),
    longitudeDelta: Math.max(SINGLE_DELTA, (maxLng - minLng) * 1.4),
  };
}

/**
 * Grid clustering: the viewport is split into `cells` x `cells`; points sharing a cell merge into
 * one cluster placed at their centroid. Singletons keep their own id as the key.
 */
export function clusterPoints(points: MapPoint[], region: Region, cells = 6): Cluster[] {
  const cellLat = region.latitudeDelta / cells;
  const cellLng = region.longitudeDelta / cells;
  if (!(cellLat > 0) || !(cellLng > 0)) {
    return points.map((p) => ({ key: p.id, latitude: p.lat, longitude: p.lng, ids: [p.id] }));
  }
  const groups = new Map<string, MapPoint[]>();
  for (const p of points) {
    const k = `${Math.floor(p.lat / cellLat)}:${Math.floor(p.lng / cellLng)}`;
    const g = groups.get(k);
    if (g) g.push(p);
    else groups.set(k, [p]);
  }
  return [...groups.entries()].map(([k, g]) => {
    if (g.length === 1) {
      const p = g[0]!;
      return { key: p.id, latitude: p.lat, longitude: p.lng, ids: [p.id] };
    }
    return {
      key: `c:${k}`,
      latitude: g.reduce((s, p) => s + p.lat, 0) / g.length,
      longitude: g.reduce((s, p) => s + p.lng, 0) / g.length,
      ids: g.map((p) => p.id),
    };
  });
}

/** Region to animate to when a cluster is tapped: its members' bounds, at least a step tighter. */
export function regionForCluster(members: MapPoint[], current: Region): Region {
  const fit = regionForPoints(members);
  return {
    ...fit,
    latitudeDelta: Math.min(fit.latitudeDelta, current.latitudeDelta / 2),
    longitudeDelta: Math.min(fit.longitudeDelta, current.longitudeDelta / 2),
  };
}
