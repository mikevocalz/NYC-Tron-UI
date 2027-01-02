# Migration

Move an app to 2.0.0 from a v1 prerelease or from 0.1.0-alpha.4: install URLs, Expo SDK 59, the editor-control import change and what stays yours.

## Upgrade to 2.0.0

No public export key was removed or renamed between v1.0.0-rc.3 and 2.0.0. Some subpaths gained extra platform conditions; existing targets are unchanged.

Change every `@nyc-tron/*` package in the same commit. Sibling packages are peer dependencies resolved from tarballs, so mixing 1.x and 2.0.0 tarballs is untested. Verify the new tarballs against the v2.0.0 `SHA256SUMS` as shown in the [README](../README.md#installing-from-a-release). Your package manager records new integrity hashes in the lockfile.

Replace the tag and the version in every tarball URL:

```diff
- https://github.com/mikevocalz/NYC-Tron-UI/releases/download/v1.0.0-rc.3/nyc-tron-ui-1.0.0-rc.3.tgz
+ https://github.com/mikevocalz/NYC-Tron-UI/releases/download/v2.0.0/nyc-tron-ui-2.0.0.tgz
```

## Move the app to Expo SDK 59

2.0.0 targets Expo SDK 59 with React Native 0.89.1. The Expo-facing packages now require `expo` and `@expo/ui` `^59.0.0` where they declare them: `expo-controls`, `native-controls`, `native-navigation`, `native-charts` (optional), `hardware-keys`, `platform-services` and `reserved-regions`. `platform-services` also moves its optional `expo-file-system` peer to `^59.0.0`. Upgrade the app to SDK 59 before installing the 2.0.0 tarballs.

## New optional peers

No required peer was added. These optional peers are new, and only the subpaths that import them need them:

- `@nyc-tron/ui`: `@tanstack/react-form` `^1.33.6`, `solito` `^5.0.0`, `expo-image` `^59.0.0` and `next` `^16.5.3`. [packages/ui/README.md](../packages/ui/README.md) lists which subpaths need which optional peer.
- `@nyc-tron/native-controls`: `@nyc-tron/ui`, `zustand` `^5.0.0` and `react-native-svg` `>=15.16.1 <16`.
- `@nyc-tron/native-charts`: `react-native-svg` `>=15.16.1 <16`.

## Editor controls moved to Nitro Forge (D10)

This applies when you upgrade from v1.0.0-rc.2 or earlier. From v1.0.0-rc.3, `@nyc-tron/ui` no longer ships the 453 `components/forge/*` subpaths. The owner moved the editor controls to `@nitro-forge/editor-controls` in [Nitro Forge](https://github.com/mikevocalz/nitro-forge) ([decision D10](V1_DECISIONS.md#d10-editor-controls-move-to-nitro-forge)).

The rule is `@nyc-tron/ui/components/forge/<path>` to `@nitro-forge/editor-controls/<path>` for 450 subpaths. Three stayed in Tron under `components/shell`:

- `@nyc-tron/ui/components/forge/inputs/precision` is now `@nyc-tron/ui/components/shell/precision`.
- `@nyc-tron/ui/components/forge/inputs/precision-scrubber-model` is now `@nyc-tron/ui/components/shell/precision-scrubber-model`.
- `@nyc-tron/ui/components/forge/inputs/PrecisionScrubber` is now `@nyc-tron/ui/components/shell/PrecisionScrubber`.

[docs/library/editor-controls-migration.json](library/editor-controls-migration.json) lists all 453 removed subpaths with their replacements. Twenty general subpaths were added to `@nyc-tron/ui` at the same time, listed in D10. No other import path changed.

### Find the imports to change

Search the app for the old prefix, then change each import:

```sh
grep -rn "@nyc-tron/ui/components/forge/" src
```

### Change each import

Replace the prefix and keep the rest of the path:

```diff
- import { LevelFader } from "@nyc-tron/ui/components/forge/audio/LevelFader";
+ import { LevelFader } from "@nitro-forge/editor-controls/audio/LevelFader";
```

### Add Nitro Forge's package

Add `@nitro-forge/editor-controls` to the app's dependencies, alongside `@nyc-tron/ui` (Forge's package imports Tron's general UI, so both are needed). Apps that render the Skia-based canvas and ink controls install `react-native-skia` for Forge's package; `@nyc-tron/ui` no longer declares it, nor `expo-linear-gradient`.

## From 0.1.0-alpha.4

Apart from the D10 removal above, no export key of any package was removed or retargeted between v0.1.0-alpha.4 and 2.0.0. 2.0.0 adds 80 export keys to `@nyc-tron/ui` (301 at alpha.4, of which 212 were `components/forge/*`; 169 at 2.0.0), plus the five spatial packages listed in the [release archive inventory](v2/release-archives.md). This comparison covers export keys only, not the component props or function signatures behind unchanged keys.

## What stays yours

Your app’s Zustand stores, imperative refs, authored navigation shell, window dimensions and XR scene geometry remain yours. An upgrade is not permission to change them.

## Deprecations

Existing theme aliases remain accepted. A deprecation must name its replacement and migration path before removal. Stable API removal or type changes require a major release and an owner decision.

## License

NYC-Tron original code is MIT. Ported files keep their upstream licenses, listed in [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md). If you bundle `@nyc-tron/platform-services`, keep the `mediabunny` MPL-2.0 notice.
