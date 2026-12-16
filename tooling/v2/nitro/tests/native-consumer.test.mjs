import assert from "node:assert/strict";
import test from "node:test";
import { NITRO_V1, consumerManifest, pickTarballs } from "../native-consumer.mjs";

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
  assert.deepEqual(manifest.overrides, { "nitro-core": NITRO_V1, "react-native-nitro-modules": NITRO_V1 });
  assert.equal(NITRO_V1, "1.0.0-alpha.nightly.138.g43e09c161101");
  assert.equal(manifest.scripts.postinstall, "patch-package");
  assert.ok(manifest.devDependencies["patch-package"]);
});
