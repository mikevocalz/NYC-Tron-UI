import test from "node:test";
import assert from "node:assert/strict";
import { assessPicoSpatialFeature } from "../pico-readiness.mjs";

const bridgeStatus = { sdkLinked: true, spatialPlatform: true };
const assess = (overrides = {}) => assessPicoSpatialFeature({ feature: "window-container", bridgeStatus, bindingPresent: true, ...overrides });

test("linked SDK on OS 5 cannot imply OS 6 native availability", () => {
  assert.equal(assess({ bridgeStatus: { sdkLinked: true, spatialPlatform: false }, observation: "physical-passed" }), "unavailable");
});
test("a window bridge does not certify subwindow or attachment bindings", () => {
  for (const feature of ["subwindow", "attachment-panel", "stage"]) {
    assert.equal(assess({ feature, bindingPresent: false, observation: "physical-passed" }), "unbound");
  }
});
test("missing or revoked spatial permission prevents tracking acceptance", () => {
  for (const feature of ["hand-tracking", "scene-mesh", "spatial-anchor"]) {
    assert.equal(assess({ feature, permission: "denied", observation: "physical-passed" }), "permission-required");
    assert.equal(assess({ feature, permission: "granted", observation: "physical-passed" }), "physical-passed");
  }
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
