# Native reference UI acceptance

`run-ui-acceptance.mjs` installs the already-built clean-tarball candidate and
drives its actual native UI. The release's required iOS and Android jobs invoke
it after the independent media decoder runner. Each runner owns its Metro
session; neither serves workspace source or receives injected JavaScript input.

The driver is official Maestro **2.12.1**, source
[`67d8a677029261fa424a45a10d08eacd6aa0deed`](https://github.com/mobile-dev-inc/Maestro/tree/67d8a677029261fa424a45a10d08eacd6aa0deed).
`install-maestro.mjs` verifies the release ZIP's SHA-256
`54dbb0716425626604973cbb374c585ca30272375d9ce15177a1152765ddd9d7`
before extracting it. The runtime checks the installed CLI version. The tool
is a CI dependency and is not included in NYC-Tron packages.

## Exercised behavior

| Flow | Actual native actions and assertions |
|---|---|
| Settings | Tap the Settings tab, edit the labeled Workspace name input, hide the keyboard, scroll and save, then verify the changed header and saved status |
| Editor | Tap Editor, scroll to Cover headline, type a draft, visit Settings and return, verify the retained preview, then save and verify the saved status |
| Pointer | Perform an OS swipe on the labeled `NativePointerInput` surface; require an actual touch/up observation and exactly one committed stroke |
| Android cancellation | Find the input's coordinates in the actual accessibility tree, inject an Android touchscreen DOWN, verify that observation, press Home, resume the Activity and require cancellation without losing or adding a committed stroke |

Maestro's pinned iOS
[touch handler](https://github.com/mobile-dev-inc/Maestro/blob/67d8a677029261fa424a45a10d08eacd6aa0deed/maestro-ios-xctest-runner/maestro-driver-iosUITests/Routes/Handlers/TouchRouteHandler.swift)
uses XCTest OS event synthesis. Its
[Android driver](https://github.com/mobile-dev-inc/Maestro/blob/67d8a677029261fa424a45a10d08eacd6aa0deed/maestro-client/src/main/java/maestro/drivers/AndroidDriver.kt)
reads Android accessibility nodes and uses native device input. The flow files
use the documented [native selectors](https://docs.maestro.dev/reference/selectors/core-selectors),
[swipe command](https://docs.maestro.dev/reference/commands-available/swipe) and
[JUnit artifacts](https://docs.maestro.dev/maestro-flows/workspace-management/test-reports-and-artifacts).

## Evidence and limits

### Partial workspace pilot

After the existing reference and pointer flows, the runner starts the same
clean installed consumer's authored `library` entry. Four additional Maestro
flows establish a document-a edit, change to Color, visit document-b and return,
then save the actual Color layout as a new preset. The existing host copier
already includes `LibraryAcceptance`, `WorkspaceContinuityDemo` and its entry;
the reusable controls still resolve from the installed release archives.

`workspace-evidence.mjs` reads the fixture's complete accessibility label from
the real native hierarchy. It rejects a missing/duplicate node, clipped JSON,
lost edit, remounted canvas, wrong document/mode, incorrectly saved layout or
duplicate save event. The runner retains the hierarchies, screenshots and
JUnit reports alongside `workspace-observations.json`. The final runtime report
records the SHA-256 digest of that file.

The fixture tests the library's workspace controls. Its canvas counter tracks
mounts and edits. Rendering, other modes, dock targets, splitter and hinge
behavior, iPad-specific execution and hardware accessibility remain outside
these checks. The runner never retries workspace flows.

The runner requires a matching `consumer.json` source revision and the installed
release packages. A zero CLI exit must also produce one successful, unskipped
JUnit case per flow, actual PNG screenshots and a populated OS accessibility
tree with the exercised labels. Each flow's report, tree and images are hashed.
The final report records the actual app binary hash, source commit, installed
package archive hashes, simulator/emulator identity and pinned tool identity.
Command receipts, Metro logs, screenshots and failure hierarchies are retained
when a gate fails. An older output directory cannot be reused as a new result.

In iOS Settings, XCTest can report a completed Done tap after UIKit cancels
the keyboard touch. The flow waits for the transition to settle. If Done
and delete remain visible, it requires the edited workspace name and checks
that the header has not already updated. It captures
`settings-keyboard-still-open` before one more tap of the system Done key.
Both keys must disappear. The original scroll, Save settings tap and saved
status and header assertions still run. The Editor and Android keyboard
actions are unchanged.

Every control a flow scrolls to and then taps (Cover headline, Save cover,
Save settings) is scrolled with `centerElement: true` first. Maestro measures
visibility against the screen, and XCTest reports frames that the page's
ScrollView does not clip, so a field that stops behind the iPhone bottom tab
bar counts as fully visible while the tap lands on the tab bar. Run
51391942375 showed it: after the Cover headline tap, the keyboard's delete
key never appeared.

The Settings, Editor and (on iOS) Pointer flows each permit **one**
evidence-bound transport recovery. On Android, Settings and Editor qualify: eligibility requires the initial
launch command to fail with the target emulator's exact `device offline` error,
before any app assertion. The runner waits for ADB and boot readiness, restores
its Metro reverse mapping, and observes the same installed app's resumed
Activity.

Before the first Android Editor tap the flow checks for the debug build's
one-time “Open debugger to view warnings.” notice. It records the overlay,
closes it using its own bounds, and requires it to disappear. This leaves
the app's assertions and all other warnings intact. The iOS driver skips
this Android-only check.

On iOS, eligibility covers only the flow's first tab tap and the assertion
right after it. For Settings that is launch, `Library` visible, tap `Settings`,
then the failed `Workspace preferences` assertion. For Editor it is launch, tap
`Editor`, then the failed `Quiet forms` assertion. Any other command before or
between them disqualifies the failure. That tap's time window must contain a
Recap registration, unknown sender, nonempty cancelled contact and cancelled
path for the same sender/contact and app package. This is the observed
[upstream simulator transport race](https://github.com/mobile-dev-inc/Maestro/issues/3686),
not evidence that a completed tap reached the app; Maestro's
[settled-screen comparison](https://github.com/mobile-dev-inc/Maestro/issues/3685)
can report a change without checking one.

Editor was added after the same race hit its first tab tap. Release run
43046836104 on `main` at `11c1ce8` failed with `Assertion is false: "Quiet
forms" is visible`. Its simulator log shows a Recap digitizer added at
15:43:24.241, `unknown senderID: 0x1013418000008` at 15:43:24.246, and
`cancel -- digitizer did disappear` plus `canceling paths` for pathIndex 2 in
the app's scene at 15:43:24.478. That was inside the 15:43:19.539 to
15:43:24.913 tap window, so the OS cancelled the touch before the app received
it, and the app stayed on Settings. PR #58's attempt-2 run (42857968753) failed
on the same tap with the same signature.

The Settings first tab tap also qualifies when the Recap digitizer never
delivers a contact at all. Editor does not: no Editor tap has been observed
to drop this way, so Editor recovers only the touching-contact cancel above.
Every one of these must hold inside the tap's window: exactly
one Recap service is added; backboardd logs `unknown senderID` for it and then
`ignoring digitizer event for display <main> from unsupported service` for the
same service and sender; its only `cancel -- digitizer did disappear` line has
`contacts: contacts: []`, at most 5000 ms after the service was added (XCTest's
own `TouchEventsCompleted` confirmation interval); testmanagerd then logs
`Timed out after waiting 5.0s for TouchEventsCompleted`. Maestro's own
hierarchy for the failed assertion, at the path that command declares, must show
exactly one route panel, the pre-tap one (`reference-panel-library`), with the
`Settings` tab still visible and `Workspace preferences` absent. A delivered tap also ends in an empty-contact
disappear line (222 to 641 ms after creation in the runs below), so that line
alone never qualifies. Runs 43157470910 and 43172075412 (attempt 1 of each, PR
#68) and 43156283059 (attempt 2, PR #70) hit this on Settings: the digitizer
disappeared 1581, 2690 and 1405 ms after it was added, and the app stayed on
Library. Those three taps are the only ones, of 69 Recap digitizers across the
twelve downloaded flow logs, with the refusal line or the confirmation timeout.

Pointer first taps its static `Pointer input` heading, so the stroke is never
the first gesture of its Maestro session. Across 112 gestures in CI, backboardd
logged `unknown senderID` on 10 of 22 session-first gestures and on none of the
90 later ones, and all three strokes that met it lost their touch-up (run
43172075412 attempt 2, and both tries in 43194618469 attempt 5). The three
strokes without it committed. The idle-summary assertion after the heading tap
proves the tap changed nothing.

Pointer qualifies for recovery only for its single stroke: launch, `Input
drawing surface` visible, the heading tap, the idle summary visible, the 700
ms swipe, then the failed
`Committed strokes: 1. Cancelled strokes: 0. Prediction samples: 0.`
assertion, with nothing else between them. The swipe's window must hold the
same Recap registration, unknown sender, touching cancelled contact and
cancelled path in the app's scene that the tab-tap rule requires, and the
failed assertion's hierarchy must report `Committed strokes: 0. Cancelled
strokes: 1. Prediction samples: 0.` and `Input source: touch. Last event:
cancel.` with no committed stroke. Run 43172075412 attempt 2 shows it: Recap
digitizer `0x1057656000015` added at 08:42:49.078 and cancelled with touching
pathIndex 2 at 08:42:50.018, inside the 08:42:47.972 to 08:42:50.621 swipe.
Before the second Pointer attempt the runner relaunches the same installed app
(`simctl launch --terminate-running-process`), because the cancelled stroke is
already counted in that process.

Every original failed report, screenshot and log is moved intact into
`<flow>-initial-transport-failure`, hashed, and referenced by a receipt
(`transport-recovery.json` for Settings, `editor-transport-recovery.json` for
Editor, `pointer-transport-recovery.json` for Pointer) before another attempt. The installed app payload is unchanged. The
complete flow then runs again with the same semantic assertions, and any
second failure is final. Pointer cancellation on Android, later taps, edits,
saves, ordinary assertion failures and unproven cancellations are never
retried.
Only a successful full suite produces `result.json`, which records any recovery
alongside the fresh successful flow receipts.

These are simulated OS touch and accessible-label checks. They do not establish
physical pen pressure, tilt, hover, palm rejection, hardware fold behavior or
VoiceOver/TalkBack spoken output. Active iOS touch cancellation still needs its
own device/OS-interruption record. The gate does not set any canonical platform
row to accepted.

The workflow prewarms one iPhone simulator and sets `NYC_TRON_IOS_UDID` so media
and UI acceptance use the same available host. A cold boot has a bounded
420-second wait with retained logs. Android uses the same booted emulator for
both runners. Running locally requires a built candidate, its clean consumer,
the relevant OS SDK and `MAESTRO_BIN` pointing to the verified installation:

```sh
node tooling/native/install-maestro.mjs /tmp/nyc-tron-maestro
MAESTRO_BIN=/tmp/nyc-tron-maestro/maestro/bin/maestro node tooling/native/run-ui-acceptance.mjs ios /path/to/app.app /path/to/clean-consumer
MAESTRO_BIN=/tmp/nyc-tron-maestro/maestro/bin/maestro node tooling/native/run-ui-acceptance.mjs android /path/to/app.apk /path/to/clean-consumer
```

Each Maestro 2.12.1 CLI session starts its own XCTest runner, and `maestro
hierarchy` is a separate session after each flow. On the macOS 26 runner a cold
start took 24 to 96 s from `xcodebuild` to `Running tests`, and up to 149 s from
CLI start to the first flow command. The runner pins
`MAESTRO_DRIVER_STARTUP_TIMEOUT` to 180 s and gives each hierarchy capture 300
s, so Maestro reports its own `iOS driver not ready` error before the harness
stops it. The labels each hierarchy must contain are unchanged.

The Linux workspace can verify flow parsing, source types and evidence rejection
tests. Successful simulator execution is reported only after the native jobs
produce their actual results.
