import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { isInitialKitchenAndroidOffline, isKitchenAndroidFieldTapOffline, kitchenAndroidTransport } from './android-transport.mjs';
import { runMaestroFlow } from './native-proof.mjs';

const device = 'emulator-5554', platform = 'android', sdk = resolve('/sdk');
const adb = join(sdk, 'platform-tools', 'adb'), env = { GITHUB_ACTIONS: 'true', ANDROID_HOME: sdk };
const result = { status: 1, stdout: 'Failed attempt\n' };
const junit = '<testsuites><testsuite tests="1" failures="1"><testcase name="Kitchen sink direct imports" status="ERROR"><failure>Unknown error</failure></testcase></testsuite></testsuites>';
const passed = '<testsuites><testsuite tests="1" failures="0"><testcase status="SUCCESS"/></testsuite></testsuites>';
const launch = 'Launch app "com.nyctron.kitchensink" with clear state';
const offline = 'maestro.orchestra.Orchestra.executeCommands: [Command execution] CommandFailed: Command failed (host:transport:emulator-5554): device offline';
const debug = [
  'maestro.cli.command.TestCommand.runShardSuite: [shard 1] Selected device emulator-5554 using port 100',
  'maestro.cli.runner.CliConsoleListener.onCommandStart: Define variables RUNNING',
  'maestro.cli.runner.CliConsoleListener.onCommandStart: Apply configuration RUNNING',
  'maestro.cli.runner.CliConsoleListener.onCommandStart: ' + launch + ' RUNNING',
  offline,
].join('\n');

test('only the observed ADB error during incomplete first launch qualifies', () => {
  assert.equal(isInitialKitchenAndroidOffline({ result, junit, debug }), true);
  for (const patch of [
    { result: { error: new Error('timeout'), status: 1 } }, { result: { status: 0 } },
    { junit: passed }, { junit: junit.replace('Unknown error', 'Assertion is false') }, { junit: '' }, { debug: '' },
    { debug: debug.replace(offline, "Couldn't perform assertion because device offline") },
    { debug: debug.replace('host:transport:emulator-5554', 'host:transport:emulator-5556') },
    { debug: debug.replace('Selected device emulator-5554', 'Selected device emulator-5556') },
    { debug: debug.replace(offline, 'CliConsoleListener.onCommandStart: Assert that "Cancel" is visible RUNNING\n' + offline) },
    { debug: debug.replace(offline, 'CliConsoleListener.onCommandFinished: ' + launch + ' COMPLETED\n' + offline) },
  ]) assert.equal(isInitialKitchenAndroidOffline({ result, junit, debug, ...patch }), false, JSON.stringify(patch));
});

const fieldStep = 'Tap on id: field-editable';
const trace = [
  "maestro.android.DeviceServerDiedException: Device server died during 'viewHierarchy' on emulator-5554 (685ms since last byte, connection age 59906ms): StatusRuntimeException: UNAVAILABLE",
  '\tat maestro.android.AndroidDeviceConnection.onGrpcDeath(AndroidDeviceConnection.kt:319)',
  'Caused by: io.grpc.StatusRuntimeException: UNAVAILABLE',
  '\tat maestro_android.MaestroDriverGrpc$MaestroDriverBlockingStub.viewHierarchy(MaestroDriverGrpc.java:747)',
  'Caused by: java.io.IOException: Command failed (host:transport:emulator-5554): device offline',
  '\tat dadb.adbserver.AdbServer.send$dadb(AdbServer.kt:103)',
].join('\n');
const fieldFailure = {
  result, junit: junit.replace('Unknown error', trace),
  debug: [
    debug.split('\n')[0],
    'CliConsoleListener.onCommandStart: ' + launch + ' RUNNING',
    'CliConsoleListener.onCommandFinished: ' + launch + ' COMPLETED',
    'CliConsoleListener.onCommandStart: Assert that id: card-transparent is visible RUNNING',
    'CliConsoleListener.onCommandFinished: Assert that id: card-transparent is visible COMPLETED',
    'CliConsoleListener.onCommandStart: Scrolling DOWN until id: field-editable is visible RUNNING',
    '15:12:57.101 [ WARN] maestro.orchestra.Orchestra.scrollUntilVisible: Error: maestro.MaestroException$ElementNotFound: Element not found: Id matching regex: field-editable',
    'CliConsoleListener.onCommandFinished: Scrolling DOWN until id: field-editable is visible COMPLETED',
    'CliConsoleListener.onCommandStart: ' + fieldStep + ' RUNNING',
    '15:13:10.951 [ERROR] maestro.cli.runner.TestSuiteInteractor.runFlow: Failed to complete flow',
    trace,
    '15:13:11.004 [ INFO] maestro.cli.runner.TestSuiteInteractor.runFlow: run ended',
  ].join('\n'),
  commands: [
    { defineVariablesCommand: {} }, { applyConfigurationCommand: {} },
    { launchAppCommand: { appId: 'com.nyctron.kitchensink', clearState: true } },
    { assertConditionCommand: {} }, { scrollUntilVisible: {} },
    { tapOnElement: { selector: { idRegex: 'field-editable' } } },
  ].map((command, i) => ({ command, metadata: { sequenceNumber: i, depth: 0, status: i === 5 ? 'RUNNING' : 'COMPLETED' } })),
};

