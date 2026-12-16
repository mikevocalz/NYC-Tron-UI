// Pure mapping from the visionOS module's facts to the shared spatial
// contract. Runs the TypeScript sources in node; no Swift, simulator or
// headset is involved.
import test from "node:test";
import assert from "node:assert/strict";
import {
  availableModes, phaseEvent, reduceNativeEvent, toCapabilities, toPermissionState, toStartFallback,
  arkitPermissionsOutsideImmersion, toOpenRequest,
} from "../src/mapping.ts";
import { toNativeEvent, toOpenResult, toPermissions, toProbe } from "../src/payload.ts";

const probe = (overrides = {}) => ({
  isVisionOS: true, osVersion: "27.0", controllerAttached: true, supportsMultipleScenes: true,
  handTrackingSupported: true, worldTrackingSupported: true, planeDetectionSupported: true,
  sceneReconstructionSupported: true, declaredScenes: ["window", "volume", "immersive-full", "immersive-mixed"],
  immersiveSpaceOpen: false, foreignImmersiveSpaceOpen: false, ...overrides,
});

test("every declared scene becomes a mode when the controller is attached", () => {
  assert.deepEqual(availableModes(probe()), ["window", "volume", "immersive-vr", "immersive-ar"]);
});

test("a mode appears only when the host declared its scene", () => {
  assert.deepEqual(availableModes(probe({ declaredScenes: ["immersive-mixed"] })), ["immersive-ar"]);
  assert.deepEqual(availableModes(probe({ declaredScenes: [] })), []);
});

test("no controller, no modes: the scene actions are unreachable", () => {
  assert.deepEqual(availableModes(probe({ controllerAttached: false })), []);
});

test("windows and volumes need multiple scenes; immersive spaces do not", () => {
  assert.deepEqual(availableModes(probe({ supportsMultipleScenes: false })), ["immersive-vr", "immersive-ar"]);
});

test("iOS and a missing module report not-this-platform", () => {
  for (const p of [null, probe({ isVisionOS: false })]) {
    const caps = toCapabilities(p, []);
    assert.equal(caps.available, false);
    assert.equal(caps.reason, "not-this-platform");
    assert.deepEqual(caps.modes, []);
  }
});

test("visionOS without declared scenes is feature-missing, never available", () => {
  const caps = toCapabilities(probe({ declaredScenes: [] }), []);
  assert.equal(caps.available, false);
  assert.equal(caps.reason, "feature-missing");
  assert.equal(caps.details.declaredScenes, "");
});

test("capability details carry the probed provider support", () => {
  const caps = toCapabilities(probe({ handTrackingSupported: false }), []);
  assert.equal(caps.available, true);
  assert.equal(caps.reason, undefined);
  assert.equal(caps.details.handTrackingSupported, false);
  assert.equal(caps.details.declaredScenes, "window,volume,immersive-full,immersive-mixed");
});

test("ARKit authorization maps to contract permission states", () => {
  assert.equal(toPermissionState({ permission: "hand-tracking", supported: true, status: "allowed" }), "granted");
  assert.equal(toPermissionState({ permission: "hand-tracking", supported: true, status: "denied" }), "denied");
  assert.equal(toPermissionState({ permission: "hand-tracking", supported: true, status: "notDetermined" }), "prompt");
  assert.equal(toPermissionState({ permission: "head-tracking", supported: true, status: "notRequired" }), "granted");
  // The simulator reports isSupported false for hand tracking; never granted.
  assert.equal(toPermissionState({ permission: "hand-tracking", supported: false, status: "allowed" }), "unsupported");
});

test("capabilities ignore permission names the contract does not know", () => {
  const caps = toCapabilities(probe(), [
    { permission: "hand-tracking", supported: true, status: "allowed" },
    { permission: "accessory-tracking", supported: true, status: "allowed" },
  ]);
  assert.deepEqual(caps.permissions, { "hand-tracking": "granted" });
});

test("OpenImmersiveSpaceAction.Result and coordinator refusals map to start results", () => {
  assert.equal(toStartFallback({ outcome: "opened", message: "" }), null);
  assert.equal(toStartFallback({ outcome: "user-cancelled", message: "" }).reason, "start-failed");
  assert.deepEqual(toStartFallback({ outcome: "error", message: "boom" }), { kind: "fallback", reason: "start-failed", message: "boom" });
  assert.equal(toStartFallback({ outcome: "busy", message: "" }).reason, "busy");
  assert.equal(toStartFallback({ outcome: "not-declared", message: "" }).reason, "mode-unsupported");
  assert.equal(toStartFallback({ outcome: "controller-missing", message: "" }).reason, "feature-missing");
  assert.equal(toStartFallback({ outcome: "not-this-platform", message: "" }).reason, "not-this-platform");
});

