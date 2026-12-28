import assert from 'node:assert/strict';
import test from 'node:test';
import { COMPONENT_CONTRACTS, MODES, importFor } from '../kitchen-sink/contracts.mjs';
import { engines, summarize } from './run.mjs';

const revision = 'a'.repeat(40);
function fixture(engine) {
  const common = {
    candidate: { sourceCommit: revision, sourceDirty: false },
    status: 'passed', assertions: { passed: 1, failed: 0, skipped: 0 },
  };
  const core = {
    ...common, runner: { engine, browser: 'test' },
    components: COMPONENT_CONTRACTS.map(contract => ({
      symbol: contract.symbol, status: 'passed',
      imports: MODES.map(mode => ({
        path: importFor(contract, mode), symbol: contract.symbol,
        rendered: true, assertedStates: contract.states,
      })),
    })),
  };
  const overlays = {
    ...structuredClone(common), engine, browser: 'test',
    cases: ['Sheet', 'AlertDialog', 'Dialog'].map(component => ({
      component, specifier: '@nyc-tron/ui/components/overlays/' + component, passed: true,
    })),
  };
  return [core, overlays, engine, revision, 'https://example.invalid/test'];
}

test('both aliases retain their exact symbols and presentational cards only count as renders', () => {
  for (const engine of engines) {
    const { results } = summarize(...fixture(engine));
    assert.equal(results.length, 24);
    assert.equal(new Set(results.map(r => r.id)).size, 13);
    assert(results.every(r => r.target === engine));
    assert(results.filter(r => r.id.endsWith('#Card')).every(r => r.check === 'render'));
    assert(results.some(r => r.id === '@nyc-tron/ui/components/NavigationRail#NavigationShell'));
  }
});
test('reject mixed, stale, skipped or incomplete proofs', () => {
  for (const mutate of [
    ([a]) => { a.candidate.sourceDirty = true; },
    ([a,b]) => { a.candidate.sourceCommit = b.candidate.sourceCommit = 'b'.repeat(40); },
    ([a]) => { a.assertions.skipped = 1; },
    ([a]) => { a.components[0].imports.pop(); },
    ([,b]) => { b.engine = 'firefox'; },
    ([,b]) => { b.cases[1].passed = false; },
    ([,b]) => { b.assertions.failed = 1; },
  ]) {
    const args = fixture('webkit');
    mutate(args);
    assert.throws(() => summarize(...args));
  }
});
