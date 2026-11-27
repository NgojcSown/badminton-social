import { appInfo, isFeatureEnabled } from "@bsn/core";

export default function HomePage() {
  return (
    <main style={{ padding: 24, fontFamily: "system-ui" }}>
      <h1>{appInfo.name}</h1>
      <p>{appInfo.tagline}</p>
      <p>shared flag: {String(isFeatureEnabled("sharedFlagsDemo"))}</p>
    </main>
  );
}
