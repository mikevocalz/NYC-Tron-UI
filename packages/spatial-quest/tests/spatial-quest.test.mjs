// @nyc-tron/spatial-quest: pure helpers, the provider driven by a fake native
// module, the config plugin's manifest/Gradle edits, and source contracts
// between the TypeScript, Kotlin and C++ halves. None of this is a headset
// run; docs/v2/spatial-quest.md lists the device test that remains.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { questCapabilities } from "../src/capabilities.ts";
import { permissionState, questPermissionStates, questPermissions, androidPermissionNames, factFor } from "../src/permissions.ts";
import { xrResultName } from "../src/openxr.ts";
import { createQuestSpatialProvider, notThisPlatformQuestProvider, isQuestWindowSession } from "../src/provider.ts";
import { NATIVE_MODULE_NAME, QUEST_PANEL_COMPONENT } from "../src/native-contract.ts";
import { applyQuestManifest, applyQuestAppBuildGradle, horizonCoreKeepsHeadtrackingRequired, questManifestPermissions, PANEL_CONFIG_CHANGES } from "../src/plugin.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = path => readFileSync(join(root, path), "utf8");
const kotlin = name => read(`android/src/main/java/com/nyctron/spatialquest/${name}`);

const phone = Object.freeze({
  horizonOs: false, featureHorizonOs: false, featureStandaloneVr: false, featureHeadTracking: false,
  metaVrSdkVersion: null, horizonOsDisplayName: null, panelActivityDeclared: true, androidSdkInt: 36,
});
const quest = Object.freeze({
  horizonOs: true, featureHorizonOs: true, featureStandaloneVr: true, featureHeadTracking: true,
  metaVrSdkVersion: 207, horizonOsDisplayName: "v207", panelActivityDeclared: true, androidSdkInt: 34,
});
const runtime = Object.freeze({ loaderLoaded: true, result: 0, extensions: ["XR_FB_passthrough", "XR_EXT_hand_tracking", "XR_KHR_android_create_instance"] });
const fact = (name, over = {}) => ({ name, declared: true, granted: false, requestedBefore: false, showRationale: false, ...over });
const panel = { id: "inspector", role: "inspector", anchor: "app-window", units: "meters", width: 0.8, height: 0.5, distance: 1 };

// ---------- capabilities ----------

test("a phone reports not-this-platform and never a mode", () => {
  const caps = questCapabilities({ signals: phone, openXr: null, permissionFacts: [], immersiveHost: true });
  assert.equal(caps.available, false);
  assert.equal(caps.reason, "not-this-platform");
  assert.deepEqual(caps.modes, []);
  assert.equal(caps.details.horizonOs, false);
});

test("no linked module is runtime-missing, not supported", () => {
  const caps = questCapabilities({ signals: null, openXr: null, permissionFacts: [], immersiveHost: false });
  assert.equal(caps.available, false);
  assert.equal(caps.reason, "runtime-missing");
});

test("Horizon OS with a runtime and a host reports window, immersive-vr and immersive-ar", () => {
  const caps = questCapabilities({ signals: quest, openXr: runtime, permissionFacts: [], immersiveHost: true });
  assert.equal(caps.available, true);
  assert.deepEqual(caps.modes, ["window", "immersive-vr", "immersive-ar"]);
  assert.equal(caps.details.openXrResult, "XR_SUCCESS");
  assert.equal(caps.details.XR_FB_passthrough, true);
  assert.equal(caps.details.metaVrSdkVersion, 207);
});

test("immersive modes need the app's host", () => {
  const caps = questCapabilities({ signals: quest, openXr: runtime, permissionFacts: [], immersiveHost: false });
  assert.deepEqual(caps.modes, ["window"]);
});

test("immersive-ar needs XR_FB_passthrough from the runtime", () => {
  const caps = questCapabilities({ signals: quest, openXr: { ...runtime, extensions: ["XR_EXT_hand_tracking"] }, permissionFacts: [], immersiveHost: true });
  assert.deepEqual(caps.modes, ["window", "immersive-vr"]);
});

test("a failed probe leaves only the window and names the XrResult", () => {
  const caps = questCapabilities({ signals: quest, openXr: { loaderLoaded: true, result: -51, extensions: [] }, permissionFacts: [], immersiveHost: true });
  assert.deepEqual(caps.modes, ["window"]);
  assert.equal(caps.details.openXrResult, "XR_ERROR_RUNTIME_UNAVAILABLE");
});

