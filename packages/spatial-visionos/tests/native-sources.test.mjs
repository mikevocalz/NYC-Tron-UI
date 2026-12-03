// Source checks that keep the JS and Swift halves in step. If the module name
// or a record field drifts, nothing fails to build: JS just sees no module or
// an empty field. These checks fail first.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { NATIVE_MODULE_NAME } from "../src/payload.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = path => readFileSync(join(root, path), "utf8");
const swiftFiles = dir => readdirSync(join(root, dir)).filter(f => f.endsWith(".swift")).map(f => join(dir, f));

test("expo-module.config.json lists the v2 module under the JS name", () => {
  const config = JSON.parse(read("expo-module.config.json"));
  assert.deepEqual(config.platforms, ["apple"]);
  assert.deepEqual(config.apple.modules, ["NYCTronSpatialVisionOSModule"]);
  assert.match(read("ios/Module/NYCTronSpatialVisionOSModule.swift"), new RegExp(`@ExpoModule\\("${NATIVE_MODULE_NAME}"\\)`));
});

test("the podspec and Package.swift build for iOS and visionOS", () => {
  assert.match(read("ios/NYCTronSpatialVisionOS.podspec"), /platforms\s*=\s*\{ ios: '16\.4', visionos: '1\.0' \}/);
  assert.match(read("Package.swift"), /\.iOS\("16\.4"\), \.visionOS\("1\.0"\)/);
});

test("ios/Spatial imports only SwiftUI, ARKit and UIKit", () => {
  for (const file of swiftFiles("ios/Spatial")) {
    for (const [, name] of read(file).matchAll(/^import (\w+)/gm)) {
      assert.ok(["SwiftUI", "ARKit", "UIKit"].includes(name), `${file} imports ${name}`);
    }
  }
});

test("visionOS-only Swift sits behind #if os(visionOS)", () => {
  for (const file of swiftFiles("ios/Spatial")) {
    const source = read(file);
    const code = source.replace(/\/\/.*$/gm, "");
    if (/\b(ARKitSession|ImmersiveSpace\(|openImmersiveSpace|HandTrackingProvider)/.test(code)) {
      assert.match(source, /#if os\(visionOS\)/, file);
    }
  }
});

test("the event record carries every field payload.ts reads", () => {
  const record = read("ios/Module/SpatialEventRecord.swift");
  for (const field of ["type", "sessionId", "phase", "bySystem", "reason"]) assert.match(record, new RegExp(`var ${field}:`));
  const convert = read("ios/Module/Extensions/SpatialEventRecord+event.swift");
  for (const type of ["scene-phase", "main-phase", "dismissed", "lost"]) assert.ok(convert.includes(`"${type}"`), type);
});

test("the probe record carries every field toProbe reads", () => {
  const record = read("ios/Module/SpatialProbeRecord.swift");
  const fields = [...read("src/payload.ts").matchAll(/payload\.(\w+)/g)].map(m => m[1]);
  const probeFields = ["isVisionOS", "osVersion", "controllerAttached", "supportsMultipleScenes", "handTrackingSupported",
    "worldTrackingSupported", "planeDetectionSupported", "sceneReconstructionSupported", "declaredScenes",
    "immersiveSpaceOpen", "foreignImmersiveSpaceOpen"];
  for (const field of probeFields) {
    assert.ok(fields.includes(field), `payload.ts reads ${field}`);
    assert.match(record, new RegExp(`var ${field}:`));
  }
});

test("open outcomes match between Swift and JS", () => {
  const swift = [...read("ios/Spatial/TronOpenOutcome.swift").matchAll(/case \.\w+: "([\w-]+)"/g)].map(m => m[1]).sort();
  const js = read("src/payload.ts").match(/const outcomes[^=]*= \[([^\]]+)\]/)[1].match(/"([\w-]+)"/g).map(s => s.slice(1, -1)).sort();
  assert.deepEqual(swift, js);
});

test("scene ids and modes match between Swift and JS", () => {
  const swift = read("ios/Spatial/TronSceneKind.swift");
  for (const [mode, kind] of [["window", "window"], ["volume", "volume"], ["immersive-vr", "immersiveFull"], ["immersive-ar", "immersiveMixed"]]) {
    assert.ok(swift.includes(`case "${mode}": self = .${kind}`), mode);
  }
});

test("the Info.plist usage keys are documented", () => {
  const doc = readFileSync(join(root, "../../docs/v2/spatial-visionos.md"), "utf8");
  assert.ok(doc.includes("NSHandsTrackingUsageDescription"));
  assert.ok(doc.includes("NSWorldSensingUsageDescription"));
});
