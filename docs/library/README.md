# Library inventory

[components.json](components.json) is generated from 21 package export
maps, the workspace API surface and the three reviewed declaration snapshots.
Each component entry represents one public import path and exported symbol.
`declarationIdentities` and `aliases` link shared implementations without hiding
public imports. Conditional declaration targets are variants of the same entry.
Every other public symbol has an explicit exclusion and reason.

The manifest lists 214 general component exports with 193 declaration
identities. These include two React 19 context providers that the older
desktop inventory omitted. Helpers and types also have files and export
subpaths, so counting those paths would overstate the component count.

[D10](../V1_DECISIONS.md#d10-editor-controls-move-to-nitro-forge) moved the
former professional controls to `@nitro-forge/editor-controls`. The generator
rejects any return of a `components/forge/*` export.

## Owner-confirmed labels

[stability-review.json](stability-review.json) records the owner's label
decision for 164 rc.3 exports. The v2 completion brief assigns preview to the
50 additional v2 exports. The file binds those exports to the v2 inventory
digest separately from the original rc.3 decision.

The **six stable exports** cover `Button`, `Card` and `TextField` in `@nyc-tron/ui`,
each by its root import and its direct import
(`@nyc-tron/ui/components/<Name>`).

The **208 preview exports** include `NavigationRail` and
`NavigationShell`.

The generator proposed five stable controls (ten exports). The
`proposedStability` and `stabilityReason` fields preserve that proposal.
Use `stability` for the confirmed decision. The owner delegated the readiness
review at `f3cf985`. The following table records the verdicts at that revision.

| Component | Verdict at `f3cf985` | Label |
| --- | --- | --- |
| `Button` | Ready with limitations | stable |
| `Card` | Ready | stable |
| `TextField` | Ready with limitations | stable |
| `NavigationRail` | Not ready | preview |
| `NavigationShell` | Not ready | preview |

### Changes since the review

- [Button](../v2/button-target.md) now clamps finite `targetSize` requests
  below 44 to 44 logical points. With `unstyled`, the app supplies visual
  feedback for focus, press, disabled and busy states, including any spinner.
  The button keeps its target and blocks activation while busy or disabled.
- [TextField](../v2/text-field.md) honors the caller's accessible name and
  hint. The `className`, `inputClassName`, `style`, `testID` and `ref` props
  target the same `TextInput`. Move former wrapper classes to a surrounding
  `View`.
- [NavigationRail and NavigationShell](../v2/navigation-rail-shell.md) remain
  preview. The web rail now supports roving keyboard focus, custom widths and
  a text fallback for collapsed items without icons. The shell can inherit
  content direction while keeping the rail on its configured physical edge.

A stable label sets a semver expectation for the declared contract. Inherited
React Native props follow the installed `react-native` peer. Each stable import
also needs runtime evidence from the exact release candidate under the
[standalone release gate](#standalone-release-gate).

The release workflow checks iOS, Android and web separately. The D5 desktop
lists retain their original archives, dependency graphs, dates and results.
The library report leaves visionOS, Quest, PICO and physical hardware
unverified. Generating the inventory changes no platform acceptance records.

## Generation and drift checks

After installing the workspace, run the inventory check.

```sh
node tooling/library-components.mjs
```

Run `node tooling/library-components.mjs --write` only when reviewing an inventory change. CI first builds and
checks the real public declarations, then checks this generated file against
exports and their recorded signatures. The classifier uses the pinned
TypeScript compiler API on a virtual declaration graph. Its small React
recognizer identifies explicit element/node returns, callable compounds and
React classes. It fails on unresolved component candidates and ambiguous
reference names. This classification does not replace real React types,
declaration checks, props documentation or installed-tarball runtime tests.

Source fingerprints hash UTF-8 text after normalizing CRLF line endings to LF,
so Git's Windows checkout convention does not change the inventory. Generated
JSON checks apply the same line-ending normalization. Changed values still fail
the drift check. These are source-text fingerprints, not release-archive
checksums or Git blob identifiers. Archive checksums continue to cover exact
archive bytes.

## v2 completeness audit

[completeness.json](completeness.json) records 12 checks per public import.
The audit at `6c944e66` listed 2,455 open checks across 214 exports. Later
changes and test runs need their own review before they can close those checks.
A documented platform exception and an open check have different meanings.
See the [v2 integration history](../v2/component-completion.md) for later work.

Update [completeness-audit.json](completeness-audit.json) after reviewing the
source or evidence, then run `node tooling/library-completeness.mjs --write`.
`pnpm verify` rejects missing exports, unexplained checks, unsupported pass
claims, and changes not reflected in the generated report.

## Expo UI coverage

[expo-ui-coverage.json](expo-ui-coverage.json) tracks named component exports in
the SwiftUI, Compose, community and universal entrypoints. A mapped Tron export
covers the control's core task. Its behavior and platform evidence remain in
the separate completeness audit.

Run `node tooling/expo-ui-coverage.mjs` to check the installed SDK 58 source and
the pinned SDK 59 reference. To re-read the SDK 59 source itself, unpack the exact
`@expo/ui@59.0.0` package and pass `--sdk59 <package-directory>`. Change the
[decision table](expo-ui-coverage-decisions.tsv) before regenerating with
`--write`.

## Forge lookup

[forge-imports.json](forge-imports.json) is a separate downstream row-to-import
lookup, including the baseline and five later window additions. It preserves
external owners without inventing Tron imports. Rows whose controls moved in
D10 carry `forgeImportPaths` (`@nitro-forge/editor-controls/...`) instead of
Tron `importPaths`. The tool reads them from
[editor-controls-migration.json](editor-controls-migration.json), the frozen
list of the 453 removed subpaths and their replacements, and fails if a moved
subpath is still a Tron export. It contains no acceptance
statuses and does not determine this manifest or release readiness.

`tooling/library-cross-reference.mjs --ledger <full-ledger.json> --write`
explicitly regenerates that lookup. The source-ledger digest records its input.
It hashes `JSON.stringify` of the parsed ledger, so LF/CRLF formatting does not
change it. Raw-file and Git blob checksums use different inputs.
Tron's tests validate the recorded import paths against local exports without
reading a downstream ledger. T4/F1 audit the transfer and pin its provenance.

The T2 evidence and limitations are in the
[dated report](../completion/reports/standalone-v1-2026-11-22-T2.md).

## Standalone release gate

Run the following check from a clean checkout after verifying the docs and
collecting evidence for the candidate. Set `ARTIFACTS` to the assembled release
directory and `EVIDENCE` to the index from the same workflow run.

```sh
node tooling/release-readiness.mjs \
  --version "$(node -p "require('./packages/ui/package.json').version")" \
  --artifacts "$ARTIFACTS" --evidence "$EVIDENCE" --require-library
```

The gate regenerates the public inventory before evaluating the candidate.
The former Forge program and Qt correspondence remain historical. Run
`pnpm verify:qt` for the optional case study. The dated archive preserves the
original program files.

The confirmed [label decision](stability-review.json) identifies reviewer
`mikevocalz`, the decision reference, the proposal digest and the label for
each public import. New reviews must account for every ID, keep aliases
consistent and retain a stable set. Regenerate the manifest and docs after a
reviewed decision. The generator cannot approve labels or distribution.

The checked-in [evidence index](evidence.json) lists historical runs and no
candidate receipts. The release workflow builds a fresh index for the exact
archives under test. Its `evidence.json` contains checksum-bound receipt descriptors `{path, sha256}`.
Paths are relative to the index. Each receipt's artifact paths are relative to
its own directory. File traversal and symlink escapes fail. Production receipts
must identify a clean source commit, the exact manifest fingerprint, version
and actual installed archive names and byte SHA256s. A passed flag alone fails.
Each receipt binds its executable test source, successful command, exit code,
assertion counts, actual log and structured result files. Render/mount checks
also identify the tarball install command and exact direct/root imports and
asserted component states. Failed, skipped, empty, dirty or stale proof fails.

Every confirmed stable import needs `exports`, `declarations`, `unit`,
`accessibility`, `web`, `ios` and `android` receipts plus its generated docs page,
props source, accessibility notes and verified example. The initial five controls'
state contracts are in `REQUIRED_COMPONENT_STATES`. Receipts must cover each
import separately. Accessibility receipts require zero violations against
`WCAG 2.1 AA`. Unrun native mounts remain NOT RUN. Preview documentation must
carry its visible preview label. Preview runtime checks do not block publication.

The [v2 archive inventory](../v2/release-archives.md) requires 21 tarballs.
The workflow packs 17 workspace archives and reuses the tested Core, UI,
Windows Fabric and AppKit archives. The 16-archive rule applies to v1.
Stable publication requires the owner's authenticated GitHub comment
approving the exact version and SHA-256 digest of the raw `SHA256SUMS` file.
The [distribution review](../completion/distribution-review.json) still
records a pending v1 decision.

The release workflow uses `--require-library` even for prereleases. Missing
candidate evidence, pending labels or an incomplete inventory block
publication. Without that flag a prerelease report can return `candidate`
with open library blockers. That status grants no distribution approval.

Generated docs may use an SPA entry shell. The gate verifies labels against the
checksum-bound `route-results.json` written after actual browser assertions,
plus exact built data and manifest fields. It does not search the shell HTML.
Each executed route identifies its component ID, route, import, symbol, visible
label and owner-confirmation state. Wrong badges, routes or rehashed data with a
changed stability value fail. The docs verification receipt must bind that
complete route result, all labels, complete example checks and unskipped browser
results.

A receipt cannot claim a different execution type by changing its label: each
kind is bound to the reviewed runner/test-source contract and the structured
result's `evidenceKinds`. Runtime results also name their executed platform.
Playwright web proof cannot satisfy a Maestro native mount, and an Android
result cannot satisfy iOS. Accessibility results retain actual zero-violation
axe cases. Screenshot files must decode as complete positive-dimension PNGs.
A signature-only placeholder or truncated capture fails.
