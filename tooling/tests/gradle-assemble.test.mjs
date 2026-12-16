import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const wrapper = fileURLToPath(new URL('../native/gradle-assemble.sh', import.meta.url));
function reactNativeSettings() {
  const ui = createRequire(new URL('../../packages/ui/package.json', import.meta.url));
  const rn = createRequire(ui.resolve('react-native/package.json'));
  const plugin = dirname(rn.resolve('@react-native/gradle-plugin/package.json'));
  return readFileSync(join(plugin, 'settings.gradle.kts'), 'utf8');
}

for (const [scenario, expected, calls] of [
  ['local', 0, 2], ['compiler-error', 17, 1], ['failed-rebuild', 37, 2],
  ['kotlin-retry', 0, 3], ['kotlin-down', 41, 4], ['kotlin-first', 0, 2], ['kotlin-220', 0, 2], ['kotlin-unknown', 41, 1],
  ['unknown-settings', 0, 2], ['other-jdk', 0, 2],
]) {
  test('Android Gradle recovery: ' + scenario, { skip: process.platform !== 'linux' }, t => {
    const root = mkdtempSync(join(tmpdir(), 'tron-gradle-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const cwd = join(root, 'android'), bin = join(root, 'bin');
    const plugin = join(root, 'node_modules/@react-native/gradle-plugin');
    for (const dir of [cwd, bin, plugin]) mkdirSync(dir, { recursive: true });
    const settings = join(plugin, 'settings.gradle.kts');
    const original = reactNativeSettings() + (scenario === 'unknown-settings' ? '// changed' : '');
    writeFileSync(settings, original);
    const shell = (path, script) => writeFileSync(path, '#!/bin/bash\nset -eu\n' + script, { mode: 0o755 });
    shell(join(bin, 'javac'), 'echo javac ' + (scenario === 'other-jdk' ? '21' : '17.0.1'));
    shell(join(bin, 'sleep'), 'exit 0');
    shell(join(cwd, 'gradlew'), `
echo "$*" >> calls
[[ "$1" == assembleRelease && "$2" == --no-daemon ]]
if [[ "$SCENARIO" == compiler-error ]]; then exit 17; fi
attempt=$(wc -l < calls)
if [[ "$SCENARIO" == kotlin-220 || "$SCENARIO" == kotlin-unknown ]]; then
  if [[ "$attempt" == 2 ]]; then exit 0; fi
  version=2.2.0
  if [[ "$SCENARIO" == kotlin-unknown ]]; then version=9.9.9; fi
  echo "could not resolve plugin artifact 'org.jetbrains.kotlin.jvm:org.jetbrains.kotlin.jvm.gradle.plugin:$version'"
  exit 41
fi
if [[ "$SCENARIO" == kotlin-first ]]; then
  grep -q foojay "$SETTINGS"
  if [[ "$attempt" == 2 ]]; then exit 0; fi
elif [[ $# == 2 ]]; then
  echo "Settings file '$SETTINGS' line: 16"
  echo "could not resolve plugin artifact 'org.gradle.toolchains.foojay-resolver-convention:org.gradle.toolchains.foojay-resolver-convention.gradle.plugin:1.0.0'"
  exit 1
fi
if [[ "$SCENARIO" == kotlin-down || "$SCENARIO" == kotlin-first || ( "$SCENARIO" == kotlin-retry && "$attempt" == 2 ) ]]; then
  echo "could not resolve plugin artifact 'org.jetbrains.kotlin.jvm:org.jetbrains.kotlin.jvm.gradle.plugin:2.3.21'"
  exit 41
fi
if [[ "$SCENARIO" == other-jdk || "$SCENARIO" == unknown-settings ]]; then
  [[ "$3" == --refresh-dependencies ]]
  grep -q foojay "$SETTINGS"
else
  [[ "$3" == -Porg.gradle.java.installations.auto-download=false ]]
  if grep -q foojay "$SETTINGS"; then exit 18; fi
  grep -q react-native-gradle-plugin "$SETTINGS"
  if [[ "$SCENARIO" == failed-rebuild ]]; then exit 37; fi
fi`);
    const result = spawnSync('bash', [wrapper, 'assembleRelease', '--no-daemon'], {
      cwd, encoding: 'utf8', env: { ...process.env, PATH: bin + ':' + process.env.PATH,
        JAVA_HOME: root, RUNNER_TEMP: root, SETTINGS: settings, SCENARIO: scenario },
    });
    assert.equal(result.status, expected, result.stderr);
    assert.equal(readFileSync(settings, 'utf8'), original);
    assert.equal(readFileSync(join(cwd, 'calls'), 'utf8').trim().split('\n').length, calls);
  });
}

test('the installed native consumer uses the same guarded Gradle path for the APK and chart dependencies', () => {
  const workflow = readFileSync(new URL('../../.github/workflows/native-controls-port.yml', import.meta.url), 'utf8');
  const command = 'bash "$GITHUB_WORKSPACE/tooling/native/gradle-assemble.sh" ';
  assert.ok(workflow.includes(command + 'assembleDebug --no-daemon --stacktrace'));
  assert.ok(workflow.includes(command + ':nyc-tron-native-charts:dependencies --configuration debugRuntimeClasspath'));
  assert.ok(workflow.includes('com.patrykandpatrick.vico:compose-m3:3.2.3'));
});