test('mid-flow recovery requires matching terminal root causes and an unfailed Maestro timeline', () => {
  assert.equal(isKitchenAndroidFieldTapOffline(fieldFailure), true);
  const failedAssertion = structuredClone(fieldFailure.commands);
  failedAssertion[3].metadata.status = 'FAILED';
  const hiddenError = structuredClone(fieldFailure.commands);
  hiddenError[3].metadata.error = { message: 'Assertion failed' };
  for (const patch of [
    { result: { error: new Error('timeout'), status: 1 } }, { junit: passed }, { junit },
    { junit: fieldFailure.junit.replace("DeviceServerDiedException:", 'Assertion failed; DeviceServerDiedException:') },
    { junit: fieldFailure.junit.replace('status="ERROR"', 'status="FAILED"') },
    { debug: fieldFailure.debug.replace("during 'viewHierarchy'", "during 'deviceInfo'") },
    { debug: fieldFailure.debug.replace('Caused by: java.io.IOException:', 'Cleanup warning: java.io.IOException:') },
    { debug: fieldFailure.debug.replace('host:transport:emulator-5554', 'host:transport:emulator-5556') },
    { debug: fieldFailure.debug.replace(fieldStep + ' RUNNING', 'Assert that id: field-editable is visible RUNNING') },
    { debug: fieldFailure.debug + '\nCliConsoleListener.onCommandFinished: ' + fieldStep + ' COMPLETED' },
    { debug: fieldFailure.debug + '\nCliConsoleListener.onCommandStart: Some following assertion RUNNING' },
    { debug: fieldFailure.debug.replace('Failed to complete flow\n', 'Failed to complete flow\nAssertion failed\n') },
    { commands: failedAssertion }, { commands: hiddenError }, { commands: [] }, { commands: undefined },
  ]) assert.equal(isKitchenAndroidFieldTapOffline({ ...fieldFailure, ...patch }), false, JSON.stringify(patch));
});

function harness(t, { permanent = false, initialState = 'device', avd = 'test', devices, transportId = () => '1', missingApp = false, boot = '1' } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'kitchen-android-'));
  t.after(() => rmSync(dir, { force: true, recursive: true }));
  let clock = 0, state = initialState;
  const calls = [];
  const run = (path, args, options) => {
    assert.equal(path, adb);
    assert.deepEqual(args.slice(0, 4), ['-H', '127.0.0.1', '-P', '5037']);
    assert.ok(options.timeout > 0 && options.timeout <= 4_000);
    if (args[4] !== 'devices') assert.deepEqual(args.slice(4, 6), ['-s', device]);
    const suffix = args.slice(args[4] === 'devices' ? 4 : 6).join(' ');
    calls.push(suffix);
    let stdout;
    switch (suffix) {
      case 'devices -l': stdout = 'List of devices attached\n' + (devices ?? `${device} ${state} transport_id:${transportId(clock)}`); break;
      case 'emu avd name': stdout = avd + '\nOK'; break;
      case 'get-state': stdout = state; break;
      case 'shell getprop sys.boot_completed': stdout = boot; break;
      case 'shell pm path com.nyctron.kitchensink': stdout = missingApp ? '' : 'package:/data/app/install/base.apk'; break;
      case 'reconnect': if (!permanent) state = 'device'; stdout = 'reconnecting emulator-5554 [offline]'; break;
      default: assert.fail(suffix);
    }
    return { status: 0, stdout };
  };
  return { calls, dir, elapsed: () => clock, setOffline: () => { state = 'offline'; },
    transport: kitchenAndroidTransport({ adb, platform, device, host: 'linux', env, run, now: () => clock, sleep: ms => { clock += ms; }, timeout: 30_000 }) };
}

