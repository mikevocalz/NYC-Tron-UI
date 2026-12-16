import assert from 'node:assert/strict';
import test from 'node:test';
import { launchKitchen, resumeKitchenScene } from './native-launch.mjs';

test('only the kitchen simulator scene can be resumed before the initial content assertion', () => {
  const ids = resumeKitchenScene.filter(line => line.trim().startsWith('id: '));
  assert.equal(ids.length, 3);
  assert.equal(ids[1].trim(), ids[2].trim());
  assert.equal(ids[0].trim(), ids[1].trim());
  const pattern = new RegExp(JSON.parse(ids[0].trim().slice(4)));
  const card = 'card:com.nyctron.kitchensink:sceneID:com.nyctron.kitchensink-default';
  assert.ok(pattern.test(card));
  assert.ok(!pattern.test(card.replace('com.', 'comX')));
  assert.ok(!pattern.test(card.replace('default', 'other')));
  assert.match(launchKitchen.join('\n'), /platform: iOS\n +visible:[\s\S]*- tapOn:[\s\S]*- extendedWaitUntil:\n +visible:\n +id: alias-result/);
});

test('a transient switcher card is checked again after settling and cannot replace the content assertion', () => {
  const flow = launchKitchen.join('\n');
  const [before, settled] = flow.split('- waitForAnimationToEnd:');
  assert.match(before, /platform: iOS\n +visible:\n +id: "\^card:/);
  assert.doesNotMatch(before.split('platform: iOS')[1], /tapOn:/);
  assert.match(settled, /timeout: 10000\n +- runFlow:\n +when:\n +visible:\n +id: "\^card:.*\n +commands:\n +- tapOn:\n +id: "\^card:.*\n- extendedWaitUntil:\n +visible:\n +id: alias-result\n +timeout: 90000$/);
  assert.doesNotMatch(settled, /optional:|launchApp:|clearState:/);
});
