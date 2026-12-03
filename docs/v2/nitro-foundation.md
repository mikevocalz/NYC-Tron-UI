# NitroUI native foundation

Baseline: NYC-Tron main f3cf985c694392edd51d41556fb926bec0910da8. Target: `v2/nitro-ui-port`. PR #98 carries this contract; every other v2 workstream (#99-#104) builds against it and re-checks it before finishing.

## Contract

### Pins

| Package | Version | Source |
| --- | --- | --- |
| `nitro-core` | `1.0.0-alpha.nightly.138.g43e09c161101` | npm `alpha-nightly`, published 2026-11-26 |
| `react-native-nitro-modules` | `1.0.0-alpha.nightly.138.g43e09c161101` | npm `alpha-nightly`; depends on `nitro-core` at the same exact version and peers `react-native >=0.88.0` |
| `nitrogen` (dev) | `1.0.0-alpha.nightly.138.g43e09c161101` | npm `alpha-nightly` |
| `expo` | `58.0.24` (repo pin; npm `latest` is 58.1.1) | npm |
| `expo-modules-autolinking` | `58.1.0` | npm, exact because of the patch below |
| `react-native` | `0.88.1` | npm `latest` |
| `react` | `19.3.0` | npm |
| NitroUI (`create-nitro-ui`, `nitro-ui-cli`, `-core`, `-runtime`, `-renderer`, `-navigation`, `-layout`) | `0.3.0` | npm `latest`; GitHub release v0.3.0, tag commit `0cfda909998f65adf58863c65f0ea1b7af1f000b` (2026-12-02) |

Every app resolves one Nitro runtime: `.138`. The owner chose it on 2026-12-03; Viro External (`@viro-external/native-panels`, `react-native-viro-mux`) and the Universal Spatial Starter (`pnpm-workspace.yaml` at `2de06946`) pin the same build. `nitro-core`, `react-native-nitro-modules` and `nitrogen` move together. A mismatch fails at runtime with "Nitro was installed twice".

**Recorded exception: the Spark macOS desktop host.** `examples/macos-appkit/spark` and `packages/macos-appkit/spark` pin `react-native-nitro-modules` `0.37.0` with React Native macOS 0.83 and Expo 55. That host stays on `0.37.0` until React Native macOS ships a 0.88 line: npm `react-native-macos` `latest` is `0.83.0` (checked 2026-12-03), and `react-native-nitro-modules@.138` peers `react-native >=0.88.0`. The exception is safe because Spark is its own install graph: the example has its own npm `overrides` and lockfile, and `packages/macos-appkit/spark` is outside the `packages/*` workspace glob, so no app ever installs `0.37.0` and `.138` together or links both into one binary. Check that host with `nitro-runtime-lock.mjs <its package-lock.json> 0.37.0`. No other host gets a `0.37.x` exception; when React Native macOS reaches 0.88, Spark moves to `.138` with the Nitro v1 spec changes in `build-nitro-modules/references/nitro-v1-migration.md`.

NitroUI 0.3.0 publishes exact `.137` dependencies (`nitro-ui-core`, `-runtime`, `-renderer`, `-navigation`, `-cli`, and the monorepo catalog at `cff4f408`). The `.137` and `.138` tarballs differ only in version strings: `nitro-core` in `NITRO_VERSION` (`native/cpp/include/NitroModules/NitroDefines.hpp`), `js/src/version.ts` and their built copies; `nitrogen` in `package.json` and `lib/tsconfig.tsbuildinfo`. A NitroUI app therefore takes a package-manager override to `.138`, which the reference build below confirms compiles.

### Install line (Expo SDK 58 consumer)

```sh
npm install --save-exact \
  react-native-nitro-modules@1.0.0-alpha.nightly.138.g43e09c161101 \
  nitro-core@1.0.0-alpha.nightly.138.g43e09c161101 \
  expo-modules-autolinking@58.1.0 patch-package@8.0.1
```

