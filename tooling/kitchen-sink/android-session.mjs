// One settled ADB transport before every Maestro session on the hosted emulator.
//
// Job 158290465977 (installed-ui / android, run 51243283496) lost the kitchen
// emulator twice in a row at the first `launchApp clearState`. Both sessions
// had already reached the device over Maestro's gRPC tunnel, and both ran
// `pm clear com.nyctron.kitchensink` successfully (316 ms and 428 ms). Within
// 3 ms of that clear returning, Maestro's next dadb request,
// `host:transport:emulator-5554` for `am force-stop`, got "device offline".
// The single recovery between them had seen the same transport stay ready for
// ten seconds through the SDK adb CLI, so a CLI probe on an idle device does
// not show this loss. Maestro issue #3451 reports the same split: the CLI
// keeps working while dadb's `host:transport` request is refused.
//
// So before each Android session the harness proves the path Maestro
// actually uses and the clear that first looked like the cause:
// - the ADB server's own wire protocol (`host:transport:<serial>` and then
//   `shell:`), exactly what dadb's AdbServerDadb.open sends, from a separate
//   process so the harness stays synchronous;
// - boot completion, a responding package manager (`pm path android`) and the
//   installed app;
// - when the flow itself starts with `launchApp clearState: true`, one
//   `pm clear <app>` over that same wire path, followed by an unbroken window
//   in which every probe passes on one transport id. A clear that loses the
//   transport is recorded and repeated (a bounded number of times) only after
//   the device is back, so Maestro's own clear runs on a transport that just
//   survived one. The flow still clears state itself; this adds no shortcut.
// An offline transport gets a bounded `adb -s <serial> reconnect`. Nothing here
// restarts the ADB server, and every probe is recorded beside the stage.
// dadb's request format (AdbServer.send, named in both failure stacks):
// https://github.com/mobile-dev-inc/dadb/blob/master/dadb/src/main/kotlin/dadb/adbserver/AdbServer.kt
// Maestro issue: https://github.com/mobile-dev-inc/Maestro/issues/3451
//
// What actually drops the transport (14 launch-time losses, 8 jobs, Dec 21-23):
// every one fell between Maestro's "Clearing app state" and "Launching app"
// log lines of the first `launchApp clearState`, in any session (first
// kitchen stage, root stage, Expo 59 stages, adapters). In the pinned Maestro
// 2.12.1 that gap is Orchestra.launchAppCommand -> setPermissions with its
// default `all: allow` -> AndroidDriver.setAllPermissions ->
// AndroidAppFiles.getApkFile: `pm path <app>` and an adb sync pull of the
// whole installed base.apk to the host, only to read its <uses-permission>
// names, inside runCatching so a failed pull is swallowed. The emulator's
// adbd logged "host-N: connection terminated: write failed" / "read failed"
// (the host end of its pipe closed) during that pull, 0.2-0.5 s after the
// clear, and the next dadb request (`am force-stop`) got "device offline".
// The same `pm clear` issued by this gate, with no APK pull, survived 42 of
// 42 times on the same emulators, including the two jobs whose Maestro
// pulls dropped (158632267345, 158691639107). So the bulk guest-to-host APK
// transfer is what loses the transport, not the clear.
// launchPermissions() therefore reads the platform's requested permissions
// (`dumpsys package <app>`, a few KB of text) and withLaunchPermissions()
// hands them to that launchApp as an explicit `permissions:` map: Maestro
// then makes the same per-permission grant calls (setPermissionInternal) it
// makes for `all: allow`, and skips the APK pull. clearState stays Maestro's.
import { spawnSync } from 'node:child_process';
import { connect as netConnect } from 'node:net';
import { fileURLToPath } from 'node:url';

export const ADB_SERVER = Object.freeze({ host: '127.0.0.1', port: 5037 });
export const ANDROID_SESSION_LIMITS = Object.freeze({
  timeoutMs: 120_000, stableMs: 8_000, intervalMs: 1_000, maxReconnects: 2, maxClearDisruptions: 3,
});
export const WIRE_READY = 'nyc-tron-adb-ready';

/** An ADB host request: four lowercase hex digits of length, then the payload. */
export function adbRequest(payload) {
  const bytes = Buffer.from(String(payload), 'utf8');
  if (!bytes.length || bytes.length > 0xffff) throw new Error('ADB request length out of range');
  return Buffer.concat([Buffer.from(bytes.length.toString(16).padStart(4, '0'), 'ascii'), bytes]);
}

