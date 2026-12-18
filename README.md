# NYC-Tron UI

**Themeable, independently maintained UI for React Native and Expo on iOS, Android and web, with isolated Windows and macOS adapters under native acceptance.**

This library is extracted from the NYC-MON / NeonBlade UI work and the
independent layout work in NYC-MON, Moyo Learn, the universal spatial starter and
Nitro Forge. **The app owns the theme; NYC-Tron owns accessible component behavior
and documented platform contracts.** No NYC-MON palette is imposed on consumers.

> **Source version 2.0.0** is pending archive verification and owner approval.
> Check [GitHub Releases](https://github.com/mikevocalz/NYC-Tron-UI/releases) for published downloads.
> The latest v1 tag is [v1.0.0-rc.3](https://github.com/mikevocalz/NYC-Tron-UI/tree/v1.0.0-rc.3).
> The [v2 release](docs/v2/release-archives.md) requires 21 verified archives
> and SHA256SUMS. Packages ship through GitHub Releases and remain private on npm.
> [Expo 59 tests](docs/v2/expo59-adapter-qualification.md) run separately from
> the default Expo 58 workspace. [NitroUI](docs/v2/nitro-foundation.md) stays
> a separate host. Editor controls ship from Nitro Forge under
> [D10](docs/V1_DECISIONS.md#d10-editor-controls-move-to-nitro-forge).

## Start here — install only what you need

Tron is a modular React Native component library, **not a required app
framework**. Choose the release compatible with the host, then choose its
packages and import individual component subpaths.

| I want to… | Install / read |
| --- | --- |
| Build an ordinary app | `@nyc-tron/core` (theme and layout) + `@nyc-tron/ui` (general components) |
| Add only a few components | Install the UI package and use component subpaths, or [copy eligible source components](#copy-components-with-shadcn) |
| Add adaptive panes, native controls or charts | Add only the corresponding packages and required peers; see [package selector](docs/INSTALLATION.md#choose-your-packages) |
| Use my own brand, styling library or design tokens | [Styling guide](docs/STYLING.md) |
| Stream AI-generated UI in chat | Optional [OpenUI preview](integrations/openui/README.md) — source only, not a released package |
| Build an editor | Use `@nitro-forge/editor-controls` in addition to needed Tron UI packages |

### Quick install: published prerelease

For an existing compatible RN 0.88 / Expo 58 host, use the documented v1 rc.3
release archives (confirm the assets on the [release page](https://github.com/mikevocalz/NYC-Tron-UI/releases/tag/v1.0.0-rc.3)):

```sh
pnpm add \
  https://github.com/mikevocalz/NYC-Tron-UI/releases/download/v1.0.0-rc.3/nyc-tron-core-1.0.0-rc.3.tgz \
  https://github.com/mikevocalz/NYC-Tron-UI/releases/download/v1.0.0-rc.3/nyc-tron-ui-1.0.0-rc.3.tgz
```

Use the same URLs with `npm install --allow-remote=all` on npm 12. A Bun
consumer may use `bun add` with those URLs after confirming its peer and
native build compatibility. The repository's own qualified toolchain remains
pnpm. Do not install these private packages by bare npm names or mix releases.
See the [complete install guide](docs/INSTALLATION.md) for checksum verification,
host requirements, source installs and additional packages.

```tsx
import { Button } from "@nyc-tron/ui/components/Button";

export function Welcome() {
  return <Button title="Continue" onPress={() => { /* app action */ }} />;
}
```

The download includes the selected package's distribution files; subpath
imports keep unrelated components and optional peers outside the reachable
module graph. A subpath is not a separately downloaded package.

### Styling is app-owned

The default recipes use semantic Tailwind v4 + Uniwind classes. The host
can provide its own colors, fonts, radii, spacing, dark mode and motion.
Supported React Native `style` props and `unstyled` variants allow custom
presentation. Unistyles can be evaluated through those style props or its
third-party wrappers; **complete class-free Unistyles parity is not currently
qualified**. Tron does not require Unistyles, and adding it does not resolve
Tron's existing class recipes. See the [styling guide](docs/STYLING.md) for
exact choices and limitations.

## Documentation and examples

The [documentation app](website/README.md) builds a page for every exported
component, with generated props, examples, accessibility notes and platform
records. Run it locally with `npm --prefix website ci --ignore-scripts`,
`npm --prefix website run build`, then `npm --prefix website start`. Its
stability labels follow the owner-confirmed manifest
([docs/library/README.md](docs/library/README.md#owner-confirmed-labels)).

## For AI agents

Coding agents should start at [llms.txt](llms.txt), a short index in the
[llms.txt](https://llmstxt.org/) format that links one text file per component
group under [llms/](llms/). [llms-full.txt](llms-full.txt) holds every component
and guide in one file. [registry/components.json](registry/components.json) is
the machine-readable index (schema: [registry/schema.json](registry/schema.json)):
one item per public component export with its import statement, props summary,
minimal example, accessibility notes, proposed stability and recorded platform
status. The registry indexes package imports; it is not a copy-in source
registry. The agent rules are in
[skills/nyc-tron-ui/SKILL.md](skills/nyc-tron-ui/SKILL.md).

All of these files are generated from `docs/library/components.json` and the
documentation catalog. After an inventory change, install the docs tooling and
regenerate them:

```sh
npm --prefix website ci --ignore-scripts
node tooling/llms.mjs --write
```

CI runs `node tooling/llms.mjs --check` and fails when the committed copies are
stale.

## Copy components with shadcn

The [source registry](r/registry.json) lets an app own a copy of a component.
For updates through versioned packages, use the release archives instead.
The [package index](registry/components.json) remains the reference for public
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

## Generative UI integration preview

The optional [`@nyc-tron/openui` adapter](integrations/openui/README.md)
uses upstream OpenUI Lang and React Lang 1.3.1, **not the stock OpenUI visual
kit or a fork of its engine**. It maps the stream to Tron's own Card,
StatCard, Badge and Button, plus React Native text and layout. The existing
application theme, transport, model, state, permissions and navigation
remain authoritative.

```text
Application AI endpoint -> OpenUI Lang deltas -> @nyc-tron/openui
                                                -> Tron component registry
                                                -> app theme / platform view
```

The preview has three independent entry points: `/schema` for the backend,
`/StreamingResponse` for chat messages and `/library` for the client registry.
The host owns the allowlist and must authorize any action. No AI renderer is
added to core or UI package dependencies.

**Availability:** preview PR #131, source-built alongside v2 core/UI,
not a published tarball. Its peer range requires UI 2.x (not v1 rc.3).
It remains outside the 21-archive v2 release inventory. See the
[build and install walkthrough](integrations/openui/README.md) and
[demo](integrations/openui/DEMO.md). Charts, tables, forms, maps and XR
are future registry entries, not claimed preview capabilities.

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
`@nitro-forge/editor-controls/<path>`; [MIGRATION.md](docs/MIGRATION.md#editor-controls-moved-to-nitro-forge-d10)
lists the three paths that stayed in Tron under `components/shell`. Both
changes shipped in v1.0.0-rc.3. rc.2 still has the old
`components/forge/*` paths and not the `components/shell/precision*` ones.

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

See the [styling choices and Unistyles limitations](docs/STYLING.md),
[Architecture](docs/ARCHITECTURE.md), [Component ownership](docs/COMPONENT_OWNERSHIP.md),
[Source provenance](THIRD_PARTY_NOTICES.md), [Readiness](docs/ROSTER.md).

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
| `@nyc-tron/expo-controls` | Supported | Expo 58 SwiftUI/Compose picker, action menus, popovers and tooltips |
| `@nyc-tron/native-controls` | Supported | SwiftUI and Jetpack Compose instruments (ArcKnob, XYPad, Display P3 disc, video player) |
| `@nyc-tron/native-navigation` | Supported | Expo SDK 58 navigation rail: Material3 NavigationRail on Android, SwiftUI on iOS |
| `@nyc-tron/hardware-keys` | Supported | Hardware keyboard shortcuts: `UIKeyCommand` on iOS, unhandled `KeyEvent` listeners on Android, `document` keydown on web |
| `@nyc-tron/platform-services` | Supported; media decoding experimental | Haptics, document picking and sharing, audio session lifecycle, checkpoints, media decoding |
| `@nyc-tron/reserved-regions` | Supported | Fold and hinge geometry: Jetpack WindowManager on Android, `UIView.reservedRegions` on iOS 27.1+, Viewport Segments on web |
| `@nyc-tron/native-charts` | Experimental | Line, column and area charts: Swift Charts on iOS, Vico on Android |
| `@nyc-tron/windows-fluent` | Experimental | WinUI 3 NavigationView host-shell source plus a typed controller contract |
| `@nyc-tron/windows-fluent-fabric` | Experimental | WinUI 3 NavigationView as an RNW 0.85 Fabric XAML island (`TronNavigationView`) |
| `@nyc-tron/app-identity` | Stable (see D8 in [v1 decisions](docs/V1_DECISIONS.md)) | Node command-line tools: `nyc-tron-launcher-check` fails a launcher name wider than the measured label box; `nyc-tron-derive-icons` writes every launcher icon format from one 1024 px PNG. See [App identity](docs/APP_IDENTITY.md) |

The two Windows packages sit on the React Native 0.85 lane and cannot be
installed in the same app as the React Native 0.88 packages. See
[Support policy](docs/SUPPORT.md).

## Installing from a release

The packages are not on npm. Each tagged release (`v*`) attaches one `.tgz` per
package to a GitHub Release, plus a `SHA256SUMS` file. Pin the tarball URL
in the consuming app's `package.json`:

```text
https://github.com/mikevocalz/NYC-Tron-UI/releases/download/v<version>/nyc-tron-<name>-<version>.tgz
```

`<name>` is the package name without the `@nyc-tron/` scope, for example
`nyc-tron-reserved-regions-1.0.0.tgz` and
`nyc-tron-windows-fluent-fabric-1.0.0.tgz`.

For the documented published prerelease v1.0.0-rc.3 (confirm the assets on its release page):

```json
{
  "dependencies": {
    "@nyc-tron/core": "https://github.com/mikevocalz/NYC-Tron-UI/releases/download/v1.0.0-rc.3/nyc-tron-core-1.0.0-rc.3.tgz",
    "@nyc-tron/ui": "https://github.com/mikevocalz/NYC-Tron-UI/releases/download/v1.0.0-rc.3/nyc-tron-ui-1.0.0-rc.3.tgz",
    "@nyc-tron/panes": "https://github.com/mikevocalz/NYC-Tron-UI/releases/download/v1.0.0-rc.3/nyc-tron-panes-1.0.0-rc.3.tgz"
  }
}
```

Install only the packages you import. Sibling packages are peer dependencies,
because a tarball cannot fetch `@nyc-tron/*` from a registry: `@nyc-tron/panes`
needs `@nyc-tron/core` from the same release listed next to it. Workspace package
exports point at compiled `dist/*.js` and `dist/*.d.ts`. The isolated Windows
Fabric adapter also ships its typed native codegen source, which RNW needs when
building its host; it belongs in an RNW 0.85 app, separate from Expo 58.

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
gh release download v1.0.0-rc.3 --repo mikevocalz/NYC-Tron-UI \
  -p SHA256SUMS -p 'nyc-tron-core-*.tgz' -p 'nyc-tron-ui-*.tgz'
shasum -a 256 -c SHA256SUMS --ignore-missing
```

`--ignore-missing` skips the packages you did not download. pnpm records each
tarball's integrity hash in the lockfile on first install, so later installs
fail if a release asset changes.

Upgrading from `v0.1.0-alpha.4`: see [Migration](docs/MIGRATION.md).

App icons and launcher names: [App identity](docs/APP_IDENTITY.md) covers the
icon tool and the launcher label check you can run on your own app config.

### Add NYC-Tron UI to an Expo app

Both paths use one command with the release tarball URLs. This example uses the documented rc.3 prerelease:

```sh
npm install --allow-remote=all \
  https://github.com/mikevocalz/NYC-Tron-UI/releases/download/v1.0.0-rc.3/nyc-tron-core-1.0.0-rc.3.tgz \
  https://github.com/mikevocalz/NYC-Tron-UI/releases/download/v1.0.0-rc.3/nyc-tron-ui-1.0.0-rc.3.tgz
```

npm 12 refuses remote tarballs unless `--allow-remote` permits them; npm 11
ignores the flag. Do not use `npx expo install` with tarball URLs: with
Expo CLI 58 and npm 12 it fails with `EALLOWREMOTE` and writes an
`"undefined"` key into `package.json`.

**New app.** `npx create-expo-app@latest my-app --template blank-typescript`,
run the command above in `my-app`, then render a component:

```tsx
import { Button } from "@nyc-tron/ui/components/Button";

export default function App() {
  return <Button title="Hello" onPress={() => {}} />;
}
```

**Existing app.** Run the same command in the app and add a screen that
imports from `@nyc-tron/ui`. The command changes only `package.json` and
`package-lock.json`. If the app uses Expo Router's `NativeTabs` (the default
SDK 58 template does), a new route file is not shown on iOS and Android until
the tab layout has a `NativeTabs.Trigger` for it; that is app code, not
something the install does. The web layout needs nothing. An app from the default Expo SDK 58 template keeps the
`react-native-gesture-handler` 3.3.x that Expo pins: from this commit,
`@nyc-tron/ui` declares the optional peer `>=3.3.0 <4`
([V1_DECISIONS](docs/V1_DECISIONS.md) D5, decision 1). The `v1.0.0-rc.1`
tarballs still declare `>=3.4.0 <4` and fail this step with `ERESOLVE`; with
them, run `npx expo install react-native-gesture-handler@^3.4.0` first.

**Desktop app (Spark or React Native Windows).** Spark 0.0.3 ships React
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
([overview](https://legend.so/spark/overview/)). Spark 0.0.3 requires Expo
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

`@nyc-tron/platform-services` depends on `mediabunny` 1.65.2, unmodified,
which is MPL-2.0. Its license text ships at
`packages/platform-services/third-party/mediabunny/LICENSE`, and
THIRD_PARTY_NOTICES.md gives the source location. An app that distributes
Mediabunny code must retain its notices and source-availability statement. The owner's sign-off that
this satisfies MPL-2.0 for tarball distribution is a release gate in
[v1.0.0 decisions](docs/V1_DECISIONS.md) D2.

Maintainers: `pnpm pack:release` builds and packs the fourteen workspace
packages into `release-packs/`. The release workflow retains the two additional
Windows Fabric and AppKit archives installed by their native acceptance jobs,
for sixteen archives total. It waits for the source, browser, installed-tarball
consumer, iOS/Android native, desktop and reference-flow gates at the same
candidate, refuses mismatched versions, and never replaces an existing release.
Complete the recorded conditions in [v1.0.0 decisions](docs/V1_DECISIONS.md)
before tagging or running the release workflow.
The [rc.2 checklist](docs/completion/reports/RC2-RELEASE-CHECKLIST.md) records
the preparation, remaining checks and rollback conditions for that candidate.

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
[release-gate evidence](docs/completion/reports/V1-RELEASE-GATES.md#public-api-gate).

The installed-consumer workflow also exercises real React Native Web against
freshly installed archives. Native compile and runtime evidence is tracked
separately in `native-controls-port.yml`, `winui-native.yml`, `winui-fabric.yml`
and the linked reports. A package or compile result only proves that named gate;
it does not establish complete device or screen-reader acceptance.

Repository tooling needs Node `>=24.19.0` (root `package.json` `engines`).
