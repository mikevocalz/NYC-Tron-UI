// Pure rules shared by the NitroUI layouts: pane visibility and accessibility
// state, navigation shell frames, native record conversion. These run on
// Node; the native views and device behavior are covered by the NitroUI
// consumer app runs recorded in docs/v2/adaptive-native-layouts.md.
import test from "node:test";
import assert from "node:assert/strict";
import { resolvePanePlan } from "../../../core/src/pane-plan.ts";
import { resolveNavigationShell } from "../../../core/src/navigation.ts";
import { describePaneLayout } from "../src/pane-layout.ts";
import { resolveShellLayout, DEFAULT_SHELL_METRICS } from "../src/shell-layout.ts";
import { toReservedRegions, regionsEqual, NO_REGIONS } from "../src/regions.ts";
import { createBindingRegistry, toKeyBindingRecord, toKeyChord } from "../src/key-bindings.ts";

const base = {
  features: [],
  master: { present: true, minWidth: 280, preferredWidth: 320 },
  detail: { minWidth: 320 },
  inspector: { open: false, minWidth: 280, preferredWidth: 320 },
};
const opts = { hasInspector: true, canDismissMaster: true, canDismissInspector: true };

test("wide window tiles master and detail; nothing is covered", () => {
  const plan = resolvePanePlan({ ...base, container: { x: 0, y: 0, width: 1024, height: 768 } });
  const layout = describePaneLayout(plan, opts);
  assert.equal(layout.master.visible, true);
  assert.equal(layout.master.covered, false);
  assert.equal(layout.detail.covered, false);
  assert.equal(layout.scrim, null);
  assert.equal(layout.dismissTarget, null);
});

test("compact master overlay covers detail, is modal and owns dismissal", () => {
  const plan = resolvePanePlan({ ...base, container: { x: 0, y: 0, width: 390, height: 844 },
    master: { ...base.master, openOnCompact: true } });
  const layout = describePaneLayout(plan, opts);
  assert.equal(plan.master.placement, "overlay");
  assert.equal(layout.detail.covered, true);
  assert.equal(layout.master.modal, true);
  assert.equal(layout.master.closable, true);
  assert.deepEqual(layout.scrim, plan.detail.rect);
  assert.equal(layout.dismissTarget, "master");
});

test("hidden compact master keeps its frame so children are not resized", () => {
  const plan = resolvePanePlan({ ...base, container: { x: 0, y: 0, width: 390, height: 844 } });
  const layout = describePaneLayout(plan, opts);
  assert.equal(layout.master.visible, false);
  assert.equal(layout.master.covered, true);
  assert.ok(layout.master.rect.width > 0);
});

test("inspector over a compact master overlay takes the modal role", () => {
  const plan = resolvePanePlan({ ...base, container: { x: 0, y: 0, width: 390, height: 844 },
    master: { ...base.master, openOnCompact: true }, inspector: { ...base.inspector, open: true } });
  const layout = describePaneLayout(plan, opts);
  assert.equal(layout.inspector.modal, true);
  assert.equal(layout.master.covered, true);
  assert.equal(layout.master.modal, false);
  assert.equal(layout.dismissTarget, "inspector");
});

test("narrow detail opens the inspector as a contained sheet covering detail", () => {
  const plan = resolvePanePlan({ ...base, container: { x: 0, y: 0, width: 390, height: 844 },
    inspector: { ...base.inspector, open: true, minWidth: 500 } });
  const layout = describePaneLayout(plan, opts);
  assert.equal(plan.inspector.placement, "contained-sheet");
  assert.equal(layout.detail.covered, true);
  assert.equal(layout.inspector.modal, true);
});

test("an inspector overlay as wide as the detail pane covers it like a sheet", () => {
  const plan = resolvePanePlan({ ...base, container: { x: 0, y: 0, width: 600, height: 800 },
    master: { ...base.master, present: false }, inspector: { ...base.inspector, open: true, minWidth: 260, preferredWidth: 800 } });
  assert.equal(plan.inspector.placement, "overlay");
  assert.equal(plan.inspector.rect.width, plan.detail.rect.width);
  const layout = describePaneLayout(plan, opts);
  assert.equal(layout.detail.covered, true);
  assert.equal(layout.inspector.modal, true);
});

