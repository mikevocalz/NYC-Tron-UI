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
  ['kotlin-retry', 0, 3], ['kotlin-down', 41, 4], ['kotlin-first', 0, 2],
  ['kotlin-220', 0, 2], ['kotlin-module', 0, 4], ['kotlin-module-220', 0, 3],
  ['kotlin-module-no-alias', 0, 4], ['kotlin-module-build-failed', 29, 4], ['kotlin-unknown', 41, 1],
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
    shell(join(bin, 'curl'), `
echo "$*" >> probes
case "\${!#}" in
  https://repo.maven.apache.org/maven2/*) echo 503 ;;
  https://repo1.maven.org/maven2/*)
    if [[ "$SCENARIO" == kotlin-module-no-alias ]]; then echo 000; exit 28; fi
    echo 200 ;;
  *) exit 2 ;;
esac`);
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
elif [[ $# == 2 && "$SCENARIO" != kotlin-module-220 ]]; then
  echo "Settings file '$SETTINGS' line: 16"
  echo "could not resolve plugin artifact 'org.gradle.toolchains.foojay-resolver-convention:org.gradle.toolchains.foojay-resolver-convention.gradle.plugin:1.0.0'"
  exit 1
fi
if [[ "$SCENARIO" == kotlin-module* ]]; then
  version=2.3.21
  if [[ "$SCENARIO" == kotlin-module-220 ]]; then version=2.2.0; fi
  if [[ "$*" == *"--init-script "* ]]; then
    script="\${!#}"
    grep -Fq "requested.id.id == 'org.jetbrains.kotlin.jvm'" "$script"
    grep -Fq "requested.version == '$version'" "$script"
    grep -Fq "useModule('org.jetbrains.kotlin:kotlin-gradle-plugin:$version')" "$script"
    if [[ "$SCENARIO" == kotlin-module-no-alias ]]; then
      if grep -q repo1.maven.org "$script"; then exit 18; fi
    else
      grep -Fq "settings.pluginManagement.repositories.withType(MavenArtifactRepository)" "$script"
      grep -Fq "https://repo.maven.apache.org/maven2/" "$script"
      grep -Fq "https://repo1.maven.org/maven2/" "$script"
    fi
    if [[ "$SCENARIO" == kotlin-module-build-failed ]]; then exit 29; fi
    exit 0
  fi
  echo "could not resolve plugin artifact 'org.jetbrains.kotlin.jvm:org.jetbrains.kotlin.jvm.gradle.plugin:$version'"
  exit 41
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
    if (scenario.startsWith('kotlin-module')) {
      assert.match(result.stderr, /repo.maven.apache.org HTTP 503/);
      assert.ok(result.stderr.includes('repo1.maven.org HTTP ' + (scenario === 'kotlin-module-no-alias' ? '000' : '200')));
      const probes = readFileSync(join(cwd, 'probes'), 'utf8').trim().split('\n');
      assert.equal(probes.length, 2);
      const version = scenario === 'kotlin-module-220' ? '2.2.0' : '2.3.21';
      for (const probe of probes) assert.ok(probe.endsWith('/kotlin-gradle-plugin/' + version + '/kotlin-gradle-plugin-' + version + '.pom'));
    }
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

test('Vico verification rejects unresolved and redirected dependency rows', { skip: process.platform !== 'linux' }, () => {
  const workflow = readFileSync(new URL('../../.github/workflows/native-controls-port.yml', import.meta.url), 'utf8');
  const step = workflow.split('name: Vico resolved at the pinned version')[1].split('      - name:')[0];
  assert.match(step, /shell: bash/); // GitHub supplies -eo pipefail for explicit bash.
  const expression = step.match(/awk '([^']+)'/)[1];
  for (const [suffix, status] of [['', 0], [' (*)', 0], [' FAILED', 1], [' (c)', 1], [' -> 3.2.4', 1], ['0', 1]]) {
    const input = '+--- com.patrykandpatrick.vico:compose-m3:3.2.3' + suffix + '\n';
    assert.equal(spawnSync('awk', [expression], { input }).status, status, suffix);
  }
});
