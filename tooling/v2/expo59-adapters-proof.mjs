import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { kitchenAndroidTransport } from '../kitchen-sink/android-transport.mjs';
import { closeHostedPixelLauncher } from '../kitchen-sink/native-launch.mjs';
import { verifyMaestroVersion } from '../kitchen-sink/maestro-version.mjs';
import { runMaestroFlow } from '../kitchen-sink/native-proof.mjs';
import { prepareKitchenIos } from '../kitchen-sink/prepare-ios.mjs';
import { sha256 } from '../kitchen-sink/prepare-consumer.mjs';
import { isMainModule } from '../library-components.mjs';
import { ADAPTER_APP_ID, checkInstalledAdapters } from './expo59-adapters-consumer.mjs';

const screenshots = ['expo59-adapter-controls.png', 'expo59-adapter-navigation.png', 'expo59-adapter-instruments.png', 'expo59-adapter-chart.png'];
const chartSummary = kind => kind + ' chart. X axis: Stage. Y axis: Milliseconds. Archive timing: 3 points, from 2 to 5.';
const exact = text => '^' + text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$';
const coverage = {
  '@nyc-tron/expo-controls': ['NativeDropdown selects Full archive', 'NativeActionMenu dispatches Flag archive'],
  '@nyc-tron/native-navigation': ['NativeNavigationRail dispatches Archive reports'],
  '@nyc-tron/native-controls': ['ArcKnob exposes its native name; no gain gesture asserted', 'XYPad tap commits the new filter point'],
  '@nyc-tron/native-charts': ['NativeChart reports Swift Charts / Compose summary before and after line-to-column change; chart pixels not asserted'],
};

export function adapterFlow({ hostedAndroid = false } = {}) {
  const flow = [`appId: ${ADAPTER_APP_ID}`, 'name: Installed Expo 59 native adapters', '---',
    '- launchApp:', '    clearState: true',
    ...(hostedAndroid ? closeHostedPixelLauncher : []),
    '- extendedWaitUntil:', '    visible:', '      id: adapter-ready', '    timeout: 90000'];
  const step = (command, key, value) => flow.push('- ' + command + ':', '    ' + key + ': ' + JSON.stringify(value));
  const tap = (key, value) => step('tapOn', key, value);
  const see = value => step('assertVisible', 'text', exact(value));
  const snap = name => flow.push('- takeScreenshot: ' + name.replace(/\.png$/, ''));
  tap('id', 'adapter-quality');
  tap('text', exact('Full archive'));
  see('Quality: full');
  tap('id', 'adapter-menu');
  tap('text', exact('Flag archive'));
  see('Menu action: flag');
  snap(screenshots[0]);
  tap('id', 'adapter-section-navigation');
  tap('text', exact('Archive reports'));
  see('Destination: reports');
  snap(screenshots[1]);
  tap('id', 'adapter-section-instruments');
  see('Archive gain');
  see('Filter waiting');
  tap('text', exact('Archive filter'));
  see('Filter committed');
  snap(screenshots[2]);
  tap('id', 'adapter-section-charts');
  see(chartSummary('Line'));
  tap('id', 'adapter-chart-column');
  see(chartSummary('Column'));
  snap(screenshots[3]);
  return flow.join('\n') + '\n';
}

export function runAdapterFlow({ platform, device, maestro, output, transport, spawn }) {
  // Keep failed attempts beside the current flow. Screenshots from an earlier
  // attempt must never satisfy the four required captures.
  const directory = join(output, 'session');
  const run = runMaestroFlow({ device, platform, directory, maestro, source: adapterFlow({ hostedAndroid: platform === 'android' && Boolean(transport) }),
    label: `expo59-adapters/${platform}`, appId: ADAPTER_APP_ID, transport, spawn });
  const files = readdirSync(directory, { recursive: true });
  const images = screenshots.map(name => {
    const matched = files.filter(path => basename(path) === name);
    assert.equal(matched.length, 1, 'Expected a current-run screenshot: ' + name);
    const path = join(directory, matched[0]);
    assert.equal(readFileSync(path).subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    return path;
  });
  // Keep the established locations of the canonical flow, JUnit and log.
  const canonical = [run.flow, run.junit, run.log].map(path => {
    const target = join(output, relative(directory, path));
    renameSync(path, target);
    return target;
  });
  const artifacts = [...canonical, join(output, 'maestro-version.json'), ...images,
    ...(run.transportRecovery ? [run.transportRecovery] : [])]
    .map(path => ({ path: relative(output, path), sha256: sha256(readFileSync(path)) }));
  return { verdict: run.verdict, executionTarget: run.executionTarget ?? { udid: device }, artifacts };
}

export function proveAdapters({ consumer, manifestHash, platform, device, app, maestro, output, androidAdb }) {
  assert.ok((platform === 'ios' && app && !device) || (platform === 'android' && device && !app));
  const transport = androidAdb ? kitchenAndroidTransport({ adb: androidAdb, platform, device, appId: ADAPTER_APP_ID }) : undefined;
  consumer = resolve(consumer);
  output = resolve(output);
  const candidate = checkInstalledAdapters(consumer, manifestHash);
  mkdirSync(output);
  verifyMaestroVersion({ maestro, output });
  if (app) device = prepareKitchenIos({ app }).udid;
  const { executionTarget, verdict, artifacts } = runAdapterFlow({ platform, device, maestro, output, transport });
  writeFileSync(join(output, 'qualification.json'), JSON.stringify({
    schemaVersion: 1, kind: 'expo59-native-adapter-qualification', status: 'passed', platform,
    executionTarget, candidate, verdict, coverage, artifacts,
    runnerSha256: sha256(readFileSync(new URL(import.meta.url))),
    limits: ['Representative paths only; no all-export, screen-reader speech, physical hardware, or unrelated adapter qualification.'],
  }, null, 2) + '\n');
  console.log(`Expo 59 adapter ${platform}: four adapter package probes passed on ${device}`);
}

if (isMainModule(import.meta.url)) {
  const keys = ['consumer', 'manifest-sha256', 'platform', 'device', 'app', 'maestro', 'output', 'android-adb'];
  const { values } = parseArgs({ options: Object.fromEntries(keys.map(name => [name, { type: 'string' }])) });
  const { consumer, 'manifest-sha256': manifestHash, platform, device, app, maestro, output, 'android-adb': androidAdb } = values;
  if (!consumer || !manifestHash || !maestro || !output) throw new Error('Require candidate, native target, Maestro, and output');
  proveAdapters({ consumer, manifestHash, platform, device, app, maestro, output, androidAdb });
}