/**
 * Opens `host:transport:<serial>` on the local ADB server and runs one
 * `shell:` command on it, the way dadb does. Resolves to
 * { ok, stage, message?, output? }; never rejects.
 */
export function adbWireShell({ serial, command, host = ADB_SERVER.host, port = ADB_SERVER.port, timeoutMs = 5_000, connect = netConnect }) {
  return new Promise(resolve => {
    let settled = false, stage = 'connect', buffer = Buffer.alloc(0);
    const socket = connect({ host, port });
    const done = result => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.destroy();
      resolve(result);
    };
    const timer = setTimeout(() => done({ ok: false, stage, message: `timed out after ${timeoutMs}ms` }), timeoutMs);
    // Returns true once a full status (and FAIL message) has been consumed.
    const status = () => {
      if (buffer.length < 4) return undefined;
      const word = buffer.subarray(0, 4).toString('ascii');
      if (word === 'OKAY') { buffer = buffer.subarray(4); return true; }
      if (word !== 'FAIL') { done({ ok: false, stage, message: 'unexpected reply ' + JSON.stringify(word) }); return false; }
      if (buffer.length < 8) return undefined;
      const length = Number.parseInt(buffer.subarray(4, 8).toString('ascii'), 16);
      if (!Number.isSafeInteger(length) || buffer.length < 8 + length) return undefined;
      done({ ok: false, stage, message: buffer.subarray(8, 8 + length).toString('utf8') });
      return false;
    };
    socket.on('connect', () => { stage = 'transport'; socket.write(adbRequest('host:transport:' + serial)); });
    socket.on('data', chunk => {
      buffer = Buffer.concat([buffer, chunk]);
      if (stage === 'transport') {
        const accepted = status();
        if (!accepted) return;
        stage = 'shell';
        socket.write(adbRequest('shell:' + command));
      }
      if (stage === 'shell') {
        const accepted = status();
        if (!accepted) return;
        stage = 'output';
      }
    });
    socket.on('end', () => {
      if (stage === 'output') done({ ok: true, stage, output: buffer.toString('utf8') });
      else done({ ok: false, stage, message: 'connection closed' });
    });
    socket.on('error', error => done({ ok: false, stage, message: error.code ?? error.message }));
  });
}

/** Synchronous wrapper: runs adbWireShell in a child Node process. */
export function wireShell({ serial, command, timeoutMs = 5_000, port = ADB_SERVER.port, run = spawnSync, node = process.execPath, script = fileURLToPath(import.meta.url) }) {
  const child = run(node, [script, '--wire', serial, String(timeoutMs), String(port), command],
    { encoding: 'utf8', timeout: timeoutMs + 5_000, maxBuffer: 1024 * 1024, killSignal: 'SIGKILL' });
  if (child.error || child.status !== 0) return { ok: false, stage: 'process', message: child.error?.message ?? `exit ${child.status}` };
  try { return JSON.parse(child.stdout); }
  catch { return { ok: false, stage: 'process', message: 'unreadable probe output' }; }
}

/** One serial's row from `adb devices -l`, or a problem string. */
export function deviceRow(listing, serial) {
  const rows = String(listing ?? '').split(/\r?\n/).map(row => row.trim()).filter(Boolean);
  if (rows.shift() !== 'List of devices attached') return { problem: 'unreadable device list' };
  if (rows.length > 1) throw new Error('Cannot identify a unique local Android emulator');
  if (!rows.length) return { problem: 'device not listed' };
  const [, found, state] = /^(\S+)\s+(\S+)/.exec(rows[0]) ?? [];
  if (found !== serial) throw new Error('Unexpected local Android device');
  return { state, transportId: /(?:^|\s)transport_id:(\d+)(?:\s|$)/.exec(rows[0])?.[1] };
}

/**
 * The permissions `appId` requests, from `dumpsys package <appId>`: the one
 * "requested permissions:" block inside that package's own section. These are
 * the names the platform kept from the manifest's <uses-permission> entries
 * (an entry whose maxSdkVersion is below the device API is dropped there;
 * Maestro would still try it and ignore the failed grant). Throws rather
 * than guess when the section or the block is missing or ambiguous.
 */
