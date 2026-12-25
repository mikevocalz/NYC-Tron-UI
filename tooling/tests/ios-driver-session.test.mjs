import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { IOS_DRIVER_RUNNER_BUNDLE, iosDriverProcesses, releaseIosDriver } from "../native/ios-driver-session.mjs";

const udid = "8060E8D6-ADAF-40E7-B4A5-AB3667C76B6F";
const other = "11111111-2222-3333-4444-555555555555";
// Shape of the command Maestro 2.12.1 runs (XCRunnerCLIUtils.runXcTestWithoutBuild).
const runner = (pid, device = udid, prefix = "maestro_xctestrunner_xcodebuild_output") =>
  `${pid} /Applications/Xcode.app/Contents/Developer/usr/bin/xcodebuild test-without-building -xctestrun /var/folders/t/${device}123/maestro-driver-ios-config.xctestrun -destination id=${device} -derivedDataPath /var/folders/t/${prefix}4567`;

test("only Maestro's runner xcodebuild sessions on the selected simulator are found", () => {
  const ps = [
    runner(4101), "  " + runner(4102) + "  ", runner(4103, other),
    runner(4104, udid, "DerivedData"), // someone else's xcodebuild test run
    `4105 xcodebuild build -destination id=${udid} -derivedDataPath /tmp/maestro_xctestrunner_xcodebuild_output1`,
    `4106 grep xcodebuild test-without-building id=${udid} maestro_xctestrunner_xcodebuild_output`,
    `4107 /usr/bin/xcodebuild test-without-building -destination id=${udid}0 -derivedDataPath /tmp/maestro_xctestrunner_xcodebuild_output1`,
    runner(1), runner(process.pid), "garbage", "",
  ].join("\n");
  assert.deepEqual(iosDriverProcesses(ps, udid).map(entry => entry.pid), [4101, 4102]);
  assert.deepEqual(iosDriverProcesses(ps, other).map(entry => entry.pid), [4103]);
  assert.throws(() => iosDriverProcesses(ps, ""), /simulator UDID/);
  assert.throws(() => iosDriverProcesses(ps, "booted"), /simulator UDID/);
});

function fakeHost({ stubborn = [], gone = [] } = {}) {
  let clock = 0; const live = new Set([4101, 4102, ...stubborn]); const signals = [];
  return { signals, live,
    list: () => [...live].map(pid => runner(pid)).join("\n"),
    kill: (pid, name) => {
      signals.push([pid, name]);
      if (gone.includes(pid)) { live.delete(pid); return false; }
      if (name === "SIGKILL" || !stubborn.includes(pid)) live.delete(pid);
      return true;
    },
    sleep: ms => { clock += ms; }, now: () => clock };
}

test("each leftover runner session is stopped with SIGTERM and the runner app is terminated", () => {
  const host = fakeHost(); const terminated = [];
  const record = releaseIosDriver({ deviceId: udid, ...host, terminateRunner: () => { terminated.push(IOS_DRIVER_RUNNER_BUNDLE); return true; } });
  assert.deepEqual(host.signals, [[4101, "SIGTERM"], [4102, "SIGTERM"]]);
  assert.deepEqual(terminated, ["dev.mobile.maestro-driver-iosUITests.xctrunner"]);
  assert.deepEqual(record, { deviceId: udid, found: [4101, 4102], forced: [], runnerTerminated: true, elapsedMs: 250 });
  assert.equal(host.live.size, 0);
});

test("a runner session that ignores SIGTERM is killed once the bounded grace period ends", () => {
  const host = fakeHost({ stubborn: [4103] });
  const record = releaseIosDriver({ deviceId: udid, ...host, graceMs: 1000, terminateRunner: () => false });
  assert.deepEqual(record.found, [4101, 4102, 4103]);
  assert.deepEqual(record.forced, [4103]);
  assert.equal(record.runnerTerminated, false);
  assert.ok(record.elapsedMs >= 1000 && record.elapsedMs <= 1250);
  assert.deepEqual(host.signals.at(-1), [4103, "SIGKILL"]);
  assert.equal(host.live.size, 0);
});

