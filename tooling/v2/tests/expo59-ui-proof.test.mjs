import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import test from 'node:test';
import { expo59NativeFlow, runExpo59NativeStages } from '../expo59-ui-proof.mjs';

const fixture = readFileSync(new URL('../expo59-ui-fixture.tsx', import.meta.url), 'utf8');
const manifest = JSON.parse(readFileSync(new URL('../../../packages/ui/package.json', import.meta.url), 'utf8'));
const workflow = readFileSync(new URL('../../../.github/workflows/kitchen-sink.yml', import.meta.url), 'utf8');

test('supplemental fixture uses public installed Expo UI-dependent paths instead of non-existent root aliases', () => {
  const leaves = [...fixture.matchAll(/from '@nyc-tron\/ui\/(components\/(?:forms|feedback|overlays)\/[^']+)'/g)];
  assert.equal(new Set(leaves.map(leaf => leaf[1])).size, 13);
  for (const leaf of leaves) {
    assert.ok(manifest.exports['./' + leaf[1]], leaf[1]);
  }
  assert.match(fixture, /import \{ Button as RootButton \} from '@nyc-tron\/ui'/);
  assert.match(fixture, /import \{ Button as DirectButton \} from '@nyc-tron\/ui\/components\/Button'/);
});

test('the emulator action can execute the SDK 59 gate as one shell command', () => {
  // reactivecircus/android-emulator-runner runs each physical line in its
  // own shell. A YAML multiline block cannot contain a multiline shell if.
  const script = workflow.match(/android-emulator-runner@v2[\s\S]*?\n          script: \|\r?\n((?: {12}[^\r\n]+\r?\n)+)/)?.[1];
  assert.ok(script, 'Find the emulator script');
  const lines = script.trim().split(/\r?\n/).map(line => line.trim());
  const probes = lines.filter(line => line.includes('expo59-ui-proof.mjs'));
  assert.equal(probes.length, 1);
  assert.ok(probes[0].includes('--device emulator-5554 --android-adb "$ANDROID_HOME/platform-tools/adb"'));
  assert.match(probes[0], /^node tooling\/v2\/expo59-ui-proof\.mjs .+ --platform android .+$/);
  const baselineIndex = lines.findIndex(line => line.includes('tooling/kitchen-sink/native-proof.mjs'));
  assert.ok(baselineIndex >= 0 && baselineIndex < lines.indexOf(probes[0]));
});

