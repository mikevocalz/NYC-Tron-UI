// Unit tests with controlled XR doubles. They check the mapping from browser
// and Viro signals onto the contract; tests/browser runs the same provider
// against Meta's IWER WebXR runtime in Chromium.
import test from "node:test";
import assert from "node:assert/strict";
import { createWebXRProvider, webxrStartFailure } from "../src/webxr.ts";
import { createViroProvider, viroModes } from "../src/viro.ts";

class FakeSession {
  visibilityState = "visible";
  listeners = { end: new Set(), visibilitychange: new Set() };
  ended = 0;
  addEventListener(type, fn) { this.listeners[type].add(fn); }
  removeEventListener(type, fn) { this.listeners[type].delete(fn); }
  fire(type) { for (const fn of [...this.listeners[type]]) fn(); }
  async end() { this.ended++; this.fire("end"); }
}
const domError = name => Object.assign(new Error(name), { name });
const fakeXR = ({ vr = true, ar = false, requestError } = {}) => {
  const calls = [];
  return {
    calls,
    async isSessionSupported(mode) { if (mode === "immersive-ar" && ar === "throw") throw domError("SecurityError"); return mode === "immersive-vr" ? vr : ar === true; },
    async requestSession(mode, init) { calls.push({ mode, init }); if (requestError) throw domError(requestError); return (this.last = new FakeSession()); },
  };
};
const host = () => { const h = { attached: 0, detached: 0, attach() { h.attached++; return () => { h.detached++; }; } }; return h; };

test("WebXR detection reports supported modes and why it is unavailable", async () => {
  assert.equal((await createWebXRProvider({ xr: null, isSecureContext: true, host: host() }).detect()).reason, "not-this-platform");
  assert.equal((await createWebXRProvider({ xr: fakeXR(), isSecureContext: false, host: host() }).detect()).reason, "insecure-context");
  const vrOnly = await createWebXRProvider({ xr: fakeXR(), isSecureContext: true, host: host() }).detect();
  assert.deepEqual(vrOnly.modes, ["immersive-vr"]);
  assert.equal(vrOnly.permissions["hand-tracking"], "prompt");
  const blocked = await createWebXRProvider({ xr: fakeXR({ vr: false, ar: "throw" }), isSecureContext: true, host: host() }).detect();
  assert.equal(blocked.available, false);
  assert.equal(blocked.reason, "policy-blocked");
});

test("WebXR start maps permissions to features and refusals to fallbacks", async () => {
  const xr = fakeXR();
  const provider = createWebXRProvider({ xr, isSecureContext: true, host: host() });
  const started = await provider.start({ mode: "immersive-vr", requiredPermissions: ["head-tracking"], optionalPermissions: ["hand-tracking", "head-tracking"] });
  assert.equal(started.kind, "started");
  assert.deepEqual(xr.calls[0].init, { requiredFeatures: ["local-floor"], optionalFeatures: ["hand-tracking"] });
  assert.equal((await provider.start({ mode: "immersive-vr" })).reason, "busy");
  await started.session.end();
  assert.equal((await provider.start({ mode: "immersive-vr", requiredPermissions: ["eye-tracking"] })).reason, "feature-missing");
  assert.equal((await provider.start({ mode: "window", panel: { id: "p", role: "stage", anchor: "world", units: "meters", width: 1, height: 1, distance: 1 } })).reason, "mode-unsupported");
  assert.equal(webxrStartFailure(domError("NotAllowedError")).reason, "permission-denied");
  assert.equal(webxrStartFailure(domError("SecurityError")).reason, "policy-blocked");
  const refused = createWebXRProvider({ xr: fakeXR({ requestError: "NotSupportedError" }), isSecureContext: true, host: host() });
  assert.equal((await refused.start({ mode: "immersive-vr" })).reason, "feature-missing");
});

test("WebXR session follows visibility, system exit and app exit", async () => {
  const xr = fakeXR();
  const h = host();
  const provider = createWebXRProvider({ xr, isSecureContext: true, host: h });
  const { session } = await provider.start({ mode: "immersive-vr" });
  const states = [];
  session.subscribe(s => states.push(s.state + (s.reason ? ":" + s.reason : "")));
  xr.last.visibilityState = "hidden"; xr.last.fire("visibilitychange");
  xr.last.visibilityState = "visible-blurred"; xr.last.fire("visibilitychange");
  xr.last.fire("end"); // user left through browser/headset UI
  assert.deepEqual(states, ["paused:hidden", "active", "ended:user"]);
  assert.equal(h.detached, 1);

  const second = (await provider.start({ mode: "immersive-vr" })).session;
  await second.end();
  assert.equal(second.snapshot().reason, "app");
  assert.equal(xr.last.ended, 1);
  assert.equal(h.detached, 2);
});