test("a narrower inspector overlay leaves the detail pane reachable", () => {
  const plan = resolvePanePlan({ ...base, container: { x: 0, y: 0, width: 1200, height: 800 },
    inspector: { ...base.inspector, open: true } });
  const layout = describePaneLayout(plan, opts);
  assert.equal(plan.inspector.placement, "overlay");
  assert.equal(layout.detail.covered, false);
  assert.equal(layout.inspector.modal, false);
});

test("without an inspector child the inspector never shows", () => {
  const plan = resolvePanePlan({ ...base, container: { x: 0, y: 0, width: 1024, height: 768 },
    inspector: { ...base.inspector, open: true } });
  const layout = describePaneLayout(plan, { ...opts, hasInspector: false });
  assert.equal(layout.inspector.visible, false);
  assert.equal(layout.dismissTarget, null);
});

test("a separating vertical hinge puts master and detail on either side, never across it", () => {
  const hinge = { bounds: { x: 600, y: 0, width: 20, height: 900 }, orientation: "vertical", separating: true, occlusion: "full" };
  const plan = resolvePanePlan({ ...base, container: { x: 0, y: 0, width: 1220, height: 900 }, features: [hinge], posture: "book" });
  assert.equal(plan.arrangement, "book");
  const right = r => r.x + r.width;
  assert.ok(right(plan.master.rect) <= 600);
  assert.ok(plan.detail.rect.x >= 620);
});

test("RTL close button sits on the left of a compact master", () => {
  const plan = resolvePanePlan({ ...base, isRTL: true, container: { x: 0, y: 0, width: 390, height: 844 },
    master: { ...base.master, openOnCompact: true } });
  assert.equal(describePaneLayout(plan, { ...opts, isRTL: true }).master.closeEdge, "left");
});

const safe = { top: 47, right: 0, bottom: 34, left: 0 };

test("phone shell: bottom tabs above the home indicator", () => {
  const shell = resolveNavigationShell({ runtime: "native", platform: "ios", family: "phone" });
  const layout = resolveShellLayout(shell, { width: 390, height: 844 }, safe);
  assert.equal(shell.kind, "bottom-tabs");
  assert.deepEqual(layout.navigation, { x: 0, y: 844 - 56 - 34, width: 390, height: 90 });
  assert.equal(layout.content.height, 844 - 90);
  assert.equal(layout.navigationPadding.bottom, 34);
});

test("foldable shell: rail on the physical right edge, in RTL too", () => {
  for (const isRTL of [false, true]) {
    const shell = resolveNavigationShell({ runtime: "native", platform: "android", family: "foldable", isRTL });
    const layout = resolveShellLayout(shell, { width: 841, height: 701 }, { top: 24, right: 0, bottom: 0, left: 0 });
    assert.equal(shell.kind, "physical-right-rail");
    assert.equal(layout.navigation.x + layout.navigation.width, 841);
    assert.equal(layout.navigation.width, DEFAULT_SHELL_METRICS.railWidth);
    assert.equal(layout.content.x, 0);
    assert.equal(layout.axis, "column");
  }
});

test("folded cover screen keeps the rail when the hinge drops out (lastKnownFamily)", () => {
  const shell = resolveNavigationShell({ runtime: "native", platform: "android", family: "unknown", lastKnownFamily: "foldable" });
  assert.equal(shell.kind, "physical-right-rail");
});

test("rail grows into the right safe area and pads its items out of it", () => {
  const shell = resolveNavigationShell({ runtime: "native", platform: "ios", family: "tablet" });
  const layout = resolveShellLayout(shell, { width: 1180, height: 820 }, { top: 24, right: 20, bottom: 20, left: 0 });
  assert.equal(layout.navigation.width, 100);
  assert.equal(layout.navigationPadding.right, 20);
});

