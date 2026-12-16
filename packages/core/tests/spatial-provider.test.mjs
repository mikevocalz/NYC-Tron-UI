import test from "node:test";
import assert from "node:assert/strict";
import {
  chooseSpatialProvider, createSpatialSession, missingSpatialPermissions,
  nextSpatialSessionState, validateSpatialStartRequest,
} from "../src/spatial-provider.ts";

const panel = { id: "main", role: "stage", anchor: "app-window", units: "meters", width: 1, height: 0.6, distance: 1.2 };
const provider = (platform, caps, detectError) => ({
  platform,
  detect: async () => { if (detectError) throw detectError; return { platform, permissions: {}, details: {}, ...caps }; },
  requestPermissions: async () => ({}),
  start: async () => ({ kind: "fallback", reason: "start-failed" }),
});

test("lifecycle: pause and resume only from the matching state; ended and lost are terminal", () => {
  assert.equal(nextSpatialSessionState("starting", { type: "started" }), "active");
  assert.equal(nextSpatialSessionState("active", { type: "paused", reason: "hidden" }), "paused");
  assert.equal(nextSpatialSessionState("starting", { type: "resumed" }), "starting");
  assert.equal(nextSpatialSessionState("paused", { type: "resumed" }), "active");
  assert.equal(nextSpatialSessionState("paused", { type: "lost", reason: "tracking" }), "lost");
  assert.equal(nextSpatialSessionState("lost", { type: "started" }), "lost");
  assert.equal(nextSpatialSessionState("ended", { type: "resumed" }), "ended");
});

test("start requests need panel meters for window and volume modes", () => {
  assert.throws(() => validateSpatialStartRequest({ mode: "window" }), /panel geometry/);
  assert.throws(() => validateSpatialStartRequest({ mode: "portal" }), /Unknown spatial mode/);
  assert.throws(() => validateSpatialStartRequest({ mode: "window", panel: { ...panel, width: 0 } }), /positive meters/);
  assert.equal(validateSpatialStartRequest({ mode: "immersive-vr" }).mode, "immersive-vr");
});

test("provider choice keeps the app order and never treats a detection error as support", async () => {
  const broken = provider("android-xr", {}, new Error("binder died"));
  const phone = provider("quest", { available: false, modes: [], reason: "not-this-platform" });
  const web = provider("webxr", { available: true, modes: ["immersive-vr"] });
  const choice = await chooseSpatialProvider([broken, phone, web], "immersive-vr");
  assert.equal(choice.provider, web);
  assert.equal(choice.capabilities[0].reason, "unknown");
  assert.equal(choice.capabilities[0].available, false);
  const none = await chooseSpatialProvider([phone, web], "immersive-ar");
  assert.equal(none.provider, null);
  assert.equal(none.fallbackReason, "mode-unsupported");
  const nothing = await chooseSpatialProvider([phone], "window");
  assert.equal(nothing.fallbackReason, "not-this-platform");
});

test("sessions publish each transition once and end the native session once", async () => {
  let nativeEnds = 0;
  const session = createSpatialSession({ id: "s1", platform: "webxr", mode: "immersive-vr", endNative: () => { nativeEnds++; } });
  const seen = [];
  const off = session.subscribe(s => seen.push(s.state + (s.reason ? ":" + s.reason : "")));
  session.emit({ type: "started" });
  session.emit({ type: "started" });
  session.emit({ type: "paused", reason: "hidden" });
  session.emit({ type: "resumed" });
  await Promise.all([session.end(), session.end()]);
  await session.end();
  assert.equal(nativeEnds, 1);
  assert.deepEqual(seen, ["active", "paused:hidden", "active", "ended:app"]);
  off();
  session.emit({ type: "lost", reason: "late" });
  assert.equal(session.snapshot().state, "ended");
  assert.equal(session.snapshot().reason, "app");
});

test("a lost session reports its reason and is not ended again", async () => {
  let nativeEnds = 0;
  const session = createSpatialSession({ id: "s2", platform: "quest", mode: "window", endNative: () => { nativeEnds++; } });
  session.emit({ type: "started" });
  session.emit({ type: "lost", reason: "runtime-restarted" });
  await session.end();
  assert.equal(nativeEnds, 0);
  assert.deepEqual(session.snapshot(), { id: "s2", platform: "quest", mode: "window", state: "lost", reason: "runtime-restarted" });
});

test("missing permissions lists everything not granted", () => {
  assert.deepEqual(missingSpatialPermissions(["hand-tracking", "scene-understanding", "camera"],
    { "hand-tracking": "granted", "scene-understanding": "prompt" }), ["scene-understanding", "camera"]);
});
