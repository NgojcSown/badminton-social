import { Platform, StyleSheet, Text, View } from "react-native";
import MapView, { Marker, UrlTile } from "react-native-maps";
import { courtBounds, resolveMapConfig, type CourtRow } from "@bsn/core";

// Literal env access so Expo inlines the values. Default: keyless OpenStreetMap raster tiles.
const MAP_CONFIG = resolveMapConfig({
  tileUrl: process.env.EXPO_PUBLIC_MAP_TILE_URL,
  attribution: process.env.EXPO_PUBLIC_MAP_ATTRIBUTION,
});

/**
 * react-native-maps (works in Expo Go; MapLibre native would need a dev build) drawing the configured
 * raster tiles through <UrlTile>. Android hides Google's base map (`mapType="none"`); on iOS the tile
 * layer covers Apple's base map.
 */
export function CourtMapView({
  courts,
  selectedId,
  onSelect,
}: {
  courts: CourtRow[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const bounds = courtBounds(courts);
  const region = bounds
    ? {
        latitude: (bounds[0][1] + bounds[1][1]) / 2,
        longitude: (bounds[0][0] + bounds[1][0]) / 2,
        latitudeDelta: Math.max(0.02, (bounds[1][1] - bounds[0][1]) * 1.4),
        longitudeDelta: Math.max(0.02, (bounds[1][0] - bounds[0][0]) * 1.4),
      }
    : { latitude: 21.0278, longitude: 105.8342, latitudeDelta: 0.2, longitudeDelta: 0.2 };
  return (
    <View style={styles.wrap} testID="court-map">
      <MapView
        // Re-centre when the filtered set changes.
        key={courts.length}
        style={StyleSheet.absoluteFill}
        initialRegion={region}
        mapType={Platform.OS === "android" ? "none" : "standard"}
        rotateEnabled={false}
      >
        <UrlTile
          urlTemplate={MAP_CONFIG.tileUrl}
          maximumZ={MAP_CONFIG.maxZoom}
          tileSize={MAP_CONFIG.tileSize}
          zIndex={-1}
        />
        {courts.map((c) => (
          <Marker
            key={c.id}
            identifier={c.id}
            coordinate={{ latitude: c.lat, longitude: c.lng }}
            title={c.name}
            description={c.address}
            pinColor={c.id === selectedId ? "red" : "teal"}
            onPress={() => onSelect(c.id)}
          />
        ))}
      </MapView>
      {MAP_CONFIG.attribution ? (
        <Text style={styles.attribution}>{MAP_CONFIG.attribution}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 280, borderRadius: 8, overflow: "hidden" },
  attribution: {
    position: "absolute",
    right: 4,
    bottom: 4,
    fontSize: 10,
    backgroundColor: "rgba(255,255,255,0.8)",
    paddingHorizontal: 4,
  },
});
