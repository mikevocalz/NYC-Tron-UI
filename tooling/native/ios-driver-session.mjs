// One Maestro XCTest runner at a time on the iOS simulator.
//
// Maestro 2.12.1 starts `xcodebuild test-without-building` for its XCTest
// runner in every CLI session whose driver port is not already serving.
// `maestro test` picks a fresh OS port for each run (TestCommand.selectPort
// uses ServerSocket(0)), so a new session never finds the previous runner,
// and `--no-reinstall-driver` turns off the only cleanup Maestro has: with
// it, LocalXCTestInstaller.close() neither destroys the xcodebuild process
// nor kills the runner app. Each session therefore left one xcodebuild test
// session attached to the simulator, and every later runner had to start
// beside all of them. The harness owns that cleanup instead: after each
// session it stops the xcodebuild processes Maestro started for this
// simulator and terminates the runner app, and records what it found.
// The runner app stays installed, which is what `--no-reinstall-driver` is
// kept for. The installed-library kitchen (tooling/kitchen-sink/native-proof.mjs)
// keeps Maestro's default reinstall, whose exit cleanup stops xcodebuild only
// when its own runner still answers, and releases the same way around each
// of its sessions. Pinned source:
// https://github.com/mobile-dev-inc/Maestro/blob/67d8a677029261fa424a45a10d08eacd6aa0deed/maestro-ios-driver/src/main/kotlin/xcuitest/installer/LocalXCTestInstaller.kt
// https://github.com/mobile-dev-inc/Maestro/blob/67d8a677029261fa424a45a10d08eacd6aa0deed/maestro-cli/src/main/java/maestro/cli/command/TestCommand.kt

export const IOS_DRIVER_RUNNER_BUNDLE = "dev.mobile.maestro-driver-iosUITests.xctrunner";
// XCRunnerCLIUtils.runXcTestWithoutBuild puts xcodebuild's derived data in a
// temporary directory with this prefix, so the match is Maestro's runner only.
const DERIVED_DATA_PREFIX = "maestro_xctestrunner_xcodebuild_output";
export const IOS_DRIVER_RELEASE_GRACE_MS = 15000;

const UDID = /^[A-F\d]{8}-(?:[A-F\d]{4}-){3}[A-F\d]{12}$/i;

/** The Maestro runner xcodebuild processes for this simulator in `ps -axww -o pid=,command=` output. */
export function iosDriverProcesses(psOutput, deviceId, self = process.pid) {
  if (!UDID.test(deviceId)) throw new Error("iOS driver cleanup needs the simulator UDID, not " + JSON.stringify(deviceId));
  const found = [];
  for (const line of String(psOutput ?? "").split(/\r?\n/)) {
    const match = /^\s*(\d+)\s+(.+?)\s*$/.exec(line);
    if (!match) continue;
    const pid = Number(match[1]), command = match[2], words = command.split(/\s+/);
    if (!Number.isSafeInteger(pid) || pid <= 1 || pid === self) continue;
    if (!/(?:^|\/)xcodebuild$/.test(words[0]) || words[1] !== "test-without-building") continue;
    if (!words.includes("id=" + deviceId) || !command.includes(DERIVED_DATA_PREFIX)) continue;
    found.push({ pid, command });
  }
  return found;
}

const sleepSync = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
function signal(pid, name) {
  try { process.kill(pid, name); return true; }
  catch (error) { if (error.code === "ESRCH") return false; throw error; }
}

/**
 * Stops every Maestro runner session for `deviceId` and terminates the runner
 * app. `list` returns `ps -axww -o pid=,command=` output; `terminateRunner`
 * runs `xcrun simctl terminate <udid> <runner bundle>` and may fail when the
 * runner is not running. Returns the record the harness keeps as evidence.
 */
export function releaseIosDriver({ deviceId, list, terminateRunner, kill = signal, sleep = sleepSync,
  now = Date.now, graceMs = IOS_DRIVER_RELEASE_GRACE_MS }) {
  const started = now();
  const found = iosDriverProcesses(list(), deviceId).map(entry => entry.pid);
  const signalled = found.filter(pid => kill(pid, "SIGTERM"));
  let alive = signalled;
  while (alive.length && now() - started < graceMs) {
    sleep(250);
    alive = iosDriverProcesses(list(), deviceId).map(entry => entry.pid).filter(pid => signalled.includes(pid));
  }
  const forced = alive.filter(pid => kill(pid, "SIGKILL"));
  const runnerTerminated = Boolean(terminateRunner());
  return { deviceId, found, forced, runnerTerminated, elapsedMs: now() - started };
}
