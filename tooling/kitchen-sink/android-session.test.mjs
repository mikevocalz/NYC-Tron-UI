import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { ANDROID_SESSION_LIMITS, WIRE_READY, adbRequest, adbWireShell, androidDiagnostics, deviceRow, flowClearsAppFirst,
  requestedPermissions, settleAndroidSession, wireShell, withLaunchPermissions } from './android-session.mjs';
import { nativeFlow } from './native-flow.mjs';
import { routeAlertNativeFlow } from './native-flow-route-alert.mjs';
import { sheetDialogNativeFlow } from './native-flow-sheet-dialog.mjs';
import { expo59NativeFlow } from '../v2/expo59-ui-proof.mjs';
import { adapterFlow } from '../v2/expo59-adapters-proof.mjs';

const serial = 'emulator-5554', appId = 'com.nyctron.kitchensink';
const okay = Buffer.from('OKAY'), fail = message => Buffer.concat([Buffer.from('FAIL' + Buffer.byteLength(message).toString(16).padStart(4, '0')), Buffer.from(message)]);

/** A local stand-in for the ADB server: records requests, answers with `reply(requests, socket)`. */
async function fakeAdbServer(t, reply) {
  const requests = [];
  const server = createServer(socket => {
    let buffer = Buffer.alloc(0);
    socket.on('data', chunk => {
      buffer = Buffer.concat([buffer, chunk]);
      while (buffer.length >= 4) {
        const length = Number.parseInt(buffer.subarray(0, 4).toString('ascii'), 16);
        if (buffer.length < 4 + length) break;
        requests.push(buffer.subarray(4, 4 + length).toString('utf8'));
        buffer = buffer.subarray(4 + length);
        reply(requests, socket);
      }
    });
    socket.on('error', () => {});
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  return { port: server.address().port, requests };
}

test('host requests carry a four-digit hex length like dadb', () => {
  assert.equal(adbRequest('host:transport:emulator-5554').toString('ascii'), '001chost:transport:emulator-5554');
  assert.equal(adbRequest('shell:echo ' + WIRE_READY).toString('ascii').slice(0, 4), (6 + 5 + WIRE_READY.length).toString(16).padStart(4, '0'));
  assert.throws(() => adbRequest(''), /length/);
});

test('the wire probe opens the transport, runs the shell command and returns its output', async t => {
  const fake = await fakeAdbServer(t, (requests, socket) => {
    if (requests.length === 1) socket.write(okay);
    else { socket.write(okay); socket.end(WIRE_READY + '\n'); }
  });
  const result = await adbWireShell({ serial, command: 'echo ' + WIRE_READY, port: fake.port });
  assert.deepEqual(result, { ok: true, stage: 'output', output: WIRE_READY + '\n' });
  assert.deepEqual(fake.requests, ['host:transport:emulator-5554', 'shell:echo ' + WIRE_READY]);
});

test('replies split across packets and coalesced statuses are both read', async t => {
  const split = await fakeAdbServer(t, (requests, socket) => {
    const bytes = requests.length === 1 ? okay : Buffer.concat([okay, Buffer.from('Success\n')]);
    for (const byte of bytes) socket.write(Buffer.from([byte]));
    if (requests.length === 2) socket.end();
  });
  assert.deepEqual(await adbWireShell({ serial, command: 'pm clear ' + appId, port: split.port }), { ok: true, stage: 'output', output: 'Success\n' });
  // The server answering both requests at once (transport OKAY, shell OKAY and output) must not be misread.
  const coalesced = await fakeAdbServer(t, (requests, socket) => {
    if (requests.length === 1) socket.write(Buffer.concat([okay, okay, Buffer.from('ok\n')]));
    if (requests.length === 2) socket.end();
  });
  assert.equal((await adbWireShell({ serial, command: 'echo ok', port: coalesced.port })).output, 'ok\n');
});

test('a refused transport reports the server message and the stage', async t => {
  // The failing job's error: the ADB server refuses host:transport with "device offline".
  const offline = await fakeAdbServer(t, (_requests, socket) => socket.end(fail('device offline')));
  assert.deepEqual(await adbWireShell({ serial, command: 'echo x', port: offline.port }), { ok: false, stage: 'transport', message: 'device offline' });
  const shell = await fakeAdbServer(t, (requests, socket) => requests.length === 1 ? socket.write(okay) : socket.end(fail('closed')));
  assert.deepEqual(await adbWireShell({ serial, command: 'echo x', port: shell.port }), { ok: false, stage: 'shell', message: 'closed' });
  const garbage = await fakeAdbServer(t, (_requests, socket) => socket.end('WHAT'));
  assert.equal((await adbWireShell({ serial, command: 'echo x', port: garbage.port })).message, 'unexpected reply "WHAT"');
  const closed = await fakeAdbServer(t, (_requests, socket) => socket.end());
  assert.deepEqual(await adbWireShell({ serial, command: 'echo x', port: closed.port }), { ok: false, stage: 'transport', message: 'connection closed' });
});

test('a silent server times out and a missing server is refused, without throwing', async t => {
  const silent = await fakeAdbServer(t, () => {});
  assert.deepEqual(await adbWireShell({ serial, command: 'echo x', port: silent.port, timeoutMs: 50 }), { ok: false, stage: 'transport', message: 'timed out after 50ms' });
  const unused = createServer();
  await new Promise(resolve => unused.listen(0, '127.0.0.1', resolve));
  const port = unused.address().port;
  await new Promise(resolve => unused.close(resolve));
  const refused = await adbWireShell({ serial, command: 'echo x', port });
  assert.equal(refused.ok, false);
  assert.equal(refused.message, 'ECONNREFUSED');
});

test('the probe script runs as its own process for the synchronous harness', async t => {
  const fake = await fakeAdbServer(t, (requests, socket) => requests.length === 1 ? socket.write(okay) : (socket.write(okay), socket.end(WIRE_READY + '\n')));
  const script = fileURLToPath(new URL('./android-session.mjs', import.meta.url));
  const child = spawn(process.execPath, [script, '--wire', serial, '2000', String(fake.port), 'echo', WIRE_READY]);
  let stdout = '';
  child.stdout.on('data', chunk => { stdout += chunk; });
  assert.equal(await new Promise(resolve => child.on('close', resolve)), 0);
  assert.deepEqual(JSON.parse(stdout), { ok: true, stage: 'output', output: WIRE_READY + '\n' });
  assert.deepEqual(fake.requests, ['host:transport:emulator-5554', 'shell:echo ' + WIRE_READY]);

  const calls = [];
  const run = (program, args, options) => { calls.push([program, args, options.timeout]); return { status: 0, stdout: '{"ok":true,"stage":"output","output":"Success\\n"}\n' }; };
  assert.equal(wireShell({ serial, command: 'pm clear ' + appId, run }).output, 'Success\n');
  assert.deepEqual(calls[0][1].slice(1), ['--wire', serial, '5000', '5037', 'pm clear ' + appId]);
  assert.equal(calls[0][2], 10_000);
  assert.deepEqual(wireShell({ serial, command: 'x', run: () => ({ status: 1, stdout: '' }) }), { ok: false, stage: 'process', message: 'exit 1' });
  assert.deepEqual(wireShell({ serial, command: 'x', run: () => ({ status: 0, stdout: 'nope' }) }), { ok: false, stage: 'process', message: 'unreadable probe output' });
});

test('device rows name one serial, its state and transport id', () => {
  assert.deepEqual(deviceRow('List of devices attached\nemulator-5554  device product:sdk model:x transport_id:7\n', serial), { state: 'device', transportId: '7' });
  assert.deepEqual(deviceRow('List of devices attached\nemulator-5554 offline transport_id:8', serial), { state: 'offline', transportId: '8' });
  assert.deepEqual(deviceRow('List of devices attached\n', serial), { problem: 'device not listed' });
  assert.deepEqual(deviceRow('* daemon started', serial), { problem: 'unreadable device list' });
  assert.throws(() => deviceRow('List of devices attached\nemulator-5554 device\nemulator-5556 device', serial), /unique/);
  assert.throws(() => deviceRow('List of devices attached\nemulator-5556 device', serial), /Unexpected/);
});

test('every hosted Android flow clears state at its first launch; other sources do not ask for a clear', () => {
  for (const flow of [nativeFlow('direct', { hostedAndroid: true, platform: 'android' }), nativeFlow('root', { hostedAndroid: true, platform: 'android' }),
    routeAlertNativeFlow('android'), sheetDialogNativeFlow('android'), expo59NativeFlow('direct'), expo59NativeFlow('root'), adapterFlow({ hostedAndroid: true })]) {
    assert.equal(flowClearsAppFirst(flow), true);
  }
  for (const source of ['source for direct', '- launchApp:\n    clearState: false', '- launchApp:\n    stopApp: false\n    clearState: true',
    '  - launchApp:\n    clearState: true', '']) assert.equal(flowClearsAppFirst(source), false, source);
});

/**
 * A scripted emulator on a fake clock. `script(clock, wired)` may change the
 * device state; `clearEffect` runs after each successful `pm clear`.
 */
function emulator({ state = 'device', transportId = '1', boot = '1', pm = true, app = true, wireFails = () => false, clearEffect = () => {}, devices } = {}) {
  let clock = 0;
  const device = { state, transportId, boot, pm, app };
  const calls = [], wired = [];
  const adb = (args, targeted = true) => {
    calls.push((targeted ? '-s ' : '') + args.join(' '));
    const key = args.join(' ');
    if (key === 'devices -l') return 'List of devices attached\n' + (devices ?? `${serial} ${device.state} transport_id:${device.transportId}`);
    if (key === 'reconnect') { device.reconnected = (device.reconnected ?? 0) + 1; return 'reconnecting'; }
    if (device.state !== 'device') return undefined;
    if (key === 'shell getprop sys.boot_completed') return device.boot;
    if (key === 'shell pm path android') return device.pm ? 'package:/system/framework/framework-res.apk' : undefined;
    if (key === 'shell pm path ' + appId) return device.app ? 'package:/data/app/~~x/' + appId + '/base.apk' : '';
    return assert.fail(key);
  };
  const wire = command => {
    wired.push({ at: clock, command });
    if (device.state !== 'device' || wireFails(clock)) return { ok: false, stage: 'transport', message: 'device offline' };
    if (command === 'echo ' + WIRE_READY) return { ok: true, stage: 'output', output: WIRE_READY + '\n' };
    if (command === 'pm clear ' + appId) { clearEffect(device, clock); return { ok: true, stage: 'output', output: 'Success\n' }; }
    return assert.fail(command);
  };
  const settle = (options = {}) => {
    const evidence = {};
    try { return settleAndroidSession({ serial, appId, adb, wire, now: () => clock, sleep: ms => { clock += ms; tick?.(device, clock); }, evidence, ...options }); }
    finally { settle.evidence = evidence; }
  };
  let tick;
  return { device, calls, wired, settle, onTick: fn => { tick = fn; }, elapsed: () => clock };
}

test('a healthy emulator clears once, then must stay app-ready on one transport for the whole window', () => {
  const e = emulator();
  const evidence = e.settle({ clearApp: true });
  assert.equal(evidence.status, 'ready');
  assert.equal(evidence.clears, 1);
  assert.equal(evidence.clearDisruptions, 0);
  assert.equal(evidence.stableTransportId, '1');
  assert.equal(evidence.afterClear, true);
  assert.ok(evidence.stableForMs >= ANDROID_SESSION_LIMITS.stableMs);
  assert.deepEqual(e.calls.slice(0, 4), ['devices -l', '-s shell getprop sys.boot_completed', '-s shell pm path android', '-s shell pm path ' + appId]);
  assert.deepEqual(e.wired.slice(0, 2).map(entry => entry.command), ['echo ' + WIRE_READY, 'pm clear ' + appId]);
  // Every second of the window re-proves the wire path Maestro uses.
  assert.ok(e.wired.filter(entry => entry.command.startsWith('echo')).length >= 9);
  assert.equal(e.calls.includes('-s reconnect'), false);
});

test('without a clearing flow the gate never clears app data', () => {
  const e = emulator(), evidence = e.settle();
  assert.equal(evidence.status, 'ready');
  assert.equal(evidence.clears, 0);
  assert.equal(e.wired.some(entry => entry.command.startsWith('pm clear')), false);
});

test('a clear that drops the transport (job 158290465977) is waited out, reconnected and repeated on the new transport', () => {
  let drops = 0;
  const e = emulator({ clearEffect: device => { if (drops++ === 0) { device.state = 'offline'; device.offlineUntil = 3_000; } } });
  e.onTick((device, clock) => { if (device.state === 'offline' && clock >= device.offlineUntil) { device.state = 'device'; device.transportId = '2'; } });
  const evidence = e.settle({ clearApp: true });
  assert.equal(evidence.status, 'ready');
  assert.equal(evidence.clears, 2);
  assert.equal(evidence.clearDisruptions, 1);
  assert.equal(evidence.offlineSeen >= 1, true);
  assert.equal(evidence.reconnects >= 1, true);
  assert.equal(evidence.stableTransportId, '2');
  const lost = evidence.events.find(event => event.event === 'lost');
  assert.equal(lost.problem, 'offline');
  assert.equal(lost.afterClear, true);
  assert.ok(evidence.reconnects <= ANDROID_SESSION_LIMITS.maxReconnects);
});

test('the CLI reporting "device" is not enough while the server refuses the wire transport', () => {
  // Maestro #3451: adb shell works, dadb's host:transport gets "device offline".
  const e = emulator({ wireFails: clock => clock < 5_000 });
  const evidence = e.settle({ clearApp: true });
  assert.equal(evidence.status, 'ready');
  assert.equal(evidence.events[0].problem, 'wire transport: device offline');
  assert.ok(evidence.elapsedMs >= 5_000 + ANDROID_SESSION_LIMITS.stableMs);
  assert.equal(e.wired.find(entry => entry.command.startsWith('pm clear')).at >= 5_000, true);
});

test('a transport that changes id inside the window restarts it, and a wire loss after the clear counts as a clear disruption', () => {
  const e = emulator({ wireFails: clock => clock === 3_000 });
  e.onTick((device, clock) => { if (clock === 12_000) device.transportId = '5'; });
  const evidence = e.settle({ clearApp: true });
  assert.equal(evidence.status, 'ready');
  assert.equal(evidence.clearDisruptions, 2);
  assert.equal(evidence.transportChanges, 1);
  assert.equal(evidence.stableTransportId, '5');
  assert.equal(evidence.clears, 3);
});

test('repeated clear disruptions stop the canary but still require a stable transport', () => {
  const e = emulator({ clearEffect: device => { device.state = 'offline'; device.offlineUntil = Infinity; } });
  e.onTick((device, clock) => { if (device.state === 'offline' && device.offlineUntil === Infinity) device.offlineUntil = clock + 2_000; else if (device.state === 'offline' && clock >= device.offlineUntil) device.state = 'device'; });
  const evidence = e.settle({ clearApp: true });
  assert.equal(evidence.status, 'ready');
  assert.equal(evidence.clears, ANDROID_SESSION_LIMITS.maxClearDisruptions);
  assert.equal(evidence.clearDisruptions, ANDROID_SESSION_LIMITS.maxClearDisruptions);
  assert.equal(evidence.clearCanaryStopped, true);
  assert.equal(evidence.afterClear, false);
  assert.equal(evidence.reconnects, ANDROID_SESSION_LIMITS.maxReconnects);
});

test('boot, package manager and app gaps hold the session; a gate that never settles fails with its last problem', () => {
  for (const [settings, problem] of [[{ boot: '0' }, 'boot not completed'], [{ pm: false }, 'package manager not ready'],
    [{ app: false }, 'app not installed'], [{ state: 'offline' }, 'offline'], [{ devices: '' }, 'device not listed'], [{ state: 'unauthorized' }, 'state unauthorized']]) {
    const e = emulator(settings);
    assert.throws(() => e.settle({ clearApp: true }), new RegExp('did not keep an app-ready ADB transport.*\\(last: ' + problem + '\\)'));
    assert.equal(e.settle.evidence.status, 'failed');
    assert.equal(e.settle.evidence.lastProblem, problem);
    assert.equal(e.elapsed(), ANDROID_SESSION_LIMITS.timeoutMs);
    assert.equal(e.wired.some(entry => entry.command.startsWith('pm clear')), false);
    assert.ok(e.settle.evidence.reconnects <= ANDROID_SESSION_LIMITS.maxReconnects);
  }
  const late = emulator({ boot: '0' });
  late.onTick((device, clock) => { if (clock >= 20_000) device.boot = '1'; });
  assert.equal(late.settle({ clearApp: true }).status, 'ready');
});

test('a second device is an identity error, not something to wait out', () => {
  const e = emulator({ devices: `${serial} device\nemulator-5556 device` });
  assert.throws(() => e.settle(), /unique local Android emulator/);
});

test('diagnostics keep only adbd, process-kill, crash and clear lines from logcat', () => {
  const calls = [];
  const adb = (args, targeted = true, limit) => {
    calls.push([args.join(' '), targeted, limit]);
    if (args[0] === 'logcat') return ['12-23 04:26:01.900  1  1 I ActivityManager: Force stopping com.nyctron.kitchensink appid=10200 user=0: clear data',
      '12-23 04:26:02.100  442  442 I adbd    : host-18: already offline', '12-23 04:26:02.200 900 900 D Unrelated: noise',
      '12-23 04:26:02.300  321 321 I lowmemorykiller: Kill \'com.example\' (1234)'].join('\n');
    if (args[0] === 'devices') return 'List of devices attached\nemulator-5554 device transport_id:3';
    return undefined;
  };
  const text = androidDiagnostics({ adb });
  assert.match(text, /host-18: already offline/);
  assert.match(text, /lowmemorykiller/);
  assert.match(text, /Force stopping com\.nyctron\.kitchensink .*clear data/);
  assert.doesNotMatch(text, /Unrelated/);
  assert.match(text, /## guest uptime and load\n\(unavailable\)/);
  assert.deepEqual(calls[0], ['logcat -d -v threadtime -b main,system,crash', true, 20_000]);
});

test('diagnostics end with the host ADB server log tail and survive an unreadable log', () => {
  const adb = args => args[0] === 'devices' ? 'List of devices attached\nemulator-5554 device transport_id:3' : undefined;
  const lines = Array.from({ length: 60 }, (_, i) => `adb I 12-23 15:23:${String(i).padStart(2, '0')} line ${i}`);
  lines.push('adb I 12-23 15:23:19 emulator-5554: connection terminated: read failed');
  const text = androidDiagnostics({ adb, serverLog: () => lines.join('\n') + '\n' });
  const tail = text.slice(text.indexOf('## host ADB server log (last 40 lines)\n'));
  assert.ok(text.indexOf('## logcat') < text.indexOf('## host ADB server log'));
  assert.match(tail, /emulator-5554: connection terminated: read failed\n$/);
  assert.doesNotMatch(tail, /line 20\n/);
  assert.equal(tail.trim().split('\n').length, 41);
  for (const serverLog of [() => undefined, () => { throw new Error('ENOENT'); }, undefined]) {
    assert.match(androidDiagnostics({ adb, serverLog }), /## host ADB server log \(last 40 lines\)\n\(unavailable\)\n$/);
  }
});

// Layout of AOSP's per-package `dumpsys package <name>` section (dumpPackageLPr):
// "Package [<name>] (<hash>):", then "requested permissions:" with one name per
// line, restricted ones suffixed ": restricted=true".
const dumpsys = readFileSync(new URL('./fixtures/android-dumpsys-package.txt', import.meta.url), 'utf8').replaceAll('\r\n', '\n');

test('requested permissions come from the app\'s own dumpsys block only', () => {
  assert.deepEqual(requestedPermissions(dumpsys, appId), [
    'android.permission.INTERNET', 'android.permission.READ_EXTERNAL_STORAGE', 'android.permission.SYSTEM_ALERT_WINDOW',
    'android.permission.VIBRATE', 'android.permission.WRITE_EXTERNAL_STORAGE', 'com.nyctron.kitchensink.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION',
  ]);
  const block = '    requested permissions:\n';
  for (const [text, message] of [
    ['', /0 sections/], [dumpsys.replace('Package [com.nyctron.kitchensink]', 'Package [com.example.other]'), /0 sections/],
    [dumpsys + '\n  Package [com.nyctron.kitchensink] (9f9f9f):\n', /2 sections/],
    [dumpsys.replace(block, ''), /0 requested-permission blocks/],
    [dumpsys.replace(block, block.replace('requested', 'declared')), /0 requested-permission blocks/],
    [dumpsys.replace('    install permissions:\n', block), /2 requested-permission blocks/],
    [dumpsys.replace(/( {4}requested permissions:\n)(?: {6}.*\n)+/, '$1'), /no requested permissions/],
    [dumpsys.replace('      android.permission.VIBRATE\n', '      android.permission.VIBRATE; reboot\n'), /Unreadable requested permission/],
  ]) assert.throws(() => requestedPermissions(text, appId), message);
  // A requested-permissions block outside the app's section never counts.
  assert.throws(() => requestedPermissions(dumpsys.replace(block, '').replace('Key Set Manager:\n', 'Key Set Manager:\n' + block + '      android.permission.CAMERA\n'), appId),
    /0 requested-permission blocks/);
});

test('every hosted Android flow that clears at launch takes the explicit grants on that launchApp alone', () => {
  const permissions = requestedPermissions(dumpsys, appId);
  const flows = [nativeFlow('direct', { platform: 'android', hostedAndroid: true }), nativeFlow('root', { platform: 'android', hostedAndroid: true }),
    routeAlertNativeFlow('android'), sheetDialogNativeFlow('android'), expo59NativeFlow('direct'), expo59NativeFlow('root'),
    adapterFlow({ hostedAndroid: true })];
  for (const source of flows) {
    assert.equal(flowClearsAppFirst(source), true);
    const flow = withLaunchPermissions(source, permissions);
    const lines = flow.split('\n'), at = lines.indexOf('- launchApp:');
    assert.deepEqual(lines.slice(at, at + 3 + permissions.length), ['- launchApp:', '    clearState: true', '    permissions:',
      ...permissions.map(name => `      "${name}": allow`)]);
    assert.equal(lines.filter(line => line === '    permissions:').length, 1);
    // Everything else is the generated flow, unchanged and in order.
    assert.equal(lines.filter((line, i) => i <= at + 1 || i > at + 2 + permissions.length).join('\n'), source);
  }
  assert.throws(() => withLaunchPermissions('- launchApp:\n    clearState: false\n', permissions), /clears state/);
  assert.throws(() => withLaunchPermissions(flows[0], []), /permission names/);
  assert.throws(() => withLaunchPermissions(flows[0], ['android.permission.CAMERA: deny']), /permission names/);
  assert.throws(() => withLaunchPermissions(flows[0].replace('    clearState: true', '    clearState: true\n    permissions:\n      all: deny'), permissions), /already names permissions/);
});
