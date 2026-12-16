import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateCompleteness } from '../library-completeness.mjs';

const file = name => JSON.parse(readFileSync(new URL('../../docs/library/' + name, import.meta.url), 'utf8'));
const manifest = file('components.json');
const audit = file('completeness-audit.json');

test('the report accounts for each public export and preserves every open check', () => {
  const report = generateCompleteness(manifest, audit);
  assert.deepEqual(report.components.map(row => row.id), manifest.components.map(row => row.id));
  assert.equal(report.summary.open + report.summary.complete, manifest.components.length);
  assert.equal(report.summary.openChecks, report.components.flatMap(row =>
    Object.values(row.checks).filter(check => check.status === 'open')).length);
  assert.deepEqual(report, file('completeness.json'));
});

test('the gate rejects silent gaps, invented exports and unsupported pass claims', () => {
  const reject = (change, pattern) => {
    const input = structuredClone(audit);
    change(input.rows);
    assert.throws(() => generateCompleteness(manifest, input), pattern);
  };
  reject(rows => rows.shift(), /missing export/);
  reject(rows => rows.push(rows[0]), /duplicate export/);
  reject(rows => rows.push({ ...rows[0], id: 'made-up#Export' }), /unexpected export/);
  reject(rows => delete rows[0].checks.api, /all contract checks/);
  reject(rows => { rows[0].checks.api = { status: 'open', reason: ' ' }; }, /unexplained result/);
  reject(rows => { rows[0].checks.evidence = { status: 'not-applicable', reason: 'Skipped' }; }, /mandatory/);
  reject(rows => { rows[0].checks.platforms = { status: 'met', reason: 'Supports both' }; }, /without evidence/);
  reject(rows => {
    rows[0].checks.evidence = { status: 'met', reason: 'A test passed', evidence: ['report.json'] };
  }, /receipt commit and execution type/);
});
