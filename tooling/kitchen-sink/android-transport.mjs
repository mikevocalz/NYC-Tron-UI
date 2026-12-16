import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { APP_ID } from './contracts.mjs';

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

/** The only mid-flow recovery approved here is the interrupted field tap from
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

/** A deliberately opt-in recovery for this job's local, disposable AVD only. */
export function kitchenAndroidTransport({ adb, platform, device, appId = APP_ID, env = process.env, host = process.platform, run = spawnSync,
  now = () => performance.now(), sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms), timeout = 30_000 }) {
  const sdk = env.ANDROID_HOME || env.ANDROID_SDK_ROOT;
  if (![APP_ID, ADAPTER_ID].includes(appId) ||
      platform !== 'android' || device !== SERIAL || host !== 'linux' || env.GITHUB_ACTIONS !== 'true' ||
      !sdk || adb !== resolve(sdk, 'platform-tools', 'adb') ||
      ['ADB_SERVER_SOCKET', 'ADB_SERVER_PORT', 'ANDROID_ADB_SERVER_ADDRESS', 'ANDROID_ADB_SERVER_PORT'].some(key => env[key])) {
    throw new Error('Android transport recovery requires the hosted local kitchen emulator and its SDK adb');
  }
  let recoveryUsed = false;
  return {
    appId,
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
      while (now() < deadline) {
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
              evidence.status = 'ready';
              return;
            }
          }
        }
        const remaining = deadline - now();
        if (remaining > 0) sleep(Math.min(1_000, remaining));
      }
      throw new Error(`Local Android emulator ${SERIAL} did not become booted and app-ready within ${timeout}ms`);
    },
  };
}
