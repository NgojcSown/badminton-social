import { appInfo, isFeatureEnabled } from "@bsn/core";
import { StyleSheet, Text, View } from "react-native";

export default function HomeScreen() {
  const message = `${appInfo.name} | shared flag: ${String(isFeatureEnabled("sharedFlagsDemo"))}`;
  console.log(`[mobile] ${message}`);
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{appInfo.name}</Text>
      <Text>{appInfo.tagline}</Text>
      <Text>shared flag: {String(isFeatureEnabled("sharedFlagsDemo"))}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 8 },
});
