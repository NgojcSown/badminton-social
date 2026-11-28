/** @type {import("next").NextConfig} */
export default {
  transpilePackages: ["@bsn/core", "@bsn/i18n", "@bsn/ui"],
  // Dev only: lets /_next/* (HMR, hydration) work when the page is opened via 127.0.0.1 or a LAN IP (phone).
  allowedDevOrigins: ["127.0.0.1", "localhost", "192.168.*.*", "10.*.*.*", "172.*.*.*"],
};
