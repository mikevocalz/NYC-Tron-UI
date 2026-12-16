// Contracts for @nyc-tron/spatial-android-xr.
//
// The mapping and provider tests run the real TypeScript against a fake
// native module; they prove the JS contract, not device behavior. The source
// checks tie the Kotlin module, its manifest and Gradle pins to the JS names
// and to docs/v2/android-spatial-versions.json so a rename or version bump on
// one side fails here instead of silently on a headset.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ANDROID_XR_PERMISSIONS, androidPermissionsFor, capabilitiesFromNative, modesFromNative,
  permissionStatesFromNative, sessionEventFromNative, startFallbackFromNative,
} from "../src/mapping.ts";
import { createAndroidXrProvider } from "../src/provider.ts";
import { createAndroidXrSpatialProvider, isAndroidXrModuleLinked } from "../src/index.ts";
import { JETPACK_XR_VERSIONS, NATIVE_MODULE_NAME } from "../src/native-records.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repo = resolve(root, "../..");
const read = path => readFileSync(join(root, path), "utf8");
const kotlinDir = "android/src/main/java/com/nyctron/spatialandroidxr";
const kotlin = name => read(join(kotlinDir, name));

const phone = { sdkInt: 36, featureSpatialApi: false, featureOpenXr: false, session: "skipped", capabilities: [], fullSpace: false };
const homeSpace = { sdkInt: 34, featureSpatialApi: true, featureOpenXr: true, session: "ready", capabilities: [], fullSpace: false, passthroughOpacity: 0 };
const fullSpace = {
  ...homeSpace, fullSpace: true,
  capabilities: ["app-environment", "passthrough-control", "spatial-3d-content", "spatial-audio", "spatial-ui"],
};
const panel = { id: "stage", role: "stage", anchor: "world", units: "meters", width: 1.2, height: 0.8, distance: 1.5 };

function fakeNative(overrides = {}) {
  const calls = [];
  const listeners = new Set();
  const native = {
    calls,
    emit: event => { for (const l of [...listeners]) l(event); },
    listenerCount: () => listeners.size,
    async detect() { calls.push(["detect"]); return overrides.detection ?? fullSpace; },
    async permissionStates(names) {
      calls.push(["permissionStates", names]);
      return names.map(permission => ({ permission, state: overrides.states?.[permission] ?? "prompt" }));
    },
    async requestPermissions(names) {
      calls.push(["requestPermissions", names]);
      return names.map(permission => ({ permission, state: overrides.afterRequest?.[permission] ?? "granted" }));
    },
    async startSession(mode, w, h) { calls.push(["startSession", mode, w, h]); return overrides.start ?? { fallback: null, message: null }; },
    async endSession() { calls.push(["endSession"]); },
    addListener(name, listener) {
      assert.equal(name, "session");
      listeners.add(listener);
      return { remove: () => listeners.delete(listener) };
    },
  };
  if (overrides.detectThrows) native.detect = async () => { throw new Error("binder died"); };
  return native;
}

test("a phone or non-XR emulator reports not-this-platform with no modes", () => {
  const caps = capabilitiesFromNative(phone, {});
  assert.equal(caps.available, false);
  assert.deepEqual(caps.modes, []);
  assert.equal(caps.reason, "not-this-platform");
  assert.equal(caps.details.featureXrApiSpatial, false);
});

test("an OpenXR device without the spatial API is feature-missing, not not-this-platform", () => {
  assert.equal(capabilitiesFromNative({ ...phone, featureOpenXr: true }, {}).reason, "feature-missing");
});

test("every SessionCreateResult outcome maps to an unavailable reason", () => {
  const reasonFor = session => capabilitiesFromNative({ ...homeSpace, session }, {}).reason;
  assert.equal(reasonFor("apk-required"), "runtime-missing");
  assert.equal(reasonFor("unsupported-device"), "not-this-platform");
  assert.equal(reasonFor("timed-out"), "unknown");
  assert.equal(reasonFor("failed"), "unknown");
  assert.equal(reasonFor("no-activity"), "unknown");
  assert.equal(capabilitiesFromNative({ ...homeSpace, session: "ready" }, {}).available, true);
});

