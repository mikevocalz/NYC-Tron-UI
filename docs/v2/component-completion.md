# v2 component completion status

The completion branch started at integrated commit `6c944e66` and merged
rc.3 at `7f320572`. The audit counts public import-and-symbol pairs, not unique
components. No new component export has been added. The before and after
inventory is 214 exports across 11 component-producing packages.

The [completeness report](../library/completeness.json) has 214 open rows.
Its source commit identifies the original audit. The follow-up below updates
the consumer regressions, documentation and historical run references.
The [Expo UI report](../library/expo-ui-coverage.json) compares the
installed 58.0.28 sources with 59.0.4: 125 mapped exports, 15 layout mappings,
nine upstream infrastructure entries, and 74 missing rows with reasons.
58.0.28 and 59.0.0 expose the same 214 named component exports in scope;
59.0.4 adds nine Jetpack Compose exports, for 223.
A mapping identifies an owner for the core task. It does not certify parity.

## Integrated candidate

[PR #123](https://github.com/mikevocalz/NYC-Tron-UI/pull/123) merged the v2 work into main at `874291f5` as 2.0.0-rc.1. All 16 workflows passed on its PR head `52436ca1`. The [adapter run](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/49337188428) tested Expo 59 separately from the [default kitchen sink](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/49337188367). The confirmed manifest lists six stable exports (Button, Card and TextField via two import paths each) and 208 preview exports. The earlier audit records its own baseline.

## Verified integration

[PR #123](https://github.com/mikevocalz/NYC-Tron-UI/pull/123) combined all
twelve family branches. The completion branch advanced to its head
`52436ca1` after all 46 checks passed. The original draft rollup and family
PRs were closed separately. The tested checkout `3556efbf` has the same
source tree. The [evidence index](../../internal/library-evidence/evidence.json) links the
installed archives, job logs and artifact digests.

- The [Expo 58 kitchen sink](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/49337188367)
  exercised five components through both import paths on Chromium, an iOS
  simulator and an Android emulator. Direct overlay tests covered a route-local
  AlertDialog, Sheet controls and keyboard interaction, and a titleless Dialog.
  Consumers must mount the alert host inside the active full-screen route.
- The [Expo 59 adapter probe](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/49337188428)
  exercised six direct exports on the simulator and emulator with peer
  overrides. It checked the knob name and chart summaries. It did not check
  knob gestures or chart pixels.
- The [skill index](../../skills/nyc-tron-ui/references/components.md)
  maps every export to its preferred import and reference. Chromium rendered
  214 documentation pages. All 214 examples passed declaration checks.
  Ten import paths have a live documentation fixture. The other examples
  still need runtime verification.

[PR #126](https://github.com/mikevocalz/NYC-Tron-UI/pull/126) added the
installed UI and 13 Expo UI leaf paths to the Expo 59 workflow.
[PR #125](https://github.com/mikevocalz/NYC-Tron-UI/pull/125) incorporated
that change before #126 closed. Its cancelled native checks supply no pass.
The [separate qualification run](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/49737938293)
passed the Expo 59 adapter probes, Android UI tests and Chromium. On iOS,
the main kitchen and overlay flows passed. The extra UI flow tried to tap
a switcher card after the simulator had already opened the app.

[PR #127](https://github.com/mikevocalz/NYC-Tron-UI/pull/127) landed at
`cf72b101` after 32 checks passed. The
[installed Chromium suite](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/49738721068)
covers delayed focus handoff between dialogs. A separate local run at
`5b548f9b` passed 315 installed Chromium tests and 40 repeated focus checks.
The [Expo 58 kitchen sink](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/49738720788)
at checkout `a6348c3b` passed on Chromium, the iPhone Duo simulator and
the Android emulator. The evidence index records the downloaded archive and
test artifact hashes for each platform.

[PR #128](https://github.com/mikevocalz/NYC-Tron-UI/pull/128) qualified
[Expo 59](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/49820809291)
and [Expo 58](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/49820809217)
at checkout `819def94` from PR head `971d4cb2`. The archive hashes for core
and UI matched across all three consumers. The Expo 59 app used React Native
0.89.0 and Nitro `1.0.0-nightly.141.gd8c0fd3b1c0d`. Both kitchen sinks passed
on Chromium, the iPhone Duo simulator and the Android emulator. The Expo 59
supplement exercised 13 direct UI subpaths with each base import mode.
Six direct adapter probes passed on both native hosts. The Android root
flow recovered from an ADB disconnect before its first app interaction.

These runs used test-only peer overrides. The five qualified packages
now admit Expo UI 59.0.0 alongside SDK 58. Expo Controls also admits
Expo 59.0.0. Both qualification consumers now install without Tron peer
overrides. The SDK 58 workspace and separate NitroUI target retain their pins.
The [support table](../SUPPORT.md) describes the runtime limits.

See the [design review](component-design-review.md) for the later Mobbin
comparisons and the limits of screenshot evidence.

## Installed export evidence

At `c0b42710`, the [browser consumer](../../internal/library-evidence/v2-packed-browser/browser-candidate.json)
installed ten archives. A diagnostic matched the imported symbols against
React's committed component types. All 194 browser-compatible export identities
appeared on [21 routes](../../internal/library-evidence/v2-packed-browser/mounts.json).
Aliases can share a component instance. The same identities appeared under
SpatialEntry at five [WebXR stages](../../internal/library-evidence/v2-packed-browser/xr-mounts.json)
with an emulated host and session. These measurements cover rendering only.
The interaction suite separately exposed a nested dialog focus failure.

[Desktop evidence](../../internal/library-evidence/v2-desktop.json) accounts for the
other 20 exports at `3556efbf`. The native fixtures mounted nine direct
AppKit exports and seven direct Windows exports. SidebarItem declarations
became native Spark rows. AppKit Popover and Windows TronNavigationView were
used internally. WindowsPopover was exercised through WindowsInspector.
The audit keeps those four direct mount checks open.

## Historical drafts and evidence

- [Rollup #110](https://github.com/mikevocalz/NYC-Tron-UI/pull/110) was closed after #123 combined the family work.
- [TextField #111](https://github.com/mikevocalz/NYC-Tron-UI/pull/111) keeps
  accessible caller names and hints and aligns public root props to the input.
- [Expo 59 #112](https://github.com/mikevocalz/NYC-Tron-UI/pull/112) uses
  the original packed core/UI bytes in a strict qualification consumer.
  That draft retained the SDK 58 peer ranges.
- [Navigation #113](https://github.com/mikevocalz/NYC-Tron-UI/pull/113)
  covers roving focus, disabled and removed destinations, collapsed text
  fallback, and physical edge placement independent of content direction.
- [Release checks #114](https://github.com/mikevocalz/NYC-Tron-UI/pull/114)
  require the exact 21 v2 archives and leave all evidence gates intact.
- [Button #115](https://github.com/mikevocalz/NYC-Tron-UI/pull/115) clamps
  compact targets and lets the app replace the stock visual treatment.
- [Overlays #116](https://github.com/mikevocalz/NYC-Tron-UI/pull/116) adds the
  Sheet controller, titleless Dialog, and hosted checks for route-scoped
  AlertDialog. The clean packed branch at `5c251d0d` passed 124 original and
  23 supplemental Chromium assertions. Its keyboard viewport was simulated.
- [Choice controls #117](https://github.com/mikevocalz/NYC-Tron-UI/pull/117)
  fills the web switch and checkbox hit areas and preserves a named radio group.
- [Select #118](https://github.com/mikevocalz/NYC-Tron-UI/pull/118) keeps
  the visible label, caller accessibility text, and root layout on each bridge.
- [Tooltip #119](https://github.com/mikevocalz/NYC-Tron-UI/pull/119)
  keeps hover content reachable and dismisses it without closing its modal.
- [AppKit Sidebar #120](https://github.com/mikevocalz/NYC-Tron-UI/pull/120)
  passes declared rows to Spark in the form its native adapter recognizes.
- [NativeNavigationRail #121](https://github.com/mikevocalz/NYC-Tron-UI/pull/121)
  repairs keyboard activation on web and leaves the native Android default
  indicator color to Compose.
- [VirtualList #122](https://github.com/mikevocalz/NYC-Tron-UI/pull/122)
  jumps to unmounted fixed-height rows without abandoning virtualization and
  resets stale measurements when the declared row geometry changes.

| Draft | Source and package checks | Installed kitchen sink |
| --- | --- | --- |
| Rollup #110 | [Source and types](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/48554019322) | [Kitchen sink](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/48554019142) |
| TextField #111 | [Source and types](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/48551925499) | [Kitchen sink](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/48551925355) |
| Expo 59 #112 | [Source and types](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/48552037509) | [SDK 59 kitchen sink](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/48552037268) |
| Navigation #113 | [Source and types](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/48555550346) | [Kitchen sink](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/48555550156) |
| Release checks #114 | [Source and types](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/48554263719) | Not triggered by this tooling-only draft |
| Button #115 | [Source and types](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/48554332956) | [Kitchen sink](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/48554333048) |
| Overlays #116 | [Source and types](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/48554597380) | [Kitchen sink and route alert](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/48554597967) |

TextField, Button, Navigation and Overlays passed the full local package gate on their draft heads.
The release changes passed 75 archive and release-readiness fixtures. That
does not establish the checksums or tested evidence of an assembled alpha.
Navigation's revised branch passes the root optional-peer check and all 16
focused Chromium tests. This avoids forcing consumers to install Zustand for
the root import.

The rc.3 merge passed `pnpm verify` (1,080 passed, two skipped), the documentation
catalog build, its four tests, and nine packed catalog Chromium cases. The
[historical evidence index](../../internal/library-evidence/evidence.json) records the installed
Chromium kitchen sink against that same commit. Chromium executed 124
assertions over both import modes and appearances. This is not an iOS,
Android, or candidate-release receipt. The 248-test packed Chromium sweep had
243 passes and five failures under load. The deterministic SearchBar fixture
then passed both cases. All 13 reference-app checks, including the four that
timed out, passed on the unchanged packed baseline in a serial rerun.

The [Expo 59 hosted kitchen sink](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/48552037268)
supplies historical native qualification evidence. Local
SDK checks, strict install, typecheck, Android prebuild, web export and 124
installed Chromium assertions passed. The hosted web job also passed. The
[hosted iOS simulator job](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/48552037268/job/149172889600)
compiled the app and passed both Maestro import flows at checkout
`aa335a5f5e598bb0c92f7b59764468112bf7296f` (PR head `9c19e18a`).
It exercised Button, Card, TextField, NavigationRail and NavigationShell.
This used consumer overrides and did not exercise Expo UI-backed controls.
The first
[Android attempt](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/48552037268/job/149172889491)
failed before the emulator. The Nitro build did not apply React Native 0.89.0's
Folly compile options. The draft now imports those options from the installed
SDK 59 runtime for the Android qualification build only. The [revised Android
job](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/48556481625/job/149200708138)
compiled successfully and passed both emulator flows at checkout
`495f9008f0eff538bbc040ae62499e3536793ec9` (PR head `5537e446`).
That draft left the revised iOS run and the supplemental Expo UI controls
unverified. It retained the SDK 58 peer ranges.

The local assembly at clean commit `fcd019df` passed `pnpm verify` with 1,101
tests passing and two skipped. Packed Chromium passed 147 assertions: 124
original direct/root assertions and 23 supplemental direct overlay assertions.
An independent install reproduced all 147 assertions and declaration checking.
The tests exercise 13 of 214 exact export rows. A separate clean consumer
resolved 194 public exports under both browser and React Native conditions.
That was static resolution, not mounting. The 20 desktop exports were outside
that consumer. On this commit the installed model test still expected Button
to throw below 44 points. The repaired fixture in #115 tests both rendered
dimensions and passed 74 assertions across its two packed import modes.
These results are not a rollup merge, native proof, or a release receipt.

## Release evidence

The release workflow collects fresh evidence from the versioned archives.
Historical results do not satisfy that gate. Keep the owner-confirmed
stability labels and the remaining audit checks separate from prerelease
packaging.
