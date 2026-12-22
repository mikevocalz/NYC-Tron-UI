# Changelog

Changes by release and migration notes.

## [2.0.0] - 2026-12-19

### Added

- Initial release of NYC-Tron UI. Every public component export is stable, through both the UI entry point and its individual import.
- Choose the packages your app needs from 21 GitHub release archives, including five spatial provider packages. Check each download against `SHA256SUMS`.
- Use the [component catalog](docs/library/README.md) to check import paths, platform coverage and evidence before choosing a component.

### Changed

- The site guides, `llms/guides.txt` and `llms-full.txt` are generated from the Markdown guides under `docs/` (see `website/guides.mjs`), so there is one copy of each guide.
- The agent component index moved from `registry/` to `agent-index/` (`agent-index/components.json` and `agent-index/schema.json`). Update any raw URL that pointed at `registry/components.json`.
- `r/registry.json` is the only tracked copy of the shadcn registry index; the build input is generated during `node tooling/registry/build-registry.mjs`.
- Build-process records (phase reports, run evidence, dated Qt reports, the Forge import lookup, old agent profiles) moved from `docs/`, `.argent/` and `.github/agents/` to `internal/`. That folder is not in any package or release archive and is left out of source downloads. Raw URLs under `docs/completion/` now live under `internal/completion/`.

## Earlier prereleases

The v1.0.0 release candidates moved the editor controls to `@nitro-forge/editor-controls` (rc.3) and shipped sixteen archives (rc.2). The [migration guide](docs/MIGRATION.md) lists the import changes.

- [v1.0.0-rc.3 release](https://github.com/mikevocalz/NYC-Tron-UI/releases/tag/v1.0.0-rc.3)
- [v1.0.0-rc.2 release](https://github.com/mikevocalz/NYC-Tron-UI/releases/tag/v1.0.0-rc.2)

### Changed

- The repository no longer installs `react-native-skia` or `expo-linear-gradient` for development or the native example; nothing in it imports them. Package peer ranges and runtime dependencies are unchanged.

[2.0.0]: https://github.com/mikevocalz/NYC-Tron-UI/releases/tag/v2.0.0
