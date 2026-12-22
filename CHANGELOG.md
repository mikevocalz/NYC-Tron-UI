# Changelog

## [2.0.0] - 2026-12-19

### Added

- Initial release of NYC-Tron UI. Button, Card, and TextField are stable through both the UI entry point and their individual imports. All other component exports are preview.
- Choose the packages your app needs from 21 GitHub release archives. Check each download against `SHA256SUMS`.
- Use the [component catalog](docs/library/README.md) to check import paths, platform coverage and evidence before choosing a preview component.

### Changed

- `NativeActionMenu` on web, QNX and Marathon now opens the shared `CommandPopover` next to its trigger instead of a centred menu. Groups show as named sections, checked actions are `menuitemcheckbox` on web, and the backdrop is named "Dismiss menu" like other menus. Menu rows have `-surface-item-<id>` test IDs instead of `-action-<id>`.
- `CommandMenuItem` and `CommandPopover` take `checked` and `section` per item, and `CommandPopover` takes `initialFocus`. The web `NativeSplitButton` and context menu show checked state and section headings.
- `TextField`, `Select`, `OptionPicker` and `UnitInput` take Field's `description` and `error` props. `InspectorSection` takes `label`, `open` and `onOpenChange` like `Collapsible`.
- `TextField` is built on Field's `Label` and `HelperText`; its output is unchanged.
- `SettingSwitch`, the `InspectorSection` enable switch and the find options render the portable `Switch` build. The kit `Switch` keeps its animation and reduce-motion state outside React state, so `forms/Switch`, `forms/SettingSwitch`, `shell/InspectorSection` and the find controls can be installed from the registry again.
- `ToastAndProgress` job rows and the `StatusBar` render progress use `ProgressBar` and `Spinner`. Shell notifications take tone `"danger"`. `wholePercent` in `feedback/progress-model` is the one fraction-to-percent rule; each older percent helper keeps its own handling of bad input.
- `NativeDropdown` accepts `Select`'s option shape: a missing label shows the value, and an unavailable option uses the token `Select`.
- `@nyc-tron/panes` `AdaptivePaneHost` uses the pane rules from `@nyc-tron/core/pane-plan` (`describePaneLayout`, moved from `@nyc-tron/nitro-ui`) and takes `labels`. Behaviour change: an overlay inspector at least as wide as the detail pane now hides the detail pane from screen readers and is modal, as a sheet is.

### Deprecated

Each old name still works and points to the new one.

- `RailLayout` replaces `NavigationShell` in `@nyc-tron/ui`.
- `NativeContextMenu` (also `@nyc-tron/expo-controls/NativeContextMenu`) replaces the expo-controls `ContextMenu` and `ContextMenuProps`.
- `Select` replaces `NativeDropdown` as the dropdown contract.
- `Switch` replaces `SettingSwitch`.
- `description` replaces `helperText` and `hint`; `error` replaces `errorText`; `label`, `open` and `onOpenChange` replace `InspectorSection`'s `title`, `expanded` and `onExpandedChange`.
- `shell/job-feedback-model` replaces `shell/progress-model`; tone `"error"` is an alias of `"danger"`.
- `PrecisionScrubber` replaces `NumericScrubField`.
- `TronIcon`, `TronIconButton` and the `TronIcon*` types replace the `ForgeIcon` names. The icon `appearance` option has no effect.
- `EmptyState` `tone`, `KeyValueList` `surface` and `ErrorMessage` `surface` have no effect.
- The repository no longer installs `react-native-skia` or `expo-linear-gradient` for development or the native example; nothing in it imports them. Package peer ranges and runtime dependencies are unchanged.

[2.0.0]: https://github.com/mikevocalz/NYC-Tron-UI/releases/tag/v2.0.0