Add `"overrides": { "nitro-core": "1.0.0-alpha.nightly.138.g43e09c161101", "react-native-nitro-modules": "1.0.0-alpha.nightly.138.g43e09c161101" }` and `"postinstall": "patch-package"`, and copy `tooling/consumer-fixtures/native/patches/` and `plugins/withNitroV1Pods.js` (registered in `app.json` `plugins`). `node tooling/v2/nitro/native-consumer.mjs <pack-dir> <out-dir>` writes all of this.

Two patches, both from the Universal Spatial Starter at `2de06946`:

- `react-native-nitro-modules+1.0.0-alpha.nightly.138.g43e09c161101.patch`. The stock `.138` `NitroModules.podspec` is discovery metadata only (iOS sources build through `Package.swift`). Expo prebuild uses CocoaPods, and `pod install` stops with `The NitroModules (1.0.0-alpha.nightly.138.g43e09c161101) spec is empty` (`/Volumes/QNX/work/tron-v2-evidence/foundation/consumer/pod-install-stock.log`). The patch adds a podspec that compiles the same `Package.swift` targets, a `SimdUTF` podspec for `margelo/simdutf-swift` (SwiftPM-only), and a `ReactProp` null-to-undefined fix for optional HybridView props. `withNitroV1Pods.js` adds the `SimdUTF` pod to the Podfile.
- `expo-modules-autolinking+58.1.0.patch`. Upstream hardcodes a 5000 ms timeout on `ExpoModulesMacros scan-modules`. On a loaded build host the scan times out, every `@ExpoModule` class is dropped and the iOS build fails; the clean reference app failed this way four times in a row at load averages of 43 to 720. The patch raises the default to 30000 ms and reads `EXPO_MODULES_SCAN_TIMEOUT_MS`.

Android needs no patch.

### Host architecture

NitroUI 0.3.0 is a standalone app host. It does not mount inside an Expo/Fabric app, so Tron keeps two hosts:

1. **Expo SDK 58 / Fabric (iOS, Android, web).** Tron's existing Expo Modules adapters (`@nyc-tron/native-controls`, `native-navigation`, `native-charts`, `expo-controls`) and web adapters stay. Nitro v1 inside Expo means `react-native-nitro-modules@.138` on React Native's Hermes runtime. New native seams with a C++ core or synchronous JSI calls are Nitro HybridObjects or HybridViews generated with `environment: "react-native"`.
2. **NitroUI app (iOS, Android).** A separate app target created with `create-nitro-ui@0.3.0` and overridden to `.138`. It owns its Hermes runtime, its React reconciler and its native window. Tron code reaches it only through host-independent packages (`@nyc-tron/core`, `@nyc-tron/geometry`, tokens and models without React Native imports; see `tooling/v2/host-import-inventory.mjs`).

No app runs a second JavaScript runtime, and no platform loses its existing adapter.

### Why NitroUI cannot mount inside Expo/Fabric

Each item below names the upstream file or the observed result.

