import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { isInitialKitchenAndroidOffline, isKitchenAndroidFieldTapOffline, isRouteDraftTransportLoss, kitchenAndroidTransport } from './android-transport.mjs';
import { requestedPermissions, withLaunchPermissions } from './android-session.mjs';
import { nativeFlow } from './native-flow.mjs';
import { routeAlertNativeFlow } from './native-flow-route-alert.mjs';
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

const dumpsys = readFileSync(new URL('./fixtures/android-dumpsys-package.txt', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const permissions = requestedPermissions(dumpsys, 'com.nyctron.kitchensink');

function harness(t, { appId, permanent = false, initialState = 'device', avd = 'test', devices, transportId = () => '1', missingApp = false, boot = '1', wireDown = false,
  dumpsysFailures = 0, serverLog, uid = 1001, tmp } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'kitchen-android-'));
  t.after(() => rmSync(dir, { force: true, recursive: true }));
  let clock = 0, state = initialState;
  const calls = [];
  const run = (path, args, options) => {
    assert.equal(path, adb);
    assert.deepEqual(args.slice(0, 4), ['-H', '127.0.0.1', '-P', '5037']);
    assert.ok(options.timeout > 0 && options.timeout <= (args.includes('logcat') ? 20_000 : args.includes('dumpsys') ? 15_000 : 4_000));
    if (args[4] !== 'devices') assert.deepEqual(args.slice(4, 6), ['-s', device]);
    const suffix = args.slice(args[4] === 'devices' ? 4 : 6).join(' ');
    calls.push(suffix);
    let stdout;
    switch (suffix) {
      case 'devices -l': stdout = 'List of devices attached\n' + (devices ?? `${device} ${state} transport_id:${transportId(clock)}`); break;
      case 'emu avd name': stdout = avd + '\nOK'; break;
      case 'get-state': stdout = state; break;
      case 'shell getprop sys.boot_completed': stdout = boot; break;
      case 'shell pm path com.nyctron.expo59adapters':
      case 'shell pm path com.nyctron.kitchensink': stdout = missingApp ? '' : 'package:/data/app/install/base.apk'; break;
      case 'reconnect': if (!permanent) state = 'device'; stdout = 'reconnecting emulator-5554 [offline]'; break;
      case 'shell pm path android': stdout = 'package:/system/framework/framework-res.apk'; break;
      case 'logcat -d -v threadtime -b main,system,crash': stdout = '12-23 04:26:02.300  442  442 I adbd    : host-18: already offline'; break;
      case 'shell cat /proc/uptime /proc/loadavg': stdout = '90.1 100.2\n1.50 0.90 0.40 2/900 1234'; break;
      case 'shell grep -E ^(MemTotal|MemAvailable|SwapFree): /proc/meminfo': stdout = 'MemTotal: 2000000 kB'; break;
      case 'shell dumpsys package com.nyctron.expo59adapters':
      case 'shell dumpsys package com.nyctron.kitchensink':
        if (dumpsysFailures-- > 0) return { status: 1, stdout: '' };
        stdout = dumpsys.replaceAll('com.nyctron.kitchensink', appId ?? 'com.nyctron.kitchensink'); break;
      default: assert.fail(suffix);
    }
    return { status: 0, stdout };
  };
  const wired = [];
  const wire = command => {
    wired.push(command);
    if (state !== 'device' || wireDown) return { ok: false, stage: 'transport', message: 'device offline' };
    if (command === 'echo nyc-tron-adb-ready') return { ok: true, stage: 'output', output: 'nyc-tron-adb-ready\n' };
    if (command === 'pm clear ' + (appId ?? 'com.nyctron.kitchensink')) return { ok: true, stage: 'output', output: 'Success\n' };
    return assert.fail(command);
  };
  return { calls, wired, dir, elapsed: () => clock, setOffline: () => { state = 'offline'; },
    transport: kitchenAndroidTransport({ adb, platform, device, appId, host: 'linux', env: tmp ? { ...env, TMPDIR: tmp } : env, run, wire, now: () => clock,
      sleep: ms => { clock += ms; }, timeout: 30_000, uid, readText: path => {
        harness.lastRead = path;
        if (serverLog === undefined) throw new Error('ENOENT');
        return serverLog;
      } }) };
}

