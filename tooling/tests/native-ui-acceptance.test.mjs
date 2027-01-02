import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { waitForAndroidBoot } from "../native/android-boot.mjs";
import { MAESTRO, nativeElementCenter, parseHierarchy, requirePassedFlow, requireReferenceHostBounds, requireSemanticLabels } from "../native/ui-evidence.mjs";

const report = '<testsuites><testsuite name="Native UI" tests="1" failures="0"><testcase name="Settings" status="SUCCESS"/></testsuite></testsuites>';
const tree = () => ({ attributes: {}, children: [
  { attributes: { "resource-id": "reference-workspace-name", text: "Native UI workspace", accessibilityText: "Workspace name", bounds: "[20,100][380,160]" }, children: [] },
  { attributes: { accessibilityText: "Input drawing surface", bounds: "[20,180][380,460]" }, children: [] },
  { attributes: { text: "Input source: touch. Last event: up." }, children: [] },
] });

test("native UI evidence rejects empty, skipped, failed and truncated driver reports", () => {
  assert.deepEqual(requirePassedFlow(report), { executed: 1, failures: 0, skipped: 0 });
  for (const value of ["", '<testsuites><testsuite tests="0" failures="0"/></testsuites>',
    report.replace('status="SUCCESS"', 'status="SKIPPED"'),
    report.replace('failures="0"', 'failures="1"'),
    report.replace('/></testsuite>', '><failure>Could not tap</failure></testcase></testsuite>'),
    report.replace('</testsuite>', '<testcase status="SUCCESS"/></testsuite>'),
    report.replace('</testsuites>', '')]) {
    assert.throws(() => requirePassedFlow(value), /executed passing flow/);
  }
});

test("semantic proof comes from a real populated hierarchy with the requested labels", () => {
  const value = parseHierarchy("Driver startup\n" + JSON.stringify(tree()));
  requireSemanticLabels(value, ["Workspace name", "Native UI workspace", "Input drawing surface"]);
  assert.throws(() => requireSemanticLabels(value, ["Cover headline"]), /lacks Cover headline/);
  assert.throws(() => parseHierarchy("No device"), /hierarchy is missing/);
  assert.throws(() => parseHierarchy('{"attributes":{},"children":[null]}'), /Invalid native accessibility tree/);
});

test("native touch coordinates must come from valid observed accessibility bounds", () => {
  assert.deepEqual(nativeElementCenter(tree(), "Input drawing surface"), { x: 200, y: 320 });
  for (const bounds of [undefined, "[0,0][0,0]", "[-1,0][100,100]", "20,180,380,460", "[380,180][20,460]"]) {
    const value = tree(); value.children[1].attributes.bounds = bounds;
    assert.throws(() => nativeElementCenter(value, "Input drawing surface"), /bounds/);
  }
  assert.throws(() => nativeElementCenter(tree(), "Missing input"), /no observed screen bounds/);
});

const referenceTree = (header = "[0,62][402,134]", tabs = "[0,775][402,840]") => ({ attributes: {}, children: [
  { attributes: { "resource-id": "reference-safe-content", bounds: "[0,62][402,840]" }, children: [
    { attributes: { "resource-id": "reference-header", bounds: header }, children: [] },
    { attributes: { "resource-id": "reference-bottom-tabs", bounds: tabs }, children: [] },
  ] },
] });

test("native reference geometry rejects the observed safe-area origin regression", () => {
  const proof = requireReferenceHostBounds(referenceTree());
  assert.deepEqual(proof.host, { left: 0, top: 62, right: 402, bottom: 840 });
  assert.equal(proof.header.top, 62);
  assert.equal(proof.tabs.bottom, 840);
  // Actual coordinates from fe397c02, run 42760178196: the measured content
  // begins at y=62, while a second origin subtraction moved the header to y=0.
  // The measured parent gains its testID in the fix; these are regression inputs.
  assert.throws(() => requireReferenceHostBounds(referenceTree("[0,0][402,72]", "[0,713][402,778]")), /reference-header escapes/);
  assert.throws(() => requireReferenceHostBounds(referenceTree(undefined, "[0,800][402,865]")), /reference-bottom-tabs escapes/);
  assert.throws(() => requireReferenceHostBounds(referenceTree("[0,62][403,134]")), /reference-header escapes/);
});

