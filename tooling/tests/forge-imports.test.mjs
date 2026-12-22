// The Forge row-to-import lookup is a downstream record kept under
// internal/forge-imports/. It never determines library inventory or release
// readiness; these tests keep it reproducible from the archived ledger.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { matchesGeneratedJson, packageDirectories } from '../library-components.mjs';
import { generateCrossReference, MIGRATION_RECORD, movedImports } from '../../internal/forge-imports/library-cross-reference.mjs';
const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const json = file => JSON.parse(readFileSync(join(root, file), 'utf8'));
const TOOL = 'internal/forge-imports/library-cross-reference.mjs';
const LOOKUP = 'internal/forge-imports/forge-imports.json';
const LEDGER = 'internal/completion/reports/2026-11-22-forge-program/docs/completion/library-progress.json';

test('lookup accounts for baseline and added rows independently and never fabricates external imports', () => {
  const ledger = { components: [
    { id: 'A-01', name: 'Button fixture', libraryScope: true, implementationReview: 'implemented', sourceCandidates: ['packages/ui/src/components/Button.tsx'], evidence: [] },
    { id: 'E-01', name: 'External fixture', libraryScope: false, implementationReview: 'implemented-external', sourceCandidates: [], externalImplementation: { owners: [{ repository: 'example/engine', revision: 'a'.repeat(40), sourcePaths: ['src/session.ts'], publicExports: ['@example/engine/session'] }] }, evidence: [] },
  ], additions: [{ id: 'W-01', name: 'Window fixture', libraryScope: true, implementationReview: 'implemented', sourceCandidates: ['packages/ui/src/components/window/WindowTitleBar.tsx'], evidence: [] }] };
  const lookup = generateCrossReference(ledger, { rootDir: root });
  assert.equal(Object.keys(lookup.rows).length, ledger.components.length + ledger.additions.length);
  assert.deepEqual(Object.keys(lookup.rows), [...ledger.components, ...ledger.additions].map(r => r.id));
  for (const row of ledger.components.filter(r => r.externalImplementation)) {
    assert.deepEqual(lookup.rows[row.id].importPaths, []);
    assert.ok(lookup.rows[row.id].ownership.startsWith('external'));
  }
  const recorded = json(LOOKUP);
  assert.equal(Object.keys(recorded.rows).length, recorded.baselineRows + recorded.addedRows);
  const exports = new Set(packageDirectories(root).flatMap(directory => {
    const pkg = JSON.parse(readFileSync(join(directory, 'package.json')));
    return Object.keys(pkg.exports ?? {}).map(subpath => pkg.name + (subpath === '.' ? '' : subpath.slice(1)));
  }));
  // Models are valid lookup targets too. This checks local export resolution
  // without making Tron's CI depend on the downstream ledger after handoff.
  for (const row of Object.values(recorded.rows)) for (const path of row.importPaths) assert.ok(exports.has(path), 'missing public lookup import ' + path);
  // D10: editor-control rows name the Forge package; each Forge import comes
  // from the frozen migration record and is not a Tron export.
  const migration = json('docs/library/editor-controls-migration.json');
  const replacements = new Set(Object.values(migration.subpaths).map(e => e.replacement));
  const forgeRows = Object.values(recorded.rows).filter(row => row.forgeImportPaths);
  assert.ok(forgeRows.length > 250, 'editor-control rows must keep a Forge import, not vanish');
  for (const row of forgeRows) for (const path of row.forgeImportPaths) {
    assert.ok(path.startsWith('@nitro-forge/editor-controls/') && replacements.has(path) && !exports.has(path), 'unrecorded Forge lookup import ' + path);
    assert.match(row.ownership, /@nitro-forge\/editor-controls \(D10\)/);
  }
  assert.deepEqual(recorded.rows['A-12'].importPaths, ['@nyc-tron/ui/components/shell/NumericScrubField', '@nyc-tron/ui/components/shell/PrecisionScrubber']);
  assert.equal(recorded.rows['A-12'].forgeImportPaths, undefined, 'the precision helpers stayed in Tron under components/shell');
  const movedLedger = { components: [
    { id: 'F-01', name: 'Moved fixture', libraryScope: true, implementationReview: 'implemented', sourceCandidates: ['packages/ui/src/components/forge/audio/LevelFader.tsx'], evidence: [] },
    { id: 'F-02', name: 'Relocated fixture', libraryScope: true, implementationReview: 'implemented', sourceCandidates: ['packages/ui/src/components/forge/inputs/precision.ts'], evidence: [] },
  ], additions: [] };
  const movedLookup = generateCrossReference(movedLedger, { rootDir: root });
  assert.deepEqual(movedLookup.rows['F-01'].importPaths, []);
  assert.deepEqual(movedLookup.rows['F-01'].forgeImportPaths, ['@nitro-forge/editor-controls/audio/LevelFader']);
  assert.deepEqual(movedLookup.rows['F-02'].importPaths, ['@nyc-tron/ui/components/shell/precision']);
  const stillExported = new Map([['packages/ui/dist/components/forge/audio/LevelFader.js', new Set(['@nyc-tron/ui/components/forge/audio/LevelFader'])]]);
  assert.throws(() => movedImports(migration, stillExported), /still a Tron export/);
  const badReplacement = { ...migration, subpaths: { './components/forge/audio/LevelFader': { replacement: '@nitro-forge/other/LevelFader', runtimeTargets: [] } } };
  assert.throws(() => movedImports(badReplacement, new Map()), /Unexpected replacement/);
  assert.ok(exports.has(lookup.rows['A-01'].importPaths[0]));
  const lf = JSON.stringify(ledger, null, 2) + '\n';
  assert.deepEqual(generateCrossReference(JSON.parse(lf.replace(/\n/g, '\r\n')), { rootDir: root }), lookup);
  assert.ok(matchesGeneratedJson((JSON.stringify(lookup, null, 2) + '\n').replace(/\n/g, '\r\n'), lookup));
  assert.throws(() => generateCrossReference({ movedTo: 'Forge' }), /full ledger/);
});

