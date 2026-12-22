# Changelog

## [2.0.0] - 2026-12-19

### Added

- Initial release of NYC-Tron UI. Button, Card, and TextField are stable through both the UI entry point and their individual imports. All other component exports are preview.
- Choose the packages your app needs from 21 GitHub release archives. Check each download against `SHA256SUMS`.
- Use the [component catalog](docs/library/README.md) to check import paths, platform coverage and evidence before choosing a preview component.

### Changed

- The repository no longer installs `react-native-skia` or `expo-linear-gradient` for development or the native example; nothing in it imports them. Package peer ranges and runtime dependencies are unchanged.
- Development, example and test dependencies move to the newest patch or minor release on their current major, including Expo SDK 59.0.5, TypeScript 7.1.2, pnpm 12.30.1, Playwright 1.66.1 and React Native Windows 0.85.4. Package peer ranges are unchanged. [Support](docs/SUPPORT.md#dependency-refresh-2026-12-21) lists each version and every hold.
- The browser test suites and the documentation site move to react-native-web 0.22.0, the version the kitchen sink already uses. [Support](docs/SUPPORT.md#react-native-web-022) lists what 0.22 changes here.
- On react-native-web 0.22, web controls write only the ARIA states their role allows (`aria-pressed` for toggle buttons, `aria-current` for the current row or drawer destination), one Escape still closes only the focused dialog, popover or sheet, and a confirmation's initial focus no longer lands on its destructive button. [Support](docs/SUPPORT.md#react-native-web-022) lists each change. Native platforms are unchanged.
- The documentation site's Storybook moves to Storybook 11 and Vite 8, and the on-device Storybook example to React Native Storybook 11, whose built-in Controls replace `@storybook/addon-ondevice-controls`. [Support](docs/SUPPORT.md#storybook-11-and-vite-8) lists the changes.
- `@nyc-tron/nitro-layouts` builds against NitroUI 0.7.0 (`nitro-ui-renderer` and `nitro-ui-runtime`, from 0.3.0), and the layouts consumer script scaffolds a NitroUI 0.7.0 app. The workspace still resolves a single `nitro-core`, `1.0.0-nightly.145.g8bde43445887`. Its exports and generated Nitro bindings are unchanged.
- The React Native Windows lane compiles with TypeScript 7.1.2 and the AppKit (Spark) lane with TypeScript 6.0.3, both from 5.9.3. Expo 55's CLI in the Spark lane needs the TypeScript JavaScript API, which TypeScript 7 does not have. Both lanes keep `@react-native-community/cli` 20, the major that React Native Windows 0.85.4 and `expo-desktop` 1.0.6 depend on, and stay on React Native 0.85 and 0.83 until React Native Windows and React Native macOS publish newer releases.
- Development and example installs use `@expo/ui` 59.0.4 (from 59.0.0); peer ranges stay `^59.0.0`. The [Expo UI coverage report](docs/library/expo-ui-coverage.json) now tracks 223 exports, including its nine new Jetpack Compose exports: the modal and permanent navigation drawers, their sheets and `NavigationDrawerItem` map to `CollapsibleDrawer`; the dismissible drawer, its sheet and `ListDetailPaneScaffold` are recorded as missing; `BackHandler` is upstream host infrastructure.
- On the web, a pressable `ListItem`, an expanded `NavigationRail` tab and an expanded `CollapsibleDrawer` destination take their accessible name from their visible text instead of an `aria-label`, so the name contains what is shown (WCAG 2.5.3 Label in Name). iOS and Android keep the explicit label, and a collapsed rail or compact drawer keeps it everywhere.

[2.0.0]: https://github.com/mikevocalz/NYC-Tron-UI/releases/tag/v2.0.0