test("a renderer that fails to attach ends the browser session and falls back", async () => {
  const xr = fakeXR();
  const provider = createWebXRProvider({ xr, isSecureContext: true, host: { attach() { throw new Error("no WebGL2"); } } });
  const result = await provider.start({ mode: "immersive-vr" });
  assert.equal(result.kind, "fallback");
  assert.equal(result.reason, "start-failed");
  assert.equal(xr.last.ended, 1);
});

test("Viro modes come from Viro's own platform flags", () => {
  assert.deepEqual(viroModes({ isXRHeadset: false, isVisionOS: false }, true), []);
  assert.deepEqual(viroModes({ isXRHeadset: true, isVisionOS: false, hasOpenXRSupport: true }, false), ["immersive-vr"]);
  assert.deepEqual(viroModes({ isXRHeadset: false, isVisionOS: () => true }, true), ["immersive-vr", "immersive-ar"]);
  assert.deepEqual(viroModes({ isXRHeadset: true, isVisionOS: false, hasOpenXRSupport: true, isWeb: true }, true), []);
});

test("Viro sessions follow the host's exit and visibility signals", async () => {
  const listeners = { exit: null, vis: null };
  const calls = [];
  const viroHost = {
    async enter(mode) { calls.push("enter:" + mode); },
    async exit() { calls.push("exit"); },
    onExit(fn) { listeners.exit = fn; return () => { listeners.exit = null; }; },
    onVisibility(fn) { listeners.vis = fn; return () => { listeners.vis = null; }; },
  };
  const provider = createViroProvider({ viro: { isXRHeadset: true, isVisionOS: false, hasOpenXRSupport: true, isMetaHorizonXR: true }, host: viroHost });
  assert.equal((await provider.detect()).available, true);
  assert.equal((await provider.start({ mode: "immersive-ar" })).reason, "mode-unsupported");
  const { session } = await provider.start({ mode: "immersive-vr" });
  assert.equal((await provider.start({ mode: "immersive-vr" })).reason, "busy");
  listeners.vis(false);
  assert.equal(session.snapshot().state, "paused");
  listeners.vis(true);
  listeners.exit();
  assert.deepEqual(session.snapshot(), { id: session.id, platform: "viro", mode: "immersive-vr", state: "ended", reason: "user" });
  assert.equal(listeners.exit, null);
  const again = (await provider.start({ mode: "immersive-vr" })).session;
  await again.end();
  assert.deepEqual(calls, ["enter:immersive-vr", "enter:immersive-vr", "exit"]);
  const missing = createViroProvider({ viro: { isXRHeadset: true, isVisionOS: false, hasOpenXRSupport: false }, host: viroHost });
  assert.equal((await missing.detect()).reason, "runtime-missing");
});

test("WebXR serializes permission requests and detaches if the system exits during attachment", async () => {
  const xr = fakeXR();
  let detached = 0;
  const provider = createWebXRProvider({ xr, isSecureContext: true, host: {
    async attach(session) {
      session.fire("end");
      return () => { detached++; };
    },
  } });
  const first = provider.start({ mode: "immersive-vr" });
  const second = provider.start({ mode: "immersive-vr" });
  assert.equal((await second).reason, "busy");
  assert.equal((await first).reason, "start-failed");
  assert.equal(xr.calls.length, 1);
  assert.equal(detached, 1);
  assert.equal(xr.last.listeners.end.size, 0);
});

test("Viro rejects overlapping presentations and lets the user retry a failed exit", async () => {
  let exits = 0, presentations = 0, onExit;
  const provider = createViroProvider({
    viro: { isXRHeadset: true, isVisionOS: false },
    host: {
      async enter() { presentations++; },
      async exit() { if (++exits === 1) throw new Error("host busy"); },
      onExit(handler) { onExit = handler; return () => { onExit = null; }; },
    },
  });
  const [first, second] = await Promise.all([1, 2].map(() => provider.start({ mode: "immersive-vr" })));
  assert.equal(second.reason, "busy");
  assert.equal(presentations, 1);
  await assert.rejects(first.session.end(), /host busy/);
  assert.equal(typeof onExit, "function");
  assert.equal(first.session.snapshot().state, "active");
  await first.session.end();
  assert.equal(exits, 2);
  assert.equal(first.session.snapshot().state, "ended");
  assert.equal(onExit, null);
});

test("a refused WebXR exit keeps the renderer and listeners until exit succeeds", async () => {
  const xr = fakeXR(), renderer = host();
  const provider = createWebXRProvider({ xr, host: renderer, isSecureContext: true });
  const {session} = await provider.start({mode:"immersive-vr"});
  const end = xr.last.end.bind(xr.last);
  xr.last.end = async () => { throw new Error("runtime busy"); };
  await assert.rejects(session.end(), /runtime busy/);
  assert.equal(renderer.detached, 0);
  assert.equal(xr.last.listeners.end.size, 1);
  xr.last.end = end;
  await session.end();
  assert.equal(renderer.detached, 1);
  assert.equal(session.snapshot().reason, "app");
});
