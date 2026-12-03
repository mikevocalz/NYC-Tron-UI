import test from "node:test";
import assert from "node:assert/strict";
import { resolveContainerAvailability } from "../android-spatial-capabilities.mjs";
const extensions = ["XR_EXT_spatial_container", "XR_EXT_spatial_container_self_rendering"];
test("both extensions must be enumerated", () => {
  assert.deepEqual(resolveContainerAvailability({ extensions: extensions.slice(0, 1), supportsBounded: true, supportsImmersive: true }), { bounded: false, immersive: false, reason: "missing-extension" });
});
test("unknown mode properties never become support", () => {
  assert.deepEqual(resolveContainerAvailability({ extensions }), { bounded: false, immersive: false, reason: "unknown-system-properties" });
});
test("bounded and immersive support remain independent", () => {
  assert.deepEqual(resolveContainerAvailability({ extensions, supportsBounded: true, supportsImmersive: false }), { bounded: true, immersive: false, reason: "supported-mode" });
  assert.deepEqual(resolveContainerAvailability({ extensions, supportsBounded: false, supportsImmersive: true }), { bounded: false, immersive: true, reason: "supported-mode" });
});