test("Windows drawer collapses on the left; macOS sidebar stays expanded", () => {
  const win = resolveNavigationShell({ runtime: "native", platform: "windows", family: "desktop" });
  assert.equal(resolveShellLayout(win, { width: 1200, height: 800 }, { top: 0, right: 0, bottom: 0, left: 0 }, { drawerExpanded: false }).navigation.width, 48);
  const mac = resolveNavigationShell({ runtime: "native", platform: "macos", family: "desktop" });
  assert.equal(resolveShellLayout(mac, { width: 1200, height: 800 }, { top: 0, right: 0, bottom: 0, left: 0 }, { drawerExpanded: false }).navigation.width, 280);
});

test("unresolved shell draws no navigation and leaves the content full size", () => {
  const shell = resolveNavigationShell({ runtime: "native", platform: "ios", family: "unknown" });
  const layout = resolveShellLayout(shell, { width: 390, height: 844 }, safe);
  assert.equal(layout.navigation, null);
  assert.deepEqual(layout.content, { x: 0, y: 0, width: 390, height: 844 });
});

test("shell rejects invalid sizes", () => {
  const shell = resolveNavigationShell({ runtime: "native", platform: "ios", family: "phone" });
  assert.throws(() => resolveShellLayout(shell, { width: NaN, height: 1 }, safe), RangeError);
});

test("region records: Android fold metadata survives; bad records are dropped", () => {
  const regions = toReservedRegions([
    { kind: "division", x: 420, y: 0, width: 0, height: 900, margins: { top: 0, left: 0, bottom: 0, right: 0 },
      active: true, orientation: "vertical", state: "halfOpened", occlusionType: "none", separating: true },
    { kind: "hinge", x: 0, y: 0, width: 1, height: 1, margins: { top: 0, left: 0, bottom: 0, right: 0 }, active: true },
    { kind: "division", x: NaN, y: 0, width: 1, height: 1, margins: { top: 0, left: 0, bottom: 0, right: 0 }, active: true },
  ]);
  assert.equal(regions.length, 1);
  assert.equal(regions[0].state, "halfOpened");
  assert.equal(regions[0].separating, true);
});

test("UIKit region records leave Android-only fields absent", () => {
  const [region] = toReservedRegions([{ kind: "division", x: 0, y: 400, width: 800, height: 20,
    margins: { top: 4, left: 0, bottom: 4, right: 0 }, active: false }]);
  assert.equal("state" in region, false);
  assert.equal("separating" in region, false);
  assert.equal(region.margins.top, 4);
});

test("empty and equal region lists keep identity", () => {
  assert.equal(toReservedRegions([]), NO_REGIONS);
  const rec = { kind: "occlusion", x: 1, y: 2, width: 3, height: 4, margins: { top: 0, left: 0, bottom: 0, right: 0 }, active: true };
  assert.equal(regionsEqual(toReservedRegions([rec]), toReservedRegions([rec])), true);
});

test("the empty report is the shared @nyc-tron/core/folds one", async () => {
  const folds = await import("@nyc-tron/core/folds");
  assert.equal(NO_REGIONS, folds.NO_RESERVED_REGIONS);
});

test("binding registry merges hooks; first title wins; removal is idempotent", () => {
  const pushes = [];
  const registry = createBindingRegistry(list => pushes.push(list.map(b => b.title)));
  const save = toKeyBindingRecord({ binding: "Mod+S", key: "S", mod: true, ctrl: false, alt: false, shift: false, title: "Save", overridesSystem: true });
  const again = { ...save, title: "Save draft" };
  const a = registry.register([save]);
  const b = registry.register([again]);
  assert.deepEqual(pushes.at(-1), ["Save"]);
  a.remove(); a.remove();
  assert.deepEqual(pushes.at(-1), ["Save draft"]);
  b.remove();
  assert.deepEqual(pushes.at(-1), []);
});

test("native chord records map to keyboard-map chords without the record-only fields", () => {
  const chord = toKeyChord({ key: "ArrowUp", ctrlKey: false, metaKey: true, altKey: false, shiftKey: true, isRepeat: true, recording: false });
  assert.deepEqual(chord, { key: "ArrowUp", ctrlKey: false, metaKey: true, altKey: false, shiftKey: true });
});
