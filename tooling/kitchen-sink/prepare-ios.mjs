import { spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { isMainModule } from '../library-components.mjs';

export const KITCHEN_IOS_RUNTIME = 'com.apple.CoreSimulator.SimRuntime.iOS-27-2-iPhone19-4';
export const KITCHEN_IOS_VERSION = '27.2';
export const KITCHEN_IOS_DEVICE = 'iPhone Duo';
export function selectKitchenIosDevice(inventory) {
  const candidates = (inventory.devices?.[KITCHEN_IOS_RUNTIME] ?? [])
    .filter(device => device.isAvailable === true && device.name === KITCHEN_IOS_DEVICE && typeof device.udid === 'string' && device.udid.length > 0)
    .sort((a, b) => Number(b.state === 'Booted') - Number(a.state === 'Booted') || a.udid.localeCompare(b.udid));
  if (!candidates.length) throw new Error('The kitchen requires the preinstalled iPhone Duo / iOS 27.2 simulator; no alternate-device or runtime fallback is permitted');
  return { ...candidates[0], runtime: KITCHEN_IOS_RUNTIME };
}
export function verifyKitchenIosReady(selected, run) {
  run(['simctl', 'bootstatus', selected.udid, '-b'], 'bootstatus', 420000);
  return { ...selected, state: 'Booted', verification: { method: 'required bootstatus; actual identity required from each Maestro JUnit flow' } };
}

/**
 * Installs the app, retrying once when `simctl install` times out. Hosted
 * runners have hung on install with no output (two of four runs on
 * 2026-12-03); any other failure, or a second timeout, still fails. Both
 * attempts keep their own log.
 */
export function installKitchenIosApp(selected, app, run) {
  try { return run(['simctl', 'install', selected.udid, app], 'install', 120000); }
  catch (error) {
    if (!/: ETIMEDOUT$/.test(String(error?.message))) throw error;
    return run(['simctl', 'install', selected.udid, app], 'install-retry', 120000);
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
    writeFileSync(join(output, label + '.log'), (result.stdout ?? '') + (result.stderr ?? '') + `\nExit code: ${result.status}\n`);
    if (result.error || result.status !== 0) throw new Error('Pinned iOS setup failed at ' + label + ': ' + (result.error?.code ?? result.status));
    return result.stdout;
  };
  try {
    const selected = selectKitchenIosDevice(JSON.parse(run(['simctl', 'list', 'devices', 'available', '--json'], 'available-devices', 90000)));
    if (selected.state !== 'Booted') run(['simctl', 'boot', selected.udid], 'boot', 90000);
    const verified = verifyKitchenIosReady(selected, run);
    writeFileSync(join(output, 'selection.json'), JSON.stringify({ ...verified, runtime: KITCHEN_IOS_RUNTIME }, null, 2) + '\n');
    if (app) installKitchenIosApp(selected, app, run);
    else appendFileSync(process.env.GITHUB_ENV, 'NYC_TRON_IOS_UDID=' + selected.udid + '\n');
    console.log('Prepared explicit ' + KITCHEN_IOS_DEVICE + ' / iOS 27.2 (' + selected.udid + '), built with the separately pinned Xcode 27.1 SDK; actual target identity is required from each Maestro JUnit flow.');
    return verified;
  } catch (error) { writeFileSync(join(output, 'failure.txt'), String(error.stack ?? error) + '\n'); throw error; }
}
if (isMainModule(import.meta.url)) prepareKitchenIos();
