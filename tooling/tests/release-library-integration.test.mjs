import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { V1_WORKSPACE_PACKAGE_NAMES, V2_WORKSPACE_PACKAGE_NAMES } from '../workspace-pack-artifact.mjs';
import { RECEIPT_FILES } from '../collect-library-evidence.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const read = path => readFileSync(join(root, path), 'utf8').replace(/\r\n/g, '\n');
const release = read('.github/workflows/release.yml');
const kitchen = read('.github/workflows/kitchen-sink.yml');
const step = name => {
  const start = release.indexOf('      - name: ' + name + '\n');
  assert.ok(start >= 0, 'Missing required release step: ' + name);
  const next = release.indexOf('\n      - ', start + 1);
  return { start, text: release.slice(start, next < 0 ? undefined : next) };
};
const gateName = 'Require actual stable-release acceptance and owner distribution review';
test('publication requires the reusable installed-library producer with all native/web jobs', () => {
  assert.match(release, /kitchen-sink:\n\s+name: installed-archive library evidence\n\s+uses: \.\/\.github\/workflows\/kitchen-sink\.yml/);
  const header = release.slice(release.indexOf('\n  release:\n'), release.indexOf('\n    steps:', release.indexOf('\n  release:\n')));
  const needs = header.match(/needs: \[([^\]]+)\]/)?.[1].split(',').map(value => value.trim());
  assert.ok(needs?.includes('kitchen-sink'));
  assert.deepEqual(needs?.sort(), [
    'browser', 'ci', 'kitchen-sink', 'macos-appkit', 'native-controls', 'native-feel',
    'release-consumers', 'windows-native',
  ]);
  // One reusable workflow runs the UI, overlay and spatial Chromium harnesses
  // and the UI pages against the packed archives.
  assert.match(release, /\n  browser:\n +name: [^\n]+\n +uses: \.\/\.github\/workflows\/browser\.yml/);
  const browser = read('.github/workflows/browser.yml');
  assert.match(browser, /^  workflow_call:/m);
  for (const directory of ['packages/ui/tests/browser', 'packages/expo-controls/tests/browser', 'packages/spatial/tests/browser']) {
    assert.ok(browser.includes('directory: ' + directory + '\n'), directory);
  }
  assert.match(browser, /^  packed-candidate:$/m);
  assert.doesNotMatch(browser, /continue-on-error/);
  assert.doesNotMatch(header, /\n\s+(?:if|continue-on-error):/);
  assert.match(kitchen, /^  workflow_call:\s*$/m);
  for (const job of ['candidate', 'web', 'android', 'ios']) assert.match(kitchen, new RegExp('^  ' + job + ':$', 'm'));
});
test('publication uses the exact versioned workspace packer instead of a hard-coded subset', () => {
  const pack = step('Pack and check every tarball').text;
  assert.match(pack, /pack-release\.mjs "\$RUNNER_TEMP\/release" --expect-version "\$\{\{ steps\.version\.outputs\.version \}\}" --fresh-release/);
  assert.doesNotMatch(pack, /--packages\b/);
  const workspace = new Map(readdirSync(join(root, 'packages')).flatMap(directory => {
    const path = join(root, 'packages', directory, 'package.json');
    return existsSync(path) ? [[JSON.parse(readFileSync(path, 'utf8')).name, directory]] : [];
  }));
  for (const name of V2_WORKSPACE_PACKAGE_NAMES) assert.equal(workspace.get(name), name.split('/')[1]);
  assert.equal(V1_WORKSPACE_PACKAGE_NAMES.length, 14);
  assert.equal(V2_WORKSPACE_PACKAGE_NAMES.length, 19);
  assert.equal(V2_WORKSPACE_PACKAGE_NAMES.includes('@nyc-tron/nitro-layouts'), false);
});
test('downloaded artifact names and the seven expected receipt paths match actual producers', () => {
  const names = ['kitchen-candidate-archives', 'kitchen-proof-web', 'kitchen-proof-ios', 'kitchen-proof-android'];
  for (const name of names) {
    assert.ok(kitchen.includes('name: ' + name), 'Producer missing artifact ' + name);
    assert.ok(release.includes('name: ' + name), 'Release missing artifact ' + name);
  }
  assert.deepEqual([...RECEIPT_FILES].sort(), ['web/unit.json', 'web/unit-exports.json', 'web/unit-declarations.json', 'web/web.json', 'web/web-accessibility.json', 'ios/ios.json', 'android/android.json'].sort());
  assert.match(step('Index actual collector outputs without promoting a pass').text, /collect-library-evidence\.mjs index "\$RUNNER_TEMP\/tested-library" "\$RUNNER_TEMP\/tested-library\/evidence\.json"/);
});
test('exact tested library and desktop archive merges bind this version and source before the gate', () => {
  const gate = step(gateName), library = step('Reuse the installed core and UI archive bytes'), desktop = step('Verify and retain the exact tested desktop archives');
  assert.match(library.text, /collect-library-evidence\.mjs merge "\$RUNNER_TEMP\/tested-library\/archives" "\$RUNNER_TEMP\/release" "\$VERSION" "\$GITHUB_SHA"/);
  for (const [directory, name] of [['tested-windows', 'windows-fluent-fabric'], ['tested-macos', 'macos-appkit']]) {
    assert.ok(desktop.text.includes(`merge-tested-package.mjs "$RUNNER_TEMP/${directory}" "$RUNNER_TEMP/release" @nyc-tron/${name} "$VERSION" "$GITHUB_SHA"`));
  }
  assert.ok(library.start < gate.start && desktop.start < gate.start);
  assert.ok(step('Build and verify exact-source component documentation').start < gate.start);
  assert.match(step('Build and verify exact-source component documentation').text, /npm --prefix website run verify/);
  const installation = step("Follow the installation guide with this candidate's archives and run its copied example");
  assert.ok(library.start < installation.start && installation.start < gate.start);
  assert.match(installation.text, /node tooling\/docs-clean-consumer\.mjs --output "\$RUNNER_TEMP\/tron-docs-consumer" --packs "\$RUNNER_TEMP\/release"/);
  assert.match(installation.text, /node website\/tests\/clean-consumer\.mjs "\$RUNNER_TEMP\/tron-docs-consumer"/);
  assert.match(release, /\$\{\{ runner\.temp \}\}\/tron-docs-consumer\/docs-consumer-proof\.json/);
});
test('prereleases and stable releases both require the nonoptional library gate before publication', () => {
  const gate = step(gateName), publish = step('Create release and upload tarballs');
  assert.match(gate.text, /release-readiness\.mjs --version "\$VERSION" --artifacts "\$RUNNER_TEMP\/release" --require-library --evidence "\$RUNNER_TEMP\/tested-library\/evidence\.json"/);
  assert.doesNotMatch(gate.text, /\n\s+(?:if|continue-on-error):|\|\|\s*(?:true|:)|case\s|\bthen\b/);
  assert.ok(gate.start < publish.start);
  assert.ok(publish.text.includes('gh release create'));
  assert.ok(step('Retain the candidate archives and checksums for distribution review').start < gate.start);
});

