"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import { courtBounds, resolveMapConfig, type CourtRow } from "@bsn/core";
import { useTranslation } from "@bsn/i18n";

// Literal env access so Next.js inlines the values. Default: keyless OpenStreetMap raster tiles.
const MAP_CONFIG = resolveMapConfig({
  tileUrl: process.env.NEXT_PUBLIC_MAP_TILE_URL,
  attribution: process.env.NEXT_PUBLIC_MAP_ATTRIBUTION,
});

const HANOI: [number, number] = [105.8342, 21.0278];

export function CourtMap({
  courts,
  selectedId,
  onSelect,
}: {
  courts: CourtRow[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const { t } = useTranslation("courts");
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("maplibre-gl").Map | null>(null);
  const markersRef = useRef<import("maplibre-gl").Marker[]>([]);
  const mlRef = useRef<typeof import("maplibre-gl") | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    let cancelled = false;
    void import("maplibre-gl")
      .then((ml) => {
        if (cancelled || !container.current) return;
        mlRef.current = ml;
        const map = new ml.Map({
          container: container.current,
          center: HANOI,
          zoom: 11,
          attributionControl: { compact: false, customAttribution: MAP_CONFIG.attribution },
          style: {
            version: 8,
            sources: {
              base: {
                type: "raster",
                tiles: [MAP_CONFIG.tileUrl],
                tileSize: MAP_CONFIG.tileSize,
                maxzoom: MAP_CONFIG.maxZoom,
              },
            },
            layers: [{ id: "base", type: "raster", source: "base" }],
          },
        });
        map.addControl(new ml.NavigationControl({ showCompass: false }), "top-right");
        mapRef.current = map;
        setReady(true);
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // One DOM marker per court (focusable buttons, so they are testable and keyboard-reachable).
  useEffect(() => {
    const map = mapRef.current;
    const ml = mlRef.current;
    if (!ready || !map || !ml) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = courts.map((c) => {
      const el = document.createElement("button");
      el.type = "button";
      el.setAttribute("data-testid", "map-marker");
      el.setAttribute("data-court-id", c.id);
      el.setAttribute("aria-label", c.name);
      el.className =
        "h-6 w-6 rounded-full border-2 border-white bg-primary shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
      el.addEventListener("click", () => onSelectRef.current(c.id));
      return new ml.Marker({ element: el }).setLngLat([c.lng, c.lat]).addTo(map);
    });
    const bounds = courtBounds(courts);
    if (bounds) map.fitBounds(bounds, { padding: 48, maxZoom: 15, duration: 0 });
  }, [ready, courts]);

  useEffect(() => {
    markersRef.current.forEach((m) => {
      const el = m.getElement();
      const active = el.getAttribute("data-court-id") === selectedId;
      el.style.zIndex = active ? "2" : "";
      el.classList.toggle("bg-danger", active);
      el.classList.toggle("bg-primary", !active);
    });
    const c = courts.find((x) => x.id === selectedId);
    if (c && mapRef.current) mapRef.current.easeTo({ center: [c.lng, c.lat], duration: 300 });
  }, [selectedId, courts]);

  if (failed) {
    return (
      <p role="alert" className="rounded-md border border-border p-3 text-body text-muted">
        {t("mapError")}
      </p>
    );
  }
  return (
    <div
      ref={container}
      role="region"
      aria-label={t("mapLabel")}
      data-testid="court-map"
      className="h-[420px] w-full overflow-hidden rounded-md border border-border"
    />
  );
}
