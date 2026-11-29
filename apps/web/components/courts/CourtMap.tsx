"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import Supercluster from "supercluster";
import { courtBounds, ratingLabel, resolveMapConfig, type CourtRow } from "@bsn/core";
import { useTranslation } from "@bsn/i18n";
import { priceLine } from "./format";

// Literal env access so Next.js inlines the values. Default: keyless OpenStreetMap raster tiles.
const MAP_CONFIG = resolveMapConfig({
  tileUrl: process.env.NEXT_PUBLIC_MAP_TILE_URL,
  attribution: process.env.NEXT_PUBLIC_MAP_ATTRIBUTION,
});

/** From md up the results panel floats over the left of the map; keep fitted courts clear of it. */
function viewPadding(map: import("maplibre-gl").Map) {
  const left = map.getContainer().clientWidth >= 768 ? 408 : 48;
  return { top: 48, bottom: 48, right: 48, left };
}

const HANOI: [number, number] = [105.8342, 21.0278];
const MARKER_CLASS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function CourtMap({
  courts,
  selectedId,
  onSelect,
}: {
  courts: CourtRow[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}) {
  const { t, i18n } = useTranslation("courts");
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("maplibre-gl").Map | null>(null);
  const markersRef = useRef<import("maplibre-gl").Marker[]>([]);
  const mlRef = useRef<typeof import("maplibre-gl") | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const tRef = useRef(t);
  tRef.current = t;
  const selectedRef = useRef(selectedId);
  selectedRef.current = selectedId;

  const index = useMemo(() => {
    const sc = new Supercluster<{ id: string; name: string }>({ radius: 56, maxZoom: 16 });
    sc.load(
      courts.map((c) => ({
        type: "Feature" as const,
        properties: { id: c.id, name: c.name },
        geometry: { type: "Point" as const, coordinates: [c.lng, c.lat] },
      })),
    );
    return sc;
  }, [courts]);

  useEffect(() => {
    let cancelled = false;
    void import("maplibre-gl")
      .then((ml) => {
        if (cancelled || !container.current) return;
        mlRef.current = ml;
        // MapLibre derives its worker URL from a template Turbopack resolves to the wrong file
        // (maplibre-gl-dev.mjs), so the worker fails to load; point it at the emitted worker asset.
        ml.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);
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

  // Clusters and single courts are focusable buttons (keyboard-reachable, testable). Re-rendered whenever the view moves.
  useEffect(() => {
    const map = mapRef.current;
    const ml = mlRef.current;
    if (!ready || !map || !ml) return;
    const render = () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = index
        .getClusters([-180, -85, 180, 85], Math.round(map.getZoom()))
        .map((f) => {
          const [lng, lat] = f.geometry.coordinates as [number, number];
          const el = document.createElement("button");
          el.type = "button";
          const props = f.properties;
          if ("cluster" in props && props.cluster) {
            const count = props.point_count;
            const size = count < 10 ? 32 : count < 50 ? 40 : 48;
            el.setAttribute("data-testid", "map-cluster");
            el.setAttribute("data-count", String(count));
            el.setAttribute("aria-label", tRef.current("mapCluster", { count }));
            el.className = `flex items-center justify-center rounded-full border-2 border-card bg-primary text-caption font-semibold text-primary-foreground shadow-e2 ${MARKER_CLASS}`;
            el.style.width = el.style.height = `${size}px`;
            el.textContent = String(count);
            el.addEventListener("click", () => {
              const zoom = index.getClusterExpansionZoom(props.cluster_id);
              map.easeTo({
                center: [lng, lat],
                zoom: Math.min(zoom, MAP_CONFIG.maxZoom),
                duration: 300,
              });
            });
          } else {
            const { id, name } = props as { id: string; name: string };
            const active = id === selectedRef.current;
            el.setAttribute("data-testid", "map-marker");
            el.setAttribute("data-court-id", id);
            el.setAttribute("aria-label", name);
            el.style.zIndex = active ? "2" : "";
            el.className = `${active ? "h-8 w-8 bg-danger" : "h-6 w-6 bg-primary"} rounded-full border-2 border-card shadow-e2 ${MARKER_CLASS}`;
            el.addEventListener("click", () => onSelectRef.current(id));
          }
          return new ml.Marker({ element: el }).setLngLat([lng, lat]).addTo(map);
        });
    };
    render();
    map.on("moveend", render);
    return () => {
      map.off("moveend", render);
    };
  }, [ready, index, selectedId]);

  // Fit to the current filter result; a single court gets a street-level zoom, not max zoom.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const bounds = courtBounds(courts);
    if (!bounds) return;
    if (courts.length === 1)
      map.jumpTo({ center: [courts[0]!.lng, courts[0]!.lat], zoom: 14, padding: viewPadding(map) });
    else map.fitBounds(bounds, { padding: viewPadding(map), maxZoom: 15, duration: 0 });
  }, [ready, courts]);

  useEffect(() => {
    const c = courts.find((x) => x.id === selectedId);
    if (c && mapRef.current)
      mapRef.current.easeTo({
        center: [c.lng, c.lat],
        duration: 300,
        padding: viewPadding(mapRef.current),
      });
  }, [selectedId, courts]);

  const card = courts.find((x) => x.id === selectedId);
  const rating = card ? ratingLabel(card) : null;
  const price = card ? priceLine(card, t as never, i18n.language) : null;

  if (failed) {
    return (
      <p
        role="alert"
        className="rounded-card border border-border bg-card p-3 text-body text-muted"
      >
        {t("mapError")}
      </p>
    );
  }
  return (
    <div className="relative h-[420px] md:h-full">
      <div
        ref={container}
        role="region"
        aria-label={t("mapLabel")}
        data-testid="court-map"
        className="h-full w-full overflow-hidden rounded-panel border border-border"
      />
      {card ? (
        <div
          role="group"
          aria-label={card.name}
          data-testid="map-card"
          className="absolute bottom-3 left-3 right-3 z-10 flex flex-col gap-1 rounded-card border border-border bg-card p-4 shadow-e3 sm:left-auto sm:right-3 sm:w-72"
        >
          <button
            type="button"
            aria-label={t("mapCardClose")}
            data-testid="map-card-close"
            onClick={() => onSelect(null)}
            className="absolute right-1 top-1 flex min-h-touch min-w-touch items-center justify-center rounded-input text-body"
          >
            ×
          </button>
          <Link
            href={`/courts/${card.id}`}
            data-testid="map-card-link"
            className="pr-10 text-body font-semibold text-foreground"
          >
            {card.name}
          </Link>
          <p className="text-caption text-muted">{price ?? t("mapNoPrice")}</p>
          <p className="text-caption text-muted">
            {rating ? `★ ${rating} (${card.rating_count})` : t("mapNoRating")}
          </p>
          <Link
            href={`/courts/${card.id}`}
            tabIndex={-1}
            aria-hidden="true"
            className="mt-1 flex min-h-touch items-center justify-center rounded-full bg-primary px-4 text-body font-semibold text-primary-foreground"
          >
            {t("viewDetails")}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
