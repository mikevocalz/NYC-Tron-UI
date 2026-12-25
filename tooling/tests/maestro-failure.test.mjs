import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { commandOutcome, formatMaestroFailure, junitFailure, logReasons, readMaestroFailure, summarizeMaestroFailure } from "../native/maestro-failure.mjs";

// JUnitTestSuiteReporter writes the failure message as the <failure> element's text.
const report = message => `<?xml version='1.0' encoding='UTF-8'?>\n<testsuites>\n  <testsuite name="Test Suite" device="iPhone 17 Pro" tests="1" failures="1" time="56.0">\n    <testcase id="Editor native draft route retention and save" name="Editor native draft route retention and save" classname="Editor native draft route retention and save" time="56.0" status="ERROR">\n      <failure>${message}</failure>\n    </testcase>\n  </testsuite>\n</testsuites>\n`;
const entry = (sequenceNumber, status, command, error) => ({ command, metadata: { sequenceNumber, status, ...(error ? { error: { message: error } } : {}) } });
const tap = text => ({ tapOnElement: { selector: { textRegex: text, optional: false }, longPress: false } });
const visible = text => ({ assertConditionCommand: { condition: { visible: { textRegex: text, optional: false } } } });

test("the JUnit failure text is read back, entities and CDATA decoded", () => {
  assert.equal(junitFailure(report("maestro.DeviceUnreachableException: Device became unreachable during tap &amp; more")),
    "maestro.DeviceUnreachableException: Device became unreachable during tap & more");
  assert.equal(junitFailure(report("<![CDATA[App crashed (SIGSEGV)]]>")), "App crashed (SIGSEGV)");
  assert.equal(junitFailure('<testcase><failure message="Assertion is false: &quot;Quiet forms&quot; is visible"/></testcase>'),
    'Assertion is false: "Quiet forms" is visible');
  assert.equal(junitFailure("<testsuites><testcase status=\"SUCCESS\"/></testsuites>"), undefined);
  assert.equal(junitFailure(undefined), undefined);
});

test("commands name the failed, the unfinished and the last completed step in sequence order", () => {
  const outcome = commandOutcome([
    entry(3, "RUNNING", tap("Save cover")),
    entry(1, "COMPLETED", { launchAppCommand: { appId: "com.nyctron.instruments.example", stopApp: false } }),
    entry(2, "COMPLETED", visible("Quiet forms")),
    entry(4, "PENDING", tap("Settings")),
  ]);
  assert.deepEqual(outcome, { failed: [], interrupted: [{ sequence: 3, command: 'tapOnElement "Save cover"' }],
    lastCompleted: { sequence: 2, command: 'assertConditionCommand "Quiet forms"' } });
  assert.deepEqual(commandOutcome([entry(5, "FAILED", visible("Retained cover draft"), 'Assertion is false: "Retained cover draft" is visible')]).failed,
    [{ sequence: 5, command: 'assertConditionCommand "Retained cover draft"', error: 'Assertion is false: "Retained cover draft" is visible' }]);
  assert.equal(commandOutcome(undefined), undefined);
});

test("the debug log contributes only the lines that say why the flow stopped", () => {
  const log = [
    "12:01:00.000 [INFO ] maestro.cli: Running flow Editor",
    "12:01:40.000 [ERROR] maestro.drivers.IOSDriver: Device unreachable while processing tap command",
    "12:01:40.100 [ERROR] maestro.cli.runner.TestSuiteInteractor: Failed to complete flow",
    "maestro.DeviceUnreachableException: Device became unreachable during tap",
    "\tat maestro.drivers.IOSDriver.runDeviceCall(IOSDriver.kt:658)",
  ].join("\n");
  assert.deepEqual(logReasons(log), [
    "12:01:40.000 [ERROR] maestro.drivers.IOSDriver: Device unreachable while processing tap command",
    "12:01:40.100 [ERROR] maestro.cli.runner.TestSuiteInteractor: Failed to complete flow",
    "maestro.DeviceUnreachableException: Device became unreachable during tap",
  ]);
  assert.equal(logReasons(Array.from({ length: 40 }, (_, i) => "CommandFailed " + i).join("\n")).length, 12);
});

test("a flow that aborted outside a command is classified from Maestro's own record", () => {
  assert.equal(summarizeMaestroFailure({ junit: report("maestro.DeviceUnreachableException: Device became unreachable during tap") }).kind,
    "xctest-runner-unreachable");
  assert.equal(summarizeMaestroFailure({ junit: report("App crashed (SIGABRT)") }).kind, "app-crash");
  assert.equal(summarizeMaestroFailure({ log: "MaestroException$AppNotRunning: The app is not running." }).kind, "app-not-running");
  assert.equal(summarizeMaestroFailure({ commands: [entry(2, "FAILED", visible("Quiet forms"), "Assertion is false")] }).kind, "command-failed");
  assert.deepEqual(summarizeMaestroFailure({}), { kind: "unknown" });
  const long = summarizeMaestroFailure({ junit: report("x".repeat(5000)) });
  assert.ok(long.junitFailure.length < 1600 && long.junitFailure.endsWith("[...]"));
});

test("the formatted summary names every part a reader needs from the job log", () => {
  const text = formatMaestroFailure(summarizeMaestroFailure({
    junit: report("Device became unreachable during tap"),
    commands: [entry(1, "COMPLETED", tap("Editor")), entry(2, "RUNNING", tap("Save cover"))],
    log: "Failed to complete flow\nmaestro.DeviceUnreachableException: Device became unreachable during tap",
  }));
  assert.equal(text, [
    "Maestro failure: xctest-runner-unreachable",
    "JUnit failure: Device became unreachable during tap",
    'Unfinished command #2: tapOnElement "Save cover"',
    'Last completed command #1: tapOnElement "Editor"',
    "maestro.log: Failed to complete flow",
    "maestro.log: maestro.DeviceUnreachableException: Device became unreachable during tap",
  ].join("\n"));
});

