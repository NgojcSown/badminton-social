import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import MapView, { Marker, UrlTile } from "react-native-maps";
import { ratingLabel, resolveMapConfig, type CourtRow } from "@bsn/core";
import { useTranslation } from "@bsn/i18n";
import {
  FIT_EDGE_PADDING,
  clusterPoints,
  regionForCluster,
  regionForPoints,
  toCoordinates,
  type Region,
} from "../../lib/map-cluster";

// Literal env access so Expo inlines the values. Default: keyless OpenStreetMap raster tiles.
const MAP_CONFIG = resolveMapConfig({
  tileUrl: process.env.EXPO_PUBLIC_MAP_TILE_URL,
  attribution: process.env.EXPO_PUBLIC_MAP_ATTRIBUTION,
});

/**
 * react-native-maps (works in Expo Go; MapLibre native would need a dev build) drawing the configured
 * raster tiles through <UrlTile>. Android hides Google's base map (`mapType="none"`); on iOS the tile
 * layer covers Apple's base map. Fits to the filtered courts, groups overlapping pins into counted
 * clusters (grid helper in lib/map-cluster) and shows a card for the tapped court.
 */
export function CourtMapView({
  courts,
  selectedId,
  onSelect,
  onOpen,
}: {
  courts: CourtRow[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onOpen: (id: string) => void;
}) {
  const { t, i18n } = useTranslation("courts");
  const vi = i18n.language === "vi";
  const mapRef = useRef<MapView>(null);
  const [ready, setReady] = useState(false);
  const [region, setRegion] = useState<Region>(() => regionForPoints(courts));

  const fit = useCallback(() => {
    if (courts.length === 0) return;
    if (courts.length === 1) {
      mapRef.current?.animateToRegion(regionForPoints(courts), 0);
      return;
    }
    mapRef.current?.fitToCoordinates(toCoordinates(courts), {
      edgePadding: FIT_EDGE_PADDING,
      animated: false,
    });
  }, [courts]);

  // On open (once the map is ready) and whenever the filter result changes.
  useEffect(() => {
    if (ready) fit();
  }, [ready, fit]);

  const clusters = useMemo(() => clusterPoints(courts, region), [courts, region]);
  const byId = useMemo(() => new Map(courts.map((c) => [c.id, c])), [courts]);
  const card = selectedId ? byId.get(selectedId) : undefined;
  const lowest = card ? (card.price_min_vnd ?? card.price_max_vnd) : null;
  const cardRating = card ? ratingLabel(card) : null;

  return (
    <View style={styles.wrap} testID="court-map" accessibilityLabel={t("mapLabel")}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={region}
        onMapReady={() => setReady(true)}
        onRegionChangeComplete={setRegion}
        onPress={() => onSelect(null)}
        mapType={Platform.OS === "android" ? "none" : "standard"}
        rotateEnabled={false}
      >
        <UrlTile
          urlTemplate={MAP_CONFIG.tileUrl}
          maximumZ={MAP_CONFIG.maxZoom}
          tileSize={MAP_CONFIG.tileSize}
          zIndex={-1}
        />
        {clusters.map((cl) => {
          const coordinate = { latitude: cl.latitude, longitude: cl.longitude };
          if (cl.ids.length > 1) {
            return (
              <Marker
                key={cl.key}
                identifier={cl.key}
                coordinate={coordinate}
                accessibilityLabel={t("mapCluster", { count: cl.ids.length })}
                tracksViewChanges={false}
                onPress={(e) => {
                  e.stopPropagation?.();
                  const members = cl.ids.flatMap((id) => byId.get(id) ?? []);
                  mapRef.current?.animateToRegion(regionForCluster(members, region), 300);
                }}
              >
                <View style={styles.cluster}>
                  <Text style={styles.clusterText}>{cl.ids.length}</Text>
                </View>
              </Marker>
            );
          }
          const c = byId.get(cl.ids[0]!)!;
          return (
            <Marker
              key={cl.key}
              identifier={c.id}
              coordinate={coordinate}
              accessibilityLabel={c.name}
              pinColor={c.id === selectedId ? "red" : "teal"}
              onPress={(e) => {
                e.stopPropagation?.();
                onSelect(c.id);
              }}
            />
          );
        })}
      </MapView>
      {card ? (
        <Pressable
          style={styles.card}
          testID="court-map-card"
          accessibilityRole="link"
          accessibilityLabel={`${card.name}. ${t("details")}`}
          onPress={() => onOpen(card.id)}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle} numberOfLines={1}>
              {card.name}
            </Text>
            <Text style={styles.cardMeta} numberOfLines={1}>
              {lowest != null
                ? `${lowest.toLocaleString(vi ? "vi-VN" : "en-US")} VND`
                : t("mapNoPrice")}
              {" · "}
              {cardRating ? `★ ${cardRating} (${card.rating_count})` : t("mapNoRating")}
            </Text>
          </View>
          <Pressable
            onPress={() => onSelect(null)}
            accessibilityRole="button"
            accessibilityLabel={t("mapCardClose")}
            hitSlop={12}
            style={styles.cardClose}
          >
            <Text style={styles.cardCloseText}>×</Text>
          </Pressable>
        </Pressable>
      ) : null}
      {MAP_CONFIG.attribution ? (
        <Text style={styles.attribution}>{MAP_CONFIG.attribution}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 320, borderRadius: 8, overflow: "hidden" },
  cluster: {
    minWidth: 40,
    height: 40,
    borderRadius: 20,
    paddingHorizontal: 6,
    backgroundColor: "#0f766e",
    borderWidth: 2,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  clusterText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  card: {
    position: "absolute",
    left: 8,
    right: 8,
    bottom: 22,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 8,
    backgroundColor: "#fff",
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  cardTitle: { fontSize: 16, fontWeight: "600", color: "#111" },
  cardMeta: { fontSize: 13, color: "#555" },
  cardClose: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  cardCloseText: { fontSize: 22, color: "#555" },
  attribution: {
    position: "absolute",
    right: 4,
    bottom: 4,
    fontSize: 10,
    backgroundColor: "rgba(255,255,255,0.8)",
    paddingHorizontal: 4,
  },
});