test('readiness checks the SDK adb, named AVD, boot and installed app', t => {
  const { calls, transport } = harness(t);
  const evidence = {};
  transport.ready(evidence);
  assert.equal(evidence.status, 'ready');
  assert.deepEqual(calls, ['devices -l', 'emu avd name', 'get-state', 'shell getprop sys.boot_completed', 'shell pm path com.nyctron.kitchensink']);
  for (const extra of [{ device: 'emulator-5556' }, { platform: 'ios' }, { host: 'darwin' }, { env: {} },
    { adb: '/foreign/adb' }, { env: { ...env, ADB_SERVER_SOCKET: 'tcp:other-host:5037' } }]) {
    assert.throws(() => kitchenAndroidTransport({ adb, platform, device, host: 'linux', env, ...extra }), /hosted local kitchen emulator/);
  }
});

test('unbooted or wrong targets cannot use the recovery path', t => {
  for (const [settings, message, recover] of [
    [{ avd: 'other' }, /AVD identity/, true],
    [{ devices: 'emulator-5556 offline' }, /Unexpected local Android device/, true],
    [{ devices: 'emulator-5554 unauthorized' }, /Unexpected local Android device/, true],
    [{ devices: 'emulator-5554 offline\nemulator-5556 device' }, /unique local Android emulator/, true],
    [{ initialState: 'offline' }, /did not become booted/, false],
    [{ missingApp: true }, /did not become booted/, true],
    [{ boot: '0' }, /did not become booted/, true],
  ]) {
    const h = harness(t, settings);
    assert.throws(() => h.transport.ready({}, recover), message);
    assert.equal(h.calls.includes('reconnect'), false);
  }
});

test('a replacement ADB connection must stay app-ready before the single replay', t => {
  const h = harness(t, { transportId: ms => ms < 8_000 ? '2' : '3' }), evidence = {};
  h.transport.ready(evidence, true);
  assert.equal(h.elapsed(), 18_000);
  assert.equal(evidence.stableTransportId, '3');
  assert.equal(evidence.stableForMs, 10_000);
  assert.equal(evidence.reconnectAttempted, false);
  assert.throws(() => h.transport.ready({}, true), /Already attempted/);
});

test('recovery fails closed when identity is missing or keeps changing', t => {
  for (const transportId of [() => '', ms => String(ms + 1)]) {
    const h = harness(t, { transportId });
    assert.throws(() => h.transport.ready({}, true), /did not become booted/);
    assert.equal(h.elapsed(), 30_000);
    assert.equal(h.calls.includes('reconnect'), false);
  }
});

test('an already-healed transport is rechecked without any kick', t => {
  const h = harness(t), evidence = {};
  h.transport.ready(evidence, true);
  assert.equal(evidence.reconnectAttempted, false);
  assert.throws(() => h.transport.ready({}, true), /Already attempted/);
});

function runFakeFlow(h, { classify = true, retryFails = false, retryBadXml = false, mode = 'direct', failure = { debug, junit } } = {}) {
  let attempts = 0;
  const run = () => runMaestroFlow({ device, platform, directory: join(h.dir, mode), maestro: 'mock',
    label: `android/${mode}`, source: `source for ${mode}`, transport: h.transport, spawn: (_program, args, { cwd }) => {
      const report = args[args.indexOf('--output') + 1];
      assert.equal(cwd, join(h.dir, mode));
      assert.equal(readFileSync(args.at(-1), 'utf8'), `source for ${mode}`);
      attempts++;
      if (attempts === 1) h.setOffline();
      if (attempts === 1 || retryFails) {
        const folder = join(cwd, 'debug', '.maestro', 'tests', '2026-12-10');
        mkdirSync(folder, { recursive: true });
        writeFileSync(join(folder, 'maestro.log'), classify ? failure.debug : failure.debug.replace(offline, 'Observable UI assertion failed'));
        if (failure.commands) {
          const timeline = join(cwd, 'artifacts', '2026-12-10', 'Kitchen sink direct imports');
          mkdirSync(timeline, { recursive: true });
          writeFileSync(join(timeline, 'commands.json'), JSON.stringify(failure.commands));
        }
        writeFileSync(report, failure.junit);
        return result;
      }
      writeFileSync(report, retryBadXml ? junit : passed);
      return { status: 0, stdout: 'Passing attempt\n' };
    } });
  return { run, attempts: () => attempts };
}
const recovery = h => JSON.parse(readFileSync(join(h.dir, 'direct-android-transport.json'), 'utf8'));