| Requirement | Result | Evidence |
| --- | --- | --- |
| One JS runtime | Fails. NitroUI creates its own Hermes runtime: `nitro-ui-runtime/Sources/NitroUIRuntimeCxx/JSRuntime.cpp` (`createHermesRuntime()`, then `nitro::install(*_runtime, _dispatcher)`); on Android `NitroActivity`/`NitroSession` own it. React Native already owns a Hermes runtime in an Expo app. | Upstream source, v0.3.0 |
| Threading | Fails. NitroUI runs JavaScript on the UI thread and its renderer HybridObjects mutate UIKit and Android views synchronously from JS (`NitroUIDispatcher`, skill `nitro-ui-migrate-react-native/references/native-ui.md`). React Native runs JS on its own JS thread. | Upstream source and skill |
| Generated bindings | Mismatch. `nitro-ui-renderer/nitro.json` sets `"environment": "bare"`, so Nitrogen generates JS that imports `nitro-core` (`nitrogen/lib/config/NitroConfig.js`, `getRuntimePackageName`). React Native modules use `"react-native"`. Both resolve the same `globalThis.NitroModulesProxy`, so the JS loads; the classes are missing (next rows). | Upstream source |
| Autolinking | Fails. Neither React Native CLI nor Expo autolinking links any `nitro-ui-*` package on iOS or Android: they ship `Package.swift` and `android/` sources for NitroUI's own Gradle project, with no podspec, RN Android library or `expo-module.config.json`. | `/Volumes/QNX/work/tron-v2-evidence/foundation/probe/rn-config-{ios,android}.json`, `expo-modules-{ios,android}.json` |
| Class registration | Fails. `JSRuntime.cpp` registers the core, networking, renderer and navigation HybridClasses by hand in NitroUI's runtime ("This needs to be automated/code-generated"). Nothing registers them in React Native's runtime. On the iOS simulator the probe app reports `hasHybridClass(renderer.ViewController) = false` (2 classes registered, none from NitroUI); `new ViewController()` throws `HybridClass "renderer.ViewController" is not registered. Regenerate Nitrogen bindings and rebuild the native app.`; importing `nitro-ui-runtime` ends the app with `RCTFatalException: Unhandled JS Exception: Error: HybridClass "core.Platform" is not registered`. | `/Volumes/QNX/work/tron-v2-evidence/foundation/probe/ios-construct-error.png`, `ios-after-runtime-import.png`, `ios-runtime-import.log` |
| Fabric mounting, refs, events, cleanup | Not reachable. `renderRoot` (`nitro-ui-renderer/src/renderRoot.ts`) mounts into a NitroUI `ViewController` with its own `react-reconciler@0.34.0` container; there is no Fabric component descriptor or RN view manager to host it. | Upstream source |
| Metro bundling | Works. Metro bundles `nitro-ui-renderer/hybrids` and `nitro-ui-runtime`, including the `#nitro/*` subpath imports. | `/Volumes/QNX/work/tron-v2-evidence/foundation/probe/metro-export-ios.log` |

Closing the gap upstream would need a NitroUI host view for Fabric that runs the renderer on React Native's runtime and threads. No such API or issue exists in `margelo/nitro-ui` at `cff4f408`.

### Known NitroUI dev-client error on a version mismatch

The NitroUI Debug launcher can show `ReferenceError: Property 'console' doesn't exist` before it loads the app. Cause, upstream in NitroUI 0.3.0: the dev client (`nitro-ui-bundler/src/client/index.ts`) imports `nitro-ui-runtime` first, but `nitro-ui-runtime/src/installGlobals.ts` imports `nitro-ui-core`, and through it `nitro-core`, before it assigns `globalThis.console` (line 58). `nitro-core/js/src/NitroModules.ts` calls `console.warn` when the native `NITRO_VERSION` differs from the bundled JS version, so a mismatch throws instead of warning. Our `.138` reference app has matching native and JS versions and does not take that branch. The layouts lane saw it, which points to a launcher built against one Nitro build talking to a dev server bundling another; rebuild the launcher after changing the override. Reproduced in isolation by loading the published `.138` `NitroModules.js` with no `console`: native `.138` loads, native `.137` throws `ReferenceError: console is not defined` (`/Volumes/QNX/work/tron-v2-evidence/foundation/nitroui-ref/console-referenceerror-repro.txt`). Not yet reported upstream.

## Evidence

Logs and screenshots live under `/Volumes/QNX/work/tron-v2-evidence/foundation/`.

