import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { expo59NativeFlow } from '../expo59-ui-proof.mjs';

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
  assert.match(probes[0], /^node tooling\/v2\/expo59-ui-proof\.mjs .+ --platform android .+$/);
  const baselineIndex = lines.findIndex(line => line.includes('tooling/kitchen-sink/native-proof.mjs'));
  assert.ok(baselineIndex >= 0 && baselineIndex < lines.indexOf(probes[0]));
});

test('native probes exercise both root/direct mode labels and actual leaf interaction outcomes', () => {
  for (const mode of ['direct', 'root']) {
    const flow = expo59NativeFlow(mode);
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