test("nothing usable on Horizon OS is unavailable with a reason", () => {
  const caps = questCapabilities({ signals: { ...quest, panelActivityDeclared: false }, openXr: null, permissionFacts: [], immersiveHost: true });
  assert.equal(caps.available, false);
  assert.equal(caps.reason, "runtime-missing");
  const noHost = questCapabilities({ signals: { ...quest, panelActivityDeclared: false }, openXr: runtime, permissionFacts: [], immersiveHost: false });
  assert.equal(noHost.reason, "feature-missing");
});

test("XrResult names come from the 1.1.65 registry", () => {
  assert.equal(xrResultName(0), "XR_SUCCESS");
  assert.equal(xrResultName(-51), "XR_ERROR_RUNTIME_UNAVAILABLE");
  assert.equal(xrResultName(-999), "XrResult(-999)");
});

// ---------- permissions ----------

test("permission states: unsupported, prompt, granted, denied for good", () => {
  assert.equal(permissionState(undefined), "unsupported");
  assert.equal(permissionState(fact("x", { declared: false })), "unsupported");
  assert.equal(permissionState(fact("x")), "prompt");
  assert.equal(permissionState(fact("x", { granted: true })), "granted");
  // Denied once: Android still lets the app ask.
  assert.equal(permissionState(fact("x", { requestedBefore: true, showRationale: true })), "prompt");
  // Denied for good, or revoked in Settings.
  assert.equal(permissionState(fact("x", { requestedBefore: true })), "denied");
  // Right after the dialog, anything not granted is a denial.
  assert.equal(permissionState(fact("x"), true), "denied");
});

test("the declared alternative wins: eye tracking and camera have two names", () => {
  const facts = [fact("com.oculus.permission.EYE_TRACKING", { declared: false }), fact("horizonos.permission.EYE_TRACKING", { granted: true })];
  assert.equal(factFor("eye-tracking", facts)?.name, "horizonos.permission.EYE_TRACKING");
  assert.equal(questPermissionStates(["eye-tracking"], facts, true)["eye-tracking"], "granted");
});

test("head tracking follows the system feature, not a permission", () => {
  assert.equal(questPermissionStates(["head-tracking"], [], true)["head-tracking"], "granted");
  assert.equal(questPermissionStates(["head-tracking"], [], false)["head-tracking"], "unsupported");
  assert.deepEqual(androidPermissionNames(["head-tracking"]), []);
});

test("every contract permission has a Quest mapping", () => {
  assert.deepEqual([...questPermissions].sort(), ["camera", "eye-tracking", "hand-tracking", "head-tracking", "scene-understanding", "spatial-anchors"]);
  assert.deepEqual(androidPermissionNames(["hand-tracking", "scene-understanding"]), ["com.oculus.permission.HAND_TRACKING", "com.oculus.permission.USE_SCENE"]);
});

// ---------- provider with a fake native module ----------

function fakeNative({ signals = quest, probe = runtime, facts = [], openPanel = true } = {}) {
  const listeners = { panel: new Set(), app: new Set() };
  const calls = { probe: 0, open: [], close: [], request: [] };
  const native = {
    readSignals: () => signals,
    probeOpenXr: async () => { calls.probe++; return probe; },
    permissionFacts: names => names.map(n => facts.find(f => f.name === n) ?? fact(n, { declared: false })),
    requestPermissions: async names => { calls.request.push(names); return names.map(n => facts.find(f => f.name === n) ?? fact(n, { declared: false })); },
    openPanel: async request => { calls.open.push(request); return openPanel; },
    closePanel: async id => { calls.close.push(id); queueMicrotask(() => send("panel", { sessionId: id, type: "closed", reason: "app" })); return true; },
    addListener(event, listener) { listeners[event].add(listener); return { remove: () => listeners[event].delete(listener) }; },
  };
  const send = (event, payload) => { for (const l of [...listeners[event]]) l(payload); };
  return { native, calls, send, listeners };
}