test("native geometry requires unique real screen rectangles on both platforms", () => {
  const android = referenceTree();
  for (const node of [android.children[0], ...android.children[0].children]) node.attributes["resource-id"] = "com.nyctron.instruments.example:id/" + node.attributes["resource-id"];
  assert.deepEqual(requireReferenceHostBounds(android), requireReferenceHostBounds(referenceTree()));
  const missing = referenceTree(); missing.children[0].children.pop();
  assert.throws(() => requireReferenceHostBounds(missing), /one observed reference-bottom-tabs/);
  const duplicate = referenceTree(); duplicate.children.push(duplicate.children[0]);
  assert.throws(() => requireReferenceHostBounds(duplicate), /one observed reference-safe-content/);
  for (const bounds of [undefined, "[0,0][0,0]", "[-1,0][402,840]", "[0,0][9007199254740992,840]"]) {
    const invalid = referenceTree(); invalid.children[0].attributes.bounds = bounds;
    assert.throws(() => requireReferenceHostBounds(invalid), /bounds/);
  }
});

test("the native driver is an immutable official tool and its flows contain no injected app scripts", () => {
  assert.equal(MAESTRO.version, "2.12.1");
  assert.match(MAESTRO.archiveSha256, /^[a-f0-9]{64}$/);
  assert.match(MAESTRO.revision, /^[a-f0-9]{40}$/);
  assert.equal(MAESTRO.url, "https://github.com/mobile-dev-inc/Maestro/releases/download/cli-2.12.1/maestro.zip");
  for (const name of ["settings", "editor", "pointer", "pointer-cancel", "workspace-baseline", "workspace-color", "workspace-return", "workspace-preset"]) {
    const flow = readFileSync(new URL("../native/ui-flows/" + name + ".yaml", import.meta.url), "utf8");
    assert.match(flow, /^appId: com\.nyctron\.instruments\.example/m);
    assert.match(flow, /- assertVisible:/);
    assert.match(flow, /- takeScreenshot:/);
    assert.doesNotMatch(flow, /runScript|evalScript|openLink|optional:\s*true/);
    // Returning to a route must inspect the existing app instance and draft.
    assert.doesNotMatch(flow, /clearState:\s*true|stopApp:\s*true/);
    if (name !== "pointer-cancel") assert.match(flow, /- launchApp:\s*\n\s+stopApp: false/);
  }
  const runner = readFileSync(new URL("../native/run-ui-acceptance.mjs", import.meta.url), "utf8");
  assert.match(runner, /"--no-reinstall-driver", "--format"/);
  assert.doesNotMatch(runner, /stages\.length\s*\?/);
});

test("the workspace pilot reveals its tab with bounded touches inside the family strip", () => {
  const baseline = readFileSync(new URL("../native/ui-flows/workspace-baseline.yaml", import.meta.url), "utf8");
  assert.match(baseline, /- repeat:\s+times: 3\s+while:\s+notVisible: "workspace"\s+commands:\s+- swipe:\s+from:\s+id: "library-family-scroll"\s+point: "90%, 50%"\s+direction: LEFT\s+- assertVisible: "workspace"\s+- tapOn: "workspace"/);
  assert.match(baseline, /- assertVisible: "Canvas edits 0"[\s\S]+- tapOn: "Edit canvas state"[\s\S]+- assertVisible: "Canvas edits 1"/);
});

test("edited workspace flow titles match the native dirty-document accessibility label", () => {
  const baseline = readFileSync(new URL("../native/ui-flows/workspace-baseline.yaml", import.meta.url), "utf8");
  assert.match(baseline, /- assertVisible: "Harbor"/);
  for (const [name, expectedCount] of [["workspace-color", 1], ["workspace-return", 2]]) {
    const flow = readFileSync(new URL("../native/ui-flows/" + name + ".yaml", import.meta.url), "utf8");
    const selectors = [...flow.matchAll(/^- assertVisible: "(\^Harbor[^"]+)"$/gm)];
    assert.equal(selectors.length, expectedCount);
    for (const [, selector] of selectors) {
      const title = new RegExp(selector);
      assert.match("Harbor", title);
      assert.match("Harbor, unsaved changes", title);
      assert.doesNotMatch("Old Harbor", title);
      assert.doesNotMatch("Harbor Studio", title);
    }
  }
});

