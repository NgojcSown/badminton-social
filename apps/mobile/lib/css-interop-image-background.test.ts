import assert from "node:assert/strict";
import Module, { createRequire } from "node:module";
import { test } from "node:test";

// ITA-193: React Native 0.88 warns "ImageBackground is deprecated" whenever its
// `ImageBackground` getter is read. NativeWind's css-interop runtime used to read it
// on startup to register className support, which logged one WARN per launch. The
// app does not use ImageBackground, so patches/react-native-css-interop@0.2.7.patch
// drops that registration. This loads the real runtime file against a stub
// react-native that records which components it touches.
test("css-interop runtime registers components without reading ImageBackground", () => {
  const require = createRequire(import.meta.url);
  const componentsPath = require.resolve("react-native-css-interop/dist/runtime/components.js");

  const touched: string[] = [];
  const reactNative = new Proxy(
    {},
    {
      get(_target, key) {
        if (typeof key === "string") touched.push(key);
        return function Stub() {};
      },
    },
  );
  const api = { cssInterop() {}, remapProps() {} };

  const loader = Module as unknown as { _load: (request: string, ...rest: unknown[]) => unknown };
  const originalLoad = loader._load;
  loader._load = (request, ...rest) => {
    if (request === "react-native") return reactNative;
    if (request === "./api") return api;
    if (request === "react-native-safe-area-context") throw new Error("not needed");
    return originalLoad(request, ...rest);
  };
  try {
    delete require.cache[componentsPath];
    require(componentsPath);
  } finally {
    loader._load = originalLoad;
  }

  assert.ok(touched.includes("View"), "the stub should see the normal registrations");
  assert.ok(!touched.includes("ImageBackground"), "ImageBackground getter must not be read");
});