test("Full Space modes come from the SceneCore capability set", () => {
  assert.deepEqual(modesFromNative(fullSpace), ["window", "volume", "immersive-vr", "immersive-ar"]);
  assert.deepEqual(modesFromNative({ ...fullSpace, capabilities: ["spatial-ui", "spatial-3d-content"] }), ["window", "volume"]);
  assert.deepEqual(modesFromNative({ ...fullSpace, capabilities: ["spatial-ui", "spatial-3d-content", "app-environment"] }), ["window", "volume", "immersive-vr"]);
  assert.deepEqual(modesFromNative({ ...fullSpace, capabilities: ["spatial-ui"] }), ["window"]);
});

test("Home Space lists Full Space modes as requestable and says they are unverified", () => {
  const caps = capabilitiesFromNative(homeSpace, {});
  assert.deepEqual(caps.modes, ["window", "volume", "immersive-vr", "immersive-ar"]);
  assert.equal(caps.details.fullSpaceVerified, false);
  assert.equal(capabilitiesFromNative(fullSpace, {}).details.fullSpaceVerified, true);
});

test("permissions map to the Android XR runtime permission names", () => {
  assert.deepEqual(androidPermissionsFor(["hand-tracking", "scene-understanding", "spatial-anchors", "camera"]),
    ["android.permission.HAND_TRACKING", "android.permission.SCENE_UNDERSTANDING_COARSE"]);
  const states = permissionStatesFromNative(["hand-tracking", "eye-tracking", "camera", "head-tracking"], [
    { permission: "android.permission.HAND_TRACKING", state: "granted" },
    { permission: "android.permission.EYE_TRACKING_COARSE", state: "denied" },
    { permission: "android.permission.HEAD_TRACKING", state: "maybe" },
  ]);
  assert.deepEqual(states, { "hand-tracking": "granted", "eye-tracking": "denied", camera: "unsupported", "head-tracking": "unsupported" });
});

test("native start results and lifecycle records map onto the contract", () => {
  assert.equal(startFallbackFromNative({ fallback: null }), null);
  assert.deepEqual(startFallbackFromNative({ fallback: "runtime-missing", message: "Requires x" }), { kind: "fallback", reason: "runtime-missing", message: "Requires x" });
  assert.equal(startFallbackFromNative({ fallback: "weird" }).reason, "start-failed");
  assert.deepEqual(sessionEventFromNative({ type: "paused", reason: "app-background" }), { type: "paused", reason: "app-background" });
  assert.deepEqual(sessionEventFromNative({ type: "lost", reason: "capability-lost" }), { type: "lost", reason: "capability-lost" });
  assert.deepEqual(sessionEventFromNative({ type: "ended", reason: "user" }), { type: "ended", reason: "user" });
  assert.equal(sessionEventFromNative({ type: "teleported" }), null);
});

test("web entry is not-this-platform, asks nothing and starts nothing", async () => {
  const provider = createAndroidXrSpatialProvider();
  assert.equal(isAndroidXrModuleLinked(), false);
  const caps = await provider.detect();
  assert.equal(caps.available, false);
  assert.equal(caps.reason, "not-this-platform");
  assert.deepEqual(await provider.requestPermissions(["hand-tracking"]), { "hand-tracking": "unsupported" });
  assert.deepEqual(await provider.start({ mode: "immersive-vr" }), { kind: "fallback", reason: "not-this-platform" });
});

test("detect failure is unavailable, never supported", async () => {
  const caps = await createAndroidXrProvider(fakeNative({ detectThrows: true })).detect();
  assert.equal(caps.available, false);
  assert.equal(caps.reason, "unknown");
  assert.match(String(caps.details.error), /binder died/);
});

