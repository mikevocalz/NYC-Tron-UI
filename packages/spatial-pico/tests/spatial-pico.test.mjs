// @nyc-tron/spatial-pico: mapping, providers over a fake native module, the
// Gradle text the config plugin writes, and name parity between the JS, Kotlin,
// JNI and CMake sides. None of this runs on a device or headset.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chooseSpatialProvider } from "@nyc-tron/core/spatial-provider";
import {
  androidPermissionsFor, isPicoOpenXrRuntime, mapPicoOpenXrCapabilities, mapPicoOs6Capabilities,
  passthroughExtensions, permissionStatesFor, unlinkedCapabilities,
} from "../src/mapping.ts";
import { createPicoOpenXrProvider, createPicoOs6Provider, createPicoProviders } from "../src/provider.ts";
import { NATIVE_MODULE_NAME } from "../src/native.ts";
import {
  APP_MARKER, ROOT_MARKER, appendOnce, picoAppGradleBlock, picoComposeForks, picoRootGradleBlock,
} from "../src/plugin/gradle.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = path => readFileSync(join(root, path), "utf8");

const noOpenXr = {
  loaderInit: "XR_SUCCESS", enumerate: "XR_ERROR_RUNTIME_UNAVAILABLE", extensions: [], createInstance: "",
  runtimeName: "", runtimeVersion: "", getSystem: "", systemName: "", vendorId: 0, blendModes: [],
};
const picoOpenXr = {
  loaderInit: "XR_SUCCESS", enumerate: "XR_SUCCESS",
  extensions: ["XR_KHR_android_create_instance", "XR_KHR_opengl_es_enable", "XR_BD_controller_interaction", "XR_FB_passthrough"],
  createInstance: "XR_SUCCESS", runtimeName: "Pico OpenXR runtime", runtimeVersion: "5.13.0", getSystem: "XR_SUCCESS",
  systemName: "PICO 4 Ultra", vendorId: 42, blendModes: ["XR_ENVIRONMENT_BLEND_MODE_OPAQUE"],
};
const phone = { sdkStatus: "not-spatial-platform", sdkError: "", sdkVersion: "6.2.8", spaceState: "", containerType: "", containerError: "", containerName: "", hasActivity: true, openXr: noOpenXr };
const os6 = { ...phone, sdkStatus: "spatial-platform", spaceState: "shared", containerType: "window", containerName: "main" };
const panel = { id: "main", role: "stage", anchor: "app-window", units: "meters", width: 1.2, height: 0.8, distance: 1.5 };

function fakeNative(detection, { grants = {}, openAccepted = true } = {}) {
  const calls = [];
  const listeners = new Set();
  const states = permissions => permissions.map(permission => ({ permission, state: grants[permission] ?? "prompt" }));
  const window = (accepted, error = "") => ({
    accepted, error, containerName: "main", requestedWidthPx: 1200, requestedHeightPx: 800, currentWidthPx: 1000, currentHeightPx: 700,
  });
  return {
    calls,
    fire: event => { for (const l of [...listeners]) l({ reason: "", widthPx: 0, heightPx: 0, widthMeters: 0, heightMeters: 0, ...event }); },
    listenerCount: () => listeners.size,
    module: {
      detect: async () => { calls.push(["detect"]); return detection; },
      permissionStates: async p => states(p),
      requestPermissions: async p => { calls.push(["requestPermissions", p]); return states(p); },
      openWindow: async (w, h) => { calls.push(["openWindow", w, h]); return window(openAccepted, openAccepted ? "" : "NOT_IN_WINDOW_CONTAINER"); },
      resizeWindow: async (w, h) => { calls.push(["resizeWindow", w, h]); return window(true); },
      closeWindow: async () => { calls.push(["closeWindow"]); return window(true); },
      addListener: (_name, listener) => { listeners.add(listener); return { remove: () => listeners.delete(listener) }; },
    },
  };
}