test('candidate branch pushes assemble the workspace version without publishing', () => {
  assert.ok(release.includes('branches: ["v2/verify-candidate"]'));
  const version = step('Resolve release version and tag').text;
  assert.ok(version.includes('refs/heads/v2/verify-candidate'));
  assert.ok(version.includes("require('./packages/ui/package.json').version"));
  const publish = step('Create release and upload tarballs').text;
  assert.ok(publish.includes("if: github.event_name == 'workflow_dispatch' || startsWith(github.ref, 'refs/tags/v')\n"));
});

test('the assembled release matches the native producer before review', () => {
  const download = step('Download the native producer manifest and checksums');
  const verify = step('Match all assembled workspace archives to the native build');
  const review = step('Retain the candidate archives and checksums for distribution review');
  assert.ok(step('Verify and retain the exact tested desktop archives').start < download.start);
  assert.ok(download.start < verify.start && verify.start < review.start);
  assert.ok(download.text.includes('name: native-workspace-packages'));
  assert.ok(verify.text.includes('needs.native-controls.outputs.workspace_manifest_sha256'));
  assert.ok(verify.text.includes('node tooling/workspace-pack-artifact.mjs verify "$RUNNER_TEMP/release" "$WORKSPACE_MANIFEST_SHA256" --expect-version "$VERSION" --release'));
  assert.doesNotMatch(verify.text, /continue-on-error|if:|\|\|/);
  for (const file of ['workspace-packages.json', 'workspace-SHA256SUMS']) {
    assert.ok(review.text.includes('/release/' + file));
  }
});

test('only obsolete candidate pushes can cancel each other, never a release dispatch or tag', () => {
  const candidate = "github.event_name == 'push' && github.ref == 'refs/heads/v2/verify-candidate'";
  assert.ok(release.includes("group: ${{ " + candidate + " && 'tron-v2-candidate-checks' || format('release-{0}', github.ref) }}"));
  assert.ok(release.includes("cancel-in-progress: ${{ " + candidate + " }}"));
  assert.ok(step('Show the exact review text only when owner approval is the last gate').text.includes('if: failure() && ' + candidate));
});
