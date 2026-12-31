# Changelog

Changes by release and migration notes.

## [2.0.0] - 2026-12-19

### Merged after the branch

- Add an optional `targetSize` theme value (at least 44, default 44), `themeTargetSize(theme)` and the `useTargetSize()` hook. Inside a `TronThemeProvider` whose theme sets it, Button, IconButton, Switch, SettingSwitch, Checkbox, Radio, SegmentedControl, TabBar, pressable ListItem, Sheet, Toast, AlertDialog, SliderField, SearchBar and TextField use it as their minimum press size; without one they render as before.
- Timed action toasts show the seconds left beside the action, the store gains `timeLeft(id)`, and spoken toasts name their action ("Deleted 3 photos. Undo available.").
- Add optional easing, connected-transition, canvas and scrim theme tokens and `minTargetSize` for physical touch targets; the kit Switch and kit toasts follow the theme's motion.
- Keep keyboard focus on the Select trigger while scrolling the active option into view.
- Clip overlapping separating folds and keep the Inspector clear of nested hinges.
- Check installed spatial exports in four resolution modes and run Expo 59 qualification alongside the default Expo 58 host.
- Keep calendar keyboard focus on an enabled date when the allowed range changes.
- Detach Android fold observers from the adapter that registered them.
- Resize the iOS sheet scroll area with the visible native presentation so actions stay reachable.
- Check both Android and iOS sheet positions and verify that forms can be saved with the keyboard open.

### Added

- Initial release of NYC-Tron UI. Every public component export is stable, through both the UI entry point and its individual import, except `SplitView` and `AdaptiveSplitView` in `@nyc-tron/panes`, which are preview.
- Choose the packages your app needs from 21 GitHub release archives, including five spatial provider packages. Check each download against `SHA256SUMS`.
- Use the [component catalog](docs/library/README.md) to check import paths, platform coverage and evidence before choosing a component.
- `@nyc-tron/core/binding-registry` merges the keyboard bindings of every mounted hook into one list, `@nyc-tron/core/folds` exports `NO_RESERVED_REGIONS` and `reservedRegionsEqual`, and `@nyc-tron/ui/components/forms/civil-date` validates calendar days and bounds for the calendar grid and the Expo date pickers.

### Changed

