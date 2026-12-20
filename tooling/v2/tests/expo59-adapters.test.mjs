import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ADAPTER_NAMES, adapterManifest } from '../expo59-adapters-consumer.mjs';
import { expo59Manifest, expo59PodConfig } from '../expo59-consumer.mjs';
import { adapterFlow } from '../expo59-adapters-proof.mjs';

const kitchen = JSON.parse(readFileSync(new URL('../../../examples/kitchen-sink/package.json', import.meta.url), 'utf8'));

test('SDK 59 consumers resolve the original Tron peer declarations', () => {
  for (const consumer of [expo59Manifest(kitchen), adapterManifest(kitchen)]) {
    assert.doesNotMatch(JSON.stringify(consumer.overrides), /"(@nyc-tron\/[^"]+|@expo\/ui|expo)(@[^"]+)?":/);
  }
  const manifest = adapterManifest(kitchen);
  assert.equal(manifest.dependencies.expo, '59.0.0');
  assert.equal(manifest.overrides['expo-router'], '59.0.0');
  assert.equal(manifest.dependencies['@expo/ui'], '59.0.0');
  assert.equal(manifest.dependencies['react-native'], '0.89.1');
  assert.equal(manifest.dependencies['react-native-nitro-modules'], '1.0.0-nightly.145.g8bde43445887');
});

test('all five Expo UI peers admit only SDK 59', () => {
  const range = '^59.0.0';
  const expoPeers = {
    ui: undefined,
    'expo-controls': range,
    'native-navigation': range,
    'native-controls': range,
    'native-charts': range,
  };
  for (const [name, expo] of Object.entries(expoPeers)) {
    const path = new URL('../../../packages/' + name + '/package.json', import.meta.url);
    const { peerDependencies: peers, peerDependenciesMeta: meta } = JSON.parse(readFileSync(path, 'utf8'));
    assert.equal(peers['@expo/ui'], range, name);
    assert.equal(peers.expo, expo, name);
    assert.equal(Boolean(meta?.['@expo/ui']?.optional), name !== 'native-controls', name);
    if (name === 'expo-controls') assert.equal(meta.expo.optional, true);
  }
});

test('native adapter fixture imports all four scoped adapter families and checks native results', () => {
  const source = readFileSync(new URL('../expo59-adapters-app.tsx', import.meta.url), 'utf8');
  const imports = new Set([...source.matchAll(/from '@nyc-tron\/([^/']+)/g)].map(match => match[1]));
  assert.deepEqual([...imports].sort(), [...ADAPTER_NAMES].sort());
  const flow = adapterFlow();
  for (const expected of ['Quality: full', 'Menu action: flag', 'Destination: reports', 'Archive gain', 'Filter committed', 'Line chart', 'Column chart']) {
    assert.ok(flow.includes(expected), expected);
  }
  assert.equal([...flow.matchAll(/- takeScreenshot:/g)].length, 4);
});

test('only the hosted emulator closes the Pixel Launcher ANR before testing adapter readiness', () => {
  const target = { platform: 'android', device: 'emulator-5554', host: 'linux',
    env: { GITHUB_ACTIONS: 'true', RUNNER_ENVIRONMENT: 'github-hosted' } };
  const local = adapterFlow();
  const [launch, checks] = adapterFlow(target).split('- extendedWaitUntil:');
  assert.ok(launch.includes('platform: Android'));
  assert.ok(launch.includes('id: "^android:id/alertTitle$"'));
  assert.ok(launch.includes("text: \"^Pixel Launcher isn't responding$\""));
  assert.ok(launch.includes('id: "^android:id/aerr_close$"'));
  assert.ok(launch.includes('text: "^Close app$"'));
  assert.ok(checks.includes('id: adapter-ready'));
  assert.equal(checks, local.split('- extendedWaitUntil:')[1]);
  for (const patch of [{ platform: 'ios' }, { device: 'physical' }, { host: 'darwin' }, { env: {} },
    { env: { ...target.env, RUNNER_ENVIRONMENT: 'self-hosted' } }]) {
    assert.equal(adapterFlow({ ...target, ...patch }), local);
  }
});

test('the filter probe requires XY coordinates to move, not just a commit callback', () => {
  const source = readFileSync(new URL('../expo59-adapters-app.tsx', import.meta.url), 'utf8');
  assert.match(source, /initialPoint = \{ x: 0\.05, y: 0\.05 \}/);
  const predicate = source.match(/const filterChanged = (.+);/)?.[1];
  assert.ok(predicate);
  const moved = new Function('state', 'initialPoint', 'return (' + predicate + ');');
  const initial = { x: 0.05, y: 0.05 };
  assert.equal(moved(initial, initial), false);
  assert.equal(moved({ x: 0.050001, y: 0.05 }, initial), false);
  assert.equal(moved({ x: 0.15, y: 0.05 }, initial), true);
  assert.equal(moved({ x: 0.05, y: 0.15 }, initial), true);
  assert.match(source, /filterChanged \? 'Filter committed' : 'Filter waiting'/);
  assert.match(adapterFlow(), /Filter waiting[\s\S]*?Archive filter[\s\S]*?Filter committed/);
});

test('the dedicated workflow runs both native hosts using producer-bound archives', () => {
  const yaml = readFileSync(new URL('../../../.github/workflows/expo59-adapters.yml', import.meta.url), 'utf8');
  for (const name of ['core', 'ui', 'expo-controls', 'native-navigation', 'native-controls', 'native-charts']) {
    assert.ok(yaml.includes("      - 'packages/" + name + "/**'"));
  }
  const emulator = yaml.match(/android-emulator-runner@v2[\s\S]*?script: \|\r?\n((?: {12}[^\r\n]+\r?\n)+)/)?.[1];
  assert.ok(emulator);
  assert.equal(emulator.trim().split(/\r?\n/).length, 2);
  for (const platform of ['android', 'ios']) {
    assert.match(yaml, new RegExp('expo59-adapters-proof\\.mjs[^\\n]+ --platform ' + platform));
  }
  assert.match(yaml, /needs\.candidate\.outputs\.manifest_sha256/);
  assert.match(yaml, /push:\r?\n    branches: \[v2\/expo-59-adapter-qualification\]/);
  assert.match(yaml, /assembleRelease/);
  assert.match(yaml, /xcodebuild -workspace/);
  assert.doesNotMatch(yaml, /continue-on-error/);
});

test('Android builds use the same bounded plugin retry for both installed consumers', () => {
  for (const workflow of ['expo59-adapters', 'kitchen-sink']) {
    const yaml = readFileSync(new URL('../../../.github/workflows/' + workflow + '.yml', import.meta.url), 'utf8');
    assert.ok(yaml.includes('bash "$GITHUB_WORKSPACE/tooling/native/gradle-assemble.sh" assembleRelease'));
  }
});

test('Expo 59 selects CocoaPods before prebuild and preserves the host configuration', () => {
  const base = JSON.parse(readFileSync(new URL('../../../examples/kitchen-sink/app.json', import.meta.url))).expo;
  const app = { ...base, plugins: ['existing'], ios: { ...base.ios, supportsTablet: true } };
  const result = expo59PodConfig(app);
  assert.deepEqual(result.ios, { ...app.ios, useCocoaPods: true });
  assert.deepEqual(result.plugins, ['existing', './plugins/withNitroV1Pods.js']);
  assert.equal(result.orientation, 'default');
  assert.deepEqual(result.android, app.android);
  assert.equal(app.ios.useCocoaPods, undefined);
  assert.equal(base.ios.useCocoaPods, undefined);
});