function fakeHost({ fail = false } = {}) {
  const exits = new Set();
  const host = {
    entered: [], exited: 0,
    enter: async mode => { host.entered.push(mode); if (fail) throw new Error("VRActivity did not start"); },
    exit: async () => { host.exited++; },
    onExit: cb => { exits.add(cb); return () => exits.delete(cb); },
    userExit: () => { for (const cb of [...exits]) cb(); },
    listenerCount: () => exits.size,
  };
  return host;
}

test("detect skips the OpenXR probe off Horizon OS", async () => {
  const { native, calls } = fakeNative({ signals: phone });
  const caps = await createQuestSpatialProvider(native).detect();
  assert.equal(caps.reason, "not-this-platform");
  assert.equal(calls.probe, 0);
});

test("start on a phone falls back with not-this-platform and opens nothing", async () => {
  const { native, calls } = fakeNative({ signals: phone });
  const result = await createQuestSpatialProvider(native).start({ mode: "window", panel });
  assert.deepEqual(result, { kind: "fallback", reason: "not-this-platform" });
  assert.equal(calls.open.length, 0);
});

test("a caller bug throws instead of reading as a device limit", async () => {
  const { native } = fakeNative();
  await assert.rejects(createQuestSpatialProvider(native).start({ mode: "window" }), TypeError);
  await assert.rejects(notThisPlatformQuestProvider({}).start({ mode: "window" }), TypeError);
});

test("window session: panel lifecycle maps to the contract, focus is not a pause", async () => {
  const { native, calls, send, listeners } = fakeNative();
  const provider = createQuestSpatialProvider(native);
  const result = await provider.start({ mode: "window", panel });
  assert.equal(result.kind, "started");
  const session = result.session;
  assert.ok(isQuestWindowSession(session));
  assert.deepEqual(calls.open[0], { sessionId: session.id, panelId: "inspector", role: "inspector" });
  const states = [];
  session.subscribe(s => states.push(s.state));
  const focus = [];
  session.onFocusChange(f => focus.push(f));

  send("panel", { sessionId: "someone-else", type: "created" });
  assert.equal(session.snapshot().state, "starting");
  send("panel", { sessionId: session.id, type: "created" });
  send("panel", { sessionId: session.id, type: "focus" });
  send("panel", { sessionId: session.id, type: "blur" });
  assert.equal(session.snapshot().state, "active");
  assert.deepEqual(focus, [true, false]);
  send("panel", { sessionId: session.id, type: "paused" });
  assert.deepEqual(session.snapshot(), { id: session.id, platform: "quest", mode: "window", state: "paused", reason: "hidden" });
  send("panel", { sessionId: session.id, type: "resumed" });
  send("app", { type: "background" });
  assert.equal(session.snapshot().reason, "app-background");
  send("app", { type: "foreground" });
  assert.equal(session.snapshot().state, "active");

  assert.equal((await provider.start({ mode: "window", panel })).reason, "busy");
  send("panel", { sessionId: session.id, type: "closed", reason: "user" });
  assert.deepEqual(session.snapshot(), { id: session.id, platform: "quest", mode: "window", state: "ended", reason: "user" });
  assert.equal(listeners.panel.size, 0);
  assert.equal(listeners.app.size, 0);
  assert.deepEqual(states, ["active", "paused", "active", "paused", "active", "ended"]);
  // Not busy any more.
  assert.equal((await provider.start({ mode: "window", panel })).kind, "started");
});

test("ending a window session closes the panel and reports ended/app", async () => {
  const { native, calls, send } = fakeNative();
  const result = await createQuestSpatialProvider(native).start({ mode: "window", panel });
  send("panel", { sessionId: result.session.id, type: "created" });
  await result.session.end();
  await result.session.end();
  assert.deepEqual(calls.close, [result.session.id]);
  assert.equal(result.session.snapshot().state, "ended");
  assert.equal(result.session.snapshot().reason, "app");
});

test("a destroyed panel is lost; a failed launch is a start-failed fallback", async () => {
  const { native, send } = fakeNative();
  const provider = createQuestSpatialProvider(native);
  const result = await provider.start({ mode: "window", panel });
  send("panel", { sessionId: result.session.id, type: "destroyed" });
  assert.equal(result.session.snapshot().state, "lost");
  const failed = createQuestSpatialProvider(fakeNative({ openPanel: false }).native);
  const fallback = await failed.start({ mode: "window", panel });
  assert.equal(fallback.kind, "fallback");
  assert.equal(fallback.reason, "start-failed");
  assert.equal((await failed.start({ mode: "window", panel })).reason, "start-failed", "a failed launch does not leave the provider busy");
});

