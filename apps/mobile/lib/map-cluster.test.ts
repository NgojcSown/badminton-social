import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_REGION,
  SINGLE_DELTA,
  clusterPoints,
  regionForCluster,
  regionForPoints,
  type Region,
} from "./map-cluster.ts";

const A = { id: "a", lat: 21.0, lng: 105.8 };
const B = { id: "b", lat: 21.0005, lng: 105.8005 };
const C = { id: "c", lat: 10.78, lng: 106.7 };

test("regionForPoints: empty falls back to the default region", () => {
  assert.deepEqual(regionForPoints([]), DEFAULT_REGION);
});

test("regionForPoints: one point gets a neighbourhood zoom centred on it", () => {
  const r = regionForPoints([A]);
  assert.equal(r.latitude, 21.0);
  assert.equal(r.longitude, 105.8);
  assert.equal(r.latitudeDelta, SINGLE_DELTA);
  assert.equal(r.longitudeDelta, SINGLE_DELTA);
});

test("regionForPoints: frames all points with padding", () => {
  const r = regionForPoints([A, C]);
  assert.ok(Math.abs(r.latitude - 15.89) < 1e-9);
  assert.ok(r.latitudeDelta > 21.0 - 10.78);
  assert.ok(r.longitudeDelta > 106.7 - 105.8);
});

const wide: Region = { latitude: 16, longitude: 106, latitudeDelta: 12, longitudeDelta: 12 };
const tight: Region = { latitude: 21, longitude: 105.8, latitudeDelta: 0.01, longitudeDelta: 0.01 };

test("clusterPoints: far-zoomed overlapping points merge with a centroid and count", () => {
  const out = clusterPoints([A, B, C], wide);
  const group = out.find((c) => c.ids.length > 1)!;
  assert.deepEqual(group.ids.sort(), ["a", "b"]);
  assert.ok(Math.abs(group.latitude - 21.00025) < 1e-9);
  assert.equal(out.length, 2);
  assert.ok(out.some((c) => c.key === "c"));
});

test("clusterPoints: zoomed in, points separate into singletons keyed by id", () => {
  const out = clusterPoints([A, B], tight);
  assert.equal(out.length, 2);
  assert.deepEqual(out.map((c) => c.key).sort(), ["a", "b"]);
});

test("clusterPoints: degenerate region and empty input", () => {
  assert.equal(clusterPoints([A, B], { ...wide, latitudeDelta: 0 }).length, 2);
  assert.deepEqual(clusterPoints([], wide), []);
});

test("regionForCluster: zooms in at least one step", () => {
  const r = regionForCluster([A, B], wide);
  assert.ok(r.latitudeDelta <= wide.latitudeDelta / 2);
  assert.ok(r.longitudeDelta <= wide.longitudeDelta / 2);
  assert.ok(Math.abs(r.latitude - 21.00025) < 1e-9);
});