test("permission mapping uses PICO runtime grants and dedupes SPATIAL_DATA", () => {
  assert.deepEqual(androidPermissionsFor(["hand-tracking", "scene-understanding", "spatial-anchors", "head-tracking"]),
    ["com.picovr.permission.HAND_TRACKING", "com.picovr.permission.SPATIAL_DATA"]);
  const states = permissionStatesFor(["hand-tracking", "spatial-anchors", "head-tracking", "eye-tracking"], [
    { permission: "com.picovr.permission.HAND_TRACKING", state: "denied" },
    { permission: "com.picovr.permission.SPATIAL_DATA", state: "granted" },
    { permission: "com.picovr.permission.EYE_TRACKING", state: "undeclared" },
  ]);
  assert.deepEqual(states, { "hand-tracking": "denied", "spatial-anchors": "granted", "head-tracking": "unsupported", "eye-tracking": "unsupported" });
});

test("OS 6 capabilities come only from the SDK's own platform report", () => {
  assert.deepEqual(mapPicoOs6Capabilities({ ...phone, sdkStatus: "not-linked", sdkVersion: "" }, {}).reason, "runtime-missing");
  assert.equal(mapPicoOs6Capabilities({ ...phone, sdkStatus: "check-failed", sdkError: "NoClassDefFoundError" }, {}).reason, "unknown");
  assert.equal(mapPicoOs6Capabilities(phone, {}).reason, "not-this-platform");
  const stage = mapPicoOs6Capabilities({ ...os6, containerType: "stage" }, {});
  assert.deepEqual([stage.available, stage.reason], [false, "feature-missing"]);
  assert.equal(mapPicoOs6Capabilities({ ...os6, spaceState: "full" }, {}).reason, "feature-missing");
  // OS 6 emulator: the OS made a WindowContainer but the SDK registry is empty.
  assert.deepEqual(mapPicoOs6Capabilities({ ...os6, containerType: "none" }, {}).modes, ["window"]);
  const caps = mapPicoOs6Capabilities(os6, { "hand-tracking": "prompt" });
  assert.deepEqual([caps.available, caps.modes, caps.platform], [true, ["window"], "pico-os6"]);
  assert.equal(caps.details.spaceState, "shared");
});

test("OpenXR capabilities need a PICO runtime and an HMD system; AR needs passthrough", () => {
  assert.equal(mapPicoOpenXrCapabilities({ ...noOpenXr, loaderInit: "LIBRARY_LOAD_FAILED: x" }, {}).reason, "runtime-missing");
  assert.equal(mapPicoOpenXrCapabilities(noOpenXr, {}).reason, "runtime-missing");
  const quest = { ...picoOpenXr, runtimeName: "Oculus", extensions: ["XR_KHR_android_create_instance", "XR_FB_passthrough"] };
  assert.equal(isPicoOpenXrRuntime(quest), false);
  assert.equal(mapPicoOpenXrCapabilities(quest, {}).reason, "not-this-platform");
  assert.equal(mapPicoOpenXrCapabilities({ ...picoOpenXr, getSystem: "XR_ERROR_FORM_FACTOR_UNAVAILABLE" }, {}).reason, "feature-missing");
  // OS 6 emulator, 2D activity: "current activity is not marked as an xr app".
  assert.equal(mapPicoOpenXrCapabilities({ ...picoOpenXr, createInstance: "XR_ERROR_VALIDATION_FAILURE", getSystem: "" }, {}).reason, "feature-missing");
  assert.deepEqual(mapPicoOpenXrCapabilities(picoOpenXr, {}).modes, ["immersive-vr", "immersive-ar"]);
  const vrOnly = { ...picoOpenXr, extensions: picoOpenXr.extensions.filter(e => e !== "XR_FB_passthrough") };
  assert.deepEqual(passthroughExtensions(vrOnly), []);
  assert.deepEqual(mapPicoOpenXrCapabilities(vrOnly, {}).modes, ["immersive-vr"]);
  // Vendor extension alone identifies the runtime; the device model is never read.
  assert.equal(isPicoOpenXrRuntime({ ...picoOpenXr, runtimeName: "" }), true);
});

