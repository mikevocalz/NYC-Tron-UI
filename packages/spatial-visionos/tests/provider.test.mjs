// The provider against a scripted stand-in for the NYCTronSpatialVisionOS
// module. It checks the JS side of the contract (detect, permissions, start,
// lifecycle routing); it says nothing about SwiftUI or ARKit behavior.
import test from "node:test";
import assert from "node:assert/strict";
import { createVisionOSProvider } from "../src/provider.ts";

const panel = { id: "main", role: "stage", anchor: "world", units: "meters", width: 1, height: 0.6, distance: 1.5 };

function fakeNative({ probe = {}, permissions = {}, requested = {}, outcome = "opened", message = "" } = {}) {
  const listeners = new Set();
  const calls = { open: [], close: [], request: [] };
  const report = (names, table) => names.map(n => ({ permission: n, supported: table[n] !== "unsupported", status: table[n] === "unsupported" ? "notRequired" : table[n] ?? "notRequired" }));
  return {
    calls,
    emit(payload) { for (const l of [...listeners]) l(payload); },
    listenerCount: () => listeners.size,
    async probe() {
      return { isVisionOS: true, osVersion: "27.0", controllerAttached: true, supportsMultipleScenes: true,
        handTrackingSupported: true, worldTrackingSupported: true, planeDetectionSupported: true, sceneReconstructionSupported: true,
        declaredScenes: ["window", "volume", "immersive-full", "immersive-mixed"], immersiveSpaceOpen: false, foreignImmersiveSpaceOpen: false, ...probe };
    },
    async queryPermissions(names) { return report(names, permissions); },
    async requestPermissions(names) { calls.request.push([...names]); Object.assign(permissions, requested); return report(names, permissions); },
    async open(request) {
      calls.open.push(request);
      // Phase events can precede the open result.
      this.emit({ type: "scene-phase", sessionId: request.sessionId, phase: "active" });
      return { outcome, message };
    },
    async close(id) { calls.close.push(id); },
    addListener(name, listener) { assert.equal(name, "event"); listeners.add(listener); return { remove: () => listeners.delete(listener) }; },
  };
}

test("no native module: detect, permissions and start all report not-this-platform", async () => {
  const provider = createVisionOSProvider(null);
  const caps = await provider.detect();
  assert.equal(caps.available, false);
  assert.equal(caps.reason, "not-this-platform");
  assert.deepEqual(await provider.requestPermissions(["hand-tracking"]), { "hand-tracking": "unsupported" });
  assert.deepEqual(await provider.start({ mode: "immersive-vr" }), { kind: "fallback", reason: "not-this-platform" });
});

test("a probe that throws is available:false with reason unknown", async () => {
  const native = fakeNative();
  native.probe = async () => { throw new Error("bridge gone"); };
  const caps = await createVisionOSProvider(native).detect();
  assert.equal(caps.available, false);
  assert.equal(caps.reason, "unknown");
  assert.equal(caps.details.error, "bridge gone");
});

test("start opens the scene and reports started", async () => {
  const native = fakeNative();
  const result = await createVisionOSProvider(native).start({ mode: "immersive-ar" });
  assert.equal(result.kind, "started");
  assert.equal(result.session.snapshot().state, "active");
  assert.equal(native.calls.open[0].mode, "immersive-ar");
});

test("an undeclared mode is mode-unsupported without opening anything", async () => {
  const native = fakeNative({ probe: { declaredScenes: ["immersive-full"] } });
  const result = await createVisionOSProvider(native).start({ mode: "volume", panel });
  assert.deepEqual(result, { kind: "fallback", reason: "mode-unsupported" });
  assert.equal(native.calls.open.length, 0);
});

test("a cancelled open is a fallback and leaves no listener behind", async () => {
  const native = fakeNative({ outcome: "user-cancelled" });
  const result = await createVisionOSProvider(native).start({ mode: "immersive-vr" });
  assert.equal(result.kind, "fallback");
  assert.equal(result.reason, "start-failed");
  assert.equal(native.listenerCount(), 0);
});

