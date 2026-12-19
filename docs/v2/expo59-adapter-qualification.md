# Expo 59 native adapter qualification

The core kitchen sink installs only Core and UI. This separate lane installs six exact packs in a clean Expo app. It adds Expo Controls, Native Navigation, Native Controls and Native Charts without bringing in desktop, spatial, media, or the other native integration packages. The existing native-instruments release pipeline still owns its broader checks.

The dedicated workflow binds the producer's source revision, archive names and SHA-256 values to the consumer jobs. The install checks the vendor bytes, npm's file dependency and integrity, the actual installed package paths, and a single pinned runtime graph. It uses the same Expo 59.0.0, Expo UI 59.0.0, React Native 0.89.0 and Nitro `.141` pins as the core qualification. The Android install applies the source-checked RN 0.89 Folly flags to Nitro. The iOS install applies the existing CocoaPods packaging patch, without the obsolete ReactProp hunk.

| Installed adapter | Native probe |
| --- | --- |
| Expo Controls | Select Full archive through NativeDropdown, then invoke a NativeActionMenu item and check both app callbacks. |
| Native Navigation | Select Archive reports through the native rail and check the route-state output. |
| Native Controls | Read the ArcKnob's native accessibility name and tap the native XYPad to commit a new point. This does not test an ArcKnob gesture. |
| Native Charts | Mount the line chart, then change to columns and query both spoken summaries in the hierarchy. The artifact retains a screenshot but does not assert individual chart pixels. |

The Android and iOS jobs compile the installed app, launch it, and retain Maestro logs, JUnit output and four screenshots. The iOS proof checks the exact pinned simulator identity reported in JUnit. A Metro JavaScript bundle does not establish a native build, and these representative scenarios do not establish coverage of every adapter export or screen-reader speech.

Expo Controls accepts `^58.0.0 || 59.0.0` for its optional `expo` and `@expo/ui` peers. Native Navigation, Native Controls and Native Charts accept that range for `@expo/ui` and keep `expo >=58.0.21`. The npm install uses `--strict-peer-deps` and reads the peers directly from the archives. Test-only overrides still pin third-party dependencies in the [qualification manifest](../../tooling/v2/expo59-consumer.mjs). Packages outside this fixture retain their existing peer ranges.

When checking the same archives against SDK 58 and React 19.3.0, Expo CLI can resolve Router’s optional `react-server-dom-webpack` peer to 19.3.1. That release requires React 19.3.1. For a strict install with React 19.3.0, set `overrides.react-server-dom-webpack` to `19.3.0` in the test app and leave all Tron peers alone.

The original checks with test-only peer overrides covered the six-package build and packs, strict external install, TypeScript, Expo dependency validation, the web/iOS/Android JavaScript exports, and Android prebuild. Expo autolinking resolved the installed Native Navigation, Native Controls and Native Charts packages for both Android and Apple. A Chromium smoke exercised the four web fallbacks. These local checks did not compile or launch the native app.

### Current draft fixture

The release draft uses React Native 0.89.1 for its existing SDK 59 consumer fixtures. Resolved Expo Modules Core 59.0.5 invokes the Android redirect-reporting overload missing from RN 0.89.0 and present in 0.89.1. This changes a CI fixture pin, not published peer requirements or component dependencies. The earlier qualification receipts apply only to their original versions. The newly pinned native release builds still need to complete.
