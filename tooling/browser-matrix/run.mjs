import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isMainModule } from '../library-components.mjs';
import { proveWeb } from '../kitchen-sink/web-proof.mjs';
import { COMPONENT_CONTRACTS, MODES, importFor } from '../kitchen-sink/contracts.mjs';

export const engines = ['chromium', 'firefox', 'webkit'];
const ids = new Set(JSON.parse(readFileSync(new URL('../../docs/library/components.json', import.meta.url))).components.map(c => c.id));

export function summarize(core, overlays, target, revision, runUrl) {
  assert(engines.includes(target));
  assert.match(revision, /^[a-f0-9]{40}$/);
  assert.equal(core.runner.engine, target);
  assert.equal(overlays.engine, target);
  assert.equal(overlays.browser, core.runner.browser);
  assert(core.runner.browser);
  assert.deepEqual(core.candidate, overlays.candidate);
  assert.equal(core.candidate.sourceCommit, revision);
  assert.equal(core.candidate.sourceDirty, false);
  for (const proof of [core, overlays]) {
    assert.equal(proof.status, 'passed');
    assert.equal(proof.assertions.failed, 0);
    assert(proof.assertions.passed > 0);
  }
  assert.equal(core.assertions.skipped, 0);
  const results = [];
  function record(id, check) {
    assert(ids.has(id), 'Unknown public import ' + id);
    results.push({ id, target, check, device: target + ' ' + core.runner.browser + ' on Linux', runUrl });
  }
  for (const contract of COMPONENT_CONTRACTS) {
    const component = core.components.find(c => c.symbol === contract.symbol);
    assert.equal(component?.status, 'passed');
    for (const mode of MODES) {
      const path = importFor(contract, mode);
      const observed = component.imports.find(i => i.path === path && i.symbol === contract.symbol);
      assert.equal(observed?.rendered, true);
      assert.deepEqual(observed.assertedStates, contract.states);
      const id = path + '#' + contract.symbol;
      record(id, 'render');
      if (['Button', 'TextField', 'NavigationRail', 'NavigationShell'].includes(contract.symbol)) record(id, 'interaction');
    }
  }
  for (const symbol of ['Sheet', 'Dialog', 'AlertDialog']) {
    const observed = overlays.cases.find(c => c.component === symbol);
    assert.equal(observed?.passed, true);
    assert.equal(observed.specifier, '@nyc-tron/ui/components/overlays/' + symbol);
    const id = observed.specifier + '#' + symbol;
    record(id, 'render');
    record(id, 'interaction');
  }
  return { revision, results };
}

if (isMainModule(import.meta.url)) {
  const [consumer, tools, out] = process.argv.slice(2);
  const { GITHUB_SERVER_URL, GITHUB_REPOSITORY, GITHUB_RUN_ID, GITHUB_SHA } = process.env;
  const url = GITHUB_SERVER_URL + '/' + GITHUB_REPOSITORY + '/actions/runs/' + GITHUB_RUN_ID;
  const webDirectory = join(consumer, 'web-export');
  for (const engine of engines) {
    const dir = join(out, engine);
    try {
      const core = await proveWeb({ consumer, tools, webDirectory, engine, output: join(dir, 'web.json') });
      execFileSync(process.execPath, ['tooling/kitchen-sink/overlay-web-proof.mjs', consumer, webDirectory, tools, join(dir, 'overlays'), engine], { stdio: 'inherit' });
      const overlays = JSON.parse(readFileSync(join(dir, 'overlays/results.json')));
      const report = summarize(core, overlays, engine, GITHUB_SHA, url);
      writeFileSync(join(out, engine + '.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
    } catch (error) {
      console.error(engine, error);
      process.exitCode = 1;
    }
  }
}
