import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { ADAPTER_NAMES, adapterManifest } from '../expo59-adapters-consumer.mjs';
import { expo59Manifest, expo59PodConfig } from '../expo59-consumer.mjs';
import { adapterFlow, runAdapterFlow } from '../expo59-adapters-proof.mjs';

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
  assert.equal(manifest.dependencies['react-native-nitro-modules'], '1.0.0-nightly.141.gd8c0fd3b1c0d');
});

test('the five Expo UI peers admit SDK 58 and only the pinned 59 release', () => {
  const range = '^58.0.0 || 59.0.0';
  const expoPeers = {
    ui: undefined,
    'expo-controls': range,
    'native-navigation': '>=58.0.21',
    'native-controls': '>=58.0.21',
    'native-charts': '>=58.0.21',
  };
  for (const [name, expo] of Object.entries(expoPeers)) {
    const path = new URL('../../../packages/' + name + '/package.json', import.meta.url);
    const { peerDependencies: peers, peerDependenciesMeta: meta } = JSON.parse(readFileSync(path, 'utf8'));
    assert.equal(peers['@expo/ui'], range, name);
    assert.equal(peers.expo, expo, name);
    assert.equal(Boolean(meta?.['@expo/ui']?.optional), name === 'ui' || name === 'expo-controls', name);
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

test('only a hosted Android adapter run closes the exact Pixel Launcher alert before readiness', () => {
  const local = adapterFlow();
  const hosted = adapterFlow({ hostedAndroid: true });
  assert.doesNotMatch(local, /aerr_close|Close app/);
  const [start, checks] = hosted.split('- extendedWaitUntil:');
  assert.ok(start.includes('platform: Android'));
  assert.ok(start.includes('id: "^android:id/alertTitle$"'));
  assert.ok(start.includes("text: \"^Pixel Launcher isn't responding$\""));
  assert.ok(start.includes('id: "^android:id/aerr_close$"'));
  assert.ok(start.includes('text: "^Close app$"'));
  assert.ok(checks.includes('id: adapter-ready'));
  assert.equal(checks, local.split('- extendedWaitUntil:')[1]);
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
  assert.ok(emulator.includes('--device emulator-5554 --android-adb "$ANDROID_HOME/platform-tools/adb"'));
  assert.equal(yaml.split('--android-adb').length - 1, 1);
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

function adapterAttempts(t, fault) {
  const output = mkdtempSync(join(tmpdir(), 'adapter-transport-'));
  t.after(() => rmSync(output, { recursive: true, force: true }));
  writeFileSync(join(output, 'maestro-version.json'), '{}');
  const readiness = [];
  let attempts = 0;
  const transport = { appId: 'com.nyctron.expo59adapters', ready(_evidence, recover) { readiness.push(recover); } };
  const run = () => runAdapterFlow({ platform: 'android', device: 'emulator-5554', maestro: 'mock', output,
    transport: fault === 'local' ? undefined : transport, spawn: (_program, args, { cwd }) => {
      assert.equal(readFileSync(args.at(-1), 'utf8'), adapterFlow({ hostedAndroid: fault !== 'local' }));
      const report = args[args.indexOf('--output') + 1];
      const success = '<testsuites><testsuite tests="1" failures="0"><testcase status="SUCCESS"/></testsuite></testsuites>';
      const message = fault === 'assertion' ? 'Assertion failed' : 'Unknown error';
      const failed = '<testsuites><testsuite tests="1" failures="1"><testcase name="Installed Expo 59 native adapters" status="ERROR"><failure>' +
        message + '</failure></testcase></testsuite></testsuites>';
      attempts++;
      const folder = join(cwd, 'artifacts', 'captures');
      mkdirSync(folder, { recursive: true });
      for (const [, name] of adapterFlow().matchAll(/- takeScreenshot: (.+)/g)) {
        if (attempts === 2 && fault === 'missing image' && name.endsWith('-chart')) continue;
        writeFileSync(join(folder, name + '.png'), Buffer.from('89504e470d0a1a0a', 'hex'));
      }
      if (attempts === 2 && fault !== 'persistent') {
        writeFileSync(report, fault === 'bad junit' ? failed : success);
        return { status: 0 };
      }
      const app = fault === 'other app' ? 'com.nyctron.kitchensink' : transport.appId;
      mkdirSync(join(cwd, 'debug'));
      writeFileSync(join(cwd, 'debug', 'maestro.log'), [
        'TestCommand.runShardSuite: [shard 1] Selected device emulator-5554 using port 42977',
        'CliConsoleListener.onCommandStart: Define variables RUNNING',
        'CliConsoleListener.onCommandStart: Apply configuration RUNNING',
        'CliConsoleListener.onCommandStart: Launch app "' + app + '" with clear state RUNNING',
        ...(fault === 'later step' ? ['CliConsoleListener.onCommandStart: Assert that id: adapter-ready is visible RUNNING'] : []),
        'Orchestra.executeCommands: [Command execution] CommandFailed: Command failed (host:transport:emulator-5554): device offline',
        'CliConsoleListener.onCommandFinished: Launch app "' + app + '" with clear state FAILED',
      ].join('\n'));
      writeFileSync(report, failed);
      return { status: 1 };
    } });
  return { run, output, readiness, attempts: () => attempts };
}

test('adapter launch recovery retains the initial failure and requires a complete independent result', t => {
  const h = adapterAttempts(t, 'offline');
  const result = h.run();
  assert.equal(h.attempts(), 2);
  assert.deepEqual(h.readiness, [false, true, false]);
  assert.equal(result.verdict.executed, 1);
  assert.equal(result.executionTarget.udid, 'emulator-5554');
  assert.equal(result.artifacts.filter(file => file.path.endsWith('.png')).length, 4);
  const receipt = result.artifacts.find(file => file.path === 'session-android-transport.json');
  assert.match(receipt.sha256, /^[a-f0-9]{64}$/);
  const record = JSON.parse(readFileSync(join(h.output, receipt.path), 'utf8'));
  assert.equal(record.status, 'retry-passed');
  assert.ok(record.initial.some(file => file.path === join('session-initial-transport-failure', 'report.xml')));
  assert.match(readFileSync(join(h.output, 'report.xml'), 'utf8'), /status="SUCCESS"/);
});

test('adapter recovery rejects other errors, local devices, bad JUnit and stale screenshots', t => {
  for (const fault of ['assertion', 'other app', 'later step', 'local', 'persistent', 'bad junit', 'missing image']) {
    const h = adapterAttempts(t, fault);
    const expected = fault === 'missing image' ? /current-run screenshot/ :
      fault === 'bad junit' ? /one executed passing flow/ : /expo59-adapters\/android flow failed/;
    assert.throws(h.run, expected);
    assert.equal(h.attempts(), ['persistent', 'bad junit', 'missing image'].includes(fault) ? 2 : 1, fault);
  }
});
