import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { APP_ID } from './contracts.mjs';
import { androidDiagnostics, requestedPermissions, settleAndroidSession, wireShell } from './android-session.mjs';

const SERIAL = 'emulator-5554';
const ADAPTER_ID = 'com.nyctron.expo59adapters';
const LOCAL_ADB = ['-H', '127.0.0.1', '-P', '5037'];

/** Only the observed pinned Maestro failure at the first app launch is retryable. */
export function isInitialKitchenAndroidOffline({ result, junit = '', debug = '' }, appId = APP_ID) {
  if (result.error || result.signal || result.status !== 1 || ![APP_ID, ADAPTER_ID].includes(appId)) return false;
  if (appId === ADAPTER_ID && (!/<testcase\b[^>]*\bname="Installed Expo 59 native adapters"/.test(junit) ||
      !debug.includes(`CliConsoleListener.onCommandFinished: Launch app "${appId}" with clear state FAILED`))) return false;
  if ((junit.match(/<testcase\b/g) ?? []).length !== 1 ||
      !/<testcase\b[^>]*\bstatus="ERROR"[^>]*>\s*<failure>Unknown error<\/failure>\s*<\/testcase>/.test(junit)) return false;
  const starts = [...debug.matchAll(/CliConsoleListener\.onCommandStart: ([^\r\n]*)/g)];
  const expected = ['Define variables RUNNING', 'Apply configuration RUNNING', `Launch app "${appId}" with clear state RUNNING`];
  if (starts.length !== expected.length || !starts.every((match, index) => match[1] === expected[index])) return false;
  const failure = [...debug.matchAll(/Orchestra\.executeCommands: \[Command execution\] CommandFailed: ([^\r\n]*)/g)];
  return /TestCommand\.runShardSuite: \[shard 1\] Selected device emulator-5554 using port /.test(debug) &&
    failure.length === 1 && failure[0].index > starts.at(-1).index &&
    failure[0][1] === `Command failed (host:transport:${SERIAL}): device offline` &&
    !debug.includes(`CliConsoleListener.onCommandFinished: Launch app "${appId}" with clear state COMPLETED`);
}

const fieldTap = 'Tap on id: field-editable';
const deviceServerDeath = /^maestro\.android\.DeviceServerDiedException: Device server died during 'viewHierarchy' on emulator-5554 \(\d+ms since last byte, connection age \d+ms\): StatusRuntimeException: UNAVAILABLE$/;
const offlineCause = `Caused by: java.io.IOException: Command failed (host:transport:${SERIAL}): device offline`;
const grpcCause = 'Caused by: io.grpc.StatusRuntimeException: UNAVAILABLE';

