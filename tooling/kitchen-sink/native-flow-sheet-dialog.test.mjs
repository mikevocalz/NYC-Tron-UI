import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { sheetScreenshots, SHEET_DRAFT, sheetDialogNativeFlow } from './native-flow-sheet-dialog.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const steps = platform => sheetDialogNativeFlow(platform).split(/\n(?=- )/).slice(1).map(step => step.trimEnd());
const tap = id => '- tapOn:\n    id: ' + id;
const byId = (command, id) => '- ' + command + ':\n    id: ' + JSON.stringify(id);

for (const [platform, keyboard] of [
  ['ios', '^Return$'],
  ['android', '^com\\.google\\.android\\.inputmethod\\.latin:id/.+$'],
]) {
  test(`${platform} Sheet proof checks measured geometry before and after imperative commands`, () => {
    const flow = steps(platform);
    const [half, full, halfAgain, fullAgain] = [1, 2, 3, 4].map(sequence =>
      flow.findIndex(step => step.startsWith('- extendedWaitUntil:') && step.includes('Sheet frame ' + sequence + ':')));
    assert.ok(half > flow.indexOf(tap('kitchen-sheet-open-half')));
    assert.ok(full > half && full > flow.indexOf(tap('kitchen-sheet-snap-full')));
    assert.ok(halfAgain > full && halfAgain > flow.indexOf(tap('kitchen-sheet-snap-half')));
    assert.ok(fullAgain > halfAgain && fullAgain > flow.indexOf(tap('kitchen-sheet-open-full')));
    for (const [index, sampleIndex] of [half, full, halfAgain, fullAgain].entries()) {
      assert.equal(flow[sampleIndex - 2], '- waitForAnimationToEnd:\n    timeout: 10000');
      assert.equal(flow[sampleIndex - 1], tap('kitchen-sheet-measure'));
      assert.match(flow[sampleIndex], new RegExp(`Sheet frame ${index + 1}: `));
    }
    for (const [index, name] of [[half, 'half'], [full, 'full'], [halfAgain, 'half-repeat'], [fullAgain, 'full-repeat']]) {
      assert.equal(flow[index + 1], '- takeScreenshot: sheet-' + name);
    }
    assert.match(read('./native-proof.mjs'), /handlePositions: verifySheetPositions/);
    const dismiss = flow.indexOf(tap('kitchen-sheet-dismiss'));
    assert.ok(dismiss > halfAgain && dismiss < fullAgain);
    assert.equal(flow[dismiss + 1], byId('assertNotVisible', 'kitchen-route-sheet'));
  });

  test(`${platform} scroll and save happen while the OS software keyboard remains visible`, () => {
    const flow = steps(platform), save = 'kitchen-sheet-save', first = flow.indexOf(tap('kitchen-sheet-departure'));
    const wasHidden = flow.indexOf(byId('assertNotVisible', keyboard));
    const sawKeyboard = byId('assertVisible', keyboard);
    assert.ok(first > wasHidden && wasHidden >= 0);
    assert.equal(flow[first + 1], sawKeyboard);
    assert.ok(flow.includes('- inputText: ' + JSON.stringify(SHEET_DRAFT.departure)));
    const destination = flow.indexOf(tap('kitchen-sheet-destination'));
    assert.ok(destination > first);
    assert.match(flow[destination - 1], /id: kitchen-sheet-destination[\s\S]*visibilityPercentage: 100/);
    assert.ok(flow[destination - 1].endsWith('centerElement: ' + (platform === 'ios')));
    assert.equal(flow[destination + 1], sawKeyboard);
    assert.equal(flow[destination + 2], '- inputText: ' + JSON.stringify(SHEET_DRAFT.destination));
    assert.match(flow[destination + 3], /id: kitchen-sheet-destination\n +text: "\^Town Hall\$"/);
    const hiddenAction = flow.indexOf(byId('assertNotVisible', save));
    assert.ok(hiddenAction > first);
    assert.equal(flow[hiddenAction - 1], sawKeyboard);
    assert.match(flow[hiddenAction + 1], /- scrollUntilVisible:\n    element:\n      id: kitchen-sheet-save[\s\S]*visibilityPercentage: 100\n    centerElement: (true|false)$/);
    assert.ok(flow[hiddenAction + 1].endsWith('centerElement: ' + (platform === 'ios')));
    assert.deepEqual(flow.slice(hiddenAction + 2, hiddenAction + 9), [
      sawKeyboard,
      byId('assertVisible', save),
      '- takeScreenshot: sheet-keyboard-action',
      tap(save),
      byId('assertNotVisible', 'kitchen-route-sheet'),
      byId('assertNotVisible', keyboard),
      '- scrollUntilVisible:\n    element:\n      id: kitchen-sheet-result\n    direction: DOWN\n    timeout: 30000\n    visibilityPercentage: 100\n    centerElement: false',
    ]);
    assert.doesNotMatch(sheetDialogNativeFlow(platform), /hideKeyboard:|pressKey:|optional:|runScript:|point:/);
  });

  test(`${platform} a titleless Dialog shows the saved plan and reports explicit Close`, () => {
    const flow = steps(platform);
    const opener = flow.indexOf(tap('kitchen-dialog-open'));
    assert.ok(opener > flow.indexOf(tap('kitchen-sheet-save')));
    assert.deepEqual(flow.slice(opener + 1, opener + 7), [
      byId('assertVisible', 'kitchen-titleless-dialog'),
      '- assertVisible:\n    text: "^Route added: Oak Square to Town Hall\\\\.$"',
      '- assertVisible:\n    text: "^Close review$"',
      '- takeScreenshot: titleless-dialog',
      '- tapOn:\n    text: "^Close review$"',
      byId('assertNotVisible', 'kitchen-titleless-dialog'),
    ]);
    assert.match(flow.at(-1), /id: kitchen-dialog-result\n    text: "\^Review closed with Close review/);
    assert.deepEqual(flow.filter(step => step.startsWith('- takeScreenshot: ')), sheetScreenshots(platform).map(name => '- takeScreenshot: ' + name));
  });
}

test('fixture reports observed viewport frames rather than requested detent values', () => {
  const source = read('../../examples/kitchen-sink/overlay-fixtures.tsx');
  assert.match(source, /sheetSurface\.current\?\.measureInWindow\(/);
  assert.match(source, /height <= 0/);
  assert.match(source, /testID="kitchen-sheet-measure"[^\n]*onPress=\{measureSheet\}/);
  assert.match(source, /testID="kitchen-sheet-frame"/);
  assert.match(source, /<Sheet ref=\{sheetSurface\} controllerRef=\{controller\}/);
  assert.match(source, /accessibilityLabel="Route review" showCloseButton closeButtonLabel="Close review" testID="kitchen-titleless-dialog"/);
});

test('all supplemental outputs remain separate from the import contract receipts', () => {
  const workflow = read('../../.github/workflows/kitchen-sink.yml');
  const lines = workflow.split('\n').filter(line => line.includes('native-proof.mjs --consumer '));
  assert.match(lines[2], /--platform android --device emulator-5554 .*--suite sheet-dialog --output "\$RUNNER_TEMP\/proof\/sheet-dialog"$/);
  assert.match(lines[5], /--platform ios --after "\$RUNNER_TEMP\/proof" .*--suite sheet-dialog --output "\$RUNNER_TEMP\/proof\/sheet-dialog"$/);
  assert.doesNotMatch(lines[5], /--app|--device/);
  for (const index of [1, 4]) assert.match(lines[index], /--suite route-alert --output "\$RUNNER_TEMP\/proof\/overlay"$/);
  const proof = read('./native-proof.mjs');
  const writer = proof.slice(proof.indexOf('function proveSheetDialog'), proof.indexOf('export function proveNative'));
  assert.match(writer, /'sheet-dialog-results\.json'/);
  assert.doesNotMatch(writer, /'ios\.json'|'android\.json'|COMPONENT_CONTRACTS/);
});

import { verifySheetPositions } from './android-sheet-geometry.mjs';
test('Compose handle proof rejects unchanged, reversed, drifting and missing positions', () => {
  function image(top) {
    const width = 320, height = 640, data = new Uint8ClampedArray(width * height * 4);
    for (let y = top; y < top + 4; y++) data.fill(200, (width*y+144)*4, (width*y+176)*4);
    return { width, height, data };
  }
  const verify = (...rows) => verifySheetPositions(rows.map(image));
  assert.deepEqual(verify(342,46,343,45), {half:342,full:46,halfAgain:343,fullAgain:45});
  for (const rows of [[342,342,342,342],[46,342,46,342],[342,46,310,46],[342,46,342,0]]) {
    assert.throws(() => verify(...rows), /android sheet/i);
  }
});

test('iOS measures the wider system grip even at the top, rejecting ambiguous or static captures', () => {
  function image(...rows) {
    const width = 466, height = 678, data = new Uint8ClampedArray(width * height * 4).fill(255);
    for (const top of rows) {
      for (let y = top; y < top + 4; y++) data.fill(198, (width * y + 203) * 4, (width * y + 263) * 4);
    }
    return { width, height, data };
  }
  const verify = (...images) => verifySheetPositions(images, 'ios');
  const half = image(286), full = image(14);
  assert.deepEqual(verify(half, full, half, full), {half:286,full:14,halfAgain:286,fullAgain:14});
  for (const invalid of [image(), image(14, 286), half, image(80)]) {
    assert.throws(() => verify(half, full, half, invalid), /ios sheet/);
  }
  assert.throws(() => verify(full, full, full, full), /ios sheet/);
});
