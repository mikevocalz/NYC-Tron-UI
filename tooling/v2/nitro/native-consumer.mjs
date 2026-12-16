// Writes a standalone Expo SDK 58 app that installs packed Tron tarballs and
// the one Nitro v1 runtime from the foundation contract (#98).
//
//   node tooling/v2/nitro/native-consumer.mjs <tarball-dir> <out-dir>
//
// Then, in <out-dir>: npm install, npx expo prebuild, and a local Xcode or
// Gradle build. No EAS. The app source is tooling/consumer-fixtures/native.
import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const NITRO_V1 = "1.0.0-alpha.nightly.138.g43e09c161101";
// Tron packages the fixture imports, and the workspace peers they pull in.
export const TRON_PACKAGES = ["core", "ui", "native-navigation"];
export const PINS = {
  "@expo/ui": "58.0.28",
  "@tanstack/react-table": "9.3.1",
  expo: "58.0.24",
  "expo-drag-drop-content-view": "0.9.2",
  // Exact, so the patch in consumer-fixtures/native/patches keeps applying.
  "expo-modules-autolinking": "58.1.0",
  "expo-status-bar": "58.0.5",
  "nitro-core": NITRO_V1,
  react: "19.3.0",
  "react-native": "0.88.1",
  "react-native-gesture-handler": "3.5.0",
  "react-native-nitro-modules": NITRO_V1,
  "react-native-safe-area-context": "5.11.1",
  tailwindcss: "4.3.5",
  uniwind: "1.13.2",
  zustand: "5.1.0",
};

/** Maps @nyc-tron/<dir> to its tarball file name in a pack-release directory. */
export function pickTarballs(names) {
  return Object.fromEntries(TRON_PACKAGES.map(dir => {
    const file = names.find(name => name.startsWith("nyc-tron-" + dir + "-") && name.endsWith(".tgz")
      && /^\d/.test(name.slice(("nyc-tron-" + dir + "-").length)));
    if (!file) throw new Error("No tarball for @nyc-tron/" + dir);
    return ["@nyc-tron/" + dir, file];
  }));
}

export function consumerManifest(tarballs) {
  const tron = Object.fromEntries(Object.entries(tarballs).map(([name, file]) => [name, "file:./vendor/" + file]));
  return {
    name: "tron-native-consumer",
    version: "0.1.0",
    private: true,
    main: "index.js",
    // The stock .138 NitroModules.podspec lists no sources (iOS builds through
    // Package.swift), and CocoaPods rejects it as empty. The patch is the
    // Universal Spatial Starter's CocoaPods build of the same sources. The
    // second patch raises expo-modules-autolinking's 5000 ms ExpoModulesMacros
    // scan timeout (EXPO_MODULES_SCAN_TIMEOUT_MS), which loaded build hosts
    // exceed; the Starter carries the same patch.
    scripts: { postinstall: "patch-package", typecheck: "tsc --noEmit" },
    dependencies: { ...tron, ...PINS },
    // Every Nitro package resolves to the contract runtime, including any
    // library that declares a looser or older range.
    overrides: { "nitro-core": NITRO_V1, "react-native-nitro-modules": NITRO_V1 },
    devDependencies: { "@types/react": "~19.3.0", "patch-package": "8.0.1", typescript: "7.0.2" },
  };
}

const appJson = {
  expo: {
    name: "Tron Consumer",
    slug: "tron-native-consumer",
    version: "0.1.0",
    orientation: "default",
    newArchEnabled: true,
    plugins: ["./plugins/withNitroV1Pods.js"],
    userInterfaceStyle: "automatic",
    platforms: ["ios", "android"],
    ios: { bundleIdentifier: "com.nyctron.nativeconsumer" },
    android: { package: "com.nyctron.nativeconsumer" },
  },
};

const files = {
  "index.js": "import { registerRootComponent } from 'expo';\nimport App from './App';\nregisterRootComponent(App);\n",
  "metro.config.js": "const { getDefaultConfig } = require('expo/metro-config');\nconst { withUniwindConfig } = require('uniwind/metro');\nmodule.exports = withUniwindConfig(getDefaultConfig(__dirname), {\n  cssEntryFile: './global.css', dtsFile: './uniwind-types.d.ts',\n});\n",
  "css.d.ts": "declare module '*.css';\n",
  "tsconfig.json": JSON.stringify({ extends: "expo/tsconfig.base", compilerOptions: { strict: true } }, null, 2) + "\n",
  "global.css": `@import 'tailwindcss';
@import 'uniwind';
@source './node_modules/@nyc-tron/ui/dist/components';

/* The consumer owns its palette; Tron reads only semantic tokens. */
@theme { --radius-control: 8px; --radius-card: 14px; }
@layer theme {
  :root {
    @variant light {
      --color-primary: #244e87; --color-on-primary: #ffffff;
      --color-surface: #f5f7fb; --color-surface-raised: #ffffff; --color-surface-sunken: #edf1f8;
      --color-text: #172b49; --color-text-muted: #465b76;
      --color-border: #6d7b90; --color-focus: #244e87;
      --color-danger: #9b2735; --color-on-danger: #ffffff;
    }
    @variant dark {
      --color-primary: #b8d3ff; --color-on-primary: #172c4e;
      --color-surface: #17263b; --color-surface-raised: #21354f; --color-surface-sunken: #192a42;
      --color-text: #f2f6fc; --color-text-muted: #becbe0;
      --color-border: #91a2b9; --color-focus: #b8d3ff;
      --color-danger: #ffb3b9; --color-on-danger: #4d1420;
    }
  }
}
`,
};

export function writeConsumer(tarballDir, outDir) {
  const fixture = fileURLToPath(new URL("../../consumer-fixtures/native/", import.meta.url));
  const tarballs = pickTarballs(readdirSync(tarballDir));
  mkdirSync(join(outDir, "vendor"), { recursive: true });
  for (const file of Object.values(tarballs)) copyFileSync(join(tarballDir, file), join(outDir, "vendor", basename(file)));
  writeFileSync(join(outDir, "package.json"), JSON.stringify(consumerManifest(tarballs), null, 2) + "\n");
  writeFileSync(join(outDir, "app.json"), JSON.stringify(appJson, null, 2) + "\n");
  for (const [name, text] of Object.entries(files)) writeFileSync(join(outDir, name), text);
  copyFileSync(join(fixture, "App.tsx"), join(outDir, "App.tsx"));
  for (const dir of ["patches", "plugins"]) {
    mkdirSync(join(outDir, dir), { recursive: true });
    for (const name of readdirSync(join(fixture, dir))) copyFileSync(join(fixture, dir, name), join(outDir, dir, name));
  }
  return tarballs;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [tarballDir, outDir] = process.argv.slice(2);
  if (!tarballDir || !outDir || !existsSync(tarballDir)) {
    console.error("Usage: node native-consumer.mjs <tarball-dir> <out-dir>");
    process.exitCode = 2;
  } else {
    console.log(JSON.stringify(writeConsumer(resolve(tarballDir), resolve(outDir)), null, 2));
  }
}
