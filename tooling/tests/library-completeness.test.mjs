import test from 'node:test';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateCompleteness } from '../library-completeness.mjs';

const file = name => JSON.parse(readFileSync(new URL('../../docs/library/' + name, import.meta.url), 'utf8'));
// Historical run receipts and their index are build-process records under internal/.
const evidenceFile = name => JSON.parse(readFileSync(new URL('../../internal/library-evidence/' + name, import.meta.url), 'utf8'));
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
  const { historicalRuns } = evidenceFile('evidence.json');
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

test('installed kitchen model and browser results cover the same ten public imports', () => {
  const { historicalRuns } = evidenceFile('evidence.json');
  const byId = new Map(audit.rows.map(row => [row.id, row.checks.tests]));
  const imports = manifest.components.filter(entry => entry.package === '@nyc-tron/ui'
    && ['Button', 'Card', 'TextField', 'NavigationRail', 'NavigationShell'].includes(entry.symbol));
  assert.equal(imports.length, 10);
  for (const { id, symbol, importPath, package: packageName } of imports) {
    const check = byId.get(id);
    assert.equal(check.status, 'met', id);
    const run = historicalRuns.find(entry => entry.sourceCommit === check.commit
      && entry.execution === 'browser' && check.evidence.includes(entry.jobUrl));
    assert.ok(run?.unitAssertions > 0 && run.assertions > 0, id);
    assert.ok(run.components.includes(symbol), id);
    assert.ok(run.importModes.includes(importPath === packageName ? 'root' : 'direct'), id);
    assert.match(run.workflowArtifact.sha256, /^[a-f0-9]{64}$/);
  }
});

test('installed browser mounts are bound to a clean archive manifest and actual rendered export IDs', () => {
  const run = evidenceFile('evidence.json').historicalRuns.find(entry => entry.surface === 'installed public component mounts');
  const [observations, candidate, spatial] = run.artifacts.map(artifact => {
    const text = readFileSync(new URL('../../internal/library-evidence/' + artifact.path, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
    assert.equal(createHash('sha256').update(text).digest('hex'), artifact.sha256);
    return JSON.parse(text);
  });
  assert.equal(candidate.sourceCommit, run.sourceCommit);
  assert.equal(candidate.sourceDirty, false);
  const packages = new Set(candidate.archives.map(archive => archive.package));
  const mounted = new Set();
  assert.equal(observations.all.length, run.routes);
  for (const route of observations.all) {
    assert.ok(route.roots > 0);
    assert.deepEqual(route.errors, []);
    for (const id of route.mounted) {
      assert.ok(route.imports.includes(id), id);
      assert.ok(packages.has(id.split('#')[0].split('/').slice(0, 2).join('/')), id);
      mounted.add(id);
    }
  }
  assert.equal(mounted.size, run.exports);
  assert.equal(mounted.size, observations.mounted);
  assert.deepEqual(observations.missing, []);
  const retained = new Set();
  for (const page of spatial.all) {
    assert.deepEqual(page.errors, []);
    assert.deepEqual(page.stages.map(step => step.stage), ['initial', 'active', 'paused', 'resumed', 'ended']);
    assert.deepEqual(page.stages.map(step => step.attached), [false, true, true, true, false]);
    for (const id of page.retained) {
      assert.ok(page.stages.every(step => step.mounted.includes(id)), id);
      retained.add(id);
    }
  }
  assert.deepEqual(retained, mounted);
  for (const row of audit.rows.filter(row => row.checks.spatial.commit === run.sourceCommit)) {
    assert.ok(retained.has(row.id), row.id);
    assert.equal(row.checks.spatial.execution, 'browser');
  }
  const linked = audit.rows.filter(row => row.checks.evidence.commit === run.sourceCommit);
  assert.ok(linked.length > 0);
  for (const row of linked) {
    assert.ok(mounted.has(row.id), row.id);
    assert.equal(row.checks.evidence.execution, run.execution);
  }
});

test('desktop fixture evidence distinguishes direct imports from internal and declaration-only use', () => {
  const path = 'v2-desktop.json';
  const desktop = evidenceFile(path);
  const index = evidenceFile('evidence.json');
  const rows = new Map(audit.rows.map(row => [row.id, row.checks.evidence]));
  const digest = createHash('sha256').update(JSON.stringify(desktop, null, 2) + '\n').digest('hex');
  for (const run of desktop.runs) {
    const record = index.historicalRuns.find(item => item.jobUrl === run.jobUrl);
    assert.deepEqual(record.artifacts, [{ path, sha256: digest }]);
    assert.equal(record.sourceCommit, desktop.sourceCommit);
    assert.deepEqual(record.testedArchive, run.testedArchive);
    assert.equal(record.directExports, run.directMounts.length);
    for (const { id, check } of run.directMounts) {
      const row = rows.get(id);
      assert.equal(row.commit, record.sourceCommit, id);
      assert.equal(row.execution, 'fixture', id);
      assert.ok(row.reason.includes(check), id);
    }
    for (const { id, limit } of run.otherEvidence) {
      const row = rows.get(id);
      if (row.commit === record.sourceCommit) assert.fail('Indirect evidence cannot certify a direct mount of ' + id);
      if (row.status === 'open') assert.ok(row.reason.includes(limit), id);
    }
  }
});
