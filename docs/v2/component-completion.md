# v2 component completion status

The completion branch started at integrated commit `6c944e66` and merged
rc.3 at `7f320572`. The audit counts public import-and-symbol pairs, not unique
components. No new component export has been added. The before and after
inventory is 214 exports across 11 component-producing packages.

The [completeness report](../library/completeness.json) retains all 214 audit
rows and names the outstanding work. Its source commit is the integrated
baseline. The [Expo UI report](../library/expo-ui-coverage.json) compares the
installed 58.0.28 sources with 59.0.0: 118 mapped exports, 15 layout mappings,
eight upstream infrastructure entries, and 73 missing rows with reasons.
Both Expo versions expose the same 214 named component exports in scope.
A mapping identifies an owner for the core task. It does not certify parity.

## Drafts and evidence

- [Rollup #110](https://github.com/mikevocalz/NYC-Tron-UI/pull/110) remains
  draft pending #98 through #104 in `v2/nitro-ui-port`.
- [TextField #111](https://github.com/mikevocalz/NYC-Tron-UI/pull/111) keeps
  accessible caller names and hints and aligns public root props to the input.
- [Expo 59 #112](https://github.com/mikevocalz/NYC-Tron-UI/pull/112) uses
  the original packed core/UI bytes in a strict qualification consumer.
  The SDK 58 public peer ranges stay unchanged.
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
[historical evidence index](../library/evidence.json) records the installed
Chromium kitchen sink against that same commit. Chromium executed 124
assertions over both import modes and appearances. This is not an iOS,
Android, or candidate-release receipt. The 248-test packed Chromium sweep had
243 passes and five failures under load. The deterministic SearchBar fixture
then passed both cases. All 13 reference-app checks, including the four that
timed out, passed on the unchanged packed baseline in a serial rerun.

The [Expo 59 hosted kitchen sink](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/48552037268)
supplies the missing native qualification evidence when its jobs run. Local
SDK checks, strict install, typecheck, Android prebuild, web export and 124
installed Chromium assertions passed. The hosted web job also passed. The
iOS and Android runtime gates remain open. The first
[Android attempt](https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/48552037268/job/149172889491)
failed before the emulator. The Nitro build did not apply React Native 0.89.0's
Folly compile options. The draft now imports those options from the installed
SDK 59 runtime for the Android qualification build only. The native rerun has
not passed yet. Android prebuild alone does not qualify the app.

The local assembly at clean commit `fcd019df` passed `pnpm verify` with 1,101
tests passing and two skipped. Packed Chromium passed 147 assertions: 124
original direct/root assertions and 23 supplemental direct overlay assertions.
It is not a rollup merge, native proof, or a release receipt.

## Work still needed

Close and verify consumer regressions first. Verify overlays inside a modal
route and with the actual keyboard, then work through forms, navigation, data
and remaining families using the audit. Revisit Expo UI missing rows after
existing owners meet the contract. Use one semantic owner where several Expo
exports express one task. Extend existing owners before adding components.

Keep historical, fixture, browser, simulator/emulator and hardware evidence
separate. A browser alert rendered in a named portal host does not demonstrate
global iOS presentation above an arbitrary native route. Use the route-local
host example and verify it on the iOS simulator. Do not cut the alpha before
the native, archive, family and catalog gates pass. No npm publication.
