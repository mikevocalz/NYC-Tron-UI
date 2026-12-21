# Support policy

Applies to 2.0.0. Scope: [decision D9](V1_DECISIONS.md#d9-standalone-ui-library-v1).
Sections marked as records keep the v1 measurements they describe.

## Candidate scope and verified behavior

NYC-Tron UI ships general app components. Support claims follow each
component's measured behavior and runtime lane. Nitro Forge consumes this
library, owns its application acceptance program and, since
[D10](V1_DECISIONS.md#d10-editor-controls-move-to-nitro-forge), ships the
editor controls as `@nitro-forge/editor-controls`.

The library gate requires iOS, Android and web evidence for every `stable`
component. The owner confirmed every public component export as `stable` on
2026-12-20 ([library inventory](library/README.md#owner-confirmed-labels)).
macOS (Spark) and Windows (RNW) keep their measured v1 support lists below.
visionOS, Quest, PICO, Android XR and physical-hardware scenarios are not
verified; the five 2.0.0 [spatial provider packages](v2/spatial-platforms.md)
have no device runtime measurement. Existing evidence remains bounded by the
commit and runtime in the [verification report](../internal/completion/reports/V1-RELEASE-GATES.md).

`stable` identifies components covered by the semver promise and the library
gate. "Not verified" means there is no sufficient recorded evidence for that
platform or scenario.

| Area | Current evidence and limits |
|---|---|
| Web and shared TypeScript packages | Actual installed-tarball consumers, source/type/API gates, 686 browser instrument cases, and the four-flow reference app are verified at the reported candidate. |
| iOS SwiftUI and Android Compose | Actual clean-consumer native compilation and media/UI runtime gates are mandatory. Read their exact candidate receipts; a compile alone does not establish native behavior or physical-device acceptance. |
| Windows Fluent/Fabric adapter | The earlier NavigationView consumer passed native compilation, deployment and keyboard UI Automation in the RNW 0.85 lane. The new navigation transport and native window owner have their own installed-tarball gate; earlier runs do not validate these additions. This does not establish the RN 0.88 UI package on Windows, Narrator speech or physical input. |
| XR and Muse integration | Forge's optional Viro presentation adapter and observed Muse pose provider are implemented at pinned revisions. Their physical visionOS/Quest/PICO runtime and input/performance acceptance remain unverified. |
| AppKit/macOS adapter | Independent `@nyc-tron/macos-appkit` exports wrap Spark's native AppKit controls and window owner. An isolated consumer verifies package installation, native control classes and window lifecycle. Source and controller tests remain distinct from that native result and physical input/VoiceOver acceptance. |
| Native desktop windows | Windows and AppKit adapters drive the existing peer-free window registry with native create/close/focus/minimize/restore and display geometry. Each app owns its documents and close/drop decisions. Actual cross-window drag gestures and hardware display changes require their own evidence. |

The existing overlay proof is historical evidence for its own targets and
commits. Current receipts do not certify screen-reader speech, physical
pen/fold/headset behavior or hardware performance. Library acceptance evidence,
component documentation and the owner distribution review remain release work;
source coverage alone does not establish stable readiness.

## Isolated runtime lanes

| Lane | React Native | Packages |
|---|---|---|
| Expo SDK 59 | 0.89.1 | [UI](v2/expo59-ui-supplement.md), [native adapters](v2/expo59-adapter-qualification.md), hardware keys, platform services and reserved regions |
| React Native Windows 0.85 | 0.85.3 | `windows-fluent-fabric` (peers pin `react-native` `0.85.3` and `react-native-windows` `0.85.0`) |
| Spark 0.0.11 / Expo SDK 55 | 0.83.10, React Native macOS 0.83.0 | `macos-appkit` (React 19.2.0, Expo 55.0.32, Nitro Modules 0.37.0) |

These runtime lanes cannot share one React Native installation.
`@nyc-tron/ui` requires `react-native >=0.88.0`; `windows-fluent-fabric` pins
`react-native` `0.85.3`, and `macos-appkit` pins `0.83.10`. The Expo consumer
installer rejects both incompatible desktop adapters. Spark's Nitro 0.37.0
stays in its isolated package and is not an upgrade or downgrade of the Expo 59
or Forge Nitro v1 hosts.

Shared policies and compatible packages keep explicit boundaries:

- `@nyc-tron/core` and `@nyc-tron/geometry` have no peer dependencies.
- `@nyc-tron/icons` accepts `react-native >=0.85.0` (optional peer).
- `@nyc-tron/panes` accepts `react-native >=0.85.0`.
- `@nyc-tron/windows-fluent` has no peer dependencies; its WinUI 3 project
  (`windows/NYCTron.Fluent.WinUI3`) remains a standalone shell. The RNW adapter
  binds its typed navigation transport to the supported C++ Fabric host;
  it does not embed RNW Composition in the standalone C# shell.

Peer ranges above are read from each `package.json` at this commit. Running
`icons` or `panes` inside an RNW 0.85 app has not been tested.

## Expo install paths

Run by [install-paths.yml](../.github/workflows/install-paths.yml)
on clean GitHub runners. The one command is in the
[README](../README.md#add-nyc-tron-ui-to-an-expo-app). On a pull request the
workflow packs core and ui from the checked-out commit; a manual run can
install a release's tarballs instead.

Both install paths use SDK 59 templates at 59.0.5. The default app keeps
its own gesture handler. The [minimum peer job](../.github/workflows/gesture-handler-floor.yml)
sets up 3.3.x before installing Tron. Check the current run for native evidence.

### Historical install results

Run [43438355006](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/43438355006)
(8f62ec3: main a6ac0b1 plus this branch; Node 24.19.0, `create-expo-app`
5.0.0, Expo 58.0.25, React Native 0.88.1). All nine jobs passed:

| Platform | New Expo app | Existing Expo app (default SDK 58 template) |
|---|---|---|
| Web | Pass: Button pressed twice in Chromium, `Pressed 2 times` | Pass: install with the template's gesture handler 3.3.0 kept, Button pressed twice, and a `GestureHandlerDrag` route pressed twice |
| iOS simulator | Pass: Release build, Maestro tapped `tron-button` and saw `Pressed 1 times` | Pass: same flow, opened from the template's Home by deep link, tapping the system "Open" prompt |
| Android emulator | Pass: release APK on an API 35 emulator, same assertion | Pass: same flow, opened from Home by deep link |
| macOS (Spark 0.0.3) | Pass: npm install with the scoped override below, standalone Spark build, `Button` mounted in the native app | Same app |
| Windows (RNW 0.85) | Pass: npm install with the scoped override below, RNW Release build, `Button` mounted in the native app | Same app |

Getting the existing-app route onto a device took two findings, both from
failed runs. In 43208989075 a link sent right after launch raced the app
(Android's reached the activity before JavaScript ran; iOS's "Open in app?"
prompt came about 29 s later than the flow looked for it), so the flow now
waits for the template's Home screen and, on iOS, for the prompt. In
43429832073 the link then arrived and the router stayed on Home on both
platforms. The template's native layout (`src/components/app-tabs.tsx`) is
an Expo Router `NativeTabs`, which renders only routes that have a
`NativeTabs.Trigger`, so an app that uses it needs one for the new route.
The install-path script adds that trigger after it checks that the install
changed only `package.json` and `package-lock.json`, and records the edit as
`screenWiring`. The web layout needs nothing.

The original SDK 58 template exposed a peer conflict with the rc.1 archives.
D5 widened the optional gesture-handler peer to `>=3.3.0 <4`. The recorded
results above apply only to the tested archives.

Desktop apps: the desktop lanes are below ui's React Native floor; only
components on the lane's support list are supported. Spark 0.0.11 ships React
Native 0.83.10 and RNW 0.85 ships 0.85.3, and `ui` keeps `react-native
>=0.88` (D5). The documented install adds one override to the app's
`package.json`, scoped to `ui`'s `react-native` peer, and never uses
`--legacy-peer-deps`:

```json
"overrides": { "@nyc-tron/ui": { "react-native": "$react-native" } }
```

Without it npm fails with `ERESOLVE`, `peer react-native@">=0.88.0"`. The
Spark example's own manifest already overrides `react-native` globally to
0.83.10, which also satisfies the peer; the scoped entry is the documented
form. Spark's Runner and `spark build --dev` modes were not run with `ui`;
CI builds the standalone app only.

No example in this repository commits a generated native project: the Expo
consumers run `expo prebuild`, the Spark example commits only
`desktop.config.json` and JavaScript, and the RNW example's `windows/` host
is generated by `react-native init-windows` and edited by
`scripts/prepare-host.mjs` at build time. That script edits the generated
`.vcxproj`, `.sln` and `App.cpp` rather than using a config plugin; it is
the one native setup step not driven by a config plugin.

Evidence: earlier runs on the rc.1 tarballs, [install-paths-run-43171141013](../internal/completion/evidence/T4-desktop-ui-coverage-20261112/install-paths-run-43171141013) and [install-paths-run-43177509488](../internal/completion/evidence/T4-desktop-ui-coverage-20261112/install-paths-run-43177509488), where every existing-app path and both desktop lanes failed with `ERESOLVE`.

## Desktop support list

This section is the frozen v1 desktop record. It was measured on 2026-11-12
against the rc.1 archive and has not been re-measured for 2.0.0.

Decision: [v1.0.0 decisions](V1_DECISIONS.md) D5. `@nyc-tron/ui` keeps its
React Native `>=0.88` peer floor, and on the desktop lanes it supports only
the components the record lists as supported. A struck component returns to a
lane when that lane's host ships React Native `>=0.88`, or when a lane-specific
floor is tested in the lane.

The coverage harness in `tooling/desktop-lane/` installs the packed
`@nyc-tron/ui` archive into each lane's archive-built consumer, bundles every
public export with the lane's Metro config, and mounts every exported component
once with synthesized required props in the native Release app. The same
harness runs on React Native Web with the same props to tell a lane failure
from a props failure.

| Lane | Runtime | Archive (sha256) | Run | Supported | Struck | Not verified on desktop |
|---|---|---|---|---|---|---|
| macOS, Spark 0.0.3 | React Native 0.83.10, React Native macOS 0.83.0, Expo 55.0.32, React 19.2.0 | `f4b5a055…` (main a6ac0b1 + #69 at d92b1c1) | [43198587853](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/43198587853) | 272 of 421 components | 54 | 95 |
| Windows, RNW 0.85 | React Native 0.85.3, React Native Windows 0.85.0, React 19.2.3 | `f4b5a055…` (main a6ac0b1 + #69 at d92b1c1) | [43198587705](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/43198587705) | 272 of 421 components | 37 | 112 |

The counts include the editor controls that the rc.1 archive still contained.
Those moved to `@nitro-forge/editor-controls` in
[D10](V1_DECISIONS.md#d10-editor-controls-move-to-nitro-forge), and the record
says nothing about Forge's package. For the exports that are still in
`@nyc-tron/ui`, both lanes give the same result:

- 70 components are supported.
- 4 are struck because the lane does not provide an optional peer:
  `data/DataTable` (`@tanstack/react-table`), `files/DropZone`
  (`expo-drag-drop-content-view`), `gestures/GestureHandlerDrag`
  (`react-native-gesture-handler`) and `theme/NightScope` (`uniwind`).
- 8 are not verified on desktop: `gestures/PanResponderDrag`,
  `shell/NumericScrubField`, `shell/RangeSlider`, `shell/RibbonTabs`,
  `shell/RotaryKnob`, `shell/SliderField`, `shell/ToastAndProgress` and
  `shell/WorkspaceHost`.
- All 166 exports without components (hooks, models, helpers) load on both lanes.

The precision helpers measured as `components/forge/inputs/precision*` are now
`components/shell/precision*` and have not been measured under their new paths.
Each component page and [agent-index/components.json](../agent-index/components.json)
show the macOS and Windows status of every current export. The full measured
lists are in [desktop-support.json](desktop-support.json), and the full matrix
is in [the evidence folder](../internal/completion/evidence/T4-desktop-ui-coverage-20261112).

- **Supported** means every bare import of the component's export resolved in
  the lane and the component mounted and committed without an error.
- **Struck** means the lane failed it: it needs an optional peer the lane's
  consumer does not provide, or it threw in the lane but mounted on the web
  reference.
- **Not verified on desktop** means it threw on the web reference too, with
  the same synthesized props, so the run says nothing about the lane either
  way. It is a third status, separate from struck. Each one returns when it is
  measured with a per-component props fixture.

The measurement covers mount and first commit with required props only. It
does not cover interaction, optional props, layout fidelity, accessibility or
physical input on either lane.

The Windows workflow run 43198587705 shows an overall conclusion of failure.
Its coverage job succeeded and produced the numbers above; the failing job is
a native C++ deploy step that hit an npm registry resolution error
(`ETARGET` for `@react-native-community/cli-clean@21.0.0`) outside
`@nyc-tron/ui` and the coverage harness. The same job is green on 8f62ec3
(run 43438354753), and no library or harness file changed between d92b1c1 and
8f62ec3, so the lists describe the code at 8f62ec3.

## Post-rc.2 dependency refresh candidate (2026-11-13)

The November 11 baseline below records the graph tested for rc.2; its outdated
result is historical. The November 13 candidate updated Expo 58 pins to 58.0.25,
react-native-skia development/example pins to 3.10.1, and both isolated browser
suite Zustand pins to 5.1.0. React/react-dom remain 19.3.0 and React Native
remains 0.88.1; Expo 58.0.25 still bundles that same renderer cohort. Spark's
Expo 55 lane and the RNW 0.85 lane remain isolated. These edits do not alter
released rc.2 archives or establish native compatibility of the new graph.
See [the dated candidate disposition](../internal/completion/reports/T1-POST-RC2-GRAPH-REFRESH.md)
for exact scope, remaining version holds, actual commands and pending evidence.

## Historical dependency baseline

Checked against npm on 2026-11-11 for rc.2. Each row is either a pin this
repository moved to or a version it holds, with the reason.

| Dependency | Pinned | Action |
|---|---|---|
| pnpm | 12.18.0 | Bumped from 10.32.1; lockfile regenerated. |
| TypeScript (workspace) | 7.0.2 | Bumped from 6.0.3. Tests and tooling that use the compiler API import `@typescript/typescript6` 6.0.2 (TypeScript 6.0.3), because TypeScript 7 has no JavaScript API. |
| TypeScript (isolated desktop packages) | 5.9.3 | Hold. The RNW and AppKit lanes keep their own 5.9.3 compiler and their 5.9.3 declaration baselines as consumer-compatibility checks. |
| expo | 58.0.24 | Bumped and unified; `@expo/ui` 58.0.28, `expo-asset` 58.0.21 and `expo-linear-gradient` 58.0.4 follow Expo 58.0.24's bundled module versions. |
| react-native | 0.88.1 | Unified. Hold 0.89: it is only a release candidate. |
| react, react-dom | 19.3.0 | Hold 19.3.1 for both: React Native 0.88.1 ships a Fabric renderer built from React 19.3.0, and Expo's bundledNativeModules pins 19.3.0. react-dom is pinned beside every react 19.3.0 pin so Expo's react-dom peer no longer resolves to 19.3.1, whose peer is `react ^19.3.1`. |
| @legendapp/spark | 0.0.3 | Bumped inside the AppKit lane only. 0.0.3 still requires Expo 55.0.32, React Native 0.83.10 (React Native Windows 0.83.2 as an optional peer), React ^19.2.0, and bundles Nitro Modules 0.37.0 and TypeScript 5.9.3, the same as 0.0.2. |
| react-native-windows | 0.85.0 | Current. |
| react-native-macos | 0.83.0 | Current. |
| react-native-gesture-handler | 3.5.0 (dev and example) | Optional peer `>=3.3.0 <4` (D5 decision 1), tested against 3.3.0, 3.4.0 and 3.5.0. 3.3.0 is the newest 3.3.x and runs in the `gesture-handler-floor` workflow; 3.4.0 is the version on the native canvas proof; 3.5.0 is the workspace pin. |
| react-native-skia | 3.10.0 (dev and example) | Tested at 3.10.0. No longer a `@nyc-tron/ui` peer after D10; the editor controls that use it moved to Nitro Forge. |
| uniwind | 1.13.2 | Current. |
| mediabunny | 1.65.2 | Current. |
| zustand | 5.1.0 | Bumped from 5.0.16; peer range stays `^5.0.0`. |
| tailwindcss | 4.3.5 (native-instruments example) | Bumped from 4.3.3. |

After these changes `pnpm outdated -r` lists only `react` and `react-dom`
19.3.0 → 19.3.1, held for the reason above. The command covers the pnpm workspace; the npm
browser suites and the isolated desktop lanes keep their own locks.

## Peer range policy

Peer ranges are lower bounds with no upper cap where the manifest says so,
for example `react >=19.0.0` and `react-native >=0.88.0`. A future major
release of React or React Native satisfies the range but is not tested and
not guaranteed to work.

The active workspace targets Expo SDK 59 only. UI and the four native
adapters declare `@expo/ui ^59.0.0`. The adapters also require `expo ^59.0.0`
when installed on Expo. UI has no direct Expo peer. A few `ui` peers carry explicit caps
(`react-native-gesture-handler >=3.3.0 <4`, `uniwind >=1.12.2 <2`,
`expo-drag-drop-content-view >=0.9.2 <1`).

Whether to cap `react-native` is an open owner decision listed in
[v1.0.0 decisions](V1_DECISIONS.md) D1 as a blocker for npm publishing.

## Node

Repository tooling (tests, build, pack) needs Node `>=24.19.0`, from the root
`package.json` `engines` field. The packages themselves declare no `engines`.

## Optional peer: react-native-skia

Since D10, `@nyc-tron/ui` no longer declares `react-native-skia` or
`expo-linear-gradient`. The only files that imported them were editor controls
(`GPUCanvasViewport`, `InkStrokePreview`, `InkAndLaserPointer`,
`ColorPickerDialog`, `HsvPicker` and the controls built on them), and those
moved to `@nitro-forge/editor-controls`. Install Skia in apps that use those
Forge controls. The clean basic UI consumer installs and runs without either
package; the installed-consumer gate asserts that.
See [installed-consumer evidence](../internal/completion/reports/V1-RELEASE-GATES.md#what-the-installed-consumer-gate-proves).

## Reporting problems

Open an issue at https://github.com/mikevocalz/NYC-Tron-UI/issues with the
package, version, platform and the lane (Expo SDK 59 or RNW 0.85).