test("web entry and an unlinked module stay inline", async () => {
  assert.equal(unlinkedCapabilities("pico-os6", "web").reason, "not-this-platform");
  const { ordered } = createPicoProviders({ native: null, entry: "web" });
  const choice = await chooseSpatialProvider(ordered, "window");
  assert.equal(choice.provider, null);
  assert.equal(choice.fallbackReason, "not-this-platform");
  const os6Provider = createPicoOs6Provider({ native: null, entry: "native" });
  assert.equal((await os6Provider.detect()).reason, "runtime-missing");
  const result = await os6Provider.start({ mode: "window", panel });
  assert.deepEqual(result, { kind: "fallback", reason: "runtime-missing" });
});

test("a phone reports not-this-platform and never opens a window", async () => {
  const fake = fakeNative(phone);
  const { ordered, os6: provider } = createPicoProviders({ native: fake.module, entry: "native" });
  const choice = await chooseSpatialProvider(ordered, "window");
  assert.equal(choice.fallbackReason, "not-this-platform");
  assert.deepEqual(await provider.start({ mode: "window", panel }), { kind: "fallback", reason: "not-this-platform" });
  assert.equal(fake.calls.some(c => c[0] === "openWindow"), false);
});

test("OS 6 window session: open, live resize, lifecycle, end", async () => {
  const fake = fakeNative(os6);
  const provider = createPicoOs6Provider({ native: fake.module, entry: "native" });
  assert.equal((await provider.detect()).available, true);
  assert.deepEqual(await provider.start({ mode: "immersive-vr" }), { kind: "fallback", reason: "mode-unsupported" });
  const started = await provider.start({ mode: "window", panel });
  assert.equal(started.kind, "started");
  const session = started.session;
  assert.equal(session.snapshot().state, "active");
  assert.deepEqual(fake.calls.find(c => c[0] === "openWindow"), ["openWindow", 1.2, 0.8]);
  assert.deepEqual(await provider.start({ mode: "window", panel }), { kind: "fallback", reason: "busy" });

  const sizes = [];
  provider.onWindowResized(size => sizes.push(size));
  assert.deepEqual(await provider.resizeWindow({ width: 0.6, height: 0.4 }), { kind: "requested", widthPx: 1200, heightPx: 800 });
  fake.fire({ type: "resized", widthPx: 600, heightPx: 400, widthMeters: 0.6, heightMeters: 0.4 });
  assert.deepEqual(sizes, [{ widthPx: 600, heightPx: 400, widthMeters: 0.6, heightMeters: 0.4 }]);
  await assert.rejects(provider.resizeWindow({ width: -1, height: 1 }), /positive meters/);

  const states = [];
  session.subscribe(s => states.push([s.state, s.reason]));
  fake.fire({ type: "paused", reason: "hidden" });
  fake.fire({ type: "resumed" });
  fake.fire({ type: "paused", reason: "app-background" });
  fake.fire({ type: "resumed" });
  assert.deepEqual(states, [["paused", "hidden"], ["active", undefined], ["paused", "app-background"], ["active", undefined]]);

  await session.end();
  await session.end();
  assert.equal(fake.calls.filter(c => c[0] === "closeWindow").length, 1);
  assert.equal(session.snapshot().state, "ended");
  assert.equal(fake.listenerCount(), 0);
  assert.deepEqual(await provider.resizeWindow({ width: 1, height: 1 }), { kind: "rejected", reason: "NO_WINDOW_SESSION" });
});

test("OS 6 lost activity ends the session and frees the provider", async () => {
  const fake = fakeNative(os6);
  const provider = createPicoOs6Provider({ native: fake.module, entry: "native" });
  const { session } = await provider.start({ mode: "window", panel });
  fake.fire({ type: "lost", reason: "activity-destroyed" });
  assert.deepEqual([session.snapshot().state, session.snapshot().reason], ["lost", "activity-destroyed"]);
  assert.equal((await provider.start({ mode: "window", panel })).kind, "started");
});

