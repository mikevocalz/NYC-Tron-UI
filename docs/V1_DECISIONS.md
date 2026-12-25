# v1.0.0 decisions and release conditions

Updated 2026-11-22. [D9](#d9-standalone-ui-library-v1) records the owner's
standalone-library scope. D3 and D6's program-based stable boundary are retained
as superseded history. When D9 was recorded the published candidate was
`v1.0.0-rc.2`; `v1.0.0-rc.3` was published on 2026-12-10. Each evidence record applies to its cited commit.

## D1. Distribution: GitHub Release tarballs

The distribution channel is sixteen GitHub Release tarballs with
`SHA256SUMS`, installed by immutable release URL. The fourteen workspace
packages are produced by `tooling/pack-release.mjs`. The two desktop packages,
`@nyc-tron/windows-fluent-fabric` and `@nyc-tron/macos-appkit`, are built and
tested separately in their RNW 0.85 and Spark / Expo 55 lanes. The release
downloads the exact archives installed by those native consumer jobs and
verifies their checksums, package identities and candidate revision before
including them. It does not repack either archive after its native test.
Every distributable manifest is
`private: true`, has version `1.0.0`, declares `MIT`, and includes `LICENSE`.

The release job requires the source/package checks, browser suites, installed
tarball consumers, iOS/Android native build/runtime jobs, actual Windows native
compilation and UI Automation, AppKit native controls/window lifecycle, and reference captures/render measurements from
the same candidate.
It rejects mismatched package versions and an existing release instead of
replacing its assets. No tag or release has been created as part of this
candidate work.

npm distribution remains a separate owner decision: scope ownership, the
recorded distribution review in D2, and a policy for currently uncapped peer
ranges must be settled first. Tested runtime pins are documented in
[Support policy](SUPPORT.md); a broad peer range is not proof of support for
every matching runtime.

## D2. Licensing and provenance

MIT metadata and the original-code license are present at the repository root
and in all sixteen packages. Ported code retains the upstream terms recorded
in [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md), package notices, and
their accompanying license texts. The pack gate verifies declared notices and
license files are actually present in the produced archives. Exact is a design
reference; its Contract/Rust runtime is not copied into NYC-Tron.

`@nyc-tron/platform-services` imports unmodified `mediabunny` 1.66.8 under
MPL-2.0. Its package contains the license and a source-availability statement
with the exact npm archive, upstream commit, and integrity value. See
[the dependency notice](../packages/platform-services/THIRD_PARTY.md) and
[release evidence](../internal/completion/reports/V1-RELEASE-GATES.md#licensing-and-distribution-review).
These are verifiable packaging facts. They do not establish an owner distribution
sign-off. The previously required owner distribution review is tracked in
[distribution-review.json](../internal/completion/distribution-review.json) and remains
`pending`. Stable publication checks an actual comment by the repository owner
through GitHub's API, approving the exact version and SHA-256 of the produced
sixteen-archive `SHA256SUMS`. Changing a local status field cannot satisfy this
gate. The archives are retained as a CI artifact before the check, so they can
be reviewed even when stable publication is blocked. The
[release evidence report](../internal/completion/reports/V1-RELEASE-GATES.md#stable-publication-gate)
documents the record and approval statement; none is submitted or inferred here.

## D3. Scope: finish the complete component program with its proper owners

Superseded 2026-11-22 by [D9](#d9-standalone-ui-library-v1). The text below
records the earlier scope and validator contract; it is no longer Tron's v1
completion target.

All 341 rows in the canonical component program are in the completion target.
The twelve rows below are active work, rather than outside-scope deferrals:

| Rows | Required capability | Implementation ownership |
|---|---|---|
| N-01, N-04 | Native pointer data; palm rejection and prediction boundaries | NYC-Tron native input and pure input contracts, with real device input evidence |
| N-03, N-09 | Tracked 6DoF and XR presentation | Muse/Forge platform owners; pinned source and runtime evidence |
| N-10, N-11 | Offline/autosave and collaboration | Forge document/session owners |
| N-13, N-14, N-15, N-16, N-18 | Scheduling, media cache, undo transactions, binary data and telemetry | Forge service owners and their integration evidence |
| N-19 | Actual media decoding and presentation lifecycle | NYC-Tron platform-services/native host plus Forge integration |

The complete per-row mapping, pinned external implementations, and remaining
platform evidence belong in
[V1-PLATFORM-CLOSURE.md](../internal/completion/reports/V1-PLATFORM-CLOSURE.md). Engine code
is not copied into the UI package to change an implementation count. The
canonical ledger is not rewritten by a release summary.

Source coverage does not establish acceptance on every required platform.
An `acceptance: "accepted"` change needs evidence for the claimed interaction,
host and runtime. Browser geometry tests, native compilation, simulator
interaction, physical pen/fold/headset input, and screen-reader speech are
different records. Previous blanket deferrals are not a reason to skip the
approved work, and a successful compile is not a replacement for its runtime
checks. Support claims remain bounded by [SUPPORT.md](SUPPORT.md) and the
candidate's actual evidence.

`tooling/release-readiness.mjs` enforces this boundary before stable publication:
every one of the immutable 341 rows must be `accepted`, and the component
validator requires completed implementation plus existing passed evidence on
all eight required platforms. Prerelease packaging can retain pending work and
the pending owner review. It does not promote either status or claim stable
readiness.

## D4. Conditions for the candidate

| Area | Required evidence |
|---|---|
| Release and native compilation | Reusable iOS/Android jobs consume this candidate's tarballs; release also waits for Windows native compilation/UIA, AppKit controls/window lifecycle, and reference captures/render measurements. Both desktop archives are preserved from the successful native consumer jobs. |
| Clean consumers | A basic UI app without unrelated optional peers, an Expo/web app, and the native reference app install actual archives outside the checkout |
| Reference flows | Settings, library/detail, editor/inspector and media flows preserve authored state through adaptive layout |
| Native interaction and accessibility | Actual platform interaction reports, cancellation/lifecycle behavior, keyboard and assistive-technology checks for the claimed targets |
| Public API stability | Export-key snapshot, reachable declaration/type graph, ordered export conditions, and separate RNW and AppKit declaration snapshots |
| Performance | Reproducible measurements with fixture, runtime, hardware, sample count and limits; no inherited Exact speed claim |
| Documentation and distribution | Accurate candidate/support status, bundled licenses/notices, migration instructions, verified archive contents, and the recorded owner distribution review |

Commands, observed results and commit-specific CI links are in
[V1-RELEASE-GATES.md](../internal/completion/reports/V1-RELEASE-GATES.md). A green run on an
earlier commit is evidence for that commit, not approval for a later candidate.

## D5. Desktop component scope (gate T4)

Decided 2026-11-12 on the repository owner's instruction to decide (BUILD / STRIKE / DEFER).

The 1.0.0 desktop component list may be narrower than the mobile and web
list. `@nyc-tron/ui` keeps its React Native `>=0.88` peer floor in 1.0.0.

| Item | Decision | Condition |
|---|---|---|
| Desktop list narrower than mobile/web | Accepted for 1.0.0 | The list is published as a support limit in [SUPPORT.md](SUPPORT.md) |
| Lower the `ui` floor for the desktop lanes (RNW 0.85.3, Spark / React Native 0.83.10) | Deferred to the first minor after 1.0.0 | Blocked because it changes a public peer range and needs test coverage on two older React Native lines |
| Components that fail measurement in a desktop lane | Struck from that lane's support list | Returns when the lane's host ships React Native `>=0.88`, or when a lane-specific floor is tested in that lane |

The component list comes from the T4 measurement in PR #69, taken on
2026-11-12 on the T1 dependency graph (`@nyc-tron/ui` archive sha256
`c3d0f5881c8db1b27bc425324ca4d142f2a11f21b4d7f99ca93ca1e3e88f0dc7`):

| Lane | Run | Supported | Struck | Not verified on desktop |
|---|---|---|---|---|
| macOS, Spark 0.0.3 (React Native 0.83.10) | [43171140883](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/43171140883) | 272 of 421 components | 54 | 95 |
| Windows, RNW 0.85 (React Native 0.85.3) | [43171140885](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/43171140885) | 268 of 421 components | 41 | 112 |

The table above is the first T1-graph measurement. On the current graph
(main a6ac0b1 plus #69, archive `f4b5a055…`, runs
[43198587853](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/43198587853)
and [43198587705](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/43198587705)),
after the `PrecisionScrubber` fix in decision 4, SUPPORT.md gives Windows 272
supported / 37 struck / 112 not verified on desktop and macOS 272 / 54 / 95.

All 166 exports without components load on both lanes. Struck components
need an optional peer the lane does not provide (`react-native-gesture-handler`,
`react-native-skia`, `@expo/ui`, `expo-linear-gradient`,
`@tanstack/react-table`, `expo-drag-drop-content-view`, `uniwind`). Four
more failed only on Windows with an RNW integer conversion error; PR #69
fixes that in `PrecisionScrubber` (decision 4 below). Components that are
"not verified on desktop" also fail on the web reference with the harness's
synthesized props, so the run proves nothing about the lane (decision 3).
The named lists are in [SUPPORT.md](SUPPORT.md#desktop-support-list) and
`desktop-support.json`.

### Decisions on the T4 owner questions

Decided 2026-11-12 by the integrator (A0) on the owner's instruction to
decide (BUILD / STRIKE / DEFER). Implemented in PR #69.

1. **Existing Expo app install (conditional BUILD).** Expo SDK 58 pins
   `react-native-gesture-handler ~3.3.0`, and `@nyc-tron/ui`'s optional peer
   was `>=3.4.0 <4`, so `npm install` failed with `ERESOLVE` in an existing
   Expo 58 app. `ui` uses no API that exists only in 3.4: every symbol it
   imports is in 3.3.0 with the same declarations, and the 3.3.0 to 3.4.0
   declaration diff only adds things `ui` does not use. The optional peer
   becomes `>=3.3.0 <4`, held by the `gesture-handler-floor` workflow, which
   type-checks `ui` and runs the browser suite against the newest 3.3.x and
   installs the packed archives into the default Expo 58 template. Result:
   the lane passed on 8f62ec3 (run 43438354828), so the range is
   `>=3.3.0 <4`. Tarballs built before that change, such as `v1.0.0-rc.1`,
   still declare `>=3.4.0 <4`; with those, existing Expo 58 apps run
   `npx expo install react-native-gesture-handler@^3.4.0` first.
   Owner confirmation: pending.
2. **Desktop install with the `>=0.88` floor kept (BUILD).** The Spark and
   React Native Windows lanes install `ui` with one `package.json` override
   scoped to its `react-native` peer,
   `"overrides": {"@nyc-tron/ui": {"react-native": "$react-native"}}`, never
   `--legacy-peer-deps`. It is documented with the label "the desktop lanes
   are below ui's React Native floor; only components on the lane's support
   list are supported". The install-paths workflow installs this way on both
   lanes and renders `Button`. Spark's Runner and `spark build --dev` modes
   were not run in CI.
   Owner confirmation: pending.
3. **Components the harness could not measure (DEFER, not STRIKE).** The 95
   macOS and 112 Windows components that throw with synthesized props on the
   web reference as well get a third status, "not verified on desktop",
   separate from struck. Each returns when it is measured with a
   per-component props fixture. They do not block 1.0.0, and they are not
   struck.
   Owner confirmation: pending.
4. **Windows `Loss of precision during arithmetic conversion: (__int64)`
   (BUILD, local fix).** `PrecisionScrubber` passed fractional
   `aria-valuemin`/`max`/`now`, which React Native parses as `int`; RNW's
   `folly::dynamic::asInt()` throws on 0.1. Off the web the scrubber now
   passes the numeric range only when all three are whole numbers. RNW run
   43182075677 mounts all four affected components. Other controls that pass
   `aria-value*` were not audited for fractional values.
   Owner confirmation: pending.

## D6. Platform tiering for 1.0.0 (gate T5)

The program-based scope and validator boundary below are superseded 2026-11-22
by [D9](#d9-standalone-ui-library-v1). The earlier platform/evidence distinctions
remain historical context; the new library gate has its own platform tiers.

Decided 2026-11-12 on the repository owner's instruction to decide (BUILD / STRIKE / DEFER).

1.0.0 tiers platform support. This amends the stable-gate scope in D3, which
requires every one of the 341 rows to be accepted on all eight platforms.

| Tier | Platforms and rows | Stable requirement |
|---|---|---|
| Tier 1 | Every row and platform that CI or a simulator can prove: iOS/iPadOS simulator, Android emulator, web, the macOS AppKit job, Windows UI Automation, visionOS simulator | Must be `accepted` before stable 1.0.0 |
| Tier 2 | Quest, PICO, and the rows that need physical hardware: pen and palm, fold postures, screen-reader speech, multi-display, performance on hardware | Ships documented as "not verified for 1.0.0" in [SUPPORT.md](SUPPORT.md); each row gets an owner device-session script |

A Tier 2 row returns to accepted status when a signed session receipt for
that row lands. Row counts per tier are pending the T5 automated wave and are
not recorded here.

**Superseded validator paragraph:** see [D9](#d9-standalone-ui-library-v1).
At the time of this decision, `tooling/release-readiness.mjs` still enforced
the D3 boundary (all rows
accepted on all eight platforms). Until it changes, the stable gate stays as
it is. T5 must change it to enforce Tier 1 only, in a separate reviewed pull
request. This record does not change the validator, its tests, or any row
status.

T6 and F9 owner approval comments are not decided here. Only the owner's own
GitHub comment on the exact version and checksum hash satisfies them.

## D7. Roboto advance widths in `@nyc-tron/app-identity` (gate T3)

Decided 2026-11-13 by the integrator (A0) on the owner's instruction to decide (BUILD/STRIKE/DEFER). Owner confirmation: pending.

BUILD. The Android launcher check ships a table of advance widths taken from
AOSP's `RobotoStatic-Regular.ttf` (Android 16, API 36 emulator image). The
licence is Apache-2.0, as the font's own name table declares (name ID 0
copyright, ID 5 "Version 2.138; 2017", ID 13 "Licensed under the Apache License,
Version 2.0", ID 14 the licence URL). The Apache-2.0 text
(`packages/app-identity/licenses/Roboto-Apache-2.0.txt`) and the notice
(`THIRD_PARTY_NOTICES.md`) ship in the package archive. The table holds advance
widths only, no outlines. No OFL claim is made.

## D8. `@nyc-tron/app-identity` package tier and archive count (gate T3)

Decided 2026-11-13 by the integrator (A0) on the owner's instruction to decide (BUILD/STRIKE/DEFER). Owner confirmation: pending.

BUILD. `@nyc-tron/app-identity` ships in 1.0.0 as a stable package. It is a
Node command-line package with no React Native code, so the D6 platform tiers do
not apply to it. The release inventory is therefore sixteen archives: fourteen
workspace archives and the two desktop archives. D1 and D2 are updated to say
so. `tooling/release-readiness.mjs`, `tooling/pack-release.mjs`,
`tooling/verify-packages.mjs`, `release.yml` and their tests already expect
sixteen. The historical reports under `internal/completion/reports/` and
`internal/completion/baseline-roster.tsv` still say fifteen; they are dated records
and are left as written.

## D9. Standalone UI library v1

Owner direction (2026-11-22), superseding D3's scope, D6's program-based stable
boundary and the 2026-11-10 AGENTS.md completion checkpoint:

1. **NYC-Tron UI is its own product: a UI library**, in the same category as [gluestack-ui](https://gluestack.io/ui/docs), [Tamagui](https://tamagui.dev) and [React Native Paper](https://reactnativepaper.com). Its v1 is judged the way those libraries are judged.
2. **Nitro Forge depends on NYC-Tron for its UI.** The dependency runs one way. Tron never imports, waits on, or is gated by Forge.
3. **The 341-row component program is Forge's**, not Tron's. Tron must not carry "341 components" as its identity, its scope or its release gate.

Tron's inventory is derived from package exports and `docs/api-surface.json`.
The library manifest will distinguish general components and professional
controls, with proposed `stable` or `preview` labels for owner confirmation.
No public import path or export is removed, renamed or changed by this decision.

The separate stable-gate change requires exports/declarations, passing unit or
model tests, rendered web tests, installed-tarball iOS simulator and Android
emulator mounts, static accessibility checks and a docs page for every `stable`
component. `preview` components must be labelled in the manifest and docs.
Default library tiers for that change are iOS/Android/web as Tier 1; the measured
Spark macOS and RNW Windows support lists as Tier 2; visionOS, Quest, PICO and
physical-hardware checks as Tier 3, "not verified for 1.0.0". These tiers do not
assert new evidence or change Forge's platform requirement.

Implementation is staged: T2 adds the library manifest; F1 reconciles the
program; T4/F2 hand it to Forge without changing acceptance statuses; T3 changes
the stable validator in its own reviewed pull request after T2/T4 merge; T5
adds component docs, installation/theming guides, a kitchen-sink app, changelog,
versioning policy and contributor guide. That tooling change has since landed:
`tooling/release-readiness.mjs` now runs the library gate from
`tooling/library-readiness.mjs` in place of the superseded program check.

D1's GitHub Release tarball distribution and D2's owner approval rule remain:
the owner's own GitHub comment must approve the exact version and SHA-256 of
`SHA256SUMS` for sixteen archives. The distribution review remains pending.
npm publishing, component stability labels and public path changes require
separate owner decisions. The release candidate may advance only on inspected
library evidence; Forge's ledger does not define Tron's release scope.

## D10. Editor controls move to Nitro Forge

Owner direction (2026-11-27 and 2026-11-28), in the owner's words: "forge has nothing
to do with this library but consumes its UI! NYC Tron doesn't need forge but
forge needs its UI". Asked where the editor controls should live, the owner chose Nitro
Forge over a new `@nyc-tron/pro` package.

1. **`@nyc-tron/ui` ships general app UI only.** The 453
   `@nyc-tron/ui/components/forge/*` subpaths and their source tree
   (`packages/ui/src/components/forge`) are removed.
2. **Nitro Forge owns the editor controls** in
   [`@nitro-forge/editor-controls`](https://github.com/mikevocalz/nitro-forge/tree/master/packages/editor-controls),
   MIT-licensed because the code is Tron's MIT code, with its provenance and
   third-party notices. That package imports Tron's general UI; Tron never
   imports `@nitro-forge/*`.
3. **This supersedes D9's "No public import path or export is removed" for
   those 453 subpaths only.** Every other public import path is unchanged.

Import mapping:

| Old import | New import |
| --- | --- |
| `@nyc-tron/ui/components/forge/<path>` | `@nitro-forge/editor-controls/<path>` (450 subpaths) |
| `@nyc-tron/ui/components/forge/inputs/precision` | `@nyc-tron/ui/components/shell/precision` |
| `@nyc-tron/ui/components/forge/inputs/precision-scrubber-model` | `@nyc-tron/ui/components/shell/precision-scrubber-model` |
| `@nyc-tron/ui/components/forge/inputs/PrecisionScrubber` | `@nyc-tron/ui/components/shell/PrecisionScrubber` |

[`docs/library/editor-controls-migration.json`](library/editor-controls-migration.json)
lists every removed subpath with its replacement, frozen from revision
`5a1ea4db5149ec4fa93aa0ea26c2a9cda409534c`.

Twenty general subpaths are added to `@nyc-tron/ui`. Tron's own shell already
used them, and the editor controls build on them:

- `components/feedback/announce`
- `components/forms/toggle-a11y`
- `components/forms/SettingSwitch`
- `components/gestures/canvas-gesture-relations`
- `components/gestures/adjust-keys`
- `components/gestures/canvas-responder`
- `components/gestures/coordinate-admission`
- `components/gestures/editor-interaction-scope`
- `components/gestures/local-pointer`
- `components/gestures/measured-drop-owner`
- `components/gestures/useEditorPan`
- `components/gestures/useLocalPointer`
- `components/gestures/value-gesture`
- `components/shell/precision`
- `components/shell/precision-scrubber-model`
- `components/shell/PrecisionScrubber`
- `components/shell/useOwnedAction`
- `components/local-store`
- `components/styles`
- `components/useLocalStore`

The library manifest now has one category, `general components`; the
`professional controls` category had no members left. `tooling/verify-packages.mjs`
fails if a `./components/forge/` export or `src/components/forge` directory
returns, if any Tron source imports `@nitro-forge/*`, or if one of the twenty
subpaths disappears.

Dated records keep what they measured. `docs/desktop-support.json` (D5, the
rc.1 archive), `docs/qt/component-coverage.*` (revision `5a1ea4db`) and
everything under `internal/completion/` still name the old forge paths. They are
not rewritten.

The change is breaking for anyone who imported a `components/forge/*` subpath.
v1.0.0-rc.2 still contains those subpaths; the next candidate does not. D1's
distribution, D2's owner approval rule and D9's stable gate are unchanged.
