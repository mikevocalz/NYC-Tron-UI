import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { loadCompiler } from '../library-components.mjs';
import {
  buildCoverage, discoverExpoUI, inventoryDigest, parseCoverageDecisions, referenceFromCoverage
} from '../expo-ui-coverage.mjs';

const fixtureRow = (symbol, sha256 = 'a'.repeat(64)) => ({
  expoImport: '@expo/ui', symbol, path: 'src/universal/index.ts', sha256
});
const owner = {
  id: '@nyc-tron/ui/components/Button#Button',
  variants: [{ snapshot: 'docs/api-signatures.json', declarationIdentity: 'Button.d.ts#Button' }]
};
const decisions = (...lines) => parseCoverageDecisions(lines.map(line => line.join('\t')).join('\n'));
const missingRule = ['universal', 'NewControl', 'missing', '', 'There is no equivalent in Tron.'];
const coveredRule = ['universal', 'Button', 'covered', owner.id, 'Presses an accessible action.'];
const excludedRule = ['universal', 'Config', 'excluded', '', 'An object, not a renderable control.'];

test('coverage distinguishes a new export, source edits, and explicitly excluded values', () => {
  const installed = [fixtureRow('Button'), fixtureRow('Config')];
  const reference = [fixtureRow('Button', 'b'.repeat(64)), fixtureRow('NewControl'), fixtureRow('Config')];
  const result = buildCoverage({ installed, reference, decisions: decisions(coveredRule, missingRule, excludedRule), tronComponents: [owner] });
  assert.equal(result.componentCount, 2);
  assert.equal(result.inventories.installed.version, '59.0.4');
  assert.equal(result.inventories.installed.sha256, inventoryDigest(reference));
  assert.deepEqual(referenceFromCoverage(result, inventoryDigest(installed), result.inventories.historical.version), installed);
  assert.equal(result.components[0].declaringSourceDelta, 'changed');
  assert.equal(result.components[0].tron[0].id, owner.id);
  assert.equal(result.components[1].status, 'missing');
  assert.equal(result.components[1].reason, missingRule[4]);
  assert.deepEqual(result.apiDiff.componentExportsAdded, ['@expo/ui#NewControl']);
  assert.equal(result.excludedValues[0].symbol, 'Config');

  assert.deepEqual(referenceFromCoverage(result, inventoryDigest(reference)), [reference[0], reference[2], reference[1]]);
  result.components[1].sourceByVersion['59.0.4'].sha256 = '0'.repeat(64);
  assert.throws(() => referenceFromCoverage(result, inventoryDigest(reference)), /SHA-256 mismatch/);
});

test('missing reasons, newly discovered exports, stale decisions, and removed Tron owners fail closed', () => {
  assert.throws(() => decisions(['universal', 'NewControl', 'missing', '', '  ']), /invalid coverage decision/);
  const installed = [fixtureRow('Button')];
  const tronComponents = [owner];
  assert.throws(() => buildCoverage({
    installed, reference: [...installed, fixtureRow('NewControl')], decisions: decisions(coveredRule), tronComponents
  }), /no coverage decision for @expo\/ui#NewControl/);
  assert.throws(() => buildCoverage({
    installed, reference: installed, decisions: decisions(coveredRule, missingRule), tronComponents
  }), /decisions for undiscovered Expo exports: universal#NewControl/);
  assert.throws(() => buildCoverage({
    installed, reference: installed, decisions: decisions(coveredRule), tronComponents: []
  }), /no public Tron component @nyc-tron\/ui\/components\/Button#Button/);
});

test('source scanner follows live reexports, ignores type aliases, and reads community entrypoints', t => {
  const dir = mkdtempSync(join(tmpdir(), 'tron-expo-ui-coverage-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const files = {
    'package.json': JSON.stringify({
      name: '@expo/ui', version: '59.0.0', exports: {
        '.': { 'expo-source': './src/universal/index.ts' },
        './swift-ui': { 'expo-source': './src/swift-ui/index.tsx' },
        './jetpack-compose': { 'expo-source': './src/jetpack-compose/index.ts' },
        './community/widget': { 'expo-source': './src/community/widget/index.tsx' }
      }
    }),
    'src/universal/index.ts': 'export { Actual as Public } from "./control"; export type { Actual as TypeOnly }; import { Actual } from "./control";',
    'src/universal/control.ts': 'export function Actual() { return null; }',
    'src/swift-ui/index.tsx': 'export const AppleControl = () => null;',
    'src/jetpack-compose/index.ts': 'export const AndroidControl = () => null;',
    'src/community/widget/index.tsx': 'export { Widget } from "./Widget";',
    'src/community/widget/Widget.ios.tsx': 'export function Widget() { return null; }'
  };
  for (const [file, body] of Object.entries(files)) {
    mkdirSync(join(dir, file, '..'), { recursive: true });
    writeFileSync(join(dir, file), body);
  }
  const rows = discoverExpoUI(dir, '59.0.0', loadCompiler());
  assert.deepEqual(rows.map(row => [row.symbol, row.path]), [
    ['Public', 'src/universal/control.ts'],
    ['Widget', 'src/community/widget/Widget.ios.tsx'],
    ['AndroidControl', 'src/jetpack-compose/index.ts'],
    ['AppleControl', 'src/swift-ui/index.tsx']
  ]);
  assert.throws(() => discoverExpoUI(dir, '59.0.1', loadCompiler()), /expected @expo\/ui@59.0.1/);
});