test("a flow session's files are read from wherever Maestro put them, and missing files never throw", () => {
  const directory = mkdtempSync(join(tmpdir(), "maestro-failure-"));
  try {
    assert.deepEqual(readMaestroFailure(join(directory, "absent"), join(directory, "absent", "report.xml")), { kind: "unknown" });
    mkdirSync(join(directory, "artifacts", "Editor"), { recursive: true });
    mkdirSync(join(directory, "debug", "2026-12-23_130845"), { recursive: true });
    writeFileSync(join(directory, "report.xml"), report("App crashed (SIGSEGV)"));
    writeFileSync(join(directory, "artifacts", "Editor", "commands.json"), JSON.stringify([entry(1, "COMPLETED", tap("Editor"))]));
    writeFileSync(join(directory, "debug", "2026-12-23_130845", "maestro.log"), "Failed to complete flow\nmaestro.MaestroException$AppCrash: App crashed (SIGSEGV)\n");
    const summary = readMaestroFailure(directory, join(directory, "report.xml"));
    assert.equal(summary.kind, "app-crash");
    assert.equal(summary.commands.lastCompleted.command, 'tapOnElement "Editor"');
    assert.deepEqual(summary.maestroLog, ["Failed to complete flow", "maestro.MaestroException$AppCrash: App crashed (SIGSEGV)"]);
    writeFileSync(join(directory, "artifacts", "Editor", "commands.json"), "{not json");
    assert.equal(readMaestroFailure(directory, join(directory, "report.xml")).commands, undefined);
  } finally { rmSync(directory, { recursive: true, force: true }); }
});

test("a failed UI flow keeps its failure and adds Maestro's recorded reason to the job log", () => {
  const source = readFileSync(new URL("../native/run-ui-acceptance.mjs", import.meta.url), "utf8");
  const flow = source.slice(source.indexOf("function flow("), source.indexOf("const result = requirePassedFlow"));
  assert.match(flow, /try \{\s*maestroSession\(name, \[/);
  assert.match(flow, /catch \(error\) \{[\s\S]*readMaestroFailure\(directory, junit\)[\s\S]*throw new Error\(error\.message \+ "\\n" \+ formatMaestroFailure\(summary\), \{ cause: error \}\);\s*\}\s*$/);
  assert.match(flow, /-maestro-failure\.json/);
  assert.doesNotMatch(flow, /return|optional: true/);
});

test("the runner's own xcodebuild output and simulator termination say how it went away", () => {
  const runnerLog = [
    "Test Suite 'All tests' started at 2026-12-23 14:26:40.000.",
    "    t =     0.00s Start Test at 2026-12-23 14:26:40.100",
    "Restarting after unexpected exit, crash, or test timeout in maestro_driver_iosUITests.testHttpServer(); summary will include totals from previous launches.",
    "maestro-driver-iosUITests-Runner (12345) encountered an error (Test crashed with signal segv.)",
  ].join("\n");
  const simulatorLog = [
    "2026-12-23 14:27:50.800 Df runningboardd[90:1] [app<com.nyctron.instruments.example(...)>:4242] termination reported by launchd (2, 9, 9)",
    "2026-12-23 14:27:50.801 Df runningboardd[90:1] [app<dev.mobile.maestro-driver-iosUITests.xctrunner(...)>:5151] termination reported by launchd (2, 11, 11)",
    "2026-12-23 14:27:50.802 Df SpringBoard[60:1] dev.mobile.maestro-driver-iosUITests.xctrunner opened a window",
  ].join("\n");
  const summary = summarizeMaestroFailure({ junit: report("Device became unreachable during deviceInfo"), runnerLog, simulatorLog });
  assert.deepEqual(summary.xctestRunnerLog, runnerLog.split("\n").slice(2));
  assert.deepEqual(summary.runnerTerminations, [simulatorLog.split("\n")[1]]);
  const text = formatMaestroFailure(summary);
  assert.match(text, /\nxctest runner: Restarting after unexpected exit/);
  assert.match(text, /\nsimulator: .*xctrunner.*termination reported by launchd \(2, 11, 11\)$/);
  assert.equal(summarizeMaestroFailure({ runnerLog: "", simulatorLog: undefined }).runnerTerminations, undefined);
});

test("the runner logs are read from the session's debug and artifact folders", () => {
  const directory = mkdtempSync(join(tmpdir(), "maestro-runner-"));
  try {
    mkdirSync(join(directory, "debug", "2026-12-23_142640"), { recursive: true });
    mkdirSync(join(directory, "artifacts", "Editor", "logs"), { recursive: true });
    writeFileSync(join(directory, "debug", "2026-12-23_142640", "xctest_runner_2026-12-23_142640.log"), "Test runner exited before starting test execution.\n");
    writeFileSync(join(directory, "artifacts", "Editor", "logs", "device-simulator.log"),
      "2026-12-23 14:27:50.801 runningboardd [app<dev.mobile.maestro-driver-iosUITests.xctrunner(...)>:5151] termination reported by launchd (2, 9, 9)\n");
    const summary = readMaestroFailure(directory, join(directory, "report.xml"));
    assert.deepEqual(summary.xctestRunnerLog, ["Test runner exited before starting test execution."]);
    assert.equal(summary.runnerTerminations.length, 1);
  } finally { rmSync(directory, { recursive: true, force: true }); }
});
