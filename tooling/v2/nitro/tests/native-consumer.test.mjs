import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NITRO_V1, consumerManifest, pickTarballs, writeConsumer } from "../native-consumer.mjs";

const names = [
  "nyc-tron-core-1.0.0-rc.3.tgz", "nyc-tron-ui-1.0.0-rc.3.tgz",
  "nyc-tron-native-navigation-1.0.0-rc.3.tgz", "nyc-tron-native-controls-1.0.0-rc.3.tgz", "SHA256SUMS",
];

test("picks each fixture package without confusing native-navigation with native-controls", () => {
  assert.deepEqual(pickTarballs(names), {
    "@nyc-tron/core": "nyc-tron-core-1.0.0-rc.3.tgz",
    "@nyc-tron/ui": "nyc-tron-ui-1.0.0-rc.3.tgz",
    "@nyc-tron/native-navigation": "nyc-tron-native-navigation-1.0.0-rc.3.tgz",
  });
  assert.throws(() => pickTarballs(names.slice(1)), /@nyc-tron\/core/);
});

test("the manifest installs the tarballs and forces every Nitro package to the contract runtime", () => {
  const manifest = consumerManifest(pickTarballs(names));
  assert.equal(manifest.dependencies["@nyc-tron/ui"], "file:./vendor/nyc-tron-ui-1.0.0-rc.3.tgz");
  assert.equal(manifest.dependencies["react-native-nitro-modules"], NITRO_V1);
  assert.equal(manifest.dependencies["nitro-core"], NITRO_V1);
  for (const name of ["nitro-core", "react-native-nitro-modules", "nitrogen"]) {
    assert.equal(manifest.overrides[name], "$" + name);
    assert.equal(manifest.dependencies[name] ?? manifest.devDependencies[name], NITRO_V1);
  }
  assert.equal(manifest.dependencies.expo, "59.0.0");
  assert.equal(manifest.dependencies["react-native"], "0.89.1");
  assert.equal(NITRO_V1, "1.0.0-nightly.145.g8bde43445887");
  assert.equal(manifest.scripts.postinstall, "patch-package");
  assert.ok(manifest.devDependencies["patch-package"]);
});

test("the SDK 59 host uses only the matching Nitro native patches", t => {
  const root = mkdtempSync(join(tmpdir(), "tron-nitro-sdk59-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const name of names) writeFileSync(join(root, name), "");
  const output = join(root, "consumer");
  writeConsumer(root, output);
  const app = JSON.parse(readFileSync(join(output, "app.json"), "utf8")).expo;
  assert.equal(app.orientation, "default");
  assert.equal(app.ios.useCocoaPods, true);
  const patches = join(output, "patches");
  const name = "react-native-nitro-modules+" + NITRO_V1 + ".patch";
  assert.deepEqual(readdirSync(patches), [name]);
  const patch = readFileSync(join(patches, name), "utf8");
  for (const path of ["NitroModules.podspec", "SimdUTF.podspec", "android/CMakeLists.txt"]) assert.ok(patch.includes(path));
  assert.doesNotMatch(patch, /ReactProp[.]hpp/);
});