function isOfflineStack(stack) {
  const [head, ...trace] = stack.trim().split(/\r?\n/);
  const causes = trace.filter(line => line.startsWith('Caused by: '));
  return deviceServerDeath.test(head) && causes.length === 2 && causes[0] === grpcCause && causes[1] === offlineCause &&
    trace.some(line => /^\s+at maestro_android\.MaestroDriverGrpc\$MaestroDriverBlockingStub\.viewHierarchy\(/.test(line));
}

/** Recognize the interrupted field tap from
 * this hosted fixture. A search warning is not a failure if its step completed.
 * All recorded preceding commands must have completed without any error, and
 * both terminal error records must identify this emulator's offline ADB. */
export function isKitchenAndroidFieldTapOffline({ result, junit = '', debug = '', commands }) {
  if (result.error || result.status !== 1 ||
      (junit.match(/<testcase\b/g) ?? []).length !== 1 ||
      !/TestCommand\.runShardSuite: \[shard 1\] Selected device emulator-5554 using port /.test(debug)) return false;
  const failure = /<testcase\b[^>]*\bstatus="ERROR"[^>]*>\s*<failure>([^<]*)<\/failure>\s*<\/testcase>/.exec(junit)?.[1];
  if (!failure || !isOfflineStack(failure)) return false;

  const starts = [...debug.matchAll(/CliConsoleListener\.onCommandStart: ([^\r\n]*)/g)];
  const fatal = [...debug.matchAll(/\[ERROR\] maestro\.cli\.runner\.TestSuiteInteractor\.runFlow: Failed to complete flow\r?\n/g)];
  if (starts.at(-1)?.[1] !== fieldTap + ' RUNNING' || fatal.length !== 1 || fatal[0].index <= starts.at(-1).index ||
      debug.slice(starts.at(-1).index).includes('CliConsoleListener.onCommandFinished: ' + fieldTap)) return false;
  const terminalStack = debug.slice(fatal[0].index + fatal[0][0].length).split(/^\d\d:\d\d:\d\d\.\d+ \[/m, 1)[0];
  if (!isOfflineStack(terminalStack)) return false;

  if (!Array.isArray(commands) || commands.length < 5) return false;
  const launch = commands[2]?.command?.launchAppCommand;
  const tap = commands.at(-1)?.command?.tapOnElement;
  return launch?.appId === APP_ID && launch.clearState === true && tap?.selector?.idRegex === 'field-editable' &&
    commands.slice(0, -1).some(step => !!step?.command?.assertConditionCommand) &&
    commands.every((step, i) => step?.metadata?.sequenceNumber === i && step.metadata.depth === 0 &&
      !step.metadata.error && step.metadata.status === (i === commands.length - 1 ? 'RUNNING' : 'COMPLETED'));
}

// A gRPC stream can close for many reasons. Require the emulator's own ADB
// disconnect during the unfinished tap as well as both Maestro error records.
export function isRouteDraftTransportLoss({ result, junit = '', debug = '', commands, logcat = '' }) {
  if (result.error || result.signal || result.status !== 1 || !Array.isArray(commands) || commands.length !== 12 ||
      (junit.match(/<testcase\b/g) ?? []).length !== 1 || !debug.includes('Selected device emulator-5554 using port ')) return false;
  const stack = /<testcase\b[^>]*\bname="Kitchen sink android route confirmation"[^>]*\bstatus="ERROR"[^>]*>\s*<failure>([^<]*)<\/failure>\s*<\/testcase>/.exec(junit)?.[1]?.trim();
  const stream = ': End of stream or IOException';
  const [head, ...frames] = stack?.split(/\r?\n/) ?? [];
  const causes = frames.filter(line => line.startsWith('Caused by: '));
  if (!head?.endsWith(stream) || !deviceServerDeath.test(head.slice(0, -stream.length)) ||
      causes.length !== 1 || causes[0] !== grpcCause + stream ||
      !stack.includes('at maestro_android.MaestroDriverGrpc$MaestroDriverBlockingStub.viewHierarchy(')) return false;

  const starts = [...debug.matchAll(/CliConsoleListener\.onCommandStart: ([^\r\n]*)/g)];
  const fatal = [...debug.matchAll(/\[ERROR\] maestro\.cli\.runner\.TestSuiteInteractor\.runFlow: Failed to complete flow\r?\n/g)];
  const tap = 'Tap on id: kitchen-alert-route-draft';
  if (starts.length !== commands.length || starts.at(-1)[1] !== tap + ' RUNNING' ||
      fatal.length !== 1 || fatal[0].index <= starts.at(-1).index ||
      debug.includes('CliConsoleListener.onCommandFinished: ' + tap) ||
      debug.slice(fatal[0].index + fatal[0][0].length).split(/^\d\d:\d\d:\d\d\.\d+ \[/m, 1)[0].trim() !== stack) return false;

  const launch = commands[2]?.command?.launchAppCommand;
  const request = commands.at(-2)?.command?.assertConditionCommand?.condition?.visible;
  const draft = commands.at(-1);
  if (launch?.appId !== APP_ID || launch.clearState !== true ||
      request?.idRegex !== 'kitchen-alert-request' || request.enabled !== false ||
      draft?.command?.tapOnElement?.selector?.idRegex !== 'kitchen-alert-route-draft' ||
      !commands.every(({ command, metadata }, i) => {
        if (metadata?.sequenceNumber !== i || metadata.depth !== 0 || metadata.error) return false;
        if (i === 3 || i === 4) return command?.runFlowCommand && metadata.status === 'SKIPPED';
        return metadata.status === (i === commands.length - 1 ? 'RUNNING' : 'COMPLETED');
      })) return false;

  // Hosted logcat uses UTC without a year. Ignore disconnects before the tap.
  const start = draft.metadata.timestamp;
  if (!Number.isSafeInteger(start) || /FATAL EXCEPTION|ANR in com\.nyctron\.kitchensink|Process com\.nyctron\.kitchensink .*has died/.test(logcat)) return false;
  const year = new Date(start).getUTCFullYear();
  return [...logcat.matchAll(/^(\d\d-\d\d) (\d\d:\d\d:\d\d\.\d{3}) I\/adbd\s*\(\s*\d+\): host-\d+: already offline\r?$/gm)].some(([, date, time]) => {
    const elapsed = Date.parse(year + '-' + date + 'T' + time + 'Z') - start;
    return elapsed >= 0 && elapsed <= 10_000;
  });
}

// A missing emulator during log collection independently confirms the gRPC
// disconnect. A failed assertion, an app crash, or a slow tap never qualifies.
export function isExpoNoteTransportLoss({ result, junit = '', debug = '', commands }) {
  if (result.error || result.signal || result.status !== 1 || !Array.isArray(commands) || commands.length !== 23 ||
      (junit.match(/<testcase\b/g) ?? []).length !== 1 || !debug.includes('Selected device emulator-5554 using port ') ||
      /CommandFailed:|FATAL EXCEPTION|ANR in com\.nyctron\.kitchensink|Process com\.nyctron\.kitchensink .*has died/.test(debug)) return false;
  const stack = /<testcase\b[^>]*\bname="Expo 59 UI leaves with direct base import"[^>]*\bstatus="ERROR"[^>]*>\s*<failure>([^<]*)<\/failure>\s*<\/testcase>/.exec(junit)?.[1]?.trim();
  const stream = ': End of stream or IOException';
  const [head, ...frames] = stack?.split(/\r?\n/) ?? [];
  const causes = frames.filter(line => line.startsWith('Caused by: '));
  if (!head?.endsWith(stream) || !deviceServerDeath.test(head.slice(0, -stream.length)) ||
      causes.length !== 1 || causes[0] !== grpcCause + stream ||
      !stack.includes('at maestro_android.MaestroDriverGrpc$MaestroDriverBlockingStub.viewHierarchy(')) return false;

  const starts = [...debug.matchAll(/CliConsoleListener\.onCommandStart: ([^\r\n]*)/g)];
  const fatal = [...debug.matchAll(/\[ERROR\] maestro\.cli\.runner\.TestSuiteInteractor\.runFlow: Failed to complete flow\r?\n/g)];
  const lost = debug.indexOf("AndroidDriver.stopAndCollectDeviceLogs: Failed to collect logcat output: Command failed (host:transport:emulator-5554): device 'emulator-5554' not found");
  if (starts.length !== commands.length || starts.at(-1)[1] !== 'Tap on id: ui59-note RUNNING' ||
      debug.includes('CliConsoleListener.onCommandFinished: Tap on id: ui59-note ') ||
      lost <= starts.at(-1).index || fatal.length !== 1 || fatal[0].index <= lost ||
      debug.slice(fatal[0].index + fatal[0][0].length).split(/^\d\d:\d\d:\d\d\.\d+ \[/m, 1)[0].trim() !== stack) return false;

  const launch = commands[2]?.command?.launchAppCommand;
  return launch?.appId === APP_ID && launch.clearState === true &&
    commands[7]?.command?.tapOnElement?.selector?.idRegex === 'ui59-mode-direct' &&
    commands[20]?.command?.assertConditionCommand?.condition?.visible?.textRegex === '^Format JSON$' &&
    commands[21]?.command?.scrollUntilVisible?.selector?.idRegex === 'ui59-note' &&
    commands[22]?.command?.tapOnElement?.selector?.idRegex === 'ui59-note' &&
    commands.every((step, i) => {
      const meta = step?.metadata;
      if (!step?.command || meta?.sequenceNumber !== i || meta.depth !== 0 || meta.error) return false;
      if (i === 3 || i === 4) return step.command.runFlowCommand?.condition?.platform === (i === 3 ? 'ANDROID' : 'IOS') && meta.status === 'SKIPPED';
      return meta.status === (i === 22 ? 'RUNNING' : 'COMPLETED');
    });
}

/** A deliberately opt-in recovery for this job's local, disposable AVD only. */
export function kitchenAndroidTransport({ adb, platform, device, appId = APP_ID, env = process.env, host = process.platform, run = spawnSync,
  now = () => performance.now(), sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms), timeout = 30_000,
  wire = command => wireShell({ serial: SERIAL, command }), sessionLimits,
  readText = path => readFileSync(path, 'utf8'), uid = process.getuid?.() }) {
  const sdk = env.ANDROID_HOME || env.ANDROID_SDK_ROOT;
  if (![APP_ID, ADAPTER_ID].includes(appId) ||
      platform !== 'android' || device !== SERIAL || host !== 'linux' || env.GITHUB_ACTIONS !== 'true' ||
      !sdk || adb !== resolve(sdk, 'platform-tools', 'adb') ||
      ['ADB_SERVER_SOCKET', 'ADB_SERVER_PORT', 'ANDROID_ADB_SERVER_ADDRESS', 'ANDROID_ADB_SERVER_PORT'].some(key => env[key])) {
    throw new Error('Android transport recovery requires the hosted local kitchen emulator and its SDK adb');
  }
  let recoveryUsed = false;
  // Same SDK adb and local server as ready(); records nothing itself.
  const local = (args, targeted = true, limit = 4_000) => {
    const { error, status, stdout } = run(adb, [...LOCAL_ADB, ...(targeted ? ['-s', SERIAL] : []), ...args],
      { env, encoding: 'utf8', timeout: limit, maxBuffer: 16 * 1024 * 1024, killSignal: 'SIGKILL' });
    if (!error && status === 0) return stdout?.trim() ?? '';
  };
  return {
    appId,
    /** Before every Maestro session: see android-session.mjs. */
    settle(evidence, { clearApp = false } = {}) {
      return settleAndroidSession({ serial: SERIAL, appId, clearApp, adb: local, wire, now, sleep, limits: sessionLimits, evidence });
    },
    /**
     * The requested permissions the first launchApp grants explicitly, so
     * Maestro skips its APK pull (see android-session.mjs). A few KB of text;
     * up to three reads a second apart, then the session fails before Maestro.
     */
    launchPermissions() {
      for (let read = 1; ; read++) {
        const text = local(['shell', 'dumpsys', 'package', appId], true, 15_000);
        if (text !== undefined) return requestedPermissions(text, appId);
        if (read === 3) throw new Error(`Could not read the requested permissions of ${appId} from ${SERIAL}`);
        sleep(1_000);
      }
    },
    /** After a failed Maestro session: device-side context, never a verdict. */
    diagnose() {
      // The SDK adb server logs to $TMPDIR/adb.<uid>.log (/tmp without TMPDIR).
      const serverLog = uid === undefined ? () => undefined : () => readText(join(env.TMPDIR || '/tmp', `adb.${uid}.log`));
      return androidDiagnostics({ adb: local, serverLog });
    },
    ready(evidence, recover = false) {
      if (recover && recoveryUsed) throw new Error('Already attempted Android transport recovery in this proof');
      if (recover) recoveryUsed = true;
      const deadline = now() + timeout;
      evidence.device = SERIAL;
      evidence.reconnectAttempted = false;
      evidence.probes = [];
      const probe = (args, targeted = true) => {
        const budget = deadline - now();
        if (budget <= 0) return;
        const command = [...LOCAL_ADB, ...(targeted ? ['-s', SERIAL] : []), ...args];
        const { error, status, stdout, stderr } = run(adb, command, { env, encoding: 'utf8', timeout: Math.min(budget, 4_000), maxBuffer: 65_536, killSignal: 'SIGKILL' });
        const value = stdout?.trim() ?? '';
        evidence.probes.push({ command, status, stdout: value, stderr: stderr?.trim(), error: error?.message });
        if (!error && status === 0) return value;
      };
      // Two launch-time disconnects were eight seconds apart. Before spending
      // the only retry, require the same ADB transport to stay app-ready.
      let stableId, stableSince;
      while (now() < deadline) {
        let readyId;
        const devices = probe(['devices', '-l'], false)?.split(/\r?\n/).map(row => row.trim()).filter(Boolean);
        if (devices) {
          if (devices.shift() !== 'List of devices attached' || devices.length > 1) throw new Error('Cannot identify a unique local Android emulator');
          if (devices.length === 1) {
            const [, serial, state] = /^(\S+)\s+(\S+)/.exec(devices[0]) ?? [];
            if (serial !== SERIAL || !['offline', 'device'].includes(state)) throw new Error('Unexpected local Android device or transport state');
            const avd = probe(['emu', 'avd', 'name']);
            if (avd !== undefined && !/^test\r?\nOK$/.test(avd)) throw new Error('Unexpected local Android AVD identity');
            if (avd !== undefined && state === 'offline' && recover && !evidence.reconnectAttempted) {
              evidence.reconnectAttempted = true;
              probe(['reconnect']);
            } else if (avd !== undefined && state === 'device' && probe(['get-state']) === 'device' &&
                probe(['shell', 'getprop', 'sys.boot_completed']) === '1' &&
                /^package:\/[^\r\n]+\.apk$/m.test(probe(['shell', 'pm', 'path', appId]) ?? '')) {
              if (!recover) {
                evidence.status = 'ready';
                return;
              }
              readyId = /(?:^|\s)transport_id:(\d+)(?:\s|$)/.exec(devices[0])?.[1];
            }
          }
        }
        if (readyId !== stableId) {
          stableId = readyId;
          stableSince = now();
        }
        if (stableId && now() - stableSince >= 10_000 && now() < deadline) {
          evidence.stableTransportId = stableId;
          evidence.stableForMs = now() - stableSince;
          evidence.status = 'ready';
          return;
        }
        const remaining = deadline - now();
        if (remaining > 0) sleep(Math.min(1_000, remaining));
      }
      throw new Error(`Local Android emulator ${SERIAL} did not become booted and app-ready within ${timeout}ms`);
    },
  };
}