test("the Android boot budget covers a slow cold start without admitting an offline device", () => {
  const replies = ["", "0", "offline", "10", "1\r\n"];
  const run = (adb, args, options) => {
    assert.equal(adb, "/sdk/platform-tools/adb");
    assert.deepEqual(args, ["-s", "emulator-5556", "shell", "getprop", "sys.boot_completed"]);
    assert.deepEqual(options, { optional: true, timeout: 10000 });
    return replies.shift();
  };
  const waitFor = (check, label, timeout) => {
    assert.equal(label, "Android boot");
    assert.ok(timeout > 367210 && timeout <= 600000);
    for (let i = 0; i < 4; i++) assert.equal(check(), false);
    return check();
  };
  assert.equal(waitForAndroidBoot({ waitFor, run, adb: "/sdk/platform-tools/adb", serial: "emulator-5556" }), true);
  for (const suite of ["media", "ui"]) {
    const runner = readFileSync(new URL("../native/run-" + suite + "-acceptance.mjs", import.meta.url), "utf8");
    assert.ok(runner.includes("await waitForAndroidBoot("));
  }
  const workflow = readFileSync(new URL("../../.github/workflows/native-controls-port.yml", import.meta.url), "utf8");
  const android = workflow.split("  android:")[1].split("  ios:")[0];
  assert.match(android, /timeout-minutes: 120\b/);
});

test("both installed native jobs require the real UI runner and retain semantic and image artifacts", () => {
  const workflow = readFileSync(new URL("../../.github/workflows/native-controls-port.yml", import.meta.url), "utf8");
  for (const platform of ["ios", "android"]) {
    assert.ok(workflow.includes("node tooling/native/run-ui-acceptance.mjs " + platform));
    assert.ok(workflow.includes("nyc-tron-native-consumer/runtime-ui-" + platform));
  }
  assert.match(workflow, /node tooling\/native\/install-maestro\.mjs/);
  assert.doesNotMatch(workflow, /continue-on-error:\s*true/);
});

import { pointToReversedMetro } from "../native/android-debug-metro.mjs";

test("generated debug host uses the Metro tunnel before React Native starts", () => {
  const template = "package com.nyctron.instruments.example\nsuper.onCreate()\nloadReactNative(this)";
  const app = pointToReversedMetro(template);
  assert.match(app, /super\.onCreate\(\)[\s\S]+BuildConfig\.DEBUG[\s\S]+"debug_http_host", "127\.0\.0\.1:8081"[\s\S]+loadReactNative\(this\)/);
  assert.throws(() => pointToReversedMetro(app));
  assert.throws(() => pointToReversedMetro(template.replace("nyctron", "other")));
  assert.throws(() => pointToReversedMetro(template.replace("loadReactNative(this)", "")));
  for (const suite of ["media", "ui"]) {
    const runner = readFileSync(new URL("../native/run-" + suite + "-acceptance.mjs", import.meta.url), "utf8");
    assert.match(runner, /"reverse"/);
    assert.match(runner, /8081/);
  }
});

// Android exposes the modal group and the actual button under the same label.
test("the workspace preset flow taps the named native save control, not the dialog label", () => {
  const flow = readFileSync(new URL("../native/ui-flows/workspace-preset.yaml", import.meta.url), "utf8");
  const switcher = readFileSync(new URL("../../packages/ui/src/components/shell/WorkspacePresetSwitcher.tsx", import.meta.url), "utf8");
  const button = readFileSync(new URL("../../packages/ui/src/components/Button.tsx", import.meta.url), "utf8");
  assert.match(flow, /- assertVisible: "Preset name"\r?\n- tapOn:\r?\n    id: "workspace-preset-save"\r?\n- assertVisible: "Workspace preset: Custom layout copy"/);
  assert.doesNotMatch(flow, /- tapOn: "Save preset"/);
  assert.match(switcher, /<Button testID=\{named\.kind==="save"\?"workspace-preset-save":undefined\} title=\{named\.kind==="save"\?"Save preset":"Rename"\} onPress=\{submitName\}\/>/);
  assert.match(button, /<Pressable\s+\{\.\.\.rest\}/);
});