- The site guides, `llms/guides.txt` and `llms-full.txt` are generated from the Markdown guides under `docs/` (see `website/guides.mjs`), so there is one copy of each guide.
- The agent component index moved from `registry/` to `agent-index/` (`agent-index/components.json` and `agent-index/schema.json`). Update any raw URL that pointed at `registry/components.json`.
- `r/registry.json` is the only tracked copy of the shadcn registry index; the build input is generated during `node tooling/registry/build-registry.mjs`.
- Build-process records (phase reports, run evidence, dated Qt reports, the Forge import lookup, old agent profiles) moved from `docs/`, `.argent/` and `.github/agents/` to `internal/`. That folder is not in any package or release archive and is left out of source downloads. Raw URLs under `docs/completion/` now live under `internal/completion/`.
- Repository CI only: the UI, overlay and spatial Chromium suites run from one workflow, `browser.yml`, with the same artifacts and release gates. Workflows no longer re-run tests that the main test list already runs, or watch feature branches that were merged in November.
- `NativeActionMenu` on web, QNX and Marathon now opens the shared `CommandPopover` next to its trigger instead of a centred menu. Groups show as named sections, checked actions are `menuitemcheckbox` on web, and the backdrop is named "Dismiss menu" like other menus. Menu rows have `-surface-item-<id>` test IDs instead of `-action-<id>`.
- `CommandMenuItem` and `CommandPopover` take `checked` and `section` per item, and `CommandPopover` takes `initialFocus`. The web `NativeSplitButton` and context menu show checked state and section headings.
- `TextField`, `Select`, `OptionPicker` and `UnitInput` take Field's `description` and `error` props. `InspectorSection` takes `label`, `open` and `onOpenChange` like `Collapsible`.
- `TextField` is built on Field's `Label` and `HelperText`; its output is unchanged.
- `SettingSwitch`, the `InspectorSection` enable switch and the find options render the portable `Switch` build. The kit `Switch` keeps its animation and reduce-motion state outside React state, so `forms/Switch`, `forms/SettingSwitch`, `shell/InspectorSection` and the find controls can be installed from the registry again.
- `ToastAndProgress` job rows and the `StatusBar` render progress use `ProgressBar` and `Spinner`. Shell notifications take tone `"danger"`. `wholePercent` in `feedback/progress-model` is the one fraction-to-percent rule; each older percent helper keeps its own handling of bad input.
- `NativeDropdown` accepts `Select`'s option shape: a missing label shows the value, and an unavailable option uses the token `Select`.
- `@nyc-tron/panes` `AdaptivePaneHost` uses the pane rules from `@nyc-tron/core/pane-plan` (`describePaneLayout`, moved from `@nyc-tron/nitro-ui`) and takes `labels`. Behaviour change: an overlay inspector at least as wide as the detail pane now hides the detail pane from screen readers and is modal, as a sheet is.
- The repository no longer installs `react-native-skia` or `expo-linear-gradient` for development or the native example; nothing in it imports them. Package peer ranges and runtime dependencies are unchanged.
- Development, example and test dependencies move to the newest patch or minor release on their current major, including Expo SDK 59.0.5, TypeScript 7.1.2, pnpm 12.30.1, Playwright 1.66.1 and React Native Windows 0.85.4. Package peer ranges are unchanged. [Support](docs/SUPPORT.md#dependency-refresh-2026-12-21) lists each version and every hold.
- The browser test suites and the documentation site move to react-native-web 0.22.0, the version the kitchen sink already uses. [Support](docs/SUPPORT.md#react-native-web-022) lists what 0.22 changes here.
- On react-native-web 0.22, web controls write only the ARIA states their role allows (`aria-pressed` for toggle buttons, `aria-current` for the current row or drawer destination), one Escape still closes only the focused dialog, popover or sheet, and a confirmation's initial focus no longer lands on its destructive button. [Support](docs/SUPPORT.md#react-native-web-022) lists each change. Native platforms are unchanged.
- The documentation site's Storybook moves to Storybook 11 and Vite 8, and the on-device Storybook example to React Native Storybook 11, whose built-in Controls replace `@storybook/addon-ondevice-controls`. [Support](docs/SUPPORT.md#storybook-11-and-vite-8) lists the changes.
- `@nyc-tron/nitro-layouts` builds against NitroUI 0.7.0 (`nitro-ui-renderer` and `nitro-ui-runtime`, from 0.3.0), and the layouts consumer script scaffolds a NitroUI 0.7.0 app. The workspace still resolves a single `nitro-core`, `1.0.0-nightly.145.g8bde43445887`. Its exports and generated Nitro bindings are unchanged.
- The React Native Windows lane compiles with TypeScript 7.1.2 and the AppKit (Spark) lane with TypeScript 6.0.3, both from 5.9.3. Expo 55's CLI in the Spark lane needs the TypeScript JavaScript API, which TypeScript 7 does not have. Both lanes keep `@react-native-community/cli` 20, the major that React Native Windows 0.85.4 and `expo-desktop` 1.0.6 depend on, and stay on React Native 0.85 and 0.83 until React Native Windows and React Native macOS publish newer releases.
- Development and example installs use `@expo/ui` 59.0.4 (from 59.0.0); peer ranges stay `^59.0.0`. The [Expo UI coverage report](docs/library/expo-ui-coverage.json) now tracks 223 exports, including its nine new Jetpack Compose exports: the modal and permanent navigation drawers, their sheets and `NavigationDrawerItem` map to `CollapsibleDrawer`; the dismissible drawer, its sheet and `ListDetailPaneScaffold` are recorded as missing; `BackHandler` is upstream host infrastructure.
- On the web, a pressable `ListItem`, an expanded `NavigationRail` tab and an expanded `CollapsibleDrawer` destination take their accessible name from their visible text instead of an `aria-label`, so the name contains what is shown (WCAG 2.5.3 Label in Name). iOS and Android keep the explicit label, and a collapsed rail or compact drawer keeps it everywhere.
- Keyboard focus, slider drag, anchor measuring, Qt host detection, civil-date, reserved-region and key-binding helpers that were copied between components and packages now share one implementation each. Every existing import path, export name and behaviour is unchanged.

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

## Earlier prereleases

The v1.0.0 release candidates moved the editor controls to `@nitro-forge/editor-controls` (rc.3) and shipped sixteen archives (rc.2). The [migration guide](docs/MIGRATION.md) lists the import changes.

- [v1.0.0-rc.3 release](https://github.com/mikevocalz/NYC-Tron-UI/releases/tag/v1.0.0-rc.3)
- [v1.0.0-rc.2 release](https://github.com/mikevocalz/NYC-Tron-UI/releases/tag/v1.0.0-rc.2)

[2.0.0]: https://github.com/mikevocalz/NYC-Tron-UI/releases/tag/v2.0.0
