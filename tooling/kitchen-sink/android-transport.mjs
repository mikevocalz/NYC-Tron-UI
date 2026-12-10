import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { APP_ID } from './contracts.mjs';

const SERIAL = 'emulator-5554';
const LOCAL_ADB = ['-H', '127.0.0.1', '-P', '5037'];

/** Only the observed pinned Maestro failure at the first app launch is retryable. */
export function isInitialKitchenAndroidOffline({ result, junit = '', debug = '' }) {
  if (result.error || result.status !== 1) return false;
  if ((junit.match(/<testcase\b/g) ?? []).length !== 1 ||
      !/<testcase\b[^>]*\bstatus="ERROR"[^>]*>\s*<failure>Unknown error<\/failure>\s*<\/testcase>/.test(junit)) return false;
  const starts = [...debug.matchAll(/CliConsoleListener\.onCommandStart: ([^\r\n]*)/g)];
  const expected = ['Define variables RUNNING', 'Apply configuration RUNNING', `Launch app "${APP_ID}" with clear state RUNNING`];
  if (starts.length !== expected.length || !starts.every((match, index) => match[1] === expected[index])) return false;
  const failure = [...debug.matchAll(/Orchestra\.executeCommands: \[Command execution\] CommandFailed: ([^\r\n]*)/g)];
  return /TestCommand\.runShardSuite: \[shard 1\] Selected device emulator-5554 using port /.test(debug) &&
    failure.length === 1 && failure[0].index > starts.at(-1).index &&
    failure[0][1] === `Command failed (host:transport:${SERIAL}): device offline` &&
    !debug.includes(`CliConsoleListener.onCommandFinished: Launch app "${APP_ID}" with clear state COMPLETED`);
}

/** A deliberately opt-in recovery for this job's local, disposable AVD only. */
export function kitchenAndroidTransport({ adb, platform, device, env = process.env, host = process.platform, run = spawnSync,
  now = () => performance.now(), sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms), timeout = 30_000 }) {
  const sdk = env.ANDROID_HOME || env.ANDROID_SDK_ROOT;
  if (platform !== 'android' || device !== SERIAL || host !== 'linux' || env.GITHUB_ACTIONS !== 'true' ||
      !sdk || adb !== resolve(sdk, 'platform-tools', 'adb') ||
      ['ADB_SERVER_SOCKET', 'ADB_SERVER_PORT', 'ANDROID_ADB_SERVER_ADDRESS', 'ANDROID_ADB_SERVER_PORT'].some(key => env[key])) {
    throw new Error('Android transport recovery requires the hosted local kitchen emulator and its SDK adb');
  }
  let recoveryUsed = false;
  return {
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
                /^package:\/[^\r\n]+\.apk$/m.test(probe(['shell', 'pm', 'path', APP_ID]) ?? '')) {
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