export function requestedPermissions(dumpsys, appId) {
  const lines = String(dumpsys ?? '').split(/\r?\n/);
  const indent = line => line.length - line.trimStart().length;
  const starts = lines.flatMap((line, i) => line.trimStart().startsWith(`Package [${appId}] (`) ? [i] : []);
  if (starts.length !== 1) throw new Error(`dumpsys package lists ${starts.length} sections for ${appId}`);
  const base = indent(lines[starts[0]]);
  let end = starts[0] + 1;
  while (end < lines.length && (!lines[end].trim() || indent(lines[end]) > base)) end++;
  const section = lines.slice(starts[0] + 1, end);
  const blocks = section.flatMap((line, i) => line.trim() === 'requested permissions:' ? [i] : []);
  if (blocks.length !== 1) throw new Error(`dumpsys package shows ${blocks.length} requested-permission blocks for ${appId}`);
  const depth = indent(section[blocks[0]]), names = [];
  for (const line of section.slice(blocks[0] + 1)) {
    if (!line.trim()) continue;
    if (indent(line) <= depth) break;
    const name = line.trim().split(':', 1)[0];
    if (!/^[A-Za-z0-9._]+$/.test(name)) throw new Error('Unreadable requested permission ' + JSON.stringify(line.trim()));
    if (!names.includes(name)) names.push(name);
  }
  if (!names.length) throw new Error(`dumpsys package shows no requested permissions for ${appId}`);
  return names;
}

/**
 * The flow with an explicit `permissions:` map (each requested permission
 * allowed) on its first top-level `launchApp`, which must clear state and
 * must not already name permissions. Maestro grants each one exactly as for
 * its default `all: allow`, without pulling the APK to read them.
 */
export function withLaunchPermissions(source, permissions) {
  if (!flowClearsAppFirst(source)) throw new Error('Only a flow whose first launchApp clears state takes launch permissions');
  if (!Array.isArray(permissions) || !permissions.length || permissions.some(name => !/^[A-Za-z0-9._]+$/.test(name))) {
    throw new Error('Launch permissions must be platform permission names');
  }
  const lines = String(source).split(/\r?\n/);
  const at = lines.indexOf('- launchApp:');
  let end = at + 1;
  while (end < lines.length && lines[end].startsWith('    ')) end++;
  if (lines.slice(at + 1, end).some(line => /^ {4}permissions:/.test(line))) throw new Error('The launchApp already names permissions');
  return [...lines.slice(0, at + 2), '    permissions:', ...permissions.map(name => `      "${name}": allow`), ...lines.slice(at + 2)].join('\n');
}

/** True when the flow's first top-level launchApp clears app state. */
export function flowClearsAppFirst(source) {
  const lines = String(source ?? '').split(/\r?\n/);
  const first = lines.findIndex(line => line === '- launchApp:');
  return first >= 0 && lines[first + 1] === '    clearState: true';
}

/**
 * Waits until the emulator's ADB transport is app-ready on the wire path and
 * stays so for `stableMs` on one transport id. `adb(args, targeted)` runs the
 * SDK adb against the local server and returns stdout or undefined; `wire(command)`
 * returns adbWireShell's result. Fills and returns `evidence`; throws on timeout.
 */