test("required permissions block start until granted", async () => {
  const hand = "com.oculus.permission.HAND_TRACKING";
  const { native } = fakeNative({ facts: [fact(hand)] });
  const result = await createQuestSpatialProvider(native).start({ mode: "window", panel, requiredPermissions: ["hand-tracking"] });
  assert.equal(result.kind, "fallback");
  assert.equal(result.reason, "permission-denied");
  const granted = fakeNative({ facts: [fact(hand, { granted: true })] });
  assert.equal((await createQuestSpatialProvider(granted.native).start({ mode: "window", panel, requiredPermissions: ["hand-tracking"] })).kind, "started");
});

test("requestPermissions asks only on Horizon OS and reports a refusal as denied", async () => {
  const hand = "com.oculus.permission.HAND_TRACKING";
  const { native, calls } = fakeNative({ facts: [fact(hand)] });
  assert.deepEqual(await createQuestSpatialProvider(native).requestPermissions(["hand-tracking", "head-tracking"]), { "hand-tracking": "denied", "head-tracking": "granted" });
  assert.deepEqual(calls.request, [[hand]]);
  const onPhone = fakeNative({ signals: phone });
  assert.deepEqual(await createQuestSpatialProvider(onPhone.native).requestPermissions(["hand-tracking"]), { "hand-tracking": "unsupported" });
  assert.equal(onPhone.calls.request.length, 0);
});

test("immersive without a host falls back and says why", async () => {
  const { native } = fakeNative();
  const result = await createQuestSpatialProvider(native).start({ mode: "immersive-vr" });
  assert.equal(result.reason, "mode-unsupported");
  assert.match(result.message, /immersiveHost/);
});

test("immersive with the Viro host: enter, app lifecycle, user exit", async () => {
  const { native, send, listeners } = fakeNative();
  const host = fakeHost();
  const result = await createQuestSpatialProvider(native, { immersiveHost: host }).start({ mode: "immersive-ar" });
  assert.equal(result.kind, "started");
  assert.deepEqual(host.entered, ["immersive-ar"]);
  assert.equal(result.session.snapshot().state, "active");
  send("app", { type: "background" });
  assert.equal(result.session.snapshot().state, "paused");
  send("app", { type: "foreground" });
  host.userExit();
  assert.equal(result.session.snapshot().state, "ended");
  assert.equal(result.session.snapshot().reason, "user");
  assert.equal(host.listenerCount(), 0);
  assert.equal(listeners.app.size, 0);
  assert.equal(host.exited, 0, "a user exit does not call exit() again");
});

test("immersive end() calls the host's exit once; a failed enter is start-failed", async () => {
  const host = fakeHost();
  const result = await createQuestSpatialProvider(fakeNative().native, { immersiveHost: host }).start({ mode: "immersive-vr" });
  await Promise.all([result.session.end(), result.session.end()]);
  assert.equal(host.exited, 1);
  assert.equal(result.session.snapshot().reason, "app");
  const failing = fakeHost({ fail: true });
  const provider = createQuestSpatialProvider(fakeNative().native, { immersiveHost: failing });
  const fallback = await provider.start({ mode: "immersive-vr" });
  assert.deepEqual(fallback, { kind: "fallback", reason: "start-failed", message: "VRActivity did not start" });
  assert.equal(failing.listenerCount(), 0);
});

test("the web/iOS provider never reports Quest support", async () => {
  const provider = notThisPlatformQuestProvider({ web: true });
  assert.equal((await provider.detect()).reason, "not-this-platform");
  assert.deepEqual(await provider.requestPermissions(["hand-tracking"]), { "hand-tracking": "unsupported" });
  assert.deepEqual(await provider.start({ mode: "immersive-vr" }), { kind: "fallback", reason: "not-this-platform" });
});

// ---------- config plugin ----------

const baseManifest = () => ({
  manifest: { $: { "xmlns:android": "http://schemas.android.com/apk/res/android" }, application: [{ $: { "android:name": ".MainApplication" }, activity: [{ $: { "android:name": ".MainActivity" } }] }] },
});

