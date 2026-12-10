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

This lane uses test-only npm overrides. Expo Controls currently excludes Expo 59 through both optional peer ranges. The three instrument adapters already admit Expo 59 via `expo >=58.0.21`, but their `@expo/ui ^58.0.0` peers still exclude Expo UI 59. No package manifest is edited. Do not widen those ranges until both hosted results pass for the exact candidate, then repack and retest normal strict install without the adapter peer overrides. Leave adapters outside this fixture unchanged.

Local checks covered the six-package build and packs, strict external install, TypeScript, Expo dependency validation, the web/iOS/Android JavaScript exports, and Android prebuild. Expo autolinking resolved the installed Native Navigation, Native Controls and Native Charts packages for both Android and Apple. A Chromium smoke exercised the four web fallbacks. These local checks did not compile or launch the native app.
