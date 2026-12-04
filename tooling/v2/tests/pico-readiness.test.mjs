import test from "node:test";
import assert from "node:assert/strict";
import { assessPicoSpatialFeature, picoBoundFeatures } from "../pico-readiness.mjs";

const capabilities = { platform: "pico-os6", available: true, modes: ["window"], permissions: {}, details: {} };
const assess = (overrides = {}) => assessPicoSpatialFeature({ feature: "window-resize", capabilities, ...overrides });

test("an unavailable OS 6 provider cannot pass, whatever was observed", () => {
  const os5 = { ...capabilities, available: false, modes: [], reason: "not-this-platform" };
  assert.equal(assess({ capabilities: os5, observation: "physical-passed" }), "unavailable");
  assert.equal(assess({ capabilities: { ...capabilities, platform: "pico-openxr" }, observation: "physical-passed" }), "unavailable");
});
test("features the package does not bind stay unbound", () => {
  for (const feature of ["subwindow", "attachment-panel", "stage", "hand-tracking"]) {
    assert.equal(assess({ feature, observation: "physical-passed" }), "unbound");
  }
  assert.deepEqual(picoBoundFeatures, ["window-container", "window-resize"]);
});
test("emulator is not physical evidence and a request alone proves nothing", () => {
  assert.equal(assess(), "unverified");
  assert.equal(assess({ observation: "emulator-passed" }), "emulator-passed");
  assert.equal(assess({ observation: "physical-passed" }), "physical-passed");
  assert.equal(assess({ observation: "failed" }), "failed");
});
test("rejects unknown features", () => {
  assert.throws(() => assess({ feature: "fake" }), /Unknown/);
});
