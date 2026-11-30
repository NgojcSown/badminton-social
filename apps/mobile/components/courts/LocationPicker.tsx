import { useRef, useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import MapView, { Marker, UrlTile, type MapPressEvent } from "react-native-maps";
import { resolveMapConfig } from "@bsn/core";
import { Button } from "@bsn/ui/native";
import { useTranslation } from "@bsn/i18n";
import { DEFAULT_REGION } from "../../lib/map-cluster";
import { roundCoord, type Pin } from "../../lib/pin-location";

const MAP_CONFIG = resolveMapConfig({
  tileUrl: process.env.EXPO_PUBLIC_MAP_TILE_URL,
  attribution: process.env.EXPO_PUBLIC_MAP_ATTRIBUTION,
});

/** Pick a court location: tap the map to drop a pin, or use the device location. */
export function LocationPicker({
  value,
  onChange,
}: {
  value: Pin | null;
  onChange: (pin: Pin) => void;
}) {
  const { t } = useTranslation("courts");
  const mapRef = useRef<MapView>(null);
  const [locating, setLocating] = useState(false);
  const [denied, setDenied] = useState(false);

  function place(pin: Pin, animate: boolean) {
    onChange({ lat: roundCoord(pin.lat), lng: roundCoord(pin.lng) });
    if (animate) {
      mapRef.current?.animateToRegion(
        { latitude: pin.lat, longitude: pin.lng, latitudeDelta: 0.01, longitudeDelta: 0.01 },
        300,
      );
    }
  }

  function useMyLocation() {
    setDenied(false);
    setLocating(true);
    // React Native's built-in geolocation: asks for permission on first use, no extra native module.
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        place({ lat: pos.coords.latitude, lng: pos.coords.longitude }, true);
      },
      () => {
        setLocating(false);
        setDenied(true);
      },
      { timeout: 10000 },
    );
  }

  const onPress = (e: MapPressEvent) =>
    place(
      { lat: e.nativeEvent.coordinate.latitude, lng: e.nativeEvent.coordinate.longitude },
      false,
    );

  return (
    <View className="gap-2" testID="location-picker">
      <Text className="text-body font-medium text-foreground">{t("pickLocation")}</Text>
      <Text className="text-caption text-muted">{t("pickLocationHint")}</Text>
      <View style={styles.map} accessibilityLabel={t("mapLabel")}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          initialRegion={
            value
              ? {
                  latitude: value.lat,
                  longitude: value.lng,
                  latitudeDelta: 0.01,
                  longitudeDelta: 0.01,
                }
              : DEFAULT_REGION
          }
          mapType={Platform.OS === "android" ? "none" : "standard"}
          rotateEnabled={false}
          onPress={onPress}
        >
          <UrlTile
            urlTemplate={MAP_CONFIG.tileUrl}
            maximumZ={MAP_CONFIG.maxZoom}
            tileSize={MAP_CONFIG.tileSize}
            zIndex={-1}
          />
          {value ? (
            <Marker
              coordinate={{ latitude: value.lat, longitude: value.lng }}
              draggable
              onDragEnd={(e) =>
                place(
                  {
                    lat: e.nativeEvent.coordinate.latitude,
                    lng: e.nativeEvent.coordinate.longitude,
                  },
                  false,
                )
              }
            />
          ) : null}
        </MapView>
      </View>
      <Button
        variant="secondary"
        loading={locating}
        loadingLabel={t("useMyLocation")}
        onPress={useMyLocation}
        testID="use-my-location"
      >
        {t("useMyLocation")}
      </Button>
      {denied ? (
        <Text className="text-caption text-danger" accessibilityRole="alert">
          {t("locationDenied")}
        </Text>
      ) : null}
      {value ? (
        <Text className="text-caption text-muted" testID="location-set">
          {t("locationSet", { lat: value.lat, lng: value.lng })}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ map: { height: 220, borderRadius: 8, overflow: "hidden" } });
