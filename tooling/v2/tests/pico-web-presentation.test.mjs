import test from "node:test";
import assert from "node:assert/strict";
import { resolvePicoWebPresentation as resolve } from "../../../examples/pico-web/presentation.mjs";

const runtime = (type, hasWindow = true) => ({
  getRuntime: () => ({ type }),
  supports: (feature) => feature === "WindowScene" && hasWindow,
});

test("SSR and ordinary browsers retain the existing inline UI", async () => {
  assert.equal(await resolve(), "inline");
  assert.equal(await resolve({ webSpatial: runtime(null), isSecureContext: true }), "inline");
});

test("PICO Web App Runtime must report the specific WindowScene capability", async () => {
  const xr = { isSessionSupported: () => assert.fail("WebXR should not be probed") };
  assert.equal(await resolve({ webSpatial: runtime("picoos"), xr, isSecureContext: true }), "webspatial-window");
  assert.equal(await resolve({ webSpatial: runtime("picoos", false) }), "inline");
  assert.equal(await resolve({ webSpatial: runtime("puppeteer") }), "inline");
  assert.equal(await resolve({ webSpatial: runtime("visionos") }), "inline");
});

test("PICO Browser can select WebXR without opting into WebSpatial or starting a session", async () => {
  const calls = [];
  const xr = {
    isSessionSupported(mode) {
      assert.equal(this, xr);
      calls.push(mode);
      return Promise.resolve(mode === "immersive-vr");
    },
    requestSession: () => assert.fail("Never request a session during detection"),
  };
  assert.equal(await resolve({ webSpatial: runtime(null), xr, isSecureContext: true }), "immersive-vr");
  assert.deepEqual(calls, ["immersive-ar", "immersive-vr"]);
});

test("a reported AR session wins and insecure browser contexts never probe WebXR", async () => {
  const xr = { isSessionSupported: mode => mode === "immersive-ar" || assert.fail("Unexpected VR probe") };
  assert.equal(await resolve({ xr, isSecureContext: true }), "immersive-ar");
  assert.equal(await resolve({ xr: { isSessionSupported: () => assert.fail("Insecure probe") }, isSecureContext: false }), "inline");
});

test("unsupported or denied probes never hide the normal page", async () => {
  const webSpatial = { getRuntime: () => { throw new Error("Incompatible SDK"); } };
  const xr = { isSessionSupported: async mode => { if (mode === "immersive-ar") throw new Error("Denied"); return false; } };
  assert.equal(await resolve({ webSpatial, xr, isSecureContext: true }), "inline");
  xr.isSessionSupported = async mode => { if (mode === "immersive-ar") throw new Error("Denied"); return true; };
  assert.equal(await resolve({ webSpatial, xr, isSecureContext: true }), "immersive-vr");
});
