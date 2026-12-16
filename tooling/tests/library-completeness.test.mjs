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

test('historical kitchen and adapter checks match the recorded host, component and import mode', () => {
  const { historicalRuns } = file('evidence.json');
  const byId = new Map(manifest.components.map(component => [component.id, component]));
  const linked = audit.rows.filter(row => row.checks.evidence.status === "met" && row.checks.evidence.evidence?.some(path => path.includes('/actions/runs/')));
  assert.ok(linked.length > 0);
  for (const row of linked) {
    const check = row.checks.evidence;
    const { symbol, importPath, package: packageName } = byId.get(row.id);
    const mode = importPath === packageName ? 'root' : 'direct';
    const run = historicalRuns.find(entry => entry.sourceCommit === check.commit && entry.execution === check.execution
      && check.evidence.some(path => entry.jobUrl?.startsWith(path + '/job/')));
    assert.ok(run, row.id);
    assert.ok([run, run.supplement].some(probe => probe?.components?.includes(symbol)
      && probe.importModes.includes(mode)), row.id + ' ' + mode);
    assert.match(run.workflowArtifact.sha256, /^[a-f0-9]{64}$/);
  }
});
