import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMainModule } from '../library-components.mjs';
import { installExpo59UIFixture } from './expo59-ui-fixture.mjs';
import { prepareConsumer, verifyInstalledConsumer } from '../kitchen-sink/prepare-consumer.mjs';

const nitro = '1.0.0-nightly.141.gd8c0fd3b1c0d';
const typescript = '6.0.3';
const pins = Object.freeze({
  expo: '59.0.0',
  '@expo/ui': '59.0.0',
  '@expo/metro-config': '59.0.0',
  'expo-system-ui': '59.0.0',
  'expo-modules-autolinking': '59.0.0',
  'react-native': '0.89.0',
  'react-native-web': '0.22.0-rc.0',
  'react-native-worklets': '0.14.0',
  'nitro-core': nitro,
  'react-native-nitro-modules': nitro,
});

// Both SDK 59 fixtures run pod install and depend on the Nitro Podfile plugin.
// Select CocoaPods before prebuild can wire React Native through SwiftPM.
export function expo59PodConfig(expo) {
  return {
    ...expo,
    ios: { ...expo.ios, useCocoaPods: true },
    plugins: [...(expo.plugins ?? []), './plugins/withNitroV1Pods.js'],
  };
}

export function expo59Manifest(manifest) {
  return {
    ...manifest,
    dependencies: { ...manifest.dependencies, ...pins },
    devDependencies: { ...manifest.devDependencies, nitrogen: nitro, typescript },
    overrides: {
      ...manifest.overrides,
      // Qualify the live ABI without rewriting the packed library's Expo 58
      // peer metadata. Normal consumers still get the unchanged peer ranges.
      '@nyc-tron/ui': { '@expo/ui': '$@expo/ui' },
      '@expo/metro-config': '$@expo/metro-config',
      'expo-modules-autolinking': '$expo-modules-autolinking',
      'nitro-core': '$nitro-core',
      'react-native-nitro-modules': '$react-native-nitro-modules',
      nitrogen: '$nitrogen',
      // Expo CLI's optional router graph otherwise selects 19.3.1, whose
      // React peer cannot use Expo 59's bundled React 19.3.0.
      'react-server-dom-webpack': manifest.dependencies.react,
      // Keep optional Router peers on the same SDK as the qualification app.
      'expo-router': '59.0.0',
      'uniwind@1.13.2': {
        'react-native': '$react-native',
        'react-native-web': '$react-native-web',
      },
    },
  };
}

export function verifyPinnedGraph(lock) {
  const allPins = { ...pins, nitrogen: nitro, typescript };
  for (const [name, version] of Object.entries(allPins)) {
    const module = 'node_modules/' + name;
    const entries = Object.entries(lock.packages).filter(([path]) =>
      path === module || path.endsWith('/' + module));
    if (entries.length !== 1 || entries[0][0] !== module || entries[0][1].version !== version) {
      throw new Error('Expo 59 consumer did not resolve exactly one ' + name + '@' + version);
    }
  }
}

// Only the qualification Android job patches the isolated dependency install.
export function applyAndroidFollyFlags(destination) {
  for (const name of ['react-native', 'react-native-nitro-modules']) {
    const installed = JSON.parse(readFileSync(join(destination, 'node_modules', name, 'package.json'), 'utf8'));
    if (installed.name !== name || installed.version !== pins[name]) {
      throw new Error('Cannot patch Folly compile flags for an unexpected ' + name + ' install');
    }
  }
  const patch = fileURLToPath(new URL('./patches/nitro-android-rn089-folly.patch', import.meta.url));
  const result = spawnSync('git', ['apply', patch], { cwd: destination, stdio: 'inherit' });
  if (result.error || result.status !== 0) throw new Error('Could not apply the checked Nitro Android Folly flags patch');
}

if (isMainModule(import.meta.url)) {
  const [packs, output, platform, ...extra] = process.argv.slice(2);
  if (!packs || !output || extra.length || (platform !== undefined && platform !== '--android')) {
    throw new Error('Usage: expo59-consumer.mjs <candidate-packs> <new-consumer> [--android]');
  }
  const { destination } = prepareConsumer({ packs, destination: output, install: false });
  installExpo59UIFixture(destination);
  const json = name => JSON.parse(readFileSync(join(destination, name), 'utf8'));
  const fixture = new URL('../consumer-fixtures/native/', import.meta.url);
  mkdirSync(join(destination, 'plugins'));
  copyFileSync(new URL('plugins/withNitroV1Pods.js', fixture), join(destination, 'plugins/withNitroV1Pods.js'));
  const app = json('app.json');
  app.expo = expo59PodConfig(app.expo);
  writeFileSync(join(destination, 'app.json'), JSON.stringify(app, null, 2) + '\n');
  const packageFile = join(destination, 'package.json');
  writeFileSync(packageFile, JSON.stringify(expo59Manifest(json('package.json')), null, 2) + '\n');
  const candidate = json('candidate.json');
  candidate.installCommand.push('--strict-peer-deps');
  writeFileSync(join(destination, 'candidate.json'), JSON.stringify(candidate, null, 2) + '\n');
  const [command, ...args] = candidate.installCommand;
  const install = spawnSync(command, args, { cwd: destination, stdio: 'inherit' });
  if (install.error || install.status !== 0) throw new Error('Expo 59 consumer install failed: ' + (install.error?.message ?? install.status));
  verifyInstalledConsumer(destination);
  verifyPinnedGraph(json('package-lock.json'));
  if (platform === '--android') applyAndroidFollyFlags(destination);
  if (process.platform === 'darwin' && platform !== '--android') {
    const podPatch = new URL('patches/react-native-nitro-modules+1.0.0-alpha.nightly.138.g43e09c161101.patch', fixture);
    // The nightly still ships an empty podspec. Reuse the existing CocoaPods
    // adapter only; .141 already handles removed props in ReactProp.hpp.
    const patch = spawnSync('git', ['apply', '--exclude=*ReactProp.hpp', fileURLToPath(podPatch)], {
      cwd: destination, stdio: 'inherit',
    });
    if (patch.error || patch.status !== 0) throw new Error('Could not apply the checked Nitro CocoaPods adapter');
  }
  console.log('Expo 59 consumer: archives, strict peers, and pinned runtime graph verified.');
}