test("the session's scene phase decides pause and resume", () => {
  assert.deepEqual(phaseEvent("active", "background"), { type: "resumed" });
  assert.deepEqual(phaseEvent("inactive", "active"), { type: "paused", reason: "system" });
  assert.deepEqual(phaseEvent("background", "active"), { type: "paused", reason: "hidden" });
  assert.deepEqual(phaseEvent("background", "background"), { type: "paused", reason: "app-background" });
});

test("a full space hiding the main window does not pause the session", () => {
  const start = { session: "active", main: "active" };
  const out = reduceNativeEvent("s1", start, { type: "main-phase", phase: "background" });
  assert.deepEqual(out.event, { type: "resumed" });
  assert.deepEqual(out.phases, { session: "active", main: "background" });
});

test("events for another session change nothing", () => {
  const start = { session: "active", main: "active" };
  assert.equal(reduceNativeEvent("s1", start, { type: "scene-phase", sessionId: "s2", phase: "background" }).event, undefined);
  assert.equal(reduceNativeEvent("s1", start, { type: "dismissed", sessionId: "s2", bySystem: true }).event, undefined);
  assert.equal(reduceNativeEvent("s1", start, { type: "lost", sessionId: "s2", reason: "x" }).event, undefined);
});

test("a system dismissal ends the session as user; an app dismissal is already handled", () => {
  const start = { session: "active", main: "active" };
  assert.deepEqual(reduceNativeEvent("s1", start, { type: "dismissed", sessionId: "s1", bySystem: true }).event, { type: "ended", reason: "user" });
  assert.equal(reduceNativeEvent("s1", start, { type: "dismissed", sessionId: "s1", bySystem: false }).event, undefined);
});

test("ARKit loss is lost and closes the scene", () => {
  const out = reduceNativeEvent("s1", { session: "active", main: "active" }, { type: "lost", sessionId: "s1", reason: "authorization-revoked: handTracking" });
  assert.deepEqual(out.event, { type: "lost", reason: "authorization-revoked: handTracking" });
  assert.equal(out.closeScene, true);
});

test("windows and volumes cannot require ARKit data", () => {
  const panel = { id: "p", role: "stage", anchor: "world", units: "meters", width: 1, height: 0.6, distance: 1.5 };
  assert.deepEqual(arkitPermissionsOutsideImmersion({ mode: "window", panel, requiredPermissions: ["hand-tracking", "eye-tracking"] }), ["hand-tracking"]);
  assert.deepEqual(arkitPermissionsOutsideImmersion({ mode: "immersive-vr", requiredPermissions: ["hand-tracking"] }), []);
});

test("the open request flattens the panel for the native record", () => {
  const panel = { id: "p", role: "stage", anchor: "world", units: "meters", width: 1, height: 0.6, distance: 1.5 };
  assert.deepEqual(toOpenRequest("s1", { mode: "volume", panel }), {
    sessionId: "s1", mode: "volume", panelId: "p", panelRole: "stage", panelWidth: 1, panelHeight: 0.6, requiredPermissions: [],
  });
  assert.equal(toOpenRequest("s2", { mode: "immersive-ar" }).panelWidth, 0);
});

test("malformed native payloads never read as support", () => {
  assert.equal(toProbe(undefined), null);
  assert.equal(toProbe({ isVisionOS: "yes" }), null);
  assert.deepEqual(toProbe({ isVisionOS: true, declaredScenes: ["window", "bogus", 3] }).declaredScenes, ["window"]);
  assert.equal(toProbe({ isVisionOS: true }).controllerAttached, false);
  assert.deepEqual(toPermissions([{ permission: "hand-tracking", supported: true, status: "maybe" }, null]), []);
  assert.equal(toOpenResult({ outcome: "sure" }).outcome, "error");
  assert.equal(toNativeEvent({ type: "scene-phase", sessionId: "", phase: "active" }), null);
  assert.equal(toNativeEvent({ type: "main-phase", phase: "asleep" }), null);
  assert.deepEqual(toNativeEvent({ type: "lost", sessionId: "s", reason: "" }), { type: "lost", sessionId: "s", reason: "lost" });
});
