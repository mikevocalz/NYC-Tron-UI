import { readFileSync, writeFileSync } from 'node:fs';
import { isMainModule, matchesGeneratedJson, stabilityProposalDigest } from './library-components.mjs';

const contract = [
  'platforms', 'api', 'states', 'sizesAndVariants', 'theming', 'accessibility',
  'composition', 'spatial', 'tests', 'docs', 'kitchenSink', 'evidence',
];
const statuses = new Set(['met', 'open', 'exception', 'not-applicable']);
const sha = /^[0-9a-f]{40}$/u;
const mandatory = new Set(['docs', 'kitchenSink', 'evidence']);
const fail = message => { throw new Error('Library completeness: ' + message); };
const nonblank = value => typeof value === 'string' && value.trim().length > 0;

export function generateCompleteness(manifest, audit) {
  if (audit.schemaVersion !== 1 || !sha.test(audit.sourceCommit) || !Array.isArray(audit.rows)) {
    fail('expected a versioned audit with a full source commit and export rows');
  }
  const auditById = new Map();
  for (const row of audit.rows) {
    if (!nonblank(row.id) || auditById.has(row.id)) fail('invalid or duplicate export ' + row.id);
    auditById.set(row.id, row);
  }
  let openChecks = 0;
  const components = manifest.components.map(({ id }) => {
    const row = auditById.get(id);
    if (!row) fail('missing export ' + id);
    auditById.delete(id);
    const checks = {};
    if (!row.checks || Object.keys(row.checks).length !== contract.length) fail(id + ' must record all contract checks');
    for (const area of contract) {
      const check = row.checks[area];
      const label = id + ' ' + area;
      if (!check || !statuses.has(check.status) || !nonblank(check.reason)) {
        fail(label + ' has an unexplained result');
      }
      if (check.evidence !== undefined && (!Array.isArray(check.evidence) || check.evidence.some(value => !nonblank(value)))) {
        fail(label + ' has invalid evidence references');
      }
      if (mandatory.has(area) && (check.status === 'exception' || check.status === 'not-applicable')) {
        fail(label + ' is mandatory; document absent evidence as open');
      }
      if (check.status === 'open') openChecks++;
      if (check.status === 'met' && !check.evidence?.length) fail(label + ' is met without evidence');
      if (check.status === 'met' && area === 'evidence' && (!sha.test(check.commit) ||
          !['hardware', 'simulator', 'emulator', 'browser', 'fixture'].includes(check.execution))) {
        fail(label + ' needs the receipt commit and execution type');
      }
      checks[area] = check;
    }
    const open = Object.values(checks).some(check => check.status === 'open');
    return { id, status: open ? 'open' : 'complete', checks };
  });
  if (auditById.size) fail('unexpected export ' + [...auditById.keys()].join(', '));
  const complete = components.filter(row => row.status === 'complete').length;
  return {
    schemaVersion: 1, sourceCommit: audit.sourceCommit,
    exportProposalSha256: stabilityProposalDigest(manifest),
    summary: { exports: components.length, complete, open: components.length - complete, openChecks },
    components,
  };
}

if (isMainModule(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 1 || args[0] !== '--write')) fail('usage: [--write]');
  const url = file => new URL('../docs/library/' + file, import.meta.url);
  const read = file => JSON.parse(readFileSync(url(file), 'utf8'));
  const result = generateCompleteness(read('components.json'), read('completeness-audit.json'));
  const report = url('completeness.json');
  if (args[0] === '--write') writeFileSync(report, JSON.stringify(result, null, 2) + '\n');
  else if (!matchesGeneratedJson(readFileSync(report), result)) fail('report differs from the audit; run with --write and review the diff');
  console.log('Library completeness: ' + result.summary.complete + '/' + result.summary.exports
    + ' complete, ' + result.summary.openChecks + ' explained open checks.');
}
