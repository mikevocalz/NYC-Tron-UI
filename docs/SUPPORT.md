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
| React Native Windows 0.85 | 0.85.3 | `windows-fluent-fabric` (peers pin `react-native` `0.85.3` and `react-native-windows` `0.85.4`) |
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

## Dependency refresh (2026-12-21)

Patch and minor updates, checked against npm on 2026-12-21. Package peer
ranges are unchanged. Major updates are left for a separate change.

| Dependency | Pinned | Action |
|---|---|---|
| pnpm | 12.30.1 | Bumped from 12.18.0; lockfile regenerated. |
| TypeScript (workspace) | 7.1.2 | Bumped from 7.0.2. Generated declarations now print string literal types with double quotes. |
| TypeScript (RNW lane) | 7.1.2 | Bumped from 5.9.3 in `packages/windows-fluent/rnw-fabric` and its example, with `@typescript/typescript6` 6.0.2 beside it for the tools that read declarations through the TypeScript API (`tooling/api-signatures.mjs`, the desktop UI coverage harness). Nothing in the RNW 0.85 toolchain loads the `typescript` API at run time; cosmiconfig loads it only for a `react-native.config.ts`, which this lane does not have. The [Windows declaration baseline](api-signatures-windows.json) changes only its TypeScript library references. |
| TypeScript (Spark lane) | 6.0.3 | Bumped from 5.9.3. TypeScript 7 typechecks the lane, but Expo 55's CLI, which `spark analyze`, `spark dev` and `spark build` run, loads the project's `typescript` package and calls its JavaScript API ([`ts.sys` in `evaluateTsConfig.ts`](https://github.com/expo/expo/blob/2e93483e6292fb52320fb573aed8242d7984287f/packages/%40expo/cli/src/utils/tsconfig/evaluateTsConfig.ts#L7)); TypeScript 7 has none, so `spark analyze` fails. 6.0.3 is the newest release with that API. Spark 0.0.11 keeps its own TypeScript 5.9.3. The [macOS declaration baseline](api-signatures-macos.json) changes only its TypeScript library references. |
| @react-native-community/cli (desktop lanes) | 20.0.0 (RNW), 20.1.3 (Spark) | Hold 21.1.2. [react-native-windows 0.85.4](https://www.npmjs.com/package/react-native-windows/v/0.85.4) depends on cli 20.0.0, and only its canary declares 21 (21.0.0-alpha.1); `packages/windows-fluent/rnw-fabric/scripts/pin-rnw-cli.mjs` keeps MSBuild on the same version. In the Spark lane, [expo-desktop 1.0.6](https://www.npmjs.com/package/expo-desktop/v/1.0.6) depends on `@react-native-community/cli-config` ^20.1.3. |
| React Native (desktop lanes) | 0.85.3 (RNW), 0.83.10 (Spark) | Capped upstream. The newest [react-native-windows](https://www.npmjs.com/package/react-native-windows) is 0.85.4 (peer `react-native` ^0.85.0; the canary targets 0.90 nightlies) and the newest [react-native-macos](https://www.npmjs.com/package/react-native-macos) is 0.83.2 (`react-native` 0.83.10). React Native 0.89 cannot reach either lane until they publish matching releases. |
| expo | 59.0.5 | Bumped from 59.0.0 with `expo-asset` 59.0.2, `expo-file-system` 59.0.3 and `expo-image` 59.0.4. npm still tags SDK 59 as `next`; these are patches inside the SDK the workspace already uses. |
| @expo/ui | 59.0.4 | Bumped from 59.0.0. Peer ranges stay `^59.0.0`. It adds nine Jetpack Compose exports, now rows in [the coverage decisions](library/expo-ui-coverage-decisions.tsv): the modal and permanent drawers, their sheets and `NavigationDrawerItem` map to `CollapsibleDrawer`; `DismissibleNavigationDrawer`, `DismissibleDrawerSheet` and `ListDetailPaneScaffold` are missing (no push-aside drawer mode and no list-detail navigator); `BackHandler` is upstream host infrastructure. The pinned Expo UI inventory moves to 59.0.4 (223 exports). |
| react, react-dom | 19.3.0 | Hold 19.3.1. React Native 0.89.1 ships a renderer built from React 19.3.0 and Expo 59.0.5 bundles 19.3.0. |
| @types/react | 19.3.4 | Bumped from 19.3.0. |
| react-native-gesture-handler | 3.5.1 | Bumped from 3.5.0. Peer range stays `>=3.3.0 <4`. |
| react-native-svg | 15.16.2 | Bumped from 15.16.0 and 15.16.1. |
| react-native-web | 0.22.0 | Kitchen sink bumped from 0.22.0-rc.0. The three browser suites and the site move from 0.21.4; see [React Native Web 0.22](#react-native-web-022). |
| uniwind | 1.14.1 | Bumped from 1.13.2. |
| mediabunny | 1.66.8 | Bumped from 1.65.2. |
| @tanstack/react-table | 9.3.1 | Hold 9.3.3. It was published on 2026-12-20, inside pnpm's minimum release age. |
| Browser suites and site | | playwright 1.66.1, axe-core 4.14.1, tailwindcss and `@tailwindcss/cli` 4.3.5, iwer 2.9.2, zustand 5.1.0. The site host's vite stays 8.4.4 because 8.4.5 was published on the day of this check. Storybook and the site's own vite: see [Storybook 11 and Vite 8](#storybook-11-and-vite-8). |
| Storybook device app | | Expo 59.0.5, gesture handler 3.5.1, Reanimated 4.8.1, Worklets 0.14.2, react-native-svg 15.16.2, date-time picker 9.3.1, slider 5.2.2, uniwind 1.14.1, zustand 5.1.0. Storybook: see [Storybook 11 and Vite 8](#storybook-11-and-vite-8). |
| react-native-windows | 0.85.4 | Bumped from 0.85.0 in the RNW lane. `@react-native-community/cli` stays 20.0.0, the version RNW 0.85.4 depends on. |
| Spark lane | | The `react-native-enriched-markdown` override moves from 1.1.1 (Spark 0.0.2's peer) to 1.2.0 (Spark 0.0.11's peer), and zustand to 5.1.0. React Native macOS 0.83.0, `expo-desktop` 1.0.6 and the 55.83.10 template stay: Spark 0.0.11 pins `expo-desktop` 1.0.6, and every template release through 55.83.15 pins React Native macOS 0.83.0. |
| NitroUI (layouts host) | 0.7.0 | `nitro-ui-renderer` and `nitro-ui-runtime` move from 0.3.0 in `packages/nitro-ui/layouts`, and the layouts consumer script scaffolds with `create-nitro-ui@0.7.0`. NitroUI 0.7.0 still publishes exact `nitro-core` `1.0.0-alpha.nightly.137` dependencies; the workspace override keeps one `nitro-core`, `1.0.0-nightly.145.g8bde43445887`, and Nitrogen output is unchanged. Upgrade notes: [0.4.0](https://github.com/margelo/nitro-ui/blob/v0.7.0/scripts/release-notes/0.4.0.md) to [0.7.0](https://github.com/margelo/nitro-ui/blob/v0.7.0/scripts/release-notes/0.7.0.md); none of the removed APIs (`createListDataSource`, `scaleZ`, `Linking` in `nitro-ui-core`) is used. 0.7.0 was published on 2026-12-20, inside pnpm's one-day minimum release age until 2026-12-21 17:14 UTC; a frozen install of this lockfile fails before then. |

The SDK 59 qualification consumers in `tooling/v2` now pin the same Expo
59.0.5 cohort (`@expo/metro-config`, `expo-modules-autolinking` and
`expo-router` 59.0.5, `@expo/ui` 59.0.4, react-native-web 0.22.0, Worklets
0.14.2, uniwind 1.14.1, gesture handler 3.5.1). The native results in
[the adapter qualification](v2/expo59-adapter-qualification.md) and
[the UI supplement](v2/expo59-ui-supplement.md) were recorded with 59.0.0 and
need a new run on these pins.

### React Native Web 0.22

The browser suites (`packages/ui`, `packages/spatial` and
`packages/expo-controls` under `tests/browser`) and the documentation site pin
react-native-web 0.22.0, the version the kitchen sink and the SDK 59
qualification consumers already use. What the
[0.22.0 release notes](https://github.com/necolas/react-native-web/releases/tag/0.22.0)
change for this repository, checked against the published 0.21.4 and 0.22.0
packages:

- It ships ES modules only (`"type": "module"`, no `dist/cjs`) behind an
  `exports` map. Deep imports go through `react-native-web/dist/...`, and the
  asset registry moves from `react-native-web/asset-registry.js` to the
  `react-native-web/asset-registry` export. Nothing here imports either path.
- `CheckBox`, `InteractionManager`, `Picker`, `ProgressBar`, `Touchable` and
  `YellowBox` are no longer exported. Nothing here imports them from
  `react-native`.
- Peers are React and React DOM 19 only, plus optional `react-native` and
  `@types/react`. Its dependencies drop `fbjs`, `inline-style-prefixer` and
  `@babel/runtime`, and `@react-native/normalize-colors` moves from `^0.74.1`
  to `^0.89.0`. The site now installs one copy of `@react-native/normalize-colors`
  (0.89.1, shared with React Native 0.89.1) instead of three.
- `forwardedProps` exports arrays instead of objects. The overlay suite's
  test-only `className` forwarding patch
  (`packages/expo-controls/tests/browser/server.mjs`) now edits the array form.
- `AccessibilityInfo.announceForAccessibilityWithOptions` exists and, like
  `announceForAccessibility`, does nothing on web.
- `TextInput` drops `blurOnSubmit` and reads `submitBehavior`. `CommandPalette`
  and `UnitInput` already pass `submitBehavior="submit"`, so Enter still
  submits without moving focus; the `blurOnSubmit` they also pass for earlier
  versions is ignored.
- `Switch` drops `activeThumbColor`. `InspectorSection` also passes
  `thumbColor` with the same token, so the thumb color does not change.
- Behaviour that only a browser run shows: `Text` now defaults to
  `flexShrink: 0`, `minWidth: 0` and `minHeight: 0`; `aria-disabled` no longer
  adds the native `disabled` attribute; `TextInput` no longer sets
  `autocomplete="on"`; `onLayout` reports `x` and `y`. The Chromium suites are
  the check for these.
- `accessibilityState` `selected`, `checked` and `expanded` become
  `aria-selected`, `aria-checked` and `aria-expanded` whatever the role, and
  `accessibilityValue.text` becomes `aria-valuetext`. ARIA allows each only on
  some roles, so on the web the components drop a state their role cannot
  carry (`web-aria-state.ts`) and say it the role's own way: `aria-pressed` on
  a toggle button, `aria-current` on the current row or drawer destination,
  and a description for the data table's sort order. iOS, Android and QNX keep
  the full state.
- `Modal` closes on the Escape keydown, unless the keydown was prevented, and
  every open `Modal` listens for it (0.21 closed the active one on keyup).
  `Dialog`, `AlertDialog`, `Lightbox`, `AnchoredPopover`, the web `Sheet` and
  shortcut recording in `KeyboardShortcutHUD` prevent the keydown and close on
  the release (`overlays/escape-key.ts`), so one press still closes only the
  overlay that holds focus.
- The `Modal` focus trap moves to the last control when a redirect lands on
  the first one twice. `Dialog` retries its initial focus after such a
  redirect instead of leaving a confirmation on its destructive button, and
  still leaves focus the user moved meanwhile.
- `Pressable` also presses `tab`, `checkbox`, `radio` and `switch` roles on the
  Space keyup and prevents a composing key's default. The file transfer
  checkbox and format choices ignore that keyup press, as the form toggles do,
  and `NavigationRail` stops composing keys before React Native Web sees them.
- A `heading` role renders an `h1` to `h6` element with no `role` attribute.

The workspace lockfile keeps `@react-native/normalize-colors` 0.89.0 beside
0.89.1: `expo-system-ui` 59.0.0, the newest SDK 59 release, pins 0.89.0 exactly.

### Storybook 11 and Vite 8

The site's Storybook (`website/.storybook`, built by `website/stories.mjs`)
moves from Storybook 10.6.11 to 11.0.7 (`storybook`, `@storybook/react-vite`
and `@storybook/addon-docs`) and its vite from 7.3.8 to 8.4.4. The on-device
Storybook (`examples/storybook-native/app`) moves from `@storybook/react-native`
10.7.3 to 11.0.1 with `storybook` 11.0.7. Checked against the
[Storybook migration guide](https://storybook.js.org/docs/migration-guide),
the [Vite 8 migration guide](https://vite.dev/guide/migration) and the
[React Native Storybook 10 to 11 migration notes](https://github.com/storybookjs/react-native/blob/next/MIGRATION.md#from-version-10-to-11):

- `storybook automigrate` found one migration, `story-sort-to-main`: the
  sidebar order moves from `parameters.options.storySort` in `preview.tsx` to
  `storySorts` in `main.ts`. The built index still lists NeonBlade/Index first.
  `storybook doctor` reports no other problem.
- The site keeps `typescript.reactDocgen: false`; its stories are prebuilt and
  declare their own controls. Storybook 11 deprecates that option for removal
  in Storybook 12, and its server docgen does not run with the TypeScript 7.1.2
  npm installs for the `typescript` peer.
- With `@storybook/addon-docs` installed, every story now shows a Code panel.
- Vite 8 bundles with Rolldown and Oxc. The site's `viteFinal` sets only
  `base`, `resolve.dedupe`, `resolve.alias` and `build.chunkSizeWarningLimit`,
  none of which the migration renames. The Storybook build takes about 2 s
  instead of 17 s and prints one `MODULE_LEVEL_DIRECTIVE` warning per
  `"use client"` file in react-native-web, as Vite 7 did.
- vite 8.4.5 was published on 2026-12-21, inside pnpm's minimum release age,
  so the site pins 8.4.4 like the site host (`website/start`).
- React Native Storybook 11 builds Controls into `@storybook/react-native`.
  `@storybook/addon-ondevice-controls` is deprecated, so the device app drops
  it and its `deviceAddons` entry. The date-time picker, slider and bottom
  sheet stay: they are optional peers the built-in Controls use for native
  pickers. `expo export` bundles the app for Android and iOS.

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
