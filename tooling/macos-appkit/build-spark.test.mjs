import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('build-spark.sh', import.meta.url));
const repo = 'https://github.com/google/double-conversion.git';
const diagnostic = [
  'Installing DoubleConversion (1.1.6)',
  '[!] /opt/homebrew/bin/git clone ' + repo + ' /tmp/pod --template= --single-branch --depth 1 --branch v1.1.6',
  "fatal: unable to access '" + repo + "/': The requested URL returned error: 403",
  'Spark stopped: pod install failed (exit 1).',
].join('\n');

const noPrompt = diagnostic.replace(/fatal: unable to access .*/, "fatal: could not read Username for 'https://github.com': Device not configured");
const interrupted = noPrompt.replace('Spark stopped:', 'fatal: expected flush after ref listing\nSpark stopped:');

for (const [scenario, output, status] of [
  ['credential prompt without interrupted listing', noPrompt, 25],
  ['interrupted listing on another tag', interrupted.replace('v1.1.6', 'v1.1.7'), 25],
  ['interrupted GitHub listing still verifies archive', interrupted, 1],
  ['success', 'built', 0],
  ['compiler failure', 'Swift compilation failed', 25],
  ['different tag', diagnostic.replace('v1.1.6', 'v1.1.7'), 25],
  ['different repository', diagnostic.replaceAll(repo, repo + '-other'), 25],
  ['different failure', diagnostic.replace('403', '404'), 25],
  ['corrupt codeload archive', diagnostic, 1],
]) {
  test('Spark pod recovery rejects unrelated or unverified input: ' + scenario, { skip: process.platform === 'win32' }, t => {
    const cwd = mkdtempSync(join(tmpdir(), 'spark-test-'));
    t.after(() => rmSync(cwd, { force: true, recursive: true }));
    const mock = (file, code) => writeFileSync(join(cwd, file), '#!/bin/bash\nset -eu\n' + code, { mode: 0o755 });
    mock('npm', 'echo "$*" >> calls; cat diagnostic; exit ' + (status ? 25 : 0));
    mock('curl', 'echo curl >> calls; while [[ "$1" != "-o" ]]; do shift; done; echo corrupt > "$2"');
    mock('tar', 'echo tar >> calls; exit 77');
    writeFileSync(join(cwd, 'diagnostic'), output + '\n');
    const run = spawnSync('bash', [script, 'build.log'], { cwd, encoding: 'utf8',
      env: { ...process.env, RUNNER_TEMP: cwd, PATH: cwd + ':' + process.env.PATH } });
    assert.equal(run.status, status, run.stderr);
    assert.equal(readFileSync(join(cwd, 'build.log'), 'utf8'), output + '\n');
    assert.equal(readFileSync(join(cwd, 'calls'), 'utf8'), status === 1 ? 'run build\ncurl\n' : 'run build\n');
  });
}
