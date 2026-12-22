# Changelog

## [2.0.0] - 2026-12-19

### Added

- Initial release of NYC-Tron UI. Button, Card, and TextField are stable through both the UI entry point and their individual imports. All other component exports are preview.
- Choose the packages your app needs from 21 GitHub release archives. Check each download against `SHA256SUMS`.
- Use the [component catalog](docs/library/README.md) to check import paths, platform coverage and evidence before choosing a preview component.

### Changed

- The repository no longer installs `react-native-skia` or `expo-linear-gradient` for development or the native example; nothing in it imports them. Package peer ranges and runtime dependencies are unchanged.
- Development, example and test dependencies move to the newest patch or minor release on their current major, including Expo SDK 59.0.5, TypeScript 7.1.2, pnpm 12.30.1, Playwright 1.66.1 and React Native Windows 0.85.4. Package peer ranges are unchanged. [Support](docs/SUPPORT.md#dependency-refresh-2026-12-21) lists each version and every hold.
- The React Native Windows lane compiles with TypeScript 7.1.2 and the AppKit (Spark) lane with TypeScript 6.0.3, both from 5.9.3. Expo 55's CLI in the Spark lane needs the TypeScript JavaScript API, which TypeScript 7 does not have. Both lanes keep `@react-native-community/cli` 20, the major that React Native Windows 0.85.4 and `expo-desktop` 1.0.6 depend on, and stay on React Native 0.85 and 0.83 until React Native Windows and React Native macOS publish newer releases.
- On the web, a pressable `ListItem`, an expanded `NavigationRail` tab and an expanded `CollapsibleDrawer` destination take their accessible name from their visible text instead of an `aria-label`, so the name contains what is shown (WCAG 2.5.3 Label in Name). iOS and Android keep the explicit label, and a collapsed rail or compact drawer keeps it everywhere.

[2.0.0]: https://github.com/mikevocalz/NYC-Tron-UI/releases/tag/v2.0.0