test('readiness checks the SDK adb, named AVD, boot and installed app', t => {
  const { calls, transport } = harness(t);
  const evidence = {};
  transport.ready(evidence);
  assert.equal(evidence.status, 'ready');
  assert.deepEqual(calls, ['devices -l', 'emu avd name', 'get-state', 'shell getprop sys.boot_completed', 'shell pm path com.nyctron.kitchensink']);
  for (const extra of [{ appId: 'com.example.other' }, { device: 'emulator-5556' }, { platform: 'ios' }, { host: 'darwin' }, { env: {} },
    { adb: '/foreign/adb' }, { env: { ...env, ADB_SERVER_SOCKET: 'tcp:other-host:5037' } }]) {
    assert.throws(() => kitchenAndroidTransport({ adb, platform, device, host: 'linux', env, ...extra }), /hosted local kitchen emulator/);
  }
});

test('adapter readiness probes the installed adapter package on the same hosted emulator', t => {
  const appId = 'com.nyctron.expo59adapters';
  const { calls, transport } = harness(t, { appId });
  transport.ready({});
  assert.equal(calls.at(-1), 'shell pm path ' + appId);
  assert.equal(transport.appId, appId);
  assert.equal(isInitialKitchenAndroidOffline({ result, junit, debug }, appId), false);
  assert.equal(isInitialKitchenAndroidOffline({ result, junit, debug: debug.replace('com.nyctron.kitchensink', appId) }), false);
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
  const source = mode === 'route-alert' ? routeAlertNativeFlow(platform) : `source for ${mode}`;
  let attempts = 0;
  const run = () => runMaestroFlow({ device, platform, directory: join(h.dir, mode), maestro: 'mock',
    label: `android/${mode}`, source, transport: h.transport, spawn: (_program, args, { cwd }) => {
      const report = args[args.indexOf('--output') + 1];
      assert.equal(cwd, join(h.dir, mode));
      assert.equal(readFileSync(args.at(-1), 'utf8'), mode === 'route-alert' ? withLaunchPermissions(source, permissions) : source);
      attempts++;
      if (attempts === 1) h.setOffline();
      if (attempts === 1 || retryFails) {
        const folder = join(cwd, 'debug', '.maestro', 'tests', '2026-12-10');
        mkdirSync(folder, { recursive: true });
        writeFileSync(join(folder, 'maestro.log'), classify ? failure.debug : failure.debug.replace(offline, 'Observable UI assertion failed'));
        if (failure.commands) {
          const timeline = join(cwd, 'artifacts', '2026-12-10', mode === 'route-alert' ? routeName : 'Kitchen sink direct imports');
          mkdirSync(timeline, { recursive: true });
          writeFileSync(join(timeline, 'commands.json'), JSON.stringify(failure.commands));
          if (failure.logcat) {
            mkdirSync(join(timeline, 'logs'));
            writeFileSync(join(timeline, 'logs', 'device-logcat.txt'), failure.logcat);
          }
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

const routeName = 'Kitchen sink android route confirmation';
const routeTrace = [
  "maestro.android.DeviceServerDiedException: Device server died during 'viewHierarchy' on emulator-5554 (525ms since last byte, connection age 18092ms): StatusRuntimeException: UNAVAILABLE: End of stream or IOException",
  '\tat maestro.android.AndroidDeviceConnection.onGrpcDeath(AndroidDeviceConnection.kt:319)',
  'Caused by: io.grpc.StatusRuntimeException: UNAVAILABLE: End of stream or IOException',
  '\tat maestro_android.MaestroDriverGrpc$MaestroDriverBlockingStub.viewHierarchy(MaestroDriverGrpc.java:747)',
].join('\n');
const tap = idRegex => ({ tapOnElement: { selector: { idRegex, optional: false }, optional: false } });
const visible = (idRegex, enabled) => ({ assertConditionCommand: { condition: { visible: { idRegex, enabled, optional: false } }, optional: false } });
const routeFailure = {
  result, junit: junit.replace('Kitchen sink direct imports', routeName).replace('Unknown error', routeTrace),
  debug: [
    debug.split('\n')[0],
    ...[
      'Define variables', 'Apply configuration', launch, 'Run flow when Platform is ANDROID', 'Run flow when Platform is IOS',
      'Assert that id: alias-result is visible', 'Tap on id: jump-alerts',
      'Assert that id: kitchen-alert-route-open, enabled is visible', 'Tap on id: kitchen-alert-route-open',
      'Assert that id: kitchen-alert-route is visible', 'Assert that id: kitchen-alert-request, disabled is visible',
      'Tap on id: kitchen-alert-route-draft',
    ].map(step => 'maestro.cli.runner.CliConsoleListener.onCommandStart: ' + step + ' RUNNING'),
    '20:18:55.836 [ERROR] maestro.cli.runner.TestSuiteInteractor.runFlow: Failed to complete flow',
    routeTrace,
  ].join('\n'),
  logcat: '12-16 20:18:54.332 I/adbd    (  442): host-17: already offline',
  commands: [
    { defineVariablesCommand: {} }, { applyConfigurationCommand: {} },
    { launchAppCommand: { appId: 'com.nyctron.kitchensink', clearState: true } },
    { runFlowCommand: { condition: { platform: 'ANDROID' } } }, { runFlowCommand: { condition: { platform: 'IOS' } } },
    visible('alias-result'), tap('jump-alerts'), visible('kitchen-alert-route-open', true), tap('kitchen-alert-route-open'),
    visible('kitchen-alert-route'), visible('kitchen-alert-request', false), tap('kitchen-alert-route-draft'),
  ].map((command, i) => ({ command, metadata: { sequenceNumber: i, depth: 0, timestamp: 1797452331978 + i,
    status: i === 11 ? 'RUNNING' : command.runFlowCommand ? 'SKIPPED' : 'COMPLETED' } })),
};

test('only the interrupted draft tap with a contemporaneous ADB disconnect qualifies', () => {
  assert.equal(isRouteDraftTransportLoss(routeFailure), true);
  const { junit, debug, logcat } = routeFailure;
  for (const patch of [
    { result: { status: 0 } }, { junit: junit.replace(routeName, 'Kitchen sink direct imports') },
    { junit: junit.replace(routeTrace, 'Assertion failed') }, { debug: debug.replace('viewHierarchy', 'deviceInfo') },
    { debug: debug.replace('kitchen-alert-route-draft', 'field-editable') },
    { logcat: logcat + '\nFATAL EXCEPTION: main' }, { logcat: logcat + '\nANR in com.nyctron.kitchensink' },
    { logcat: '' }, { logcat: logcat.replace('20:18:54', '20:18:50') }, { logcat: logcat.replace('20:18:54', '20:19:05') },
  ]) assert.equal(isRouteDraftTransportLoss({ ...routeFailure, ...patch }), false);
  for (const mutate of [
    steps => { steps[2].command.launchAppCommand.clearState = false; },
    steps => { steps[9].metadata.status = 'FAILED'; },
    steps => { steps[10].command.assertConditionCommand.condition.visible.enabled = true; },
    steps => { steps[11].metadata.status = 'COMPLETED'; },
  ]) {
    const commands = structuredClone(routeFailure.commands);
    mutate(commands);
    assert.equal(isRouteDraftTransportLoss({ ...routeFailure, commands }), false);
  }
});

test('the route restarts once, retains the interrupted attempt and requires a full pass', t => {
  for (const retryFails of [false, true]) {
    const h = harness(t), flow = runFakeFlow(h, { mode: 'route-alert', failure: routeFailure, retryFails });
    if (retryFails) assert.throws(flow.run, /flow failed/);
    else assert.equal(flow.run().verdict.executed, 1);
    assert.equal(flow.attempts(), 2);
    const record = JSON.parse(readFileSync(join(h.dir, 'route-alert-android-transport.json'), 'utf8'));
    assert.equal(record.reason, 'adb-stream-lost-during-route-draft');
    assert.equal(record.status, retryFails ? 'retry-failed' : 'retry-passed');
    assert.ok(record.initial.some(file => file.path.endsWith('/device-logcat.txt')));
  }
});

test('every Android session first settles the wire transport, clearing only for a flow that clears at launch', t => {
  const h = harness(t), order = [], lines = [];
  const source = nativeFlow('direct', { hostedAndroid: true, platform });
  const spawn = (_program, args) => {
    order.push('maestro after ' + h.wired.length + ' wire probes');
    writeFileSync(args[args.indexOf('--output') + 1], passed);
    return { status: 0, stdout: 'passed' };
  };
  runMaestroFlow({ device, platform, directory: join(h.dir, 'direct'), maestro: 'mock', label: 'android/direct', source, transport: h.transport, spawn, write: line => lines.push(line) });
  const session = JSON.parse(readFileSync(join(h.dir, 'direct', 'android-session.json'), 'utf8'));
  assert.equal(session.status, 'ready');
  assert.equal(session.clearApp, true);
  assert.equal(session.clears, 1);
  assert.equal(h.wired[1], 'pm clear com.nyctron.kitchensink');
  assert.deepEqual(order, ['maestro after ' + h.wired.length + ' wire probes']);
  assert.ok(h.calls.indexOf('shell pm path android') > h.calls.indexOf('emu avd name'));
  assert.ok(lines.some(line => /^Android session android\/direct attempt 1: transport 1 stayed app-ready \d+ ms .*clears 1, clear disruptions 0.*\); launchApp grants 6 requested permissions without Maestro's APK pull\n$/.test(line)));
  assert.throws(() => readFileSync(join(h.dir, 'direct', 'android-diagnostics.txt')), /ENOENT/);
  // Maestro runs the generated flow with the platform's requested permissions
  // named on its clearing launchApp, so it never pulls the APK to list them.
  assert.deepEqual(session.launchPermissions, permissions);
  assert.equal(readFileSync(join(h.dir, 'direct', 'flow.yaml'), 'utf8'), withLaunchPermissions(source, permissions));
  assert.ok(h.calls.indexOf('shell dumpsys package com.nyctron.kitchensink') > h.calls.lastIndexOf('devices -l'));

  const plain = harness(t);
  runMaestroFlow({ device, platform, directory: join(plain.dir, 'root'), maestro: 'mock', label: 'android/root', source: 'source for root', transport: plain.transport, spawn, write: () => {} });
  assert.equal(plain.wired.some(command => command.startsWith('pm clear')), false);
  assert.equal(plain.calls.some(command => command.includes('dumpsys')), false);
  assert.equal(readFileSync(join(plain.dir, 'root', 'flow.yaml'), 'utf8'), 'source for root');
  assert.equal(JSON.parse(readFileSync(join(plain.dir, 'root', 'android-session.json'), 'utf8')).launchPermissions, undefined);
});

test('Maestro never starts on a transport the wire gate could not settle', t => {
  const h = harness(t, { wireDown: true });
  let spawned = false;
  assert.throws(() => runMaestroFlow({ device, platform, directory: join(h.dir, 'direct'), maestro: 'mock', label: 'android/direct',
    source: nativeFlow('direct', { hostedAndroid: true, platform }), transport: h.transport, write: () => {}, spawn: () => { spawned = true; } }),
  /did not keep an app-ready ADB transport .*last: wire transport: device offline/);
  assert.equal(spawned, false);
  const session = JSON.parse(readFileSync(join(h.dir, 'direct', 'android-session.json'), 'utf8'));
  assert.equal(session.status, 'failed');
  assert.equal(session.clears, 0);
});

test('a failed Android session keeps device diagnostics without changing the verdict', t => {
  const h = harness(t), flow = runFakeFlow(h, { classify: false });
  assert.throws(flow.run, /flow failed/);
  const text = readFileSync(join(h.dir, 'direct', 'android-diagnostics.txt'), 'utf8');
  assert.match(text, /host-18: already offline/);
  assert.match(text, /## guest uptime and load\n90\.1 100\.2/);
  assert.equal(flow.attempts(), 1);
});

test('requested permissions are read up to three times, then the session fails before Maestro', t => {
  const late = harness(t, { dumpsysFailures: 2 });
  assert.deepEqual(late.transport.launchPermissions(), permissions);
  assert.equal(late.calls.filter(command => command.includes('dumpsys')).length, 3);
  assert.equal(late.elapsed(), 2_000);
  const adapter = harness(t, { appId: 'com.nyctron.expo59adapters' });
  assert.deepEqual(adapter.transport.launchPermissions(), permissions.map(name => name.replace('com.nyctron.kitchensink', 'com.nyctron.expo59adapters')));

  const down = harness(t, { dumpsysFailures: 3 });
  let spawned = false;
  assert.throws(() => runMaestroFlow({ device, platform, directory: join(down.dir, 'direct'), maestro: 'mock', label: 'android/direct',
    source: nativeFlow('direct', { hostedAndroid: true, platform }), transport: down.transport, write: () => {}, spawn: () => { spawned = true; } }),
  /Could not read the requested permissions of com\.nyctron\.kitchensink from emulator-5554/);
  assert.equal(spawned, false);
  const session = JSON.parse(readFileSync(join(down.dir, 'direct', 'android-session.json'), 'utf8'));
  assert.equal(session.status, 'failed');
  assert.match(session.error, /Could not read the requested permissions/);
});

test('diagnostics read the SDK ADB server log from TMPDIR, else /tmp, for this uid', t => {
  const log = 'adb I 12-23 15:23:19 emulator-5554: connection terminated: read failed';
  const h = harness(t, { serverLog: log, tmp: '/runner/tmp' });
  assert.match(h.transport.diagnose(), /## host ADB server log \(last 40 lines\)\nadb I 12-23 15:23:19 emulator-5554: connection terminated: read failed\n$/);
  assert.equal(harness.lastRead, join('/runner/tmp', 'adb.1001.log'));
  const plain = harness(t, { serverLog: log, uid: 0 });
  plain.transport.diagnose();
  assert.equal(harness.lastRead, join('/tmp', 'adb.0.log'));
  assert.match(harness(t).transport.diagnose(), /## host ADB server log \(last 40 lines\)\n\(unavailable\)\n$/);
});
