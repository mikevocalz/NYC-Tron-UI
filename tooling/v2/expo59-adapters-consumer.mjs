import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync, appendFileSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { releaseChecksums, verifyArchiveHash, verifyInstalledArchive } from '../consumer-model.mjs';
import { sha256 } from '../kitchen-sink/prepare-consumer.mjs';
import { isMainModule } from '../library-components.mjs';
import { checkoutRevision } from '../workspace-pack-artifact.mjs';
import { applyAndroidFollyFlags, expo59Manifest, verifyPinnedGraph } from './expo59-consumer.mjs';

export const ADAPTER_NAMES = Object.freeze(['core', 'ui', 'expo-controls', 'native-navigation', 'native-controls', 'native-charts']);
export const ADAPTER_APP_ID = 'com.nyctron.expo59adapters';
const indexName = 'adapter-candidate.json';
const root = fileURLToPath(new URL('../..', import.meta.url));
const read = file => JSON.parse(readFileSync(file, 'utf8'));
const write = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
const packageNames = ADAPTER_NAMES.map(name => '@nyc-tron/' + name);
const installCommand = ['npm', 'install', '--allow-remote=all', '--no-audit', '--no-fund', '--strict-peer-deps'];
const resolved = (dir, name) => join(dir, 'vendor', name);

export function adapterManifest(base) {
  const manifest = expo59Manifest(base);
  return {
    ...manifest,
    name: 'nyc-tron-expo59-adapter-consumer',
    overrides: {
      ...manifest.overrides,
      '@nyc-tron/expo-controls': { expo: '$expo', '@expo/ui': '$@expo/ui' },
      ...Object.fromEntries(ADAPTER_NAMES.filter(name => name.startsWith('native-'))
        .map(name => ['@nyc-tron/' + name, { '@expo/ui': '$@expo/ui' }])),
    },
  };
}

function inventory(directory) {
  const checksums = releaseChecksums(readFileSync(join(directory, 'SHA256SUMS'), 'utf8'));
  const files = readdirSync(directory).filter(name => name.endsWith('.tgz')).sort();
  assert.equal(files.length, ADAPTER_NAMES.length, 'Require exactly the scoped archives');
  assert.deepEqual([...checksums.keys()].sort(), files, 'Scope the checksum file to the same exact archives');
  const records = files.map(filename => {
    const path = join(directory, filename);
    assert.ok(lstatSync(path).isFile(), 'Require a regular tarball');
    const bytes = readFileSync(path);
    const hash = checksums.get(filename);
    verifyArchiveHash(filename, bytes, hash);
    const manifest = JSON.parse(execFileSync('tar', ['-xzOf', path, 'package/package.json'], { encoding: 'utf8' }));
    assert.ok(packageNames.includes(manifest.name), 'Unexpected adapter package: ' + manifest.name);
    assert.equal(manifest.private, true);
    assert.equal(filename, manifest.name.slice(1).replace('/', '-') + '-' + manifest.version + '.tgz');
    return { package: manifest.name, version: manifest.version, filename, sha256: hash };
  });
  assert.equal(new Set(records.map(record => record.version)).size, 1, 'Use one candidate version');
  assert.equal(new Set(records.map(record => record.package)).size, ADAPTER_NAMES.length, 'Do not accept duplicate package identities');
  return records;
}

const checkoutDirty = () => execFileSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' }).trim() !== '';
export function recordAdapterCandidate(packs) {
  const manifest = { schemaVersion: 1, sourceCommit: checkoutRevision(root), sourceDirty: checkoutDirty(), archives: inventory(packs) };
  if (process.env.CI && manifest.sourceDirty) throw new Error('Hosted candidate must use a clean source checkout');
  const path = join(packs, indexName);
  write(path, manifest);
  const digest = sha256(readFileSync(path));
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, 'manifest_sha256=' + digest + '\n');
  console.log('Adapter candidate manifest SHA256: ' + digest);
  return digest;
}