test("an SDK refusal is a fallback, not a session", async () => {
  const fake = fakeNative(os6, { openAccepted: false });
  const provider = createPicoOs6Provider({ native: fake.module, entry: "native" });
  const result = await provider.start({ mode: "window", panel });
  assert.deepEqual(result, { kind: "fallback", reason: "start-failed", message: "NOT_IN_WINDOW_CONTAINER" });
  assert.equal(fake.listenerCount(), 0);
});

test("required permissions are requested at start; a denial keeps the app inline", async () => {
  const fake = fakeNative(os6, { grants: { "com.picovr.permission.HAND_TRACKING": "denied" } });
  const provider = createPicoOs6Provider({ native: fake.module, entry: "native" });
  const result = await provider.start({ mode: "window", panel, requiredPermissions: ["hand-tracking"] });
  assert.deepEqual(result, { kind: "fallback", reason: "permission-denied", message: "hand-tracking" });
  assert.deepEqual(fake.calls.find(c => c[0] === "requestPermissions"), ["requestPermissions", ["com.picovr.permission.HAND_TRACKING"]]);
  assert.equal(fake.calls.some(c => c[0] === "openWindow"), false);
});

test("OpenXR provider hands rendering to the app's immersive host", async () => {
  const detection = { ...phone, openXr: picoOpenXr };
  const noHost = createPicoOpenXrProvider({ native: fakeNative(detection).module, entry: "native" });
  const caps = await noHost.detect();
  assert.deepEqual([caps.available, caps.details.immersiveHost], [true, false]);
  const fallback = await noHost.start({ mode: "immersive-vr" });
  assert.deepEqual([fallback.kind, fallback.reason], ["fallback", "start-failed"]);

  const log = [];
  let lost;
  const host = {
    enter: async mode => { log.push(["enter", mode]); },
    exit: async () => { log.push(["exit"]); },
    onLost: listener => { lost = listener; return () => { lost = undefined; }; },
  };
  const provider = createPicoOpenXrProvider({ native: fakeNative(detection).module, entry: "native", immersiveHost: host });
  assert.deepEqual(await provider.start({ mode: "window", panel }), { kind: "fallback", reason: "mode-unsupported" });
  const started = await provider.start({ mode: "immersive-ar" });
  assert.equal(started.kind, "started");
  assert.deepEqual(await provider.start({ mode: "immersive-vr" }), { kind: "fallback", reason: "busy" });
  lost("tracking-lost");
  assert.deepEqual([started.session.snapshot().state, started.session.snapshot().reason], ["lost", "tracking-lost"]);
  const again = await provider.start({ mode: "immersive-vr" });
  await again.session.end();
  assert.deepEqual(log, [["enter", "immersive-ar"], ["enter", "immersive-vr"], ["exit"]]);

  const failing = createPicoOpenXrProvider({ native: fakeNative(detection).module, entry: "native",
    immersiveHost: { enter: async () => { throw new Error("Viro scene failed"); }, exit: async () => {} } });
  assert.deepEqual(await failing.start({ mode: "immersive-vr" }), { kind: "fallback", reason: "start-failed", message: "Viro scene failed" });
});

test("OS 6 is chosen before OpenXR when both report support", async () => {
  const fake = fakeNative({ ...os6, openXr: picoOpenXr });
  const { ordered } = createPicoProviders({ native: fake.module, entry: "native" });
  assert.equal((await chooseSpatialProvider(ordered, "window")).provider.platform, "pico-os6");
  assert.equal((await chooseSpatialProvider(ordered, "immersive-vr")).provider.platform, "pico-openxr");
});

test("a detect that throws is unavailable, never supported", async () => {
  const module = { ...fakeNative(os6).module, detect: async () => { throw new Error("binder died"); } };
  const caps = await createPicoOs6Provider({ native: module, entry: "native" }).detect();
  assert.deepEqual([caps.available, caps.reason, caps.details.error], [false, "unknown", "binder died"]);
});