test('initial failure and a successful full retry have separate logs and JUnit', t => {
  const h = harness(t), flow = runFakeFlow(h);
  assert.equal(flow.run().verdict.executed, 1);
  assert.equal(flow.attempts(), 2);
  assert.equal(h.calls.filter(command => command === 'reconnect').length, 1);
  const receipts = recovery(h);
  assert.equal(receipts.status, 'retry-passed');
  assert.ok(receipts.initial.some(artifact => artifact.path === 'direct-initial-transport-failure/report.xml' && /^[0-9a-f]{64}$/.test(artifact.sha256)));
  assert.ok(receipts.initial.some(artifact => artifact.path.includes('/debug/.maestro/')));
  assert.equal(readFileSync(join(h.dir, 'direct-initial-transport-failure', 'report.xml'), 'utf8'), junit);
  assert.equal(readFileSync(join(h.dir, 'direct', 'report.xml'), 'utf8'), passed);
});

test('persistent offline, non-transport failures and failed retry all fail closed', t => {
  const stuck = harness(t, { permanent: true }), stuckFlow = runFakeFlow(stuck);
  assert.throws(stuckFlow.run, /did not become booted/);
  assert.equal(stuckFlow.attempts(), 1);
  assert.equal(stuck.calls.filter(command => command === 'reconnect').length, 1);
  assert.equal(recovery(stuck).status, 'readiness-failed');
  const ui = harness(t), uiFlow = runFakeFlow(ui, { classify: false });
  assert.throws(uiFlow.run, /flow failed/);
  assert.equal(uiFlow.attempts(), 1);
  assert.equal(ui.calls.includes('reconnect'), false);
  for (const mode of [{ retryFails: true }, { retryBadXml: true }]) {
    const next = harness(t), nextFlow = runFakeFlow(next, mode);
    assert.throws(nextFlow.run);
    assert.equal(nextFlow.attempts(), 2);
    assert.equal(next.calls.filter(command => command === 'reconnect').length, 1);
    assert.equal(recovery(next).status, 'retry-failed');
  }
});

test('the first root launch can recover without rerunning or changing a passing direct stage', t => {
  const h = harness(t);
  let directRuns = 0;
  const direct = runMaestroFlow({ device, platform, directory: join(h.dir, 'direct'), maestro: 'mock',
    label: 'android/direct', source: 'direct source', transport: h.transport, spawn: (_program, args) => {
      directRuns++;
      writeFileSync(args[args.indexOf('--output') + 1], passed);
      return { status: 0, stdout: 'direct passed' };
    } });
  const root = runFakeFlow(h, { mode: 'root' });
  assert.equal(root.run().verdict.executed, 1);
  assert.equal(directRuns, 1);
  assert.equal(root.attempts(), 2);
  assert.equal(readFileSync(direct.junit, 'utf8'), passed);
  assert.equal(readFileSync(join(h.dir, 'root-initial-transport-failure', 'report.xml'), 'utf8'), junit);
  assert.equal(readFileSync(join(h.dir, 'root', 'report.xml'), 'utf8'), passed);
  assert.equal(h.calls.filter(command => command === 'reconnect').length, 1);
});

test('confirmed field-tap interruption reruns the whole stage once and keeps its old command evidence', t => {
  const h = harness(t), flow = runFakeFlow(h, { failure: fieldFailure });
  assert.equal(flow.run().verdict.executed, 1);
  assert.equal(flow.attempts(), 2);
  assert.equal(recovery(h).reason, 'adb-offline-during-field-tap');
  assert.ok(recovery(h).initial.some(artifact => artifact.path.endsWith('/commands.json')));
  assert.equal(readFileSync(join(h.dir, 'direct-initial-transport-failure', 'report.xml'), 'utf8'), fieldFailure.junit);
  assert.equal(readFileSync(join(h.dir, 'direct', 'report.xml'), 'utf8'), passed);

  const next = harness(t), retry = runFakeFlow(next, { failure: fieldFailure, retryFails: true });
  assert.throws(retry.run, /flow failed/);
  assert.equal(retry.attempts(), 2);
  assert.equal(next.calls.filter(command => command === 'reconnect').length, 1);
  assert.equal(recovery(next).status, 'retry-failed');
});
