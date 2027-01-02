# NYC-Tron UI

**Themeable, independently maintained UI for React Native and Expo on iOS, Android and web, with isolated Windows and macOS adapters under native acceptance.**

This library is extracted from the NYC-MON / NeonBlade UI work and the
independent layout work in NYC-MON, Moyo Learn, the universal spatial starter and
Nitro Forge. **The app owns the theme; NYC-Tron owns accessible component behavior
and documented platform contracts.** No NYC-MON palette is imposed on consumers.

> **Source version 2.0.0** is pending archive verification and owner approval.
> Check [GitHub Releases](https://github.com/mikevocalz/NYC-Tron-UI/releases) for published downloads.
> Upgrading from a v1 prerelease? Read the [migration guide](docs/MIGRATION.md).
> The [v2 release](docs/v2/release-archives.md) requires 21 verified archives
> and SHA256SUMS. Packages ship through GitHub Releases and remain private on npm.
> The workspace and [native adapter tests](docs/v2/expo59-adapter-qualification.md)
> target Expo SDK 59 only. [NitroUI](docs/v2/nitro-foundation.md) stays
> a separate host. Editor controls ship from Nitro Forge under
> [D10](docs/V1_DECISIONS.md#d10-editor-controls-move-to-nitro-forge).

## Documentation and examples

[Browse the visual catalog](https://mikevocalz.github.io/NYC-Tron-UI/components/),
[open Storybook](https://mikevocalz.github.io/NYC-Tron-UI/storybook/) or
[try the Button playground](https://mikevocalz.github.io/NYC-Tron-UI/components/button/).
Each page includes example code, props, accessibility notes and platform records.
See the [documentation build guide](website/README.md) and the
[on-device Storybook example](examples/storybook-native/README.md).
See [test coverage](website/README.md#test-coverage) for the verification
dashboard, browser matrix and opt-in device runs.
Component stability labels follow the owner-confirmed manifest
([docs/library/README.md](docs/library/README.md#owner-confirmed-labels)).

## Generative UI previews

The opt-in [OpenUI adapter](integrations/openui/README.md) streams model-generated
interfaces using Tron components. The [spatial schema and session](integrations/openui-spatial/README.md)
share the OpenUI Lang parser with the independent [native Viro scene adapter](integrations/openui-viro/README.md).
The [multimodal conversation runtime](integrations/openui-spatial/MULTIMODAL.md) adds opt-in AI SDK, Gemini Live, native PCM capture/spatial speech, actual Viro input and a playback-driven avatar jaw envelope. The app owns model credentials, theme, avatar rig, tracking, asset catalog and action permissions.
The previews are source-only and outside the 21-archive Tron 2.0 release inventory.
The Viro scene preview targets Expo SDK 59.0.7 / RN 0.89.1 using a pinned source build of the SDK 59-compatible Viro 3.6.0 fork. The registry Viro 3.6.0 package is not interchangeable with that fork.

## Scheduling suite

The first-class calendar and scheduler architecture, responsive layout contract, interaction model, Moyo Learn reference analysis, and migration gates are documented in [Scheduling suite](docs/v2/scheduling-suite.md). The controlled interactive scheduler is available at `@nyc-tron/ui/components/data/Scheduler`; Moyo retains its app-owned Zustand store, booking and permission rules.

## For AI agents

Coding agents should start at [llms.txt](llms.txt), a short index in the
[llms.txt](https://llmstxt.org/) format that links one text file per component
group under [llms/](llms/). [llms-full.txt](llms-full.txt) holds every component
and guide in one file. [agent-index/components.json](agent-index/components.json) is
the machine-readable component index (schema: [agent-index/schema.json](agent-index/schema.json)):
one item per public component export with its import statement, props summary,
minimal example, accessibility notes, proposed stability and recorded platform
status. The index lists package imports; it is not the shadcn copy-in
registry under `r/`. The agent rules are in
[skills/nyc-tron-ui/SKILL.md](skills/nyc-tron-ui/SKILL.md).

All of these files are generated from `docs/library/components.json`, the
documentation catalog and the Markdown guides listed in
[website/guides.mjs](website/guides.mjs). After an inventory or guide change,
install the docs tooling and regenerate them:

```sh
npm --prefix website ci --ignore-scripts
node tooling/llms.mjs --write
```

CI runs `node tooling/llms.mjs --check` and fails when the committed copies are
stale.

## Copy components with shadcn

The [source registry](r/registry.json) lets an app own a copy of a component.
For updates through versioned packages, use the release archives instead.
The [package index](agent-index/components.json) remains the reference for public
imports and platform evidence.

In a React Native app with TypeScript, Uniwind and the semantic theme configured,
merge the `registries` entry from [components.json](components.json) into your
shadcn configuration. Keep your app's aliases. The URL follows `main`. To pin
the files, replace `main` in the URL with a commit containing the registry.

```sh
npx shadcn@4.23.0 add @nyc-tron/Button @nyc-tron/layout/Divider
```

With the example aliases, import Button from
`@/components/nyc-tron/ui/components/Button`. Include the copied directory
in your theme's Tailwind source paths. Keep the license notices in the copied
files and review [third-party notices](THIRD_PARTY_NOTICES.md).

See [excluded items](registry-excluded.json) for native packages and controls
that require the package installation. Sheet loads separate platform modules
at runtime, so copying its static imports would omit those implementations.
Controls that still use legacy React state hooks also stay package-only.
Check each item's dependencies before installing. A component that uses a
native dependency may require rebuilding the app.

After a source change, run `node tooling/registry/build-registry.mjs` and
`node tooling/registry/check-imports.mjs`. The generator reads the package
exports, signatures and existing docs. It writes only the copy registry and
its staging files.

## Use only the parts you need

For the Expo Exact-inspired presentation direction, read
[Native feel and adaptive content](docs/EXACT_NATIVE_FEEL.md). The
[reference app](examples/native-feel/README.md) includes settings,
library/detail, editor/inspector and media flows with bounded forms, wrapping
columns, live appearance choices and retained drafts.

```tsx
import { Button } from "@nyc-tron/ui/components/Button";
import { Card } from "@nyc-tron/ui/components/Card";
import { NavigationRail } from "@nyc-tron/ui/components/NavigationRail";
import { PrecisionScrubber } from "@nyc-tron/ui/components/shell/PrecisionScrubber";
```

Editor controls such as `WaveformLane` and `NativeSeekBar` moved to
`@nitro-forge/editor-controls` in [Nitro Forge](https://github.com/mikevocalz/nitro-forge).
Replace `@nyc-tron/ui/components/forge/<path>` with
`@nitro-forge/editor-controls/<path>`. The
[migration guide](docs/MIGRATION.md#editor-controls-moved-to-nitro-forge-d10)
lists the three paths that stayed in Tron under `components/shell`.

Pure layout policies are independently importable:

```ts
import { resolveNavigationShell } from "@nyc-tron/core/navigation";
import { resolveUsableRegions } from "@nyc-tron/core/folds";
import { validateSpatialPanelSet } from "@nyc-tron/core/spatial";
```

Importing `Button` does not import `@expo/ui`, a document engine, Viro, or Skia.

## Studio/Forge boundary

NYC-Tron UI owns general app UI. Nitro Forge owns its Rust editor engines, its
suite applications and the editor controls (`@nitro-forge/editor-controls`).
Forge imports Tron's UI; Tron never imports Forge:

```text
Moyo / NYC-MON / Forge / other consumer apps
      |
      +-- @nyc-tron/ui/components/...       small reusable UI pieces
      +-- @nyc-tron/core                  navigation/fold/spatial policies
      |
      +-- @nitro-forge/editor-controls     editor controls, built on @nyc-tron/ui
      +-- @nitro-forge/prism               image engine only if needed
      +-- @nitro-forge/cadence             audio engine only if needed
      +-- @nitro-forge/ignition            shared document host where needed
```

The full Forge suite can install all editor packages; an app integrating only
one editor can install only that package and chosen controls. Avoid circular
`@nyc-tron -> @nitro-forge -> @nyc-tron` dependency graphs.

## App-specific Tailwind v4 / Uniwind styling

Components expose `className`, class slots (`labelClassName`,
`barClassName`, `cellClassName` etc.), normal native styles and semantic token names. A host
imports its OWN theme CSS and tells Tailwind where the component source lives:

```css
@import "tailwindcss";
@import "uniwind";
@import "@acme/theme/theme-native.css"; /* example: Moyo's OWN brand */

@source "../node_modules/@nyc-tron/ui/dist/components";
```

Choose an actual path resolvable from the consuming workspace; with pnpm
symlinks and emitted distributions, the source path may differ. The library
**does not** import, regenerate or overwrite an app's global CSS, reset tokens,
or install its own visual identity. On web, use the host's existing Tailwind v4
`theme.css` and `@source` setup. A consumer can have neubrutalist cards,
futuristic shapes, minimal Fluent-like surfaces or a completely new style.

Native platform controls *cannot* automatically accept every arbitrary CSS
utility; a native adapter maps supported semantic theme values to OS resources,
while RN-presentational controls are Tailwind/Uniwind customizable. Preserve
native accessibility, focus/hit geometry, and the OS's essential behaviors.

The default recipes need the semantic variables listed in
[Theme tokens](docs/THEME_TOKENS.md), defined for light and dark.

See [Architecture](docs/ARCHITECTURE.md), [Component inventory](docs/library/README.md),
[Source provenance](THIRD_PARTY_NOTICES.md), [v1 readiness record](docs/ROSTER.md).

## Responsive data and spreadsheet views

- `@nyc-tron/ui/components/data/DataTable` turns narrow-pane rows into
  labeled mobile record cards, with TanStack sorting still available.
- The spreadsheet grid (`SpreadsheetGrid`, a horizontally scrollable,
  touch-sized grid with a mobile stacked formula bar) moved to
  `@nitro-forge/editor-controls/SpreadsheetGrid` in D10.
- Read [Responsive tables](docs/RESPONSIVE_TABLES.md) for full contracts,
  optional measured dimensions, and physical-device validation gaps.

## Packages

| Package | Tier | What it is |
| --- | --- | --- |
| `@nyc-tron/core` | Supported | Pure layout and theme policies (navigation shell, folds, spatial, pane plan); no React or renderer imports |
| `@nyc-tron/geometry` | Supported | Corner-cut path geometry and standalone overlay placement; pure functions |
| `@nyc-tron/icons` | Supported | Original 24px outline/filled icon catalog with native and web renderers |
| `@nyc-tron/panes` | Supported | Master/Detail/Inspector host over `@nyc-tron/core/pane-plan` |
| `@nyc-tron/ui` | Supported | React Native components and independent per-component subpaths; inventory in `docs/api-surface.json` |
| `@nyc-tron/expo-controls` | Supported | Expo 59 SwiftUI/Compose picker, action menus, popovers and tooltips |
| `@nyc-tron/native-controls` | Supported | SwiftUI and Jetpack Compose instruments (ArcKnob, XYPad, Display P3 disc, video player) |
| `@nyc-tron/native-navigation` | Supported | Expo SDK 59 navigation rail: Material3 NavigationRail on Android, SwiftUI on iOS |
| `@nyc-tron/hardware-keys` | Supported | Hardware keyboard shortcuts: `UIKeyCommand` on iOS, unhandled `KeyEvent` listeners on Android, `document` keydown on web |
| `@nyc-tron/platform-services` | Supported; media decoding experimental | Haptics, document picking and sharing, audio session lifecycle, checkpoints, media decoding |
| `@nyc-tron/reserved-regions` | Supported | Fold and hinge geometry: Jetpack WindowManager on Android, `UIView.reservedRegions` on iOS 27.1+, Viewport Segments on web |
| `@nyc-tron/native-charts` | Experimental | Line, column and area charts: Swift Charts on iOS, Vico on Android |
| `@nyc-tron/windows-fluent` | Experimental | WinUI 3 NavigationView host-shell source plus a typed controller contract |
| `@nyc-tron/windows-fluent-fabric` | Experimental | WinUI 3 NavigationView as an RNW 0.85 Fabric XAML island (`TronNavigationView`) |
| `@nyc-tron/app-identity` | Stable (see D8 in [v1 decisions](docs/V1_DECISIONS.md)) | Node command-line tools: `nyc-tron-launcher-check` fails a launcher name wider than the measured label box; `nyc-tron-derive-icons` writes every launcher icon format from one 1024 px PNG. See [App identity](docs/APP_IDENTITY.md) |

The two Windows packages sit on the React Native 0.85 lane and cannot be
installed in the same app as the React Native 0.89 packages. See
[Support policy](docs/SUPPORT.md).

## Installing from a release

The packages are not on npm. Each tagged release (`v*`) attaches one `.tgz` per
package to a GitHub Release, plus a `SHA256SUMS` file. Pin the tarball URL
in the consuming app's `package.json`:

```text
https://github.com/mikevocalz/NYC-Tron-UI/releases/download/v<version>/nyc-tron-<name>-<version>.tgz
```

`<name>` is the package name without the `@nyc-tron/` scope, for example
`nyc-tron-reserved-regions-2.0.0.tgz` and
`nyc-tron-windows-fluent-fabric-2.0.0.tgz`. The
[release archive inventory](docs/v2/release-archives.md) lists all 21 archives.

For 2.0.0 (the URLs work once the v2.0.0 release is published):

```json
{
  "dependencies": {
    "@nyc-tron/core": "https://github.com/mikevocalz/NYC-Tron-UI/releases/download/v2.0.0/nyc-tron-core-2.0.0.tgz",
    "@nyc-tron/ui": "https://github.com/mikevocalz/NYC-Tron-UI/releases/download/v2.0.0/nyc-tron-ui-2.0.0.tgz",
    "@nyc-tron/panes": "https://github.com/mikevocalz/NYC-Tron-UI/releases/download/v2.0.0/nyc-tron-panes-2.0.0.tgz"
  }
}
```

Install only the packages you import. Sibling packages are peer dependencies,
because a tarball cannot fetch `@nyc-tron/*` from a registry: `@nyc-tron/panes`
needs `@nyc-tron/core` from the same release listed next to it. Workspace package
exports point at compiled `dist/*.js` and `dist/*.d.ts`. The isolated Windows
Fabric adapter also ships its typed native codegen source, which RNW needs when
building its host; it belongs in an RNW 0.85 app, separate from Expo 59.

Peers: `react` and `react-native` are required by `ui`, `panes` and
`native-controls`. `panes` also needs `zustand`. `native-controls` needs
`expo` and `@expo/ui` (it is an Expo module with SwiftUI and Compose views).
`expo-controls` needs `expo`, `@expo/ui` and `zustand`.
In `ui`, every peer except `react` and `react-native` is optional and only
needed by the subpaths that import it; importing `Button` pulls none of them.
[packages/ui/README.md](packages/ui/README.md) lists which subpaths need
which optional peer.

To check the tarballs before pinning them, download them with the release's
`SHA256SUMS` and verify:

```sh
gh release download v2.0.0 --repo mikevocalz/NYC-Tron-UI \
  -p SHA256SUMS -p 'nyc-tron-core-*.tgz' -p 'nyc-tron-ui-*.tgz'
shasum -a 256 -c SHA256SUMS --ignore-missing
```

`--ignore-missing` skips the packages you did not download. pnpm records each
tarball's integrity hash in the lockfile on first install, so later installs
fail if a release asset changes.

Upgrading from v1.0.0-rc.3 or `v0.1.0-alpha.4`: see [Migration](docs/MIGRATION.md).

App icons and launcher names: [App identity](docs/APP_IDENTITY.md) covers the
icon tool and the launcher label check you can run on your own app config.

### Add NYC-Tron UI to an Expo app

Both paths use one command with the release tarball URLs. `<v>` is the
release version without the leading `v`:

```sh
npm install --allow-remote=all \
  https://github.com/mikevocalz/NYC-Tron-UI/releases/download/v<v>/nyc-tron-core-<v>.tgz \
  https://github.com/mikevocalz/NYC-Tron-UI/releases/download/v<v>/nyc-tron-ui-<v>.tgz
```

npm 12 refuses remote tarballs unless `--allow-remote` permits them; npm 11
ignores the flag. Do not use `npx expo install` with tarball URLs: with
Expo CLI 58 and npm 12 it fails with `EALLOWREMOTE` and writes an
`"undefined"` key into `package.json`.

**New app.** `npx create-expo-app@5.0.0 my-app --template blank-typescript@59.0.5`,
run the command above in `my-app`, then render a component:

```tsx
import { Button } from "@nyc-tron/ui/components/Button";

export default function App() {
  return <Button title="Hello" onPress={() => {}} />;
}
```

**Existing app.** Use an Expo SDK 59 app. The install checks use
`default@59.0.5` and `blank-typescript@59.0.5`, both with React Native 0.89.1.
Run the same install command and add a screen importing from `@nyc-tron/ui`.
With Expo Router's `NativeTabs`, add a `NativeTabs.Trigger` for the screen on
iOS and Android. The web layout needs no change. Keep the default template's
gesture handler. A separate [minimum peer check](.github/workflows/gesture-handler-floor.yml)
exercises 3.3.x on SDK 59.

**Desktop app (Spark or React Native Windows).** Spark 0.0.11 ships React
Native 0.83.10 and React Native Windows 0.85 ships 0.85.3, below
`@nyc-tron/ui`'s `react-native >=0.88` floor. The desktop lanes are below
ui's React Native floor; only components on the lane's
[support list](docs/SUPPORT.md#desktop-support-list) are supported. Add this
override to the app's `package.json`, then run the same command:

```json
"overrides": { "@nyc-tron/ui": { "react-native": "$react-native" } }
```

The override applies only to `@nyc-tron/ui`'s `react-native` peer and
points it at the app's own `react-native` dependency. Do not use
`--legacy-peer-deps`, which drops every peer check in the tree.

`@nyc-tron/ui` needs no config plugin. Native projects come from
`npx expo prebuild` (or `npx expo run:ios` / `run:android`, which prebuild
first); no native file is edited by hand. The
[install-paths workflow](.github/workflows/install-paths.yml) runs both paths
on clean runners for web, the iOS simulator and the Android emulator, and the
desktop install in the Spark and React Native Windows lanes, where the native
app renders `Button`.

### macOS through Spark: three ways to run

The AppKit lane follows Legend Spark's model
([overview](https://legend.so/spark/overview/)). Spark 0.0.11 requires Expo
55.0.32 and React Native 0.83.10, so `@nyc-tron/ui` (React Native `>=0.88`)
installs only with the scoped override above, and only the components in the
[desktop support list](docs/SUPPORT.md#desktop-support-list) are supported.

| Mode | Command | Use it when |
|---|---|---|
| Prebuilt Spark Runner, Fast Refresh | `npm run macos` (`spark dev`) | The app uses only JavaScript and the native modules Spark's Runner already contains. No Xcode build. |
| Custom development build | `npx --no-install spark build --dev --platform macos` | The app adds native modules such as `@nyc-tron/macos-appkit`, helper executables or URL/document associations. Still served by Metro with Fast Refresh. |
| Standalone app | `npm run build`, then `npm run package` to sign and notarize | Release: JavaScript embedded, only the native modules production needs. |

Spark checks the project's native requirements against the selected runtime
and offers to build a development runtime instead of loading an
incompatible one. Native settings come from `desktop.config.json` and config
plugins; [examples/macos-appkit/spark](examples/macos-appkit/spark) commits no
`macos/` project.

## Licensing

NYC-Tron's original code is MIT, `Copyright (c) 2026 NYC-Tron UI
contributors` ([LICENSE](LICENSE)). Ported files keep their upstream license
and header; [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) lists them, and
upstream license texts ship with the affected package under `licenses/` or
`third-party/`, as listed by its manifest.

`@nyc-tron/platform-services` depends on `mediabunny` 1.66.8, unmodified,
which is MPL-2.0. Its license text ships at
`packages/platform-services/third-party/mediabunny/LICENSE`, and
THIRD_PARTY_NOTICES.md gives the source location. An app that distributes
Mediabunny code must retain its notices and source-availability statement. The owner's sign-off that
this satisfies MPL-2.0 for tarball distribution is a release gate in
[v1.0.0 decisions](docs/V1_DECISIONS.md) D2.

Maintainers: `pnpm pack:release` builds and packs the workspace packages into
`release-packs/`. The release workflow assembles the 21 archives listed in the
[release archive inventory](docs/v2/release-archives.md): freshly packed
workspace archives, the core and UI archives installed by the kitchen-sink job,
and the Windows Fabric and AppKit archives installed by their native acceptance
jobs. It waits for the source, browser, installed-tarball consumer, iOS/Android
native, desktop and reference-flow gates at the same candidate, refuses
mismatched versions, and never replaces an existing release. Complete the
recorded conditions in [v1.0.0 decisions](docs/V1_DECISIONS.md) before tagging
or running the release workflow.

## Development

```bash
corepack enable
corepack pnpm install --frozen-lockfile
corepack pnpm test
corepack pnpm typecheck
corepack pnpm packcheck
```

TypeScript now emits ESM and declarations under each package's `dist/`, and
`packcheck` verifies every subpath resolves to compiled output and that no
package root imports an optional peer. `verify` also checks export keys and the
reachable public declaration graph, packs the workspace packages, and checks
the tarball contents. Intentional API changes require an explicit, reviewed
snapshot update; the normal check never rewrites a baseline. Commands for both
the workspace and isolated Windows snapshots are in
[release-gate evidence](internal/completion/reports/V1-RELEASE-GATES.md#public-api-gate).

The installed-consumer workflow also exercises real React Native Web against
freshly installed archives. Native compile and runtime evidence is tracked
separately in `native-controls-port.yml`, `winui-native.yml`, `winui-fabric.yml`
and the linked reports. A package or compile result only proves that named gate;
it does not establish complete device or screen-reader acceptance.

Repository tooling needs Node `>=24.19.0` (root `package.json` `engines`).
