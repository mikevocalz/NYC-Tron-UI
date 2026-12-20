import assert from "node:assert/strict";
import test from "node:test";
import { findNitroVersions, inspectNitroLinkage } from "../nitro-native-link.mjs";

const v145 = "1.0.0-nightly.145.g8bde43445887";
const v137 = "1.0.0-alpha.nightly.137.gd4793c40b8b8";
const binary = (...strings) => Buffer.from(["\0garbage", ...strings, "tail"].join("\0"), "latin1");

test("reads NUL-terminated Nitro versions only from a binary that carries the proxy", () => {
  assert.deepEqual(findNitroVersions(binary("HybridNitroModulesProxy", v145)), [v145]);
  assert.deepEqual(findNitroVersions(binary("HybridNitroModulesProxy", v137, v145)), [v137, v145]);
  assert.deepEqual(findNitroVersions(binary("HybridNitroModulesProxy", "https://x/" + v137)), []);
  assert.deepEqual(findNitroVersions(binary("no runtime here", v145)), []);
});

test("one runtime image at the expected version passes", () => {
  const report = inspectNitroLinkage([
    { name: "libNitroModules.so", versions: [v145], definesRegistry: true },
    { name: "libNitroTronProbe.so", versions: [], definesRegistry: false },
    { name: "libhermes.so", versions: [], definesRegistry: null },
  ], v145);
  assert.equal(report.passesLinkCheck, true);
  assert.deepEqual(report.runtimeImages, ["libNitroModules.so"]);
});

test("a second runtime image fails even at the same version", () => {
  const report = inspectNitroLinkage([
    { name: "libNitroModules.so", versions: [v145], definesRegistry: true },
    { name: "libNitroUIRuntime.so", versions: [], definesRegistry: true },
  ], v145);
  assert.equal(report.passesLinkCheck, false);
  assert.match(report.issues[0], /more than one image/);
});

test("a mixed or unexpected version fails, and an app with no runtime fails closed", () => {
  const mixed = inspectNitroLinkage([{ name: "App", versions: [v137, v145], definesRegistry: null }], v145);
  assert.equal(mixed.passesLinkCheck, false);
  assert.ok(mixed.issues.some(issue => /more than one Nitro version/.test(issue)));
  assert.equal(inspectNitroLinkage([{ name: "App", versions: [v137], definesRegistry: null }], v145).passesLinkCheck, false);
  assert.equal(inspectNitroLinkage([{ name: "App", versions: [], definesRegistry: false }]).passesLinkCheck, false);
  assert.throws(() => inspectNitroLinkage(undefined), /array/);
});