test("Viro's open space makes the coordinator answer busy", async () => {
  const native = fakeNative({ outcome: "busy" });
  const result = await createVisionOSProvider(native).start({ mode: "immersive-vr" });
  assert.equal(result.reason, "busy");
});

test("a second start while a session runs is busy", async () => {
  const provider = createVisionOSProvider(fakeNative());
  const first = await provider.start({ mode: "immersive-vr" });
  assert.equal(first.kind, "started");
  assert.equal((await provider.start({ mode: "immersive-ar" })).reason, "busy");
  await first.session.end();
  assert.equal((await provider.start({ mode: "immersive-ar" })).kind, "started");
});

test("required permissions prompt once, then start", async () => {
  const native = fakeNative({ permissions: { "hand-tracking": "notDetermined" }, requested: { "hand-tracking": "allowed" } });
  const result = await createVisionOSProvider(native).start({ mode: "immersive-vr", requiredPermissions: ["hand-tracking"] });
  assert.equal(result.kind, "started");
  assert.deepEqual(native.calls.request, [["hand-tracking"]]);
  assert.deepEqual(native.calls.open[0].requiredPermissions, ["hand-tracking"]);
});

test("a denied required permission is permission-denied", async () => {
  const native = fakeNative({ permissions: { "hand-tracking": "denied" } });
  const result = await createVisionOSProvider(native).start({ mode: "immersive-vr", requiredPermissions: ["hand-tracking"] });
  assert.equal(result.reason, "permission-denied");
  assert.equal(native.calls.open.length, 0);
});

test("an unsupported required permission is feature-missing", async () => {
  const native = fakeNative({ permissions: { "hand-tracking": "unsupported" } });
  const result = await createVisionOSProvider(native).start({ mode: "immersive-vr", requiredPermissions: ["hand-tracking"] });
  assert.equal(result.reason, "feature-missing");
});

test("a window cannot require hand tracking", async () => {
  const native = fakeNative();
  const result = await createVisionOSProvider(native).start({ mode: "window", panel, requiredPermissions: ["hand-tracking"] });
  assert.equal(result.reason, "feature-missing");
  assert.equal(native.calls.open.length, 0);
});

test("malformed requests throw instead of reporting a device limit", async () => {
  await assert.rejects(createVisionOSProvider(fakeNative()).start({ mode: "window" }), TypeError);
});

test("native lifecycle events drive the session", async () => {
  const native = fakeNative();
  const { session } = await createVisionOSProvider(native).start({ mode: "immersive-vr" });
  const states = [];
  session.subscribe(s => states.push(`${s.state}${s.reason ? `:${s.reason}` : ""}`));
  native.emit({ type: "scene-phase", sessionId: session.id, phase: "background", bySystem: false, reason: "" });
  native.emit({ type: "main-phase", sessionId: "", phase: "background", bySystem: false, reason: "" });
  native.emit({ type: "scene-phase", sessionId: session.id, phase: "active", bySystem: false, reason: "" });
  native.emit({ type: "dismissed", sessionId: session.id, phase: "", bySystem: true, reason: "" });
  assert.deepEqual(states, ["paused:hidden", "paused:app-background", "active", "ended:user"]);
  assert.equal(native.listenerCount(), 0);
});

test("ARKit loss marks the session lost and dismisses its scene", async () => {
  const native = fakeNative();
  const { session } = await createVisionOSProvider(native).start({ mode: "immersive-vr" });
  native.emit({ type: "lost", sessionId: session.id, phase: "", bySystem: false, reason: "authorization-revoked: handTracking" });
  assert.equal(session.snapshot().state, "lost");
  assert.deepEqual(native.calls.close, [session.id]);
});

test("end() closes the native scene once and ends as app", async () => {
  const native = fakeNative();
  const { session } = await createVisionOSProvider(native).start({ mode: "immersive-vr" });
  await Promise.all([session.end(), session.end()]);
  assert.deepEqual(native.calls.close, [session.id]);
  assert.equal(session.snapshot().state, "ended");
  assert.equal(session.snapshot().reason, "app");
});
