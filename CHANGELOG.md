# Changelog

## [2.0.0] - 2026-12-19

### Added

- Initial release of NYC-Tron UI. Button, Card, and TextField are stable through both the UI entry point and their individual imports. All other component exports are preview.
- Choose the packages your app needs from 21 GitHub release archives. Check each download against `SHA256SUMS`.
- Use the [component catalog](docs/library/README.md) to check import paths, platform coverage and evidence before choosing a preview component.
- `@nyc-tron/core/binding-registry` merges the keyboard bindings of every mounted hook into one list, `@nyc-tron/core/folds` exports `NO_RESERVED_REGIONS` and `reservedRegionsEqual`, and `@nyc-tron/ui/components/forms/civil-date` validates calendar days and bounds for the calendar grid and the Expo date pickers.

### Changed

- Keyboard focus, slider drag, anchor measuring, Qt host detection, civil-date, reserved-region and key-binding helpers that were copied between components and packages now share one implementation each. Every existing import path, export name and behaviour is unchanged.

[2.0.0]: https://github.com/mikevocalz/NYC-Tron-UI/releases/tag/v2.0.0