test('native probes exercise both root/direct mode labels and actual leaf interaction outcomes', () => {
  for (const mode of ['direct', 'root']) {
    const flow = expo59NativeFlow(mode);
    const launch = flow.split('    id: "ui59-enter"')[0];
    assert.match(launch, /platform: iOS[\s\S]*stopApp: false\n +clearState: false\n- extendedWaitUntil:\n +visible:\n +id: ui59-enter\n +timeout: 90000/);
    assert.doesNotMatch(launch, /tapOn:\n +id: "\^card:|optional:/);
    assert.match(flow, new RegExp('ui59-mode-' + mode));
    assert.match(flow, new RegExp('probe: ' + mode + ' base imports; direct Expo UI leaves'));
    for (const state of ['Sync on', 'Receipts on', 'Period monthly', 'Format JSON', 'Note: Expo59 archive', 'Progress 65', 'Archive inspected', 'Details accepted', 'Archive kept', 'Sheet closed', 'Image 2 of 2', 'Gallery closed']) {
      assert.ok(flow.includes(state), state);
    }
    assert.ok(flow.includes('text: "^Preparing archive$"'));
    assert.ok(flow.includes('text: "^Linear archive progress, Linear 65 percent$"'));
    assert.ok(flow.includes('- assertNotVisible:\n    text: "^Image 2 of 2$"'));
    assert.match(flow, /- assertNotVisible:\n    text: "\^Discard the temporary archive/);
    assert.equal([...flow.matchAll(/- takeScreenshot:/g)].length, 3);
  }
  assert.throws(() => expo59NativeFlow('unknown'), /Unknown/);
});

test('all kitchen callers install and exercise SDK 59 without a second runtime', () => {
  const adapters = readFileSync(new URL('../../../.github/workflows/expo59-adapters.yml', import.meta.url), 'utf8');
  assert.match(adapters, /installed-ui:\s+uses: .*kitchen-sink\.yml/);
  assert.match(workflow, /^  workflow_call:\s*$/m);
  assert.match(workflow, /group: tron-kitchen-sink-.*github\.workflow/);
  assert.doesNotMatch(workflow, /qualification:|KITCHEN_QUALIFY|prepare-consumer\.mjs/);
  for (const platform of ['web', 'android', 'ios']) {
    const job = workflow.split('\n  ' + platform + ':')[1].split(/\n  [\w-]+:/)[0];
    assert.match(job, /node tooling\/v2\/expo59-consumer\.mjs/);
    assert.ok(job.split('\n').some(line => line.includes('expo59-ui-proof.mjs') && line.includes('--platform ' + platform)));
  }
});

test('short native viewports reach the picker and its result in both import modes', () => {
  for (const mode of ['direct', 'root']) {
    const steps = expo59NativeFlow(mode).split('\n- ');
    for (const [selector, action] of [['^JSON format$', 'tapOn'], ['^Format JSON$', 'assertVisible']]) {
      const at = steps.findIndex(step => step.startsWith(action + ':') && step.includes(selector));
      assert.ok(at > 0);
      assert.ok(steps[at - 1].startsWith('scrollUntilVisible:'));
      assert.ok(steps[at - 1].includes(selector));
      assert.ok(steps[at - 1].includes('visibilityPercentage: 100'));
    }
  }
  assert.ok(fixture.includes('<ScrollView key={group}'));
});

test('Android dismisses the IME before locating Finish note and retains the exact text check', () => {
  for (const mode of ['direct', 'root']) {
    const flow = expo59NativeFlow(mode);
    const input = flow.indexOf('- inputText: "Expo59 archive"');
    const dismiss = flow.indexOf('platform: Android\n    commands:\n      - hideKeyboard', input);
    const finish = flow.indexOf('id: "ui59-finish-note"');
    assert.ok(input >= 0 && input < dismiss && dismiss < finish);
    assert.ok(flow.includes('text: "^Note: Expo59 archive$"', finish));
  }
  assert.ok(fixture.includes('noteRef.current?.blur()'));
});

test('Finish note stays outside the keyboard-obscured form and uses the active Textarea ref', () => {
  const probe = fixture.slice(fixture.indexOf('function ProbeScreen'));
  const finish = probe.indexOf('testID="ui59-finish-note"');
  assert.ok(finish >= 0 && finish < probe.indexOf('<ScrollView'));
  assert.ok(probe.includes('<Choices noteRef={noteRef}'));
  assert.ok(fixture.includes('<Textarea ref={noteRef}'));
  for (const mode of ['direct', 'root']) {
    assert.match(expo59NativeFlow(mode), /- assertVisible:\n    id: "ui59-finish-note"\n- tapOn:\n    id: "ui59-finish-note"/);
  }
});

function runAndroidSupplement(t, failure) {
  const output = mkdtempSync(join(tmpdir(), 'expo59-ui-'));
  t.after(() => rmSync(output, { recursive: true, force: true }));
  const attempts = [], readiness = [];
  const transport = { ready(_evidence, recover) { readiness.push(recover); } };
  const run = () => runExpo59NativeStages({ platform: 'android', device: 'emulator-5554', maestro: 'mock',
    output, transport, spawn: (_program, args, { cwd }) => {
      const mode = basename(cwd);
      attempts.push(mode);
      assert.equal(readFileSync(args.at(-1), 'utf8'), expo59NativeFlow(mode));
      const report = args[args.indexOf('--output') + 1];
      if (mode === 'direct' || (attempts.length === 3 && failure === 'offline')) {
        writeFileSync(report, '<testsuites><testsuite tests="1" failures="0"><testcase status="SUCCESS"/></testsuite></testsuites>');
        return { status: 0 };
      }
      const message = failure === 'assertion' ? 'Assertion failed' : 'Unknown error';
      writeFileSync(report, '<testsuites><testsuite tests="1" failures="1"><testcase status="ERROR"><failure>' +
        message + '</failure></testcase></testsuite></testsuites>');
      mkdirSync(join(cwd, 'debug'));
      writeFileSync(join(cwd, 'debug', 'maestro.log'), [
        'TestCommand.runShardSuite: [shard 1] Selected device emulator-5554 using port 100',
        'CliConsoleListener.onCommandStart: Define variables RUNNING',
        'CliConsoleListener.onCommandStart: Apply configuration RUNNING',
        'CliConsoleListener.onCommandStart: Launch app "com.nyctron.kitchensink" with clear state RUNNING',
        'Orchestra.executeCommands: [Command execution] CommandFailed: Command failed (host:transport:emulator-5554): device offline',
      ].join('\n'));
      return { status: 1 };
    } });
  return { run, attempts, readiness, output };
}

test('Expo 59 replays only the interrupted root launch, preserving the original failure and direct result', t => {
  const h = runAndroidSupplement(t, 'offline');
  const stages = h.run();
  assert.deepEqual(h.attempts, ['direct', 'root', 'root']);
  assert.deepEqual(h.readiness, [false, false, true, false]);
  assert.deepEqual(stages.map(stage => stage.executed), [1, 1]);
  const receipt = stages[1].artifacts.find(file => file.path === 'root-android-transport.json');
  assert.match(receipt.sha256, /^[0-9a-f]{64}$/);
  const record = JSON.parse(readFileSync(join(h.output, receipt.path), 'utf8'));
  assert.equal(record.status, 'retry-passed');
  assert.ok(record.initial.some(file => file.path === join('root-initial-transport-failure', 'report.xml')));
});

test('Expo 59 fails immediately on an assertion or after one unsuccessful transport retry', t => {
  for (const [failure, count] of [['assertion', 2], ['persistent', 3]]) {
    const h = runAndroidSupplement(t, failure);
    assert.throws(h.run, /expo59-ui\/android\/root flow failed/);
    assert.equal(h.attempts.length, count);
  }
});