test("plugin: panel-app features, hand tracking by default, no VR category anywhere", () => {
  const manifest = applyQuestManifest(baseManifest());
  const root = manifest.manifest;
  assert.deepEqual(root["uses-permission"].map(p => p.$["android:name"]), ["com.oculus.permission.HAND_TRACKING"]);
  assert.deepEqual(root["uses-feature"], [
    { $: { "android:name": "android.hardware.vr.headtracking", "android:required": "false", "android:version": "1" } },
    { $: { "android:name": "oculus.software.handtracking", "android:required": "false" } },
  ]);
  assert.doesNotMatch(JSON.stringify(manifest), /com\.oculus\.intent\.category\.VR/);
  // Idempotent across prebuilds.
  assert.deepEqual(applyQuestManifest(structuredClone(manifest)), manifest);
});

test("plugin: opt-in permissions and a replaced second-panel size", () => {
  assert.deepEqual(questManifestPermissions({ handTracking: false, scene: true, anchors: true, eyeTracking: true, headsetCamera: true }), [
    "com.oculus.permission.USE_SCENE", "com.oculus.permission.USE_ANCHOR_API", "com.oculus.permission.EYE_TRACKING", "horizonos.permission.HEADSET_CAMERA",
  ]);
  const manifest = applyQuestManifest(baseManifest(), { panelWindow: { defaultWidth: "800dp", defaultHeight: "500dp", minWidth: "360dp" } });
  const activity = manifest.manifest.application[0].activity.find(a => a.$["android:name"] === "com.nyctron.spatialquest.QuestPanelActivity");
  assert.equal(activity.$["tools:node"], "replace");
  assert.deepEqual(activity.layout, [{ $: { "android:defaultWidth": "800dp", "android:defaultHeight": "500dp", "android:minWidth": "360dp" } }]);
  assert.equal(manifest.manifest.$["xmlns:tools"], "http://schemas.android.com/tools");
  assert.throws(() => applyQuestManifest(baseManifest(), { panelWindow: { defaultWidth: "800px", defaultHeight: "500dp" } }), /positive dp/);
});

test("plugin: one libopenxr_loader.so pickFirst, added once", () => {
  const once = applyQuestAppBuildGradle("android {\n}\n");
  assert.equal(applyQuestAppBuildGradle(once), once);
  assert.equal(once.match(/pickFirsts\.add\("\*\*\/libopenxr_loader\.so"\)/g).length, 1);
});

test("plugin: warns only when expo-horizon-core keeps head tracking required", () => {
  assert.equal(horizonCoreKeepsHeadtrackingRequired([["expo-horizon-core", { supportedDevices: "quest3" }]]), true);
  assert.equal(horizonCoreKeepsHeadtrackingRequired(["expo-horizon-core"]), true);
  assert.equal(horizonCoreKeepsHeadtrackingRequired([["expo-horizon-core", { disableVrHeadtracking: true }]]), false);
  assert.equal(horizonCoreKeepsHeadtrackingRequired(["expo-router"]), false);
});

// ---------- source contracts ----------

test("Kotlin registers the module name the JS looks up", () => {
  assert.match(kotlin("NYCTronSpatialQuestModule.kt"), new RegExp(`@ExpoModule\\("${NATIVE_MODULE_NAME}"\\)`));
  assert.match(kotlin("QuestPanelActivity.kt"), new RegExp(`COMPONENT_NAME = "${QUEST_PANEL_COMPONENT}"`));
  const config = JSON.parse(read("expo-module.config.json"));
  assert.deepEqual(config.platforms, ["android"]);
  assert.equal(config.android, undefined, "v2 modules stay out of android.modules");
  assert.match(read("android/build.gradle"), /v2 true/);
});

