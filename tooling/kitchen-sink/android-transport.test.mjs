import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { isInitialKitchenAndroidOffline, kitchenAndroidTransport } from './android-transport.mjs';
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

function harness(t, { permanent = false, initialState = 'device', avd = 'test', devices, missingApp = false, boot = '1' } = {}) {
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
      case 'devices -l': stdout = 'List of devices attached\n' + (devices ?? `${device} ${state} transport_id:1`); break;
      case 'emu avd name': stdout = avd + '\nOK'; break;
      case 'get-state': stdout = state; break;
      case 'shell getprop sys.boot_completed': stdout = boot; break;
      case 'shell pm path com.nyctron.kitchensink': stdout = missingApp ? '' : 'package:/data/app/install/base.apk'; break;
      case 'reconnect': if (!permanent) state = 'device'; stdout = 'reconnecting emulator-5554 [offline]'; break;
      default: assert.fail(suffix);
    }
    return { status: 0, stdout };
  };
  return { calls, dir, setOffline: () => { state = 'offline'; },
    transport: kitchenAndroidTransport({ adb, platform, device, host: 'linux', env, run, now: () => clock, sleep: ms => { clock += ms; }, timeout: 2_000 }) };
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

test('an already-healed transport is rechecked without any kick', t => {
  const h = harness(t), evidence = {};
  h.transport.ready(evidence, true);
  assert.equal(evidence.reconnectAttempted, false);
  assert.throws(() => h.transport.ready({}, true), /Already attempted/);
});

function runFakeFlow(h, { classify = true, retryFails = false, retryBadXml = false, mode = 'direct' } = {}) {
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
        writeFileSync(join(folder, 'maestro.log'), classify ? debug : debug.replace(offline, 'Observable UI assertion failed'));
        writeFileSync(report, junit);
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