test('the recorded lookup survives a Windows CRLF checkout', () => {
  const lf = readFileSync(join(root, LOOKUP), 'utf8').replace(/\r\n/g, '\n');
  assert.ok(matchesGeneratedJson(lf.replace(/\n/g, '\r\n'), json(LOOKUP)));
});

test('importing the lookup tool from stdin does not execute its CLI', () => {
  const imported = spawnSync(process.execPath, ['--input-type=module', '-'], {
    input: `await import(${JSON.stringify(new URL('../../' + TOOL, import.meta.url).href)});`, encoding: 'utf8', timeout: 10000,
  });
  assert.equal(imported.status, 0, imported.stderr);
  assert.equal(imported.stdout, '', 'importing a tool from stdin must not execute its CLI');
});

test('the lookup CLI runs and rejects drift when invoked through a symlink or Windows junction', t => {
  const temp = mkdtempSync(join(tmpdir(), 'tron-forge-lookup-alias-'));
  try {
    const fixture = join(temp, 'fixture'), alias = join(temp, 'alias');
    cpSync(join(root, 'packages'), join(fixture, 'packages'), { recursive: true });
    for (const file of ['tooling/library-components.mjs', TOOL, LOOKUP, LEDGER, MIGRATION_RECORD]) {
      mkdirSync(dirname(join(fixture, file)), { recursive: true });
      cpSync(join(root, file), join(fixture, file));
    }
    try { symlinkSync(fixture, alias, process.platform === 'win32' ? 'junction' : 'dir'); }
    catch (error) {
      if (['EPERM', 'EACCES', 'ENOSYS'].includes(error.code)) { t.skip('filesystem does not permit test directory aliases: ' + error.code); return; }
      throw error;
    }
    const invoke = () => spawnSync(process.execPath, [join(alias, TOOL)], { encoding: 'utf8', timeout: 30000 });
    const valid = invoke();
    assert.equal(valid.status, 0, valid.stderr);
    assert.match(valid.stdout, /Forge import lookup:/, 'an alias must execute the CLI instead of silently succeeding');
    const lookupPath = join(fixture, LOOKUP), lookup = JSON.parse(readFileSync(lookupPath));
    delete lookup.rows[Object.keys(lookup.rows)[0]];
    writeFileSync(lookupPath, JSON.stringify(lookup, null, 2) + '\n');
    const lookupDrift = invoke();
    assert.notEqual(lookupDrift.status, 0);
    assert.match(lookupDrift.stderr, /Cross-reference differs/);
  } finally { rmSync(temp, { recursive: true, force: true }); }
});
