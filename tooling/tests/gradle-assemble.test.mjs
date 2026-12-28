import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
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
  ['kotlin-module-build-failed', 29, 4], ['kotlin-unknown', 41, 1],
  ['kotlin-module-mirror', 0, 5], ['kotlin-module-mirror-failed', 43, 5],
  ['kotlin-module-mirror-gson', 0, 6], ['kotlin-module-mirror-ktfmt', 0, 6],
  ['kotlin-module-wrong-build', 41, 4], ['kotlin-module-wrong-version', 41, 4],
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
elif [[ $# == 2 && "$SCENARIO" != kotlin-module-220 ]]; then
  echo "Settings file '$SETTINGS' line: 16"
  echo "could not resolve plugin artifact 'org.gradle.toolchains.foojay-resolver-convention:org.gradle.toolchains.foojay-resolver-convention.gradle.plugin:1.0.0'"
  exit 1
fi
if [[ "$SCENARIO" == kotlin-module* ]]; then
  version=2.3.21
  if [[ "$SCENARIO" == kotlin-module-220 || "$SCENARIO" == kotlin-module-mirror-ktfmt ]]; then version=2.2.0; fi
  if [[ "$*" == *"--init-script "* ]]; then
    if [[ "$attempt" == 6 ]]; then
      [[ "$3" == -Porg.gradle.java.installations.auto-download=false && "$5" == --init-script && "$7" == --init-script ]]
      grep -Fq "useModule('org.jetbrains.kotlin:kotlin-gradle-plugin:$version')" "$6"
      grep -Fq "java.util.regex.Pattern.quote('$version')" "$6"
      grep -Fq 'mirrorCentral(settings.pluginManagement.repositories)' "$8"
      grep -Fq "filter.includeVersion('com.ncorti.ktfmt.gradle', 'plugin', '0.22.0')" "$8"
      exit 0
    fi
    script="\${!#}"
    grep -Fq "requested.id.id == 'org.jetbrains.kotlin.jvm'" "$script"
    grep -Fq "requested.version == '$version'" "$script"
    grep -Fq "useModule('org.jetbrains.kotlin:kotlin-gradle-plugin:$version')" "$script"
    if [[ "$SCENARIO" == kotlin-module-build-failed ]]; then exit 29; fi
    if [[ "$attempt" == 5 ]]; then
      [[ "$3" == -Porg.gradle.java.installations.auto-download=false ]]
      grep -Fq "endsWith('node_modules/@react-native/gradle-plugin')" "$script"
      grep -Fq "settings.pluginManagement.repositories.maven" "$script"
      grep -Fq "repo.url = 'https://maven-central.storage-download.googleapis.com/maven2/'" "$script"
      grep -Fq "includeVersionByRegex('org[.]jetbrains[.]kotlin', '.+', java.util.regex.Pattern.quote('$version'))" "$script"
      if [[ "$SCENARIO" == kotlin-module-mirror-failed ]]; then exit 43; fi
      if [[ "$SCENARIO" == kotlin-module-mirror-gson ]]; then
        echo "Could not GET 'https://repo.maven.apache.org/maven2/com/google/code/gson/gson/2.11.0/gson-2.11.0.pom'. Received status code 429 from server: Too Many Requests"
        exit 17
      fi
      if [[ "$SCENARIO" == kotlin-module-mirror-ktfmt ]]; then
        echo "Build file '$(dirname "$SETTINGS")/build.gradle.kts' line: 8"
        echo "could not resolve plugin artifact 'com.ncorti.ktfmt.gradle:com.ncorti.ktfmt.gradle.gradle.plugin:0.22.0'"
        exit 17
      fi
      exit 0
    fi
    if grep -Fq "storage-download" "$script"; then exit 31; fi
    if [[ "$SCENARIO" == kotlin-module-mirror* || "$SCENARIO" == kotlin-module-wrong-* ]]; then
      build=$(dirname "$SETTINGS")/build.gradle.kts
      if [[ "$SCENARIO" == kotlin-module-wrong-build ]]; then build="$PWD/build.gradle.kts"; fi
      if [[ "$SCENARIO" == kotlin-module-wrong-version ]]; then version=2.2.0; fi
      echo "Build file '$build' line: 8"
      echo "could not resolve plugin artifact 'org.jetbrains.kotlin:kotlin-gradle-plugin:$version'"
      exit 41
    fi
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

test('both Expo install paths build the embedded x86_64 release APK with guarded Gradle recovery', () => {
  const workflow = readFileSync(new URL('../../.github/workflows/install-paths.yml', import.meta.url), 'utf8');
  const android = workflow.split('name: Android emulator (')[1].split('      - name: Enable KVM')[0];
  assert.ok(android.includes('path: [new, existing]'));
  assert.ok(android.includes("java-version: '17'"));
  assert.ok(android.includes('working-directory: ${{ runner.temp }}/ip/app/android'));
  assert.ok(android.includes('run: bash "$GITHUB_WORKSPACE/tooling/native/gradle-assemble.sh" assembleRelease --no-daemon -PreactNativeArchitectures=x86_64'));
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

test('only the observed RN classpath failures can retry against the exact mirror coordinates', { skip: process.platform === 'win32' }, t => {
  const root = mkdtempSync(join(tmpdir(), 'tron-rn-classpath-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  writeFileSync(join(root, 'gradlew'), `#!/bin/bash
set -eu
echo "$*" >> calls
if [[ $# == 2 ]]; then
  echo "Error resolving plugin [id: 'com.facebook.react.settings']"
  echo "A problem occurred configuring project ':$PROJECT'."
  echo "Could not resolve all artifacts for configuration 'classpath'."
  echo "Could not find $COORDINATE."
  exit 17
fi
[[ "$1" == assembleDebug && "$2" == --no-daemon && "$3" == --refresh-dependencies && "$4" == --init-script ]]
cp "$5" mirror.gradle
exit "$RETRY_STATUS"
`, { mode: 0o755 });
  const coordinates = ['org.jetbrains.kotlin:kotlin-stdlib:2.3.0',
    'org.jetbrains.kotlin:kotlin-gradle-plugins-bom:2.2.0', 'io.github.java-diff-utils:java-diff-utils:4.15'];
  const run = (coordinate, project = 'gradle-plugin', status = 0) => {
    writeFileSync(join(root, 'calls'), '');
    const result = spawnSync('bash', [wrapper, 'assembleDebug', '--no-daemon'], {
      cwd: root, encoding: 'utf8', env: { ...process.env, COORDINATE: coordinate, PROJECT: project, RETRY_STATUS: String(status) },
    });
    return [result.status, readFileSync(join(root, 'calls'), 'utf8').trim().split('\n').length];
  };
  for (const coordinate of coordinates) assert.deepEqual(run(coordinate), [0, 2]);
  assert.deepEqual(run(coordinates[0], 'gradle-plugin', 23), [23, 2]);
  assert.deepEqual(run(coordinates[0], 'app'), [17, 1]);
  assert.deepEqual(run('org.jetbrains.kotlin:kotlin-stdlib:2.3.1'), [17, 1]);
  const script = readFileSync(join(root, 'mirror.gradle'), 'utf8');
  assert.ok(script.includes("endsWith('node_modules/@react-native/gradle-plugin')"));
  assert.equal(script.match(/filter\.include/g).length, coordinates.length);
  for (const coordinate of coordinates) assert.ok(script.includes("filter.includeVersion('" + coordinate.split(':').join("', '") + "')"));
});

test('Central throttling recovery is bounded, checks the host and preserves repository filters', { skip: process.platform === 'win32' }, t => {
  const root = mkdtempSync(join(tmpdir(), 'tron-central-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const cwd = join(root, 'android');
  mkdirSync(cwd);
  writeFileSync(join(cwd, 'gradlew'), `#!/bin/bash
set -eu
echo "$*" >> calls
if [[ $# == 2 ]]; then
  echo "$DIAGNOSTIC"
  exit 17
fi
[[ "$1" == assembleRelease && "$2" == --no-daemon && "$3" == --init-script && $# == 4 ]]
cp "$4" central.gradle
echo "$DIAGNOSTIC"
exit 29
`, { mode: 0o755 });
  const run = diagnostic => {
    writeFileSync(join(cwd, 'calls'), '');
    const result = spawnSync('bash', [wrapper, 'assembleRelease', '--no-daemon'], {
      cwd, encoding: 'utf8', env: { ...process.env, DIAGNOSTIC: diagnostic },
    });
    return [result.status, readFileSync(join(cwd, 'calls'), 'utf8').trim().split('\n').length];
  };
  const throttle = "Could not GET 'https://repo.maven.apache.org/maven2/com/google/code/gson/gson/2.11.0/gson-2.11.0.pom'. Received status code 429 from server: Too Many Requests";
  const marker = "Build file '" + join(realpathSync(root), 'node_modules/@react-native/gradle-plugin/build.gradle.kts') + "' line: 8\ncould not resolve plugin artifact 'com.ncorti.ktfmt.gradle:com.ncorti.ktfmt.gradle.gradle.plugin:0.22.0'";
  for (const message of [throttle, throttle.replace('GET', 'HEAD'), marker]) assert.deepEqual(run(message), [29, 2]);
  for (const message of [throttle.replace('429', '403'), throttle.replace('.org/', '.org.invalid/'), throttle.replace('maven2/', 'other/'),
    marker.replace('0.22.0', '0.22.1'), marker.replace('gradle-plugin/', 'app/')]) assert.deepEqual(run(message), [17, 1]);
  const script = readFileSync(join(cwd, 'central.gradle'), 'utf8');
  assert.ok(script.indexOf('repo.name ==~ /MavenRepo[0-9]*/') >= 0 && script.indexOf('repo.name ==~') < script.indexOf('repo.url?.'));
  for (const origin of ['settings.pluginManagement', 'settings.dependencyResolutionManagement', 'project.buildscript', 'project']) {
    assert.ok(script.includes('mirrorCentral(' + origin + '.repositories)'));
  }
  assert.match(script, /repo\.url = 'https:\/\/plugins\.gradle\.org\/m2\/'/);
  assert.ok(script.includes("filter.includeVersion('com.ncorti.ktfmt.gradle', 'com.ncorti.ktfmt.gradle.gradle.plugin', '0.22.0')"));
  const expo = script.slice(script.indexOf("if (settings.settingsDir.toPath().endsWith('node_modules/expo-modules-core/expo-module-gradle-plugin')"),
    script.indexOf('  // Expo\'s generated'));
  assert.ok(expo.includes('settings.pluginManagement.repositories.isEmpty()'));
  for (const filename of ['settings.gradle', 'settings.gradle.kts']) {
    assert.ok(expo.includes("!new File(settings.settingsDir, '" + filename + "').exists()"));
  }
  assert.ok(expo.includes("['2.2.21', '2.3.21'].each"));
  assert.ok(expo.includes("filter.includeVersionByRegex('org[.]jetbrains[.]kotlin', '.+', java.util.regex.Pattern.quote(version))"));
  assert.match(expo, /maven-central[.]storage-download[.]googleapis[.]com[\s\S]+repositories[.]gradlePluginPortal\(\)/);
  assert.doesNotMatch(expo, /includeGroup/);
  const android = script.slice(script.indexOf('if (settings.gradle.parent == null'), script.indexOf('  // The marker and implementation'));
  assert.ok(android.includes("settings.settingsDir.name == 'android'"));
  assert.ok(android.includes('settings.pluginManagement.repositories.isEmpty()'));
  for (const marker of ['includeBuild(reactNativeGradlePlugin)', 'includeBuild(expoPluginsPath)',
    'id("com.facebook.react.settings")', 'id("expo-autolinking-settings")']) {
    assert.ok(android.includes("source.contains('" + marker + "')"));
  }
  assert.ok(android.includes(String.raw`!(source =~ /\brepositories\s*\{/)`));
  const expected = [
    'org.jetbrains.kotlin:kotlin-stdlib:2.2.0', 'org.jetbrains.kotlin:kotlin-stdlib:2.2.21',
    'org.jetbrains.kotlin:kotlin-stdlib:2.3.21', 'org.jetbrains.kotlin:kotlin-stdlib-common:2.2.21',
    'org.jetbrains.kotlin:kotlin-stdlib-common:2.3.21', 'org.jetbrains:annotations:13.0',
    ...['json', 'json-jvm', 'core', 'core-jvm', 'bom'].map(suffix => 'org.jetbrains.kotlinx:kotlinx-serialization-' + suffix + ':1.6.3'),
    'com.google.code.gson:gson:2.8.9', 'com.google.code.gson:gson-parent:2.8.9',
    'com.google.guava:guava:31.0.1-jre', 'com.google.guava:guava-parent:31.0.1-jre',
    'com.google.guava:guava-parent:26.0-android', 'com.google.guava:failureaccess:1.0.1',
    'com.google.guava:listenablefuture:9999.0-empty-to-avoid-conflict-with-guava',
    'com.google.code.findbugs:jsr305:3.0.2', 'org.checkerframework:checker-qual:3.12.0',
    'com.google.errorprone:error_prone_annotations:2.7.1', 'com.google.errorprone:error_prone_parent:2.7.1',
    'com.google.j2objc:j2objc-annotations:1.3', 'com.squareup:javapoet:1.13.0',
    'org.sonatype.oss:oss-parent:7', 'org.sonatype.oss:oss-parent:9',
    // Spotless 8.1.0 and its pinned transitive metadata for Worklets.
    'com.diffplug.durian:durian-collect:1.2.0',
    'com.diffplug.durian:durian-core:1.2.0',
    'com.diffplug.durian:durian-io:1.2.0',
    'com.diffplug.durian:durian-swt.os:4.3.0',
    'com.diffplug.spotless:spotless-lib:4.1.0',
    'com.diffplug.spotless:spotless-lib-extra:4.1.0',
    'com.diffplug.spotless:spotless-plugin-gradle:8.1.0',
    'com.googlecode.concurrent-trees:concurrent-trees:2.6.1',
    'com.googlecode.javaewah:JavaEWAH:1.2.3',
    'com.squareup.okhttp3:okhttp:4.12.0',
    'com.squareup.okio:okio:3.6.0',
    'com.squareup.okio:okio-jvm:3.6.0',
    'commons-codec:commons-codec:1.19.0',
    'dev.equo.ide:solstice:1.8.1',
    'org.apache:apache:35',
    'org.apache.commons:commons-parent:85',
    'org.eclipse.jgit:org.eclipse.jgit:7.4.0.202509020913-r',
    'org.eclipse.jgit:org.eclipse.jgit-parent:7.4.0.202509020913-r',
    'org.eclipse.platform:org.eclipse.osgi:3.23.200',
    'org.jetbrains.kotlin:kotlin-stdlib:1.8.21',
    'org.jetbrains.kotlin:kotlin-stdlib:1.9.10',
    'org.jetbrains.kotlin:kotlin-stdlib:2.3.0',
    'org.jetbrains.kotlin:kotlin-stdlib-common:1.9.10',
    'org.jetbrains.kotlin:kotlin-stdlib-jdk7:1.8.21',
    'org.jetbrains.kotlin:kotlin-stdlib-jdk7:1.9.10',
    'org.jetbrains.kotlin:kotlin-stdlib-jdk8:1.8.21',
    'org.jetbrains.kotlin:kotlin-stdlib-jdk8:1.9.10',
    'org.junit:junit-bom:5.13.1',
    'org.slf4j:slf4j-api:1.7.36',
    'org.slf4j:slf4j-parent:1.7.36',
    'org.sonatype.oss:oss-parent:5',
    'org.tukaani:xz:1.9',
  ];
  assert.ok(android.includes("node_modules/react-native-worklets/android/build.gradle.kts"));
  assert.ok(android.includes('id("com.diffplug.spotless") version "8.1.0"'));
  assert.doesNotMatch(android, /com[.]diffplug[.]spotless[.]gradle[.]plugin/);
  assert.deepEqual(android.match(/filter[.]include.+/g),
    expected.map(pin => "filter.includeVersion('" + pin.split(':').join("', '") + "')"));
  assert.match(android, /maven-central[.]storage-download[.]googleapis[.]com[\s\S]+repositories[.]gradlePluginPortal\(\)/);
  assert.doesNotMatch(script, /useModule|force\(|\.clear\(|removeAll|allowInsecureProtocol/);
});

test('only a React Native release AAR handshake failure in every Gradle task permits one full retry', { skip: process.platform === 'win32' }, t => {
  const cwd = mkdtempSync(join(tmpdir(), 'tron-aar-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const file = 'react-android-0.89.1-release.aar';
  const path = '/maven2/com/facebook/react/react-android/0.89.1/' + file;
  const dependency = file + ' (com.facebook.react:react-android:0.89.1)';
  const detail = [
    '* What went wrong:',
    "Execution failed for task ':react-native-worklets:configureCMakeRelWithDebInfo[x86_64]'.",
    "> Could not resolve all files for configuration ':react-native-worklets:releaseCompileClasspath'.",
    '   > Failed to transform ' + dependency + ' to match attributes {artifactType=android-prefab}.',
    '      > Could not download ' + dependency,
    "         > Could not get resource 'https://repo.maven.apache.org" + path + "'.",
    "            > Could not GET 'https://repo.reactnative.dev" + path + "'.",
    '               > Remote host terminated the handshake',
    '', '* Try:',
  ].join('\n');
  const failure = ['FAILURE: Build failed with an exception.', detail, 'BUILD FAILED in 4s'].join('\n');
  const multiple = ['FAILURE: Build completed with 3 failures.', ...[1, 2, 3].map(number =>
    number + ': Task failed with an exception.\n-----------\n' + detail), 'BUILD FAILED in 3m 26s',
  ].join('\n');
  writeFileSync(join(cwd, 'sleep'), '#!/bin/bash\n[[ $1 == 20 ]]\n', { mode: 0o755 });
  writeFileSync(join(cwd, 'gradlew'), `#!/bin/bash
echo "$*" >> calls
if [[ $(wc -l < calls) -eq 2 ]]; then exit "$SECOND"; fi
cat failure
exit 1
`, { mode: 0o755 });
  const args = ['assembleRelease', '--no-daemon', '--max-workers=4', '-PreactNativeArchitectures=x86_64'];
  for (const [log, second, expected, count] of [
    [multiple, 0, 0, 2],
    [multiple.split('2: Task failed')[0], 0, 1, 1],
    [multiple.split('2: Task failed')[0] + 'BUILD FAILED in 3m 26s', 0, 1, 1],
    [multiple.replace('3 failures', '2 failures'), 0, 1, 1],
    [multiple.replace('2: Task failed', '1: Task failed'), 0, 1, 1],
    [multiple.replace('2: Task failed', 'Task failed'), 0, 1, 1],
    [failure.split('BUILD FAILED')[0], 0, 1, 1],
    [failure.replace('BUILD FAILED', 'BUILD SUCCESSFUL'), 0, 1, 1],
    [failure.replace('FAILURE: Build failed with an exception.', ''), 0, 1, 1],
    [failure + '\n' + failure, 0, 1, 1],
    [failure, 31, 31, 2],
    [failure.replace('repo.reactnative.dev', 'example.org'), 0, 1, 1],
    [failure.replaceAll('0.89.1', '0.89.0'), 0, 1, 1],
    [failure.replaceAll('0.89.1', '0.89.2'), 0, 1, 1],
    [failure.replace('0.89.1', '0.89.0'), 0, 1, 1],
    [failure.replace('Remote host terminated the handshake', 'PKIX path building failed'), 0, 1, 1],
    [failure + '\n* What went wrong:\nCompilation failed\n* Try:', 0, 1, 1],
    [failure.replace('> Could not download', '> Compilation failed\n> Could not download'), 0, 1, 1],
    [failure.split('\n* Try:')[0], 0, 1, 1],
  ]) {
    writeFileSync(join(cwd, 'failure'), log);
    writeFileSync(join(cwd, 'calls'), '');
    const result = spawnSync('bash', [wrapper, ...args], { cwd, encoding: 'utf8',
      env: { ...process.env, PATH: cwd + ':' + process.env.PATH, SECOND: String(second) } });
    assert.equal(result.status, expected, log);
    assert.equal(readFileSync(join(cwd, 'calls'), 'utf8'), (args.join(' ') + '\n').repeat(count));
  }
});