- **Expo SDK 58 reference app** (`create-expo-app --template blank-typescript@sdk-58`, no NitroUI, no Nitro): Android release APK built and launched on `ForgeCompletion_API36` (`expo-ref/android-build-2.log`, `expo-ref/android-launch.png`). iOS Release simulator build succeeded after the autolinking timeout patch (`expo-ref/ios-build-patched.log`).
- **NitroUI reference app** (`create-nitro-ui@0.3.0`, overrides to `.138`): iOS simulator and Android debug builds succeeded (`nitroui-ref/ios-build.log`, `nitroui-ref/android-build.log`). `bun.lock` resolves `nitro-core` and `nitrogen` once each, at `.138` (`nitroui-ref/lock-check.json`). Eight `.137` strings remain in `bun.lock`; all are dependency ranges copied verbatim from the published NitroUI 0.3.0 manifests, not resolved packages. Linked runtimes: one image per app or ABI at `.138`: `NitroUI.debug.dylib` on iOS, `libNitroUIRuntime.so` on `arm64-v8a` and `x86_64` (`nitroui-ref/native-link-{ios,android}.json`).
- **Packed Tron consumer**: `node tooling/pack-release.mjs` from this branch (`consumer/SHA256SUMS`), then `tooling/v2/nitro/native-consumer.mjs`. `package-lock.json` resolves one `nitro-core` and one `react-native-nitro-modules`, both `.138`, with no `.137` string (`consumer/lock-check.json`). Release builds on both platforms (`consumer/ios-build.log`, `consumer/android-build.log`). Linked runtimes: one image at `.138` on iOS (the `TronConsumer` binary) and one `libNitroModules.so` per ABI on Android (`consumer/native-link-{ios,android}.json`); logcat shows NitroModules loaded once with no "installed twice" warning (`consumer/android-logcat.txt`). On the iOS simulator and the Android emulator, argent drove TextField entry, the empty-name error, Save, the native rail (SwiftUI on iOS, Compose on Android), the Tron TabBar and the ScrollView; the app reads `Native: 1.0.0-alpha.nightly.138.g43e09c161101`, `Build: release` from the running runtime (`consumer/{ios,android}-exercise.md`, `consumer/ios-*.png`, `consumer/android-*.png`).
- **Accessibility findings for the component and layout lanes** (from the trees above): the Tron `TabBar` tabs expose no tab or button role (`AXGroup` on iOS, plain clickable `View` on Android); the Compose `NativeNavigationRail` leaves the selected item out of the Android accessibility tree; the SwiftUI rail exposes `AXButton` with selected state, plus a duplicate glyph `AXStaticText`.

## Checks

```sh
node --test tooling/v2/nitro/tests/
node tooling/v2/nitro/nitro-runtime-lock.mjs <package-lock.json | bun.lock> 1.0.0-alpha.nightly.138.g43e09c161101
node tooling/v2/nitro/nitro-native-link.mjs <App.app | app.apk> 1.0.0-alpha.nightly.138.g43e09c161101
node tooling/v2/host-import-inventory.mjs
```

`nitro-runtime-lock.mjs` checks resolved versions in an npm v2/v3 or bun lockfile. `nitro-native-link.mjs` counts linked runtime images: each runtime copy carries `NITRO_VERSION` once (`HybridNitroModulesProxy.cpp`), and images with a symbol table are also checked for `margelo::nitro::HybridObjectRegistry`; an APK is checked per ABI. `host-import-inventory.mjs` reports lexical host-import candidates, not a resolved graph.

## Skills used

NitroUI skills at `margelo/nitro-ui` `cff4f408201368e60381b47317b1f5a7aec60d9f`: `packages/nitro-ui-cli/skills/nitro-ui-migrate-react-native` (with `references/comparison.md` and `references/native-ui.md`), `nitro-ui-native-code`, `nitro-ui-missing-api`. Margelo `react-native-skills` at `d774c5108c38ecf33dd9ecef5c55ee699ce268d0`: `build-nitro-modules` and `api-design`. Local `build-nitro-modules` Nitro v1 reference (`references/nitro-v1-migration.md`). Docs read at the same NitroUI commit: `installation.mdx`, `native-modules.mdx`, `runtime.mdx`, `builds.mdx`, `migrate-from-react-native.mdx`.

## Rules carried forward

Read [AGENTS](../../AGENTS.md), the [NYC-Tron skill](../../skills/nyc-tron-ui/SKILL.md) and [native feel](../EXACT_NATIVE_FEEL.md) before editing. Keep the existing public component subpaths, behavior, app-owned tokens, state and third-party notices. Do not remove an Expo or web adapter until its replacement passes on the same devices. No v1 release or npm publication from this branch. Editor controls belong to Nitro Forge (D10).