test("only iOS Settings can tap Done again, before the keyboard and save assertions", () => {
  const flow = name => readFileSync(new URL("../native/ui-flows/" + name + ".yaml", import.meta.url), "utf8");
  const keyboard = flow("subflows/dismiss-text-keyboard").replace(/\r\n/g, "\n");
  const [ios, android] = keyboard.split("\n- runFlow:").slice(1);
  assert.match(ios, /platform: iOS/);
  assert.equal(ios.match(/- tapOn:/g).length, 2);
  assert.doesNotMatch(ios, /optional:|repeat:|retry:|hideKeyboard/);
  const [open, retry, closed] = ios.split(/- tapOn:\s+id: "Done"/);
  assert.match(open, /- assertVisible:\s+id: "delete"/);
  assert.match(retry, /when:\s+visible:\s+id: "reference-workspace-name"\s+commands:\s+- waitForAnimationToEnd:/);
  assert.match(retry, /when:\s+visible:\s+id: "Done"\s+commands:\s+- assertVisible:\s+id: "delete"/);
  assert.match(retry, /- assertVisible:\s+id: "reference-workspace-name"\s+text: "Native UI workspace"/);
  assert.match(retry, /- assertVisible:\s+id: "reference-workspace-title"\s+- assertNotVisible:\s+id: "reference-workspace-title"\s+text: "Native UI workspace"/);
  assert.match(retry, /- takeScreenshot: settings-keyboard-still-open\s*$/);
  assert.match(closed, /^\n      - assertNotVisible:\n          id: "delete"\n      - assertNotVisible:\n          id: "Done"\s*$/);
  assert.match(android, /platform: Android\s+commands:\s+- hideKeyboard\s*$/);
  assert.match(flow("settings"), /inputText: "Native UI workspace"[\s\S]+dismiss-text-keyboard\.yaml[\s\S]+tapOn: "Save settings"[\s\S]+assertVisible: "Preferences saved for this session\."[\s\S]+id: "reference-workspace-title"\s+text: "Native UI workspace"/);
  assert.doesNotMatch(flow("editor"), /reference-workspace-name/);
});

test("every scrolled-to tap target is centered in the scroll viewport before the tap", () => {
  // Maestro's visibility is measured against the screen and XCTest frames are
  // not clipped by the page's ScrollView, so an uncentered target can sit
  // behind the bottom tab bar or the header and still count as visible.
  const selector = step => {
    const target = step.match(/^- tapOn:\s*(?:"([^"]+)"|\n\s+id: "([^"]+)")/) ??
      step.match(/^- scrollUntilVisible:\n\s+element:\n\s+(?:text: "([^"]+)"|id: "([^"]+)")/);
    return target ? (target[1] ? "text:" + target[1] : "id:" + target[2]) : undefined;
  };
  let centered = 0;
  for (const name of ["settings", "editor", "pointer", "pointer-cancel", "workspace-baseline", "workspace-color", "workspace-return", "workspace-preset"]) {
    const flow = readFileSync(new URL("../native/ui-flows/" + name + ".yaml", import.meta.url), "utf8").replace(/\r\n/g, "\n");
    const steps = flow.split(/\n(?=- )/).slice(1);
    steps.forEach((step, index) => {
      if (!step.startsWith("- scrollUntilVisible:")) return;
      const next = steps.slice(index + 1).find(candidate => !candidate.startsWith("- assertVisible:"));
      if (!next?.startsWith("- tapOn:") || selector(next) !== selector(step)) return;
      assert.match(step, /\n    visibilityPercentage: 100\n    centerElement: true$/, name + ": " + selector(step));
      centered++;
    });
  }
  assert.equal(centered, 3); // Editor headline and Save cover, Settings Save settings.
});