test("Gradle rules substitute every forked module and align the rest to 1.10.4", () => {
  const block = picoRootGradleBlock();
  for (const [from, to] of Object.entries(picoComposeForks)) {
    assert.match(block, new RegExp(`substitute module\\('${from}'\\) using module\\('${to}:2\\.1\\.2'\\)`));
  }
  assert.match(block, /details\.useVersion '1\.10\.4'/);
  assert.match(block, /includeGroupByRegex 'com\[\.\]pico\[\.\]spatial/);
  assert.match(picoAppGradleBlock(), /implementation 'com\.pico\.spatial\.ui:platform:6\.2\.8'/);
  const once = appendOnce("android {}\n", block, ROOT_MARKER);
  assert.equal(appendOnce(once, block, ROOT_MARKER), once);
  assert.equal(appendOnce("x", picoAppGradleBlock(), APP_MARKER).split(APP_MARKER).length, 2);
});

test("JS, Kotlin, JNI and CMake agree on names", () => {
  const kotlin = read("android/src/main/java/com/nyctron/spatialpico/NYCTronSpatialPicoModule.kt");
  assert.match(kotlin, new RegExp(`@ExpoModule\\("${NATIVE_MODULE_NAME}"\\)`));
  for (const fn of ["detect", "permissionStates", "requestPermissions", "openWindow", "resizeWindow", "closeWindow"]) {
    assert.match(kotlin, new RegExp(`@JS\\s+suspend fun ${fn}\\(`), fn);
  }
  assert.match(kotlin, /@Event\("session"\)/);
  assert.match(read("android/src/main/cpp/OpenXrProbeJni.cpp"), /Java_com_nyctron_spatialpico_OpenXrRuntimeProbe_nativeProbe/);
  assert.match(read("android/src/main/java/com/nyctron/spatialpico/OpenXrRuntimeProbe.kt"), /System\.loadLibrary\("nyctronspatialpico"\)/);
  assert.match(read("android/CMakeLists.txt"), /add_library\(nyctronspatialpico SHARED/);
  const gradle = read("android/build.gradle");
  assert.match(gradle, /openxr_loader_for_android:1\.1\.65/);
  assert.match(gradle, /compileOnly\('com\.pico\.spatial\.ui:platform:6\.2\.8'\)/);
  assert.doesNotMatch(gradle, /implementation[^\n]*com\.pico\.spatial/);
});

test("the web entry imports no native code", () => {
  const web = read("src/index.ts") + read("src/shared.ts") + read("src/provider.ts") + read("src/mapping.ts");
  assert.doesNotMatch(web, /from "react-native"|from "expo"|expoV2/);
});

test("the native entry finds the module where expo-modules-core 58.2 registers it", () => {
  // On an API 36 emulator with expo-modules-core 58.2.1, globalThis.expoV2 is
  // undefined and the v2 module sits on globalThis.expo.modules.
  const native = read("src/index.native.ts");
  assert.match(native, /requireOptionalNativeModule<PicoNativeModule>\(NATIVE_MODULE_NAME\)/);
  assert.match(native, /expoV2\?\.modules\?\.\[NATIVE_MODULE_NAME\]/);
});

test("release builds keep the SDK classes the runtime looks up by name", () => {
  const rules = read("android/consumer-rules.pro");
  const runtime = read("android/src/main/java/com/nyctron/spatialpico/PicoSpatialSdkRuntime.kt");
  for (const name of runtime.matchAll(/"(com\.pico\.spatial\.[\w.]+)"/g)) {
    assert.match(rules, new RegExp(`-keep class ${name[1].replaceAll(".", "\\.")} `), name[1]);
  }
  assert.match(read("android/build.gradle"), /consumerProguardFiles 'consumer-rules\.pro'/);
  assert.match(rules, /OpenXrRuntimeProbe \{ native <methods>; \}/);
});