export function settleAndroidSession({ serial, appId, clearApp = false, adb, wire, now, sleep,
  limits = ANDROID_SESSION_LIMITS, evidence = {} }) {
  const { timeoutMs, stableMs, intervalMs, maxReconnects, maxClearDisruptions } = { ...ANDROID_SESSION_LIMITS, ...limits };
  const start = now(), deadline = start + timeoutMs;
  Object.assign(evidence, { device: serial, appId, clearApp, status: 'settling', reconnects: 0, clears: 0,
    clearDisruptions: 0, transportChanges: 0, offlineSeen: 0, events: [] });
  let stableId, stableSince, cleared = false, lastProblem;
  const note = event => { if (evidence.events.length < 200) evidence.events.push({ atMs: Math.round(now() - start), ...event }); };
  const unstable = problem => {
    if (stableSince !== undefined) {
      note({ event: 'lost', problem, afterMs: Math.round(now() - stableSince), afterClear: cleared });
      if (cleared) evidence.clearDisruptions++;
    } else if (problem !== lastProblem) note({ event: 'waiting', problem });
    lastProblem = problem;
    stableId = stableSince = undefined;
    cleared = false;
  };
  const pause = () => { const remaining = deadline - now(); if (remaining > 0) sleep(Math.min(intervalMs, remaining)); };
  while (now() < deadline) {
    const listing = adb(['devices', '-l'], false);
    const row = listing === undefined ? { problem: 'adb devices failed' } : deviceRow(listing, serial);
    if (row.problem) { unstable(row.problem); pause(); continue; }
    if (row.state === 'offline') {
      evidence.offlineSeen++;
      unstable('offline');
      if (evidence.reconnects < maxReconnects) {
        evidence.reconnects++;
        note({ event: 'reconnect', result: adb(['reconnect']) ?? null });
      }
      pause();
      continue;
    }
    if (row.state !== 'device') { unstable('state ' + row.state); pause(); continue; }
    let problem;
    if (adb(['shell', 'getprop', 'sys.boot_completed']) !== '1') problem = 'boot not completed';
    else if (!/^package:\/\S+$/m.test(adb(['shell', 'pm', 'path', 'android']) ?? '')) problem = 'package manager not ready';
    else if (!/^package:\/[^\r\n]+\.apk$/m.test(adb(['shell', 'pm', 'path', appId]) ?? '')) problem = 'app not installed';
    else {
      const probe = wire('echo ' + WIRE_READY);
      if (!probe.ok || probe.output?.trim() !== WIRE_READY) problem = `wire ${probe.stage}: ${probe.message ?? 'unexpected output'}`;
    }
    if (problem) { unstable(problem); pause(); continue; }
    if (stableSince !== undefined && row.transportId !== stableId) {
      evidence.transportChanges++;
      unstable('transport id changed');
    }
    if (stableSince === undefined) {
      if (clearApp && evidence.clearDisruptions < maxClearDisruptions) {
        evidence.clears++;
        const result = wire('pm clear ' + appId);
        const ok = result.ok && result.output?.trim() === 'Success';
        note({ event: 'clear', ok, ...(ok ? {} : { stage: result.stage, message: result.message ?? result.output?.trim() }) });
        if (!ok) { evidence.clearDisruptions++; lastProblem = 'clear failed'; pause(); continue; }
        cleared = true;
      } else if (clearApp && !evidence.clearCanaryStopped) {
        evidence.clearCanaryStopped = true;
        note({ event: 'clear canary stopped', clearDisruptions: evidence.clearDisruptions });
      }
      stableId = row.transportId;
      stableSince = now();
      note({ event: 'healthy', transportId: stableId ?? null, cleared });
    } else if (now() - stableSince >= stableMs) {
      Object.assign(evidence, { status: 'ready', stableTransportId: stableId ?? null, stableForMs: Math.round(now() - stableSince),
        afterClear: cleared, elapsedMs: Math.round(now() - start) });
      return evidence;
    }
    pause();
  }
  Object.assign(evidence, { status: 'failed', lastProblem: lastProblem ?? null, elapsedMs: Math.round(now() - start) });
  throw new Error(`Local Android emulator ${serial} did not keep an app-ready ADB transport for ${stableMs}ms within ${timeoutMs}ms` +
    (lastProblem ? ` (last: ${lastProblem})` : ''));
}

const DIAGNOSTIC_LINE = /\b(?:adbd|lowmemorykiller|lmkd|Watchdog|installd)\b|ActivityManager: (?:Killing|Force stopping|Process \S+ \(pid \d+\) has died|Start proc)|FATAL EXCEPTION|ANR in |am_kill|PackageManager.*(?:clear|Clear)/;

/**
 * Device-side context after a failed Android session, then the host ADB
 * server's own log tail last (it names why the server dropped a transport).
 * `serverLog()` returns that tail or undefined.
 */
export function androidDiagnostics({ adb, serverLog = () => undefined }) {
  const section = (title, value) => `## ${title}\n${value === undefined ? '(unavailable)' : value}\n`;
  const logcat = adb(['logcat', '-d', '-v', 'threadtime', '-b', 'main,system,crash'], true, 20_000);
  const relevant = logcat === undefined ? undefined : logcat.split(/\r?\n/).filter(line => DIAGNOSTIC_LINE.test(line)).slice(-200).join('\n');
  let server;
  try { server = serverLog(); } catch { server = undefined; }
  return [
    section('adb devices -l', adb(['devices', '-l'], false)),
    section('guest uptime and load', adb(['shell', 'cat', '/proc/uptime', '/proc/loadavg'])),
    section('guest memory', adb(['shell', 'grep', '-E', '^(MemTotal|MemAvailable|SwapFree):', '/proc/meminfo'])),
    section('logcat (adbd, process kills, crashes, package clears)', relevant),
    section('host ADB server log (last 40 lines)', server === undefined ? undefined : String(server).split(/\r?\n/).filter(Boolean).slice(-40).join('\n')),
  ].join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[2] === '--wire') {
  const [serial, timeout, port, ...command] = process.argv.slice(3);
  const result = await adbWireShell({ serial, command: command.join(' '), timeoutMs: Number(timeout) || 5_000, port: Number(port) || ADB_SERVER.port });
  process.stdout.write(JSON.stringify(result) + '\n');
}