test("no leftover session still terminates the runner app and records nothing found", () => {
  let listed = 0;
  const record = releaseIosDriver({ deviceId: udid, list: () => { listed++; return ""; },
    kill: () => assert.fail("nothing to signal"), sleep: () => assert.fail("nothing to wait for"), now: () => 0, terminateRunner: () => false });
  assert.equal(listed, 1);
  assert.deepEqual(record, { deviceId: udid, found: [], forced: [], runnerTerminated: false, elapsedMs: 0 });
});

test("a process that exits before its signal is not waited for or killed", () => {
  const host = fakeHost({ gone: [4102] });
  const record = releaseIosDriver({ deviceId: udid, ...host, terminateRunner: () => true });
  assert.deepEqual(record.found, [4101, 4102]);
  assert.deepEqual(record.forced, []);
  assert.deepEqual(host.signals, [[4101, "SIGTERM"], [4102, "SIGTERM"]]);
});

test("the iOS UI harness releases the runner after every Maestro session and keeps the runner app installed", () => {
  const source = readFileSync(new URL("../native/run-ui-acceptance.mjs", import.meta.url), "utf8");
  // Every Maestro invocation goes through maestroSession, whose finally releases the runner.
  assert.deepEqual(source.match(/\brun\(maestro, \[[^\]]*\]/g), ['run(maestro, ["--version"]']); // starts no runner
  assert.equal((source.match(/\bmaestroSession\(/g) ?? []).length, 3); // definition, hierarchy, flow
  assert.match(source, /function maestroSession\([^)]*\) \{[\s\S]*?finally \{\s*try \{ releaseDriver\(name\); \}/);
  assert.match(source, /if \(platform !== "ios" \|\| !deviceId\) return;/);
  assert.match(source, /releaseDriver\("before-first-session"\)[^\n]*\n\s*\/\/ At most one evidence-bound recovery/);
  assert.match(source, /"hierarchy", "--no-reinstall-driver"\]/);
  assert.match(source, /"--no-reinstall-driver", "--format"/);
  assert.match(source, /ios-driver-releases\.jsonl/);
});

test("a release never touches the app under test or the simulator's other processes", () => {
  // State a flow relies on across sessions (the running app, its route and draft) lives in the
  // app's own process, which the harness launches with simctl, never through Maestro's runner.
  const app = "com.nyctron.instruments.example";
  const ps = [
    `5201 xcrun simctl launch --terminate-running-process ${udid} ${app}`,
    `5202 /Users/runner/Library/Developer/CoreSimulator/Devices/${udid}/data/Containers/Bundle/Application/X/TronLab.app/TronLab`,
    `5203 /Library/Developer/PrivateFrameworks/CoreSimulator.framework/Resources/bin/simctl spawn ${udid} log stream`,
    `5204 node tooling/native/run-ui-acceptance.mjs ios /tmp/TronLab.app /tmp/consumer`,
    `5205 /Applications/Xcode.app/Contents/Developer/usr/bin/xcodebuild test-without-building -destination id=${udid} -derivedDataPath /tmp/DerivedData-${app}`,
  ].join("\n");
  assert.deepEqual(iosDriverProcesses(ps, udid), []);
  assert.notEqual(IOS_DRIVER_RUNNER_BUNDLE, app);
  const source = readFileSync(new URL("../native/run-ui-acceptance.mjs", import.meta.url), "utf8");
  const release = source.slice(source.indexOf("function releaseDriver("), source.indexOf("function maestroSession("));
  assert.deepEqual(release.match(/simctl", "[a-z]+"[^\]]*\]/g), ['simctl", "terminate", deviceId, IOS_DRIVER_RUNNER_BUNDLE]']);
  assert.doesNotMatch(release, /\bbundle\b|stopApp|launch\(/);
});

test("every iOS driver release is also written to the job log", () => {
  const source = readFileSync(new URL("../native/run-ui-acceptance.mjs", import.meta.url), "utf8");
  const release = source.slice(source.indexOf("function releaseDriver("), source.indexOf("function maestroSession("));
  assert.match(release, /console\.log\("iOS driver release after " \+ after \+ ": found "/);
  assert.match(release, /record\.forced[\s\S]*record\.runnerTerminated[\s\S]*record\.elapsedMs/);
});
