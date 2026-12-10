import { spawnSync } from 'node:child_process';
import { cpus, loadavg } from 'node:os';
import { appendFileSync, mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { isMainModule } from '../library-components.mjs';

export const KITCHEN_IOS_RUNTIME = 'com.apple.CoreSimulator.SimRuntime.iOS-27-2-iPhone19-4';
export const KITCHEN_IOS_VERSION = '27.2';
export const KITCHEN_IOS_DEVICE = 'iPhone Duo';
const KITCHEN_IOS_BOOTSTATUS_TIMEOUT_MS = 420000;
export const KITCHEN_IOS_INSTALL_TIMEOUT_MS = 420000;
// bootstatus reports the simulator booted while the hosted runner is still
// saturated by it. Run 48476959618: install took 148 s, the next Maestro JVM
// took 110 s to print its first line (3 s before the boot), and Maestro then
// reported the booted device as not connected. Wait for the host's one-minute
// load to fall to its core count before starting Maestro. The wait is bounded
// and only delays: after the bound the flows run anyway and remain the judge.
export const KITCHEN_IOS_SETTLE = Object.freeze({ intervalMs: 10000, timeoutMs: 600000, calmSamples: 3 });
export function waitForHostToSettle({ load = () => loadavg()[0], cores = cpus().length, sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms),
  now = () => Date.now(), limits = KITCHEN_IOS_SETTLE } = {}) {
  const started = now(), samples = [];
  let calm = 0;
  for (;;) {
    const value = load(), elapsedMs = now() - started;
    samples.push({ elapsedMs, load: Math.round(value * 100) / 100 });
    calm = value <= cores ? calm + 1 : 0;
    if (calm >= limits.calmSamples) return { settled: true, cores, elapsedMs, samples };
    if (elapsedMs >= limits.timeoutMs) return { settled: false, cores, elapsedMs, samples };
    sleep(limits.intervalMs);
  }
}
export function selectKitchenIosDevice(inventory) {
  const candidates = (inventory.devices?.[KITCHEN_IOS_RUNTIME] ?? [])
    .filter(device => device.isAvailable === true && device.name === KITCHEN_IOS_DEVICE && typeof device.udid === 'string' && device.udid.length > 0)
    .sort((a, b) => Number(b.state === 'Booted') - Number(a.state === 'Booted') || a.udid.localeCompare(b.udid));
  if (!candidates.length) throw new Error('The kitchen requires the preinstalled iPhone Duo / iOS 27.2 simulator; no alternate-device or runtime fallback is permitted');
  return { ...candidates[0], runtime: KITCHEN_IOS_RUNTIME };
}
export function verifyKitchenIosReady(selected, run) {
  const args = ['simctl', 'bootstatus', selected.udid, '-b'];
  try {
    run(args, 'bootstatus', KITCHEN_IOS_BOOTSTATUS_TIMEOUT_MS);
  } catch (error) {
    // A timed-out waiter does not prove the simulator is ready or has stopped.
    // Wait once more for the same target, retaining a separate attempt log.
    if (error?.cause?.code !== 'ETIMEDOUT') throw error;
    run(args, 'bootstatus-retry', KITCHEN_IOS_BOOTSTATUS_TIMEOUT_MS);
  }
  return { ...selected, state: 'Booted', verification: { method: 'required bootstatus; actual identity required from each Maestro JUnit flow' } };
}

/**
 * Installs the app, retrying once when `simctl install` times out. Hosted
 * runners can stall during simulator install. Fail on any non-timeout error
 * or on a second timeout, and keep one log per attempt.
 */
export function installKitchenIosApp(selected, app, run) {
  try { return run(['simctl', 'install', selected.udid, app], 'install', KITCHEN_IOS_INSTALL_TIMEOUT_MS); }
  catch (error) {
    if (!/: ETIMEDOUT$/.test(String(error?.message))) throw error;
    return run(['simctl', 'install', selected.udid, app], 'install-retry', KITCHEN_IOS_INSTALL_TIMEOUT_MS);
  }
}

// This is exclusively for the disposable hosted CI runner. Local simulator
// control remains Argent-owned. Selection is still verified from each JUnit flow.
export function prepareKitchenIos({ app } = {}) {
  if (process.platform !== 'darwin' || process.env.GITHUB_ACTIONS !== 'true' || !process.env.RUNNER_TEMP || !process.env.GITHUB_ENV) throw new Error('Kitchen iOS preparation only runs on the hosted macOS CI runner');
  if (app) {
    const builds = realpathSync(join(process.env.RUNNER_TEMP, 'derived/Build/Products/Release-iphonesimulator'));
    app = realpathSync(app);
    if (!app.startsWith(builds + sep) || !app.endsWith('.app')) throw new Error('Kitchen iOS app must be the current runner simulator build');
  }
  const output = resolve(process.env.RUNNER_TEMP, 'kitchen-ios-target'); mkdirSync(output);
  const run = (args, label, timeout) => {
    const result = spawnSync('xcrun', args, { encoding: 'utf8', timeout, maxBuffer: 4 * 1024 * 1024 });
    const diagnostic = result.error ? 'Spawn error: ' + result.error.code + '\n' : '';
    writeFileSync(join(output, label + '.log'), (result.stdout ?? '') + (result.stderr ?? '') + `\nExit code: ${result.status}\n` + diagnostic);
    if (result.error || result.status !== 0) {
      throw new Error('Pinned iOS setup failed at ' + label + ': ' + (result.error?.code ?? result.status), { cause: result.error });
    }
    return result.stdout;
  };
  try {
    const selected = selectKitchenIosDevice(JSON.parse(run(['simctl', 'list', 'devices', 'available', '--json'], 'available-devices', 90000)));
    if (selected.state !== 'Booted') run(['simctl', 'boot', selected.udid], 'boot', 90000);
    const verified = verifyKitchenIosReady(selected, run);
    writeFileSync(join(output, 'selection.json'), JSON.stringify({ ...verified, runtime: KITCHEN_IOS_RUNTIME }, null, 2) + '\n');
    if (app) installKitchenIosApp(selected, app, run);
    else appendFileSync(process.env.GITHUB_ENV, 'NYC_TRON_IOS_UDID=' + selected.udid + '\n');
    const settle = waitForHostToSettle();
    writeFileSync(join(output, 'settle.json'), JSON.stringify(settle, null, 2) + '\n');
    console.log('Host load after boot' + (app ? ' and install' : '') + ': ' + (settle.settled ? 'settled' : 'still above ' + settle.cores + ' cores') + ' after ' + Math.round(settle.elapsedMs / 1000) + ' s (last one-minute load ' + settle.samples.at(-1).load + ').');
    console.log('Prepared explicit ' + KITCHEN_IOS_DEVICE + ' / iOS 27.2 (' + selected.udid + '), built with the separately pinned Xcode 27.1 SDK; actual target identity is required from each Maestro JUnit flow.');
    return verified;
  } catch (error) { writeFileSync(join(output, 'failure.txt'), String(error.stack ?? error) + '\n'); throw error; }
}
if (isMainModule(import.meta.url)) prepareKitchenIos();