test("detect reads capabilities and every permission state from the module", async () => {
  const native = fakeNative({ states: { "android.permission.HAND_TRACKING": "granted" } });
  const caps = await createAndroidXrProvider(native).detect();
  assert.equal(caps.available, true);
  assert.equal(caps.permissions["hand-tracking"], "granted");
  assert.equal(caps.permissions["spatial-anchors"], "prompt");
  assert.equal(caps.permissions.camera, "unsupported");
});

test("requestPermissions asks for each Android permission once", async () => {
  const native = fakeNative({ afterRequest: { "android.permission.SCENE_UNDERSTANDING_COARSE": "denied" } });
  const states = await createAndroidXrProvider(native).requestPermissions(["scene-understanding", "spatial-anchors", "hand-tracking"]);
  assert.deepEqual(native.calls.find(c => c[0] === "requestPermissions")[1], ["android.permission.SCENE_UNDERSTANDING_COARSE", "android.permission.HAND_TRACKING"]);
  assert.deepEqual(states, { "scene-understanding": "denied", "spatial-anchors": "denied", "hand-tracking": "granted" });
});

test("start validates the request, checks required permissions and refuses a second session", async () => {
  const native = fakeNative({ states: { "android.permission.HAND_TRACKING": "denied" } });
  const provider = createAndroidXrProvider(native);
  await assert.rejects(provider.start({ mode: "window" }), TypeError);
  const refused = await provider.start({ mode: "immersive-vr", requiredPermissions: ["hand-tracking"] });
  assert.equal(refused.reason, "permission-denied");
  assert.equal(native.calls.some(c => c[0] === "startSession"), false);

  const first = await provider.start({ mode: "window", panel });
  assert.equal(first.kind, "started");
  assert.deepEqual(native.calls.find(c => c[0] === "startSession"), ["startSession", "window", 1.2, 0.8]);
  assert.equal((await provider.start({ mode: "volume", panel })).reason, "busy");
  await first.session.end();
  assert.equal(first.session.snapshot().state, "ended");
  assert.equal((await provider.start({ mode: "volume", panel })).kind, "started");
});

test("native fallback from start passes through", async () => {
  const provider = createAndroidXrProvider(fakeNative({ start: { fallback: "mode-unsupported", message: "Full Space did not grant immersive-ar" } }));
  const result = await provider.start({ mode: "immersive-ar" });
  assert.deepEqual(result, { kind: "fallback", reason: "mode-unsupported", message: "Full Space did not grant immersive-ar" });
});

test("pause, resume and loss from the module drive the session; loss frees the provider", async () => {
  const native = fakeNative();
  const provider = createAndroidXrProvider(native);
  const { session } = await provider.start({ mode: "immersive-vr" });
  const seen = [];
  session.subscribe(s => seen.push(s.state));
  native.emit({ type: "paused", reason: "app-background" });
  native.emit({ type: "resumed", reason: null });
  native.emit({ type: "lost", reason: "capability-lost" });
  assert.deepEqual(seen, ["paused", "active", "lost"]);
  assert.equal(session.snapshot().reason, "capability-lost");
  assert.equal(native.listenerCount(), 0);
  await session.end();
  assert.equal(native.calls.filter(c => c[0] === "endSession").length, 0, "end() after loss does not touch native");
  assert.equal((await provider.start({ mode: "immersive-vr" })).kind, "started");
});

test("end() is idempotent and ends the native session once", async () => {
  const native = fakeNative();
  const { session } = await createAndroidXrProvider(native).start({ mode: "volume", panel });
  await Promise.all([session.end(), session.end()]);
  await session.end();
  assert.equal(native.calls.filter(c => c[0] === "endSession").length, 1);
  assert.equal(native.listenerCount(), 0);
});

