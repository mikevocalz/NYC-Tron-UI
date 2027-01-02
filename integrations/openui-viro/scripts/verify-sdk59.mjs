import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readJSON = path => JSON.parse(readFileSync(path, 'utf8'));
const require = createRequire(resolve(root, 'package.json'));
const adapter = readJSON(resolve(root, 'package.json'));
const source = realpathSync(resolve(root, '../../.build/viro-sdk59'));
const installedViro = realpathSync(resolve(root, 'node_modules/@reactvision/react-viro'));
assert.equal(installedViro, source, 'Use the pinned, built Viro fork rather than the registry package');
assert.equal(execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), adapter.viroSource.commit);
assert.equal(execFileSync('git', ['-C', source, 'diff', 'HEAD', '--exit-code'], { encoding: 'utf8' }).trim(), '', 'Pinned Viro tracked files must be unchanged');
const viro = readJSON(resolve(source, 'package.json'));
assert.equal(viro.name, '@reactvision/react-viro');
assert.equal(viro.version, '3.6.0');
assert.equal(viro.peerDependencies['react-native'], '>=0.88.0 <0.90.0');
assert.equal(viro.peerDependencies.expo, '>=58.0.0 <60.0.0');
for (const [name, version] of Object.entries({ expo: '59.0.7', 'react-native': '0.89.1', react: '19.3.0' })) {
  assert.equal(require(name + '/package.json').version, version, name);
  assert.equal(createRequire(resolve(source, 'package.json'))(name + '/package.json').version, version, 'Viro ' + name);
}
assert.ok(existsSync(resolve(source, 'dist/index.d.ts')), 'Build native Viro declarations first');
assert.ok(existsSync(resolve(source, 'dist/index.js')), 'Build native Viro JavaScript first');
console.log('Verified pinned Viro 3.6.0 source, build, and Expo 59.0.7 / RN 0.89.1 / React 19.3.0');
