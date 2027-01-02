# Installation: package selection, releases and source components

## Choose a distribution first

| Distribution | Availability | Use it for |
| --- | --- | --- |
| Published release archives | GitHub Releases; choose a compatible published version | Pinned repeatable consumers |
| Source version 2.0.0 | Candidate; stable publication requires the exact owner approval and archive verification | Qualified preview/test hosts only |
| Source registry | Eligible components at a pinned repository revision | App-owned component source, manual upgrades |
| OpenUI adapter 0.1.0 | Independent preview in PR #131; no published archive | Experimental AI chat with matching v2 UI peer and actual host qualification |

Tron is not on npm. Do not run `npm install @nyc-tron/ui` against the public
registry or assume a tag/candidate is published. Verify the named assets and
checksums on [GitHub Releases](https://github.com/mikevocalz/NYC-Tron-UI/releases).
The stable v2 release inventory remains 21 archives; OpenUI is not archive 22.

## Choose your packages

Start with `core` + `ui` for a themed React Native application. `core` alone
is useful for pure layout/theme policies. Additional packages are independent
but may have required sibling and external peers; read their own README and
manifest. All sibling archives must match the chosen release. The following
is a selector, not a claim that each package ships in every version.

| Need | Package(s), in addition to required peers |
| --- | --- |
| Buttons, cards, fields, overlays, tables | `@nyc-tron/ui` |
| Themes, folds, pane and navigation policies | `@nyc-tron/core` |
| Corner-cut paths and overlay geometry | `@nyc-tron/geometry` |
| Icons | `@nyc-tron/icons` (check SVG peer) |
| Master/detail/inspector layout | `@nyc-tron/panes` + core + Zustand |
| SwiftUI/Compose controls, instruments | `@nyc-tron/expo-controls`, `@nyc-tron/native-controls` |
| Native navigation rail, hardware keys, fold geometry | `@nyc-tron/native-navigation`, `@nyc-tron/hardware-keys`, `@nyc-tron/reserved-regions` — only needed adapters |
| Native charts | `@nyc-tron/native-charts` (experimental) |
| Haptics, picking/sharing, audio session | `@nyc-tron/platform-services` |
| Windows or macOS | Isolated `windows-fluent` / `windows-fluent-fabric` / `macos-appkit` hosts; see [support policy](SUPPORT.md) |
| XR | v2 candidate `spatial` + only applicable `spatial-visionos`, `spatial-quest`, `spatial-pico`, `spatial-android-xr` adapters; consult exact platform evidence |
| NitroUI | Independent `@nyc-tron/nitro-layouts` host; consult [NitroUI foundation](v2/nitro-foundation.md) |
| Launcher tooling | `@nyc-tron/app-identity` |
| Editor UI | Separate `@nitro-forge/editor-controls`; engine packages only if used |
| Generative chat | Optional `@nyc-tron/openui` preview, built from source with v2 peers; see [OpenUI](../integrations/openui/README.md) |

The v2 workspace targets React Native 0.89.1 and Expo SDK 59 only. Native adapters may require
a development build and exact peer ranges. Windows RNW 0.85, the isolated
AppKit host, QNX and spatial adapters are not interchangeable with this lane.

## Install a published archive

In the app workspace, use the exact same-version URLs. For the documented
rc.3 release:

```sh
pnpm add https://github.com/mikevocalz/NYC-Tron-UI/releases/download/v2.0.0/nyc-tron-core-2.0.0.tgz https://github.com/mikevocalz/NYC-Tron-UI/releases/download/v2.0.0/nyc-tron-ui-2.0.0.tgz
```

For npm 12, substitute `npm install --allow-remote=all`; for eligible Bun
hosts, use `bun add` with the same URLs and verify peer resolution and native
build. Do not use `expo install` for remote tarball URLs or disable peer
validation. Use Expo's native dependency tooling for any compatible external
native peers. Commit the consuming app's lockfile. To add panes, for example,
install the matching `nyc-tron-panes-1.0.0-rc.3.tgz` from that release and
check its Zustand peer.

Verify downloaded assets against the release's SHA256SUMS before trusting them.
See [README checksum instructions](../README.md#installing-from-a-release).

## Import only what you use

```tsx
import { Button } from "@nyc-tron/ui/components/Button";
import { Card } from "@nyc-tron/ui/components/Card";
import { DataTable } from "@nyc-tron/ui/components/data/DataTable";
```

A package install downloads the package; a component subpath limits the
reachable JS dependency graph. It does not split the physical archive. A
bundler's actual output and native binary contents must be measured. Basic
components do not import the optional charts, editors, native adapters or
OpenUI engine. The [UI peer table](../packages/ui/README.md#peer-dependencies)
lists which subpaths require extra dependencies. Check the
[public component index](../agent-index/components.json) for exact import paths.

## Alternative: copy source with shadcn

If you want only a few eligible components as app-owned source, merge the
registry entry from [components.json](../components.json) into your own
configuration, keeping existing aliases:

```sh
npx shadcn@4.23.0 add @nyc-tron/Button @nyc-tron/layout/Divider
```

The default registry follows main; pin it to an immutable commit for
reproducibility. Review [registry exclusions](../registry-excluded.json),
dependency files, license notices and the actual generated import path.
Add the copied files to your theme's CSS source scan. Copied source does not
receive automatic package updates. This is distinct from the API documentation
registry and from the OpenUI model component registry.

## Style the app

Follow the [styling guide](STYLING.md). An existing app owns its tokens and
may use its own styling library where the component's style contract permits.
Do not assume that installing the UI package automatically configures a CSS
pipeline or that a style library automatically resolves semantic classes.

## Add OpenUI only for generative chat

Do not add it to normal apps, and do not install it against rc.3. The
[preview guide](../integrations/openui/README.md) explains building a matching
v2 core/UI pair plus the adapter, adding it to the authorized server and chat
client, and applying the same theme. Actual build and device acceptance remain
separate gates.

For native spatial generative UI, see [OpenUI spatial](../integrations/openui-spatial/README.md) and [Viro](../integrations/openui-viro/README.md). The native preview uses an isolated Expo SDK 59 / RN 0.89 build against the pinned Viro fork; follow its source-build instructions rather than substituting the registry package.

For duplex conversation and provider adapters, follow the [multimodal guide](../integrations/openui-spatial/MULTIMODAL.md). Install only the isolated previews required by the host. Native voice needs a development build with React Native Audio API, not Expo Go.