test("JNI symbol matches OpenXrProbe's external function", () => {
  assert.match(kotlin("OpenXrProbe.kt"), /private external fun nativeEnumerateExtensions\(context: Context, out: MutableList<String>\): Int/);
  assert.match(kotlin("OpenXrProbe.kt"), /System\.loadLibrary\("nyctronspatialquest"\)/);
  assert.match(read("android/src/main/cpp/openxr_probe.cpp"), /Java_com_nyctron_spatialquest_OpenXrProbe_nativeEnumerateExtensions/);
  assert.match(read("android/src/main/cpp/CMakeLists.txt"), /add_library\(nyctronspatialquest SHARED/);
});

test("the loader matches Viro's renderer and detection is Meta's documented check", () => {
  const gradle = read("android/build.gradle");
  assert.match(gradle, /org\.khronos\.openxr:openxr_loader_for_android:1\.1\.65/);
  assert.match(gradle, /com\.meta\.metavrx\.util:util:1\.0\.0/);
  assert.match(kotlin("HorizonSignalsReader.kt"), /HorizonOsDetector\.isOnHorizonOs\(context\)/);
  assert.doesNotMatch(kotlin("HorizonSignalsReader.kt"), /Build\.MODEL|Build\.MANUFACTURER/);
});

test("the second panel uses the documented multi-panel flags and is not immersive", () => {
  assert.match(kotlin("NYCTronSpatialQuestModule.kt"), /FLAG_ACTIVITY_LAUNCH_ADJACENT or Intent\.FLAG_ACTIVITY_NEW_TASK or Intent\.FLAG_ACTIVITY_MULTIPLE_TASK/);
  const manifest = read("android/src/main/AndroidManifest.xml");
  assert.match(manifest, /com\.nyctron\.spatialquest\.QuestPanelActivity/);
  assert.match(manifest, /android:defaultWidth="1024dp"/);
  assert.doesNotMatch(manifest.replace(/<!--[\s\S]*?-->/g, ""), /category\.VR/);
});

test("the web entry imports no native code", () => {
  const web = read("src/index.ts");
  assert.doesNotMatch(web, /from "react-native"|from "expo"/);
  const native = read("src/index.native.ts");
  assert.match(native, /globalThis as typeof globalThis & ExpoModulesV2Global\)\.expoV2\?\.modules\?\.\[NATIVE_MODULE_NAME\]/);
  // The packaged Expo 58 consumer exposes the v2 module on globalThis.expo.modules.
  assert.match(native, /requireOptionalNativeModule<QuestNative>\(NATIVE_MODULE_NAME\)/);
});

test("two quick starts: the second is busy while the first is in flight", async () => {
  const { native } = fakeNative();
  const provider = createQuestSpatialProvider(native);
  const [first, second] = await Promise.all([provider.start({ mode: "window", panel }), provider.start({ mode: "window", panel })]);
  assert.equal(first.kind, "started");
  assert.deepEqual(second, { kind: "fallback", reason: "busy" });
  // A fallback start does not leave the provider busy.
  const phoneProvider = createQuestSpatialProvider(fakeNative({ signals: phone }).native);
  await phoneProvider.start({ mode: "window", panel });
  assert.equal((await phoneProvider.start({ mode: "window", panel })).reason, "not-this-platform");
});

test("an immersive exit during enter() is a start-failed fallback, not a dead started session", async () => {
  const host = fakeHost();
  host.enter = async () => { host.userExit(); };
  const result = await createQuestSpatialProvider(fakeNative().native, { immersiveHost: host }).start({ mode: "immersive-vr" });
  assert.equal(result.kind, "fallback");
  assert.equal(result.reason, "start-failed");
});

test("the panel never drives the shared ReactHost lifecycle", () => {
  const delegate = kotlin("QuestPanelDelegate.kt");
  assert.match(delegate, /override fun onResume\(\) = Unit/);
  assert.match(delegate, /override fun onPause\(\) = Unit/);
  assert.match(delegate, /override fun onDestroy\(\) = Unit/);
  assert.match(kotlin("QuestPanelActivity.kt"), /isChangingConfigurations -> Unit/);
  assert.match(kotlin("NYCTronSpatialQuestModule.kt"), /permissionMutex\.withLock/);
});

test("the plugin's panel declaration keeps the library's configChanges", () => {
  const library = read("android/src/main/AndroidManifest.xml").match(/android:configChanges="([^"]+)"/)[1];
  assert.equal(PANEL_CONFIG_CHANGES, library);
  const manifest = applyQuestManifest(baseManifest(), { panelWindow: { defaultWidth: "800dp", defaultHeight: "500dp" } });
  const activity = manifest.manifest.application[0].activity.find(a => a.$["android:name"] === "com.nyctron.spatialquest.QuestPanelActivity");
  assert.equal(activity.$["android:configChanges"], library);
});
