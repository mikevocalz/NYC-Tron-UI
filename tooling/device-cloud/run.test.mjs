import { test } from 'node:test';
import assert from 'node:assert/strict';
import manifest from '../../docs/library/components.json' with { type: 'json' };
import { verify } from './run.mjs';

const revision = 'a'.repeat(40);
const url = 'https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/1';
const driver = { tap() {}, visible() {}, disabled() {}, type() {}, expectText() {} };

for (const target of ['android', 'ios', 'android-tablet', 'ipados', 'foldable']) {
  test(target + ' checks both imports and reports only exercised exports', async () => {
    const posture = [];
    const report = await verify(target, revision, url, async (model, mode, execute) => {
      await execute({ ...driver, resize: state => posture.push(state) });
      return model;
    });
    assert.deepEqual(posture, target === 'foldable' ? [2, 1, 2, 1] : []);
    assert.equal(report.revision, revision);
    assert.equal(new Set(report.results.map(row => row.id)).size, 10);
    for (const row of report.results) {
      assert(manifest.components.some(c => c.id === row.id));
      assert.equal(row.target, target);
      assert.equal(row.check, row.id.endsWith('#Card') ? 'render' : 'interaction');
    }
  });
}

test('a failed assertion prevents a partial success report', async () => {
  await assert.rejects(verify('ios', revision, url, async (_, mode, execute) => {
    await execute({ ...driver, expectText(id) {
      if (mode === 'root' && id === 'shell-draft') throw new Error('Draft lost');
    } });
    return 'iPhone';
  }), /Draft lost/);
});

test('rejects unknown device classes and missing revisions before running', async () => {
  await assert.rejects(verify('web', revision, url), /Unknown device/);
  await assert.rejects(verify('ios', 'main', url), /match/);
});
