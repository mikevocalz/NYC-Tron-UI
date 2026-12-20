import assert from 'node:assert/strict';
import test from 'node:test';
import { launchKitchen, resumeKitchenScene } from './native-launch.mjs';

test('only the kitchen simulator scene can be resumed before the initial content assertion', () => {
  const ids = resumeKitchenScene.filter(line => line.trim().startsWith('id: '));
  assert.equal(ids.length, 2);
  assert.deepEqual(resumeKitchenScene.filter(line => line.trim().startsWith('appId: ')).map(line => line.trim()), ['appId: com.nyctron.kitchensink']);
  assert.equal(ids[0].trim(), ids[1].trim());
  const pattern = new RegExp(JSON.parse(ids[0].trim().slice(4)));
  const card = 'card:com.nyctron.kitchensink:sceneID:com.nyctron.kitchensink-default';
  assert.ok(pattern.test(card));
  assert.ok(!pattern.test(card.replace('com.', 'comX')));
  assert.ok(!pattern.test(card.replace('default', 'other')));
  assert.match(launchKitchen.join('\n'), /platform: iOS\n +visible:[\s\S]*- launchApp:[\s\S]*- extendedWaitUntil:\n +visible:\n +id: alias-result/);
});

test('a disappearing scene card needs no tap, second reset or skipped content check', () => {
  const flow = launchKitchen.join('\n');
  const [before, settled] = flow.split('- waitForAnimationToEnd:');
  assert.match(before, /platform: iOS\n +visible:\n +id: "\^card:/);
  assert.doesNotMatch(before.split('platform: iOS')[1], /tapOn:|launchApp:/);
  assert.match(settled, /timeout: 10000\n +- runFlow:\n +when:\n +visible:\n +id: "\^card:.*\n +commands:\n +- launchApp:\n +appId: com\.nyctron\.kitchensink\n +stopApp: false\n +clearState: false\n- extendedWaitUntil:\n +visible:\n +id: alias-result\n +timeout: 90000$/);
  assert.doesNotMatch(settled, /optional:|tapOn:|clearState: true/);
  assert.equal(flow.match(/clearState: true/g)?.length, 1);
});

test('a transient switcher card is checked again after settling and cannot replace the content assertion', () => {
  const flow = launchKitchen.join('\n');
  const [before, settled] = flow.split('- waitForAnimationToEnd:');
  assert.match(before, /platform: iOS\n +visible:\n +id: "\^card:/);
  assert.doesNotMatch(before.split('platform: iOS')[1], /tapOn:/);
  assert.match(settled, /timeout: 10000\n +- runFlow:\n +when:\n +visible:\n +id: "\^card:.*\n +commands:\n +- launchApp:\n +appId: com\.nyctron\.kitchensink\n +stopApp: false\n +clearState: false\n- extendedWaitUntil:\n +visible:\n +id: alias-result\n +timeout: 90000$/);
  assert.doesNotMatch(settled, /optional:|tapOn:|clearState: true|stopApp: true/);
});