export function checkInstalledAdapters(destination, expectedManifestHash) {
  const bytes = readFileSync(join(destination, indexName));
  assert.equal(sha256(bytes), expectedManifestHash, 'Installed candidate differs from the producer job output');
  const candidate = JSON.parse(bytes);
  const lock = read(join(destination, 'package-lock.json'));
  verifyPinnedGraph(lock);
  const names = candidate.archives.map(archive => archive.package).sort();
  assert.deepEqual(names, packageNames.slice().sort(), 'Do not infer evidence for uninstalled adapter peers');
  assert.deepEqual(Object.keys(lock.packages).filter(path => path.startsWith('node_modules/@nyc-tron/')).sort(),
    names.map(name => 'node_modules/' + name), 'No extra Tron packages in this fixture');
  for (const archive of candidate.archives) {
    const vendorPath = resolved(destination, archive.filename);
    const installed = realpathSync(join(destination, 'node_modules', archive.package));
    assert.equal(installed, join(realpathSync(join(destination, 'node_modules')), archive.package));
    assert.equal(read(join(installed, 'package.json')).version, archive.version);
    verifyInstalledArchive(archive.package, { ...archive, path: vendorPath }, readFileSync(vendorPath),
      lock.packages?.['node_modules/' + archive.package], destination);
  }
  const fixture = readFileSync(join(destination, 'App.tsx'));
  assert.deepEqual(fixture, readFileSync(new URL('./expo59-adapters-app.tsx', import.meta.url)));
  const installedPackagePath = join(destination, 'package.json');
  return { ...candidate, manifestSha256: expectedManifestHash, fixtureSha256: sha256(fixture),
    installCommand, testOnlyOverrides: read(installedPackagePath).overrides };
}

export function prepareAdapterConsumer(packs, output, digest, platform) {
  output = resolve(output);
  assert.ok(!existsSync(output) && output !== root && !output.startsWith(root + sep), 'Use a new external consumer directory');
  assert.ok(/^[a-f0-9]{64}$/.test(digest), 'Require the producer manifest hash');
  const source = join(packs, indexName);
  assert.equal(sha256(readFileSync(source)), digest, 'Only use the producer-bound archive manifest');
  const candidate = read(source);
  assert.equal(candidate.sourceCommit, checkoutRevision(root));
  assert.equal(candidate.sourceDirty, checkoutDirty());
  assert.deepEqual(candidate.archives, inventory(packs));
  mkdirSync(join(output, 'vendor'), { recursive: true });
  for (const archive of candidate.archives) cpSync(join(packs, archive.filename), resolved(output, archive.filename));
  cpSync(source, join(output, indexName));
  const kit = join(root, 'examples', 'kitchen-sink');
  for (const name of ['index.js', 'metro.config.js', 'global.css', 'assets', 'tsconfig.json', 'uniwind-types.d.ts', 'css.d.ts']) {
    cpSync(join(kit, name), join(output, name), { recursive: true });
  }
  cpSync(new URL('./expo59-adapters-app.tsx', import.meta.url), join(output, 'App.tsx'));
  writeFileSync(join(output, 'global.css'), "@source './node_modules/@nyc-tron/expo-controls/dist/components';\n", { flag: 'a' });
  const config = read(join(kit, 'app.json'));
  config.expo.name = 'Tron Adapters';
  config.expo.slug = 'nyc-tron-expo59-adapters';
  config.expo.ios.bundleIdentifier = config.expo.android.package = ADAPTER_APP_ID;
  config.expo.extra.appIdentity = { fullName: 'NYC-Tron Expo 59 Adapter Qualification', launcherName: 'Tron Adapters' };
  const fixture = new URL('../consumer-fixtures/native/', import.meta.url);
  mkdirSync(join(output, 'plugins'));
  cpSync(new URL('plugins/withNitroV1Pods.js', fixture), join(output, 'plugins/withNitroV1Pods.js'));
  config.expo.plugins = [...(config.expo.plugins ?? []), './plugins/withNitroV1Pods.js'];
  write(join(output, 'app.json'), config);
  const manifest = read(join(kit, 'package.json'));
  for (const archive of candidate.archives) manifest.dependencies[archive.package] = 'file:./vendor/' + archive.filename;
  write(join(output, 'package.json'), adapterManifest(manifest));
  execFileSync(installCommand[0], installCommand.slice(1), { cwd: output, stdio: 'inherit' });
  checkInstalledAdapters(output, digest);
  if (platform === 'android') applyAndroidFollyFlags(output);
  if (platform === 'ios') {
    const patch = new URL('patches/react-native-nitro-modules+1.0.0-alpha.nightly.138.g43e09c161101.patch', fixture);
    // The shared CocoaPods packaging workaround is still required. Nitro .141
    // already contains the ReactProp behavior from the older patch.
    execFileSync('git', ['apply', '--exclude=*ReactProp.hpp', fileURLToPath(patch)], { cwd: output, stdio: 'inherit' });
  }
  console.log('Six scoped packed Expo 59 adapters verified, with isolated strict-install peer overrides');
}

if (isMainModule(import.meta.url)) {
  const [command, packs, output, digest, platform, ...rest] = process.argv.slice(2);
  if (!rest.length && command === 'record' && packs && !output) recordAdapterCandidate(packs);
  else if (!rest.length && command === 'prepare' && packs && output && digest && ['android', 'ios', 'web'].includes(platform)) {
    prepareAdapterConsumer(packs, output, digest, platform);
  } else throw new Error('Usage: record <packs> | prepare <packs> <new app> <producer sha256> <android|ios|web>');
}