test("Kotlin module name, records and capability names match the JS side", () => {
  const module = kotlin("NYCTronSpatialAndroidXRModule.kt");
  assert.match(module, new RegExp(`@ExpoModule\\("${NATIVE_MODULE_NAME}"\\)`));
  assert.match(module, /@Event\("session"\)/);
  for (const fn of ["detect", "permissionStates", "requestPermissions", "startSession", "endSession"]) {
    assert.match(module, new RegExp(`@JS\\s+suspend fun ${fn}\\(`), fn);
  }
  const config = JSON.parse(read("expo-module.config.json"));
  assert.equal(config.name, NATIVE_MODULE_NAME);
  assert.equal(config.android, undefined, "v2 modules stay out of the legacy android.modules list");
  const fields = file => [...kotlin(file).matchAll(/^\s+val (\w+):/gm)].map(m => m[1]);
  const ts = read("src/native-records.ts");
  for (const [file, iface] of [["SpatialDetectionRecord.kt", "NativeDetection"], ["PermissionStateRecord.kt", "NativePermissionState"],
    ["SessionStartRecord.kt", "NativeStartResult"], ["SessionEventRecord.kt", "NativeSessionEvent"]]) {
    const body = ts.slice(ts.indexOf(`interface ${iface} {`), ts.indexOf("}", ts.indexOf(`interface ${iface} {`)));
    const tsFields = [...body.matchAll(/readonly (\w+)\??:/g)].map(m => m[1]);
    assert.deepEqual(fields(file).sort(), tsFields.sort(), file);
  }
  const wire = kotlin("SpatialCapability+wireName.kt");
  for (const name of ["spatial-ui", "spatial-3d-content", "passthrough-control", "app-environment"]) assert.ok(wire.includes(`"${name}"`), name);
});

test("manifest, permission allowlist and system features use the Jetpack XR constant strings", () => {
  const manifest = read("android/src/main/AndroidManifest.xml");
  const declared = [...manifest.matchAll(/uses-permission android:name="([^"]+)"/g)].map(m => m[1]);
  const mapped = new Set(Object.values(ANDROID_XR_PERMISSIONS).filter(Boolean));
  assert.deepEqual([...mapped].sort(), [...new Set(declared)].sort(), "every mapped permission is declared and nothing else");
  const gate = kotlin("XrPermissionGate.kt");
  for (const name of declared) assert.ok(gate.includes(`"${name}"`), `${name} is in the request allowlist`);
  assert.match(manifest, /android\.software\.xr\.api\.spatial" android:required="false"/);
  const features = kotlin("XrSystemFeatures.kt");
  assert.ok(features.includes('"android.software.xr.api.spatial"'));
  assert.ok(features.includes('"android.software.xr.api.openxr"'));
});

test("Gradle pins, the JS version table and the versions doc agree", () => {
  const gradle = read("android/build.gradle");
  const pinned = Object.fromEntries([...gradle.matchAll(/implementation "(androidx\.xr\.[^:]+:[^:]+):([^"]+)"/g)].map(m => [m[1], m[2]]));
  assert.deepEqual(pinned, { ...JETPACK_XR_VERSIONS });
  assert.match(gradle, /v2 true/);
  const doc = JSON.parse(readFileSync(join(repo, "docs/v2/android-spatial-versions.json"), "utf8"));
  for (const [artifact, version] of Object.entries(JETPACK_XR_VERSIONS)) assert.equal(doc.resolved[artifact].version, version, artifact);
});

test("the web entry imports no native module", () => {
  const index = read("src/index.ts");
  assert.doesNotMatch(index, /from "(expo|react-native)"/);
  for (const file of ["mapping.ts", "provider.ts", "native-records.ts"]) assert.doesNotMatch(read(join("src", file)), /from "(expo|react-native)"/, file);
  assert.ok(readdirSync(join(root, "src")).includes("index.native.ts"));
});
