# Expo 59 native adapter qualification

The core kitchen sink installs only Core and UI. This separate lane installs six exact packs in a clean Expo app. It adds Expo Controls, Native Navigation, Native Controls and Native Charts without bringing in desktop, spatial, media, or the other native integration packages. The existing native-instruments release pipeline still owns its broader checks.

The dedicated workflow binds the producer's source revision, archive names and SHA-256 values to the consumer jobs. The install checks the vendor bytes, npm's file dependency and integrity, the actual installed package paths, and a single pinned runtime graph. It uses the same Expo 59.0.0, Expo UI 59.0.0, React Native 0.89.1 and Nitro `.141` pins as the core qualification. The Android install applies the source-checked RN 0.89 Folly flags to Nitro. The iOS install applies the existing CocoaPods packaging patch, without the obsolete ReactProp hunk.

| Installed adapter | Native probe |
| --- | --- |
| Expo Controls | Select Full archive through NativeDropdown, then invoke a NativeActionMenu item and check both app callbacks. |
| Native Navigation | Select Archive reports through the native rail and check the route-state output. |
| Native Controls | Read the ArcKnob's native accessibility name and tap the native XYPad to commit a new point. This does not test an ArcKnob gesture. |
| Native Charts | Mount the line chart, then change to columns and query both spoken summaries in the hierarchy. The artifact retains a screenshot but does not assert individual chart pixels. |

The Android and iOS jobs build and launch the installed app. Inspect the
Maestro logs, JUnit report and four screenshots for the exact commit. The iOS
report must identify the selected simulator. These cases cover the listed
interactions. Screen-reader speech and hardware behavior need separate checks.

The four adapters declare `^59.0.0` for Expo and Expo UI. The clean install
uses strict peer resolution. The [consumer manifest](../../tooling/v2/expo59-consumer.mjs)
pins third-party dependencies, including the Router peer that needs to match
React 19.3.0. React Native 0.89.1 supplies the Android network reporting overload
required by Expo Modules Core 59.0.5.

Earlier local checks covered the six archives, strict installation, TypeScript,
Metro export, Android prebuild, autolinking and Chromium fallbacks. They did
not compile or launch the native app. Verify the current archives in CI.
