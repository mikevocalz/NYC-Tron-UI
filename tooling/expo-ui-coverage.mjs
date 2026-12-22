import { readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMainModule, loadCompiler, matchesGeneratedJson, sourceFingerprint } from './library-components.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
// Historical diff data only. Never install a second SDK for this report.
const baselineVersion = '58.0.28';
const baselineDigest = '6bb9cfc633d4159d1d35d86b96b617f484c8a3d28ba2deac44e1ea8c2e4cdb79';
const sdk59 = '59.0.4';
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const fail = message => { throw new Error('Expo UI coverage: ' + message); };
const keyOf = row => row.expoImport + '#' + row.symbol;
const entryPattern = /^(?:\.|\.\/(?:swift-ui|jetpack-compose|community\/[a-z0-9-]+))$/;
const sourcePattern = /^src\/(?:swift-ui|jetpack-compose|universal|community)\/(?:[\w.-]+\/)*[\w.-]+\.tsx?$/;
const digestPattern = /^[a-f0-9]{64}$/;

export function discoverExpoUI(packageRoot, version, ts) {
  const meta = json(join(packageRoot, 'package.json'));
  if (meta.name !== '@expo/ui' || meta.version !== version) {
    fail('expected @expo/ui@' + version + ' at ' + packageRoot);
  }
  const entries = Object.entries(meta.exports).filter(([key]) => entryPattern.test(key)).map(([key, value]) => {
    const source = value['expo-source']?.replace(/^\.\//, '');
    if (!sourcePattern.test(source ?? '')) fail('invalid source export target for ' + key);
    return [key, join(packageRoot, source)];
  });
  for (const entry of ['.', './swift-ui', './jetpack-compose']) {
    if (!entries.some(([key]) => key === entry)) fail('missing Expo UI entry ' + entry);
  }
  if (!entries.some(([key]) => key.startsWith('./community/'))) fail('missing Expo UI community entrypoints');
  const program = ts.createProgram(entries.map(([, file]) => file), {
    noEmit: true, skipLibCheck: true, types: [],
    jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    // Community entrypoints can resolve a platform file when no generic source
    // exists. Scan the public binding rather than counting every private file.
    moduleSuffixes: ['', '.ios', '.android']
  });
  const checker = program.getTypeChecker();
  const result = [];
  for (const [entry, file] of entries) {
    const module = program.getSourceFile(file);
    const exports = module && checker.getSymbolAtLocation(module);
    if (!exports) fail('could not resolve source entry ' + file);
    const expoImport = '@expo/ui' + (entry === '.' ? '' : entry.slice(1));
    for (const symbol of checker.getExportsOfModule(exports)) {
      if (!/^[A-Z]/.test(symbol.name) || checker.getTypeOnlyAliasDeclaration(symbol)) continue;
      const binding = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
      if (!(binding.flags & ts.SymbolFlags.Value)) {
        if (binding.flags & ts.SymbolFlags.Type) continue;
        fail('unresolved source binding ' + expoImport + '#' + symbol.name);
      }
      const declaration = binding.valueDeclaration ?? binding.declarations?.[0];
      if (!declaration) fail('no source declaration for ' + expoImport + '#' + symbol.name);
      const sourcePath = declaration.getSourceFile().fileName;
      const path = relative(packageRoot, sourcePath).split(sep).join('/');
      if (!sourcePattern.test(path)) fail('unexpected declaring source ' + path);
      result.push({ expoImport, symbol: symbol.name, path, sha256: sourceFingerprint(readFileSync(sourcePath)) });
    }
  }
  return canonicalInventory(result);
}

function canonicalInventory(rows) {
  if (!Array.isArray(rows) || !rows.length) fail('no source inventory');
  const visited = new Set();
  return rows.map(row => {
    const entry = row.expoImport === '@expo/ui' ? '.' : row.expoImport?.replace(/^@expo\/ui\//, './');
    const key = keyOf(row);
    if (!entryPattern.test(entry ?? '') || !/^[A-Z]\w*$/.test(row.symbol ?? '') ||
        !sourcePattern.test(row.path ?? '') || !digestPattern.test(row.sha256 ?? '') || visited.has(key)) {
      fail('invalid or duplicate inventory record ' + key);
    }
    visited.add(key);
    return { expoImport: row.expoImport, symbol: row.symbol, path: row.path, sha256: row.sha256 };
  }).sort((a, b) => compare(keyOf(a), keyOf(b)));
}

export function inventoryDigest(rows) {
  return sourceFingerprint(JSON.stringify(canonicalInventory(rows)));
}

export function parseCoverageDecisions(text) {
  const decisions = new Map();
  for (const [index, line] of text.split(/\r?\n/).entries()) {
    if (!line.trim() || line.startsWith('#')) continue;
    const [scope, symbols, status, candidates, reason, ...extra] = line.split('\t').map(part => part.trim());
    const validScope = scope === '*' || scope === 'universal' || entryPattern.test('./' + scope);
    if (!validScope || !symbols || !['covered', 'layout', 'missing', 'upstream', 'excluded'].includes(status) ||
        candidates === undefined || !reason || extra.length) {
      fail('invalid coverage decision on line ' + (index + 1));
    }
    const ownerIds = candidates.split(/\s+/).filter(Boolean);
    if (status === 'covered' && !ownerIds.length) fail('covered decision needs a Tron owner on line ' + (index + 1));
    if (status === 'excluded' && ownerIds.length) fail('excluded value cannot name a Tron owner on line ' + (index + 1));
    for (const symbol of symbols.split(/\s+/)) {
      const key = scope + '#' + symbol;
      if (!/^[A-Z]\w*$/.test(symbol) || decisions.has(key)) fail('invalid or duplicate coverage decision ' + key);
      decisions.set(key, { status, ownerIds, reason });
    }
  }
  return decisions;
}

export function buildCoverage({ installed, reference, decisions, tronComponents }) {
  const before = new Map(canonicalInventory(installed).map(row => [keyOf(row), row]));
  const after = new Map(canonicalInventory(reference).map(row => [keyOf(row), row]));
  const byId = new Map(tronComponents.map(row => [row.id, row]));
  const pending = new Set(decisions.keys());
  const components = [], excludedValues = [];
  const componentExportsAdded = [], componentExportsRemoved = [];
  for (const key of [...new Set([...before.keys(), ...after.keys()])].sort(compare)) {
    const a = before.get(key), b = after.get(key);
    const { expoImport, symbol } = a ?? b;
    const scope = expoImport === '@expo/ui' ? 'universal' : expoImport.slice('@expo/ui/'.length);
    const decisionKey = [scope + '#' + symbol, '*#' + symbol].find(k => decisions.has(k));
    if (!decisionKey) fail('no coverage decision for ' + key);
    pending.delete(decisionKey);
    const { status, ownerIds, reason } = decisions.get(decisionKey);
    const sourceByVersion = Object.fromEntries([[baselineVersion, a], [sdk59, b]].flatMap(([version, source]) =>
      source ? [[version, { path: source.path, sha256: source.sha256 }]] : []));
    if (status === 'excluded') {
      excludedValues.push({ expoImport, symbol, sourceByVersion, reason });
      continue;
    }
    const owners = ownerIds.map(owner => {
      const found = byId.get(owner);
      if (!found) fail('no public Tron component ' + owner + ' for ' + key);
      return { id: found.id, declarations: found.variants.map(variant => ({
        snapshot: variant.snapshot, identity: variant.declarationIdentity
      })) };
    });
    const declaringSourceDelta = !a ? 'added' : !b ? 'removed' : a.path === b.path && a.sha256 === b.sha256 ? 'unchanged' : 'changed';
    if (declaringSourceDelta === 'added') componentExportsAdded.push(key);
    if (declaringSourceDelta === 'removed') componentExportsRemoved.push(key);
    components.push({ expoImport, symbol, sourceByVersion, declaringSourceDelta, status, tron: owners, reason });
  }
  if (pending.size) fail('decisions for undiscovered Expo exports: ' + [...pending].sort(compare).join(', '));
  const countsByStatus = Object.fromEntries(['covered', 'layout', 'missing', 'upstream'].map(status =>
    [status, components.filter(row => row.status === status).length]));
  return {
    schemaVersion: 1,
    scope: 'Named component exports from the SwiftUI, Compose, universal and community public entrypoints. Default aliases and slots only accessible through a compound parent are not counted twice. A named slot export has its own row. A covered row identifies the existing owner of the core task, not a passed completeness audit.',
    sourceFingerprintEncoding: 'SHA-256 of UTF-8 source text with CRLF normalized to LF. Declaring source deltas do not measure native or transitive changes.',
    inventories: {
      historical: { version: baselineVersion, sha256: inventoryDigest(installed) },
      installed: { version: sdk59, sha256: inventoryDigest(reference) }
    },
    componentCount: components.length,
    countsByStatus,
    apiDiff: { componentExportsAdded, componentExportsRemoved },
    components,
    excludedValues
  };
}

export function referenceFromCoverage(report, expectedDigest, version = sdk59) {
  if (!digestPattern.test(expectedDigest ?? '')) fail('missing pinned SDK 59 export inventory SHA-256');
  const inventory = [...report.components, ...report.excludedValues].flatMap(({ expoImport, symbol, sourceByVersion }) =>
    sourceByVersion[version] ? [{ expoImport, symbol, ...sourceByVersion[version] }] : []);
  if (inventoryDigest(inventory) !== expectedDigest) fail('reference inventory SHA-256 mismatch');
  return canonicalInventory(inventory);
}

// Pin the source-based SDK 59 inventory so normal verification only needs the
// supported workspace install. Qualifying a different SDK updates this pin.
const referenceDigest = 'bafc1786118627916b7e4239c5227ed02669a3651389a18a305c41887555146a';

if (isMainModule(import.meta.url)) {
  const args = process.argv.slice(2);
  let write = false, referenceRoot;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--write' && !write) write = true;
    else if (args[i] === '--sdk59' && !referenceRoot && args[i + 1] && !args[i + 1].startsWith('--')) referenceRoot = resolve(args[++i]);
    else fail('usage: node tooling/expo-ui-coverage.mjs [--write] [--sdk59 <@expo/ui package directory>]');
  }
  const out = join(root, 'docs/library/expo-ui-coverage.json');
  const ts = loadCompiler(root);
  const historical = referenceFromCoverage(json(out), baselineDigest, baselineVersion);
  const reference = discoverExpoUI(referenceRoot ?? join(root, 'packages/ui/node_modules/@expo/ui'), sdk59, ts);
  if (inventoryDigest(reference) !== referenceDigest) fail('reference inventory SHA-256 mismatch');
  const result = buildCoverage({
    installed: historical, reference,
    decisions: parseCoverageDecisions(readFileSync(join(root, 'docs/library/expo-ui-coverage-decisions.tsv'), 'utf8')),
    tronComponents: json(join(root, 'docs/library/components.json')).components
  });
  if (write) writeFileSync(out, JSON.stringify(result, null, 2) + '\n');
  else if (!matchesGeneratedJson(readFileSync(out), result)) fail('report differs; review the inventory and run with --write');
  console.log('Expo UI coverage: ' + result.componentCount + ' exports, ' + result.countsByStatus.covered +
    ' covered, ' + result.countsByStatus.missing + ' missing with documented reasons.');
}
