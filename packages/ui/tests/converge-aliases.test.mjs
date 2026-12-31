// Deprecated names and prop aliases kept when parallel controls were merged.
// Shallow renders: each component function is called directly and its
// returned element tree is inspected, without a React renderer or device.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "@typescript/typescript6";

const host = name => Object.assign(function HostComponent() {}, { displayName: name });
const RN = new Proxy({
  Platform: { OS: "ios", select: options => options.ios ?? options.default },
  useWindowDimensions: () => ({ width: 800, height: 600, scale: 1, fontScale: 1 }),
  I18nManager: { isRTL: false },
  StyleSheet: { flatten: style => Object.assign({}, ...[style].flat(Infinity).filter(Boolean)), create: styles => styles },
  AccessibilityInfo: { isReduceMotionEnabled: () => Promise.resolve(false), addEventListener: () => ({ remove() {} }) },
  Animated: { Value: class { constructor(v) { this.v = v; } interpolate(c) { return c; } setValue() {} stopAnimation() {} }, View: host("Animated.View"), timing: () => ({ start() {}, stop() {} }) },
  Easing: { out: f => f, quad: x => x },
}, { get: (target, key) => key in target ? target[key] : (target[key] = host(String(key))) });
const element = (type, props, key) => ({ type, props, key });
const react = {
  useState: init => [typeof init === "function" ? init() : init, () => {}],
  useRef: value => ({ current: value }), useEffect() {}, useLayoutEffect() {}, useMemo: fn => fn(),
  useId: () => ":r0:", useSyncExternalStore: (subscribe, get) => get(), useCallback: fn => fn, use: context => context?.value, useContext: context => context?.value, createContext: value => ({ Provider: host("Provider"), value }),
};
const external = new Map([
  ["react-native", RN],
  ["react", react],
  ["react/jsx-runtime", { jsx: element, jsxs: element, Fragment: host("Fragment") }],
  ["zustand", { useStore: (store, select) => select(store.getState()) }],
  ["zustand/vanilla", { createStore: init => { let state; const api = { getState: () => state, setState: p => { state = { ...state, ...(typeof p === "function" ? p(state) : p) }; } }; state = init(api.setState, api.getState, api); return api; } }],
]);
const cache = new Map();
export function load(url) {
  if (cache.has(url.href)) return cache.get(url.href);
  const exports = {};
  cache.set(url.href, exports);
  const code = ts.transpileModule(readFileSync(url, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  runInNewContext(code, { exports, console, require: id => {
    if (id.startsWith(".")) return load(new URL(id, url));
    if (id.startsWith("@nyc-tron/core/")) return load(new URL("../../core/src/" + id.slice(15) + ".ts", import.meta.url));
    assert.ok(external.has(id), "unexpected runtime dependency: " + id);
    return external.get(id);
  } }, { filename: url.pathname });
  return exports;
}
const src = path => new URL("../src/components/" + path, import.meta.url);
const text = path => readFileSync(src(path), "utf8");
/** Depth-first search of a shallow element tree. */
export function find(node, predicate) {
  if (!node || typeof node !== "object") return undefined;
  if (Array.isArray(node)) { for (const child of node) { const hit = find(child, predicate); if (hit) return hit; } return undefined; }
  if (node.type !== undefined && predicate(node)) return node;
  return find(node.props?.children, predicate);
}

test("SettingSwitch renders the kit Switch and maps its props", () => {
  const { SettingSwitch } = load(src("forms/SettingSwitch.tsx"));
  const { Switch } = load(src("forms/Switch.kit.tsx"));
  const changes = [];
  const out = SettingSwitch({ label: "Snap to grid", on: true, onChange: v => changes.push(v), disabled: false, styled: false, hint: "Snaps moves" });
  assert.equal(out.type, Switch);
  assert.equal(out.props.label, "Snap to grid");
  assert.equal(out.props.value, true);
  assert.equal(out.props.unstyled, true);
  assert.equal(out.props.disabled, false);
  assert.equal(out.props.accessibilityHint, "Snaps moves");
  out.props.onValueChange(false);
  assert.deepEqual(changes, [false]);
  // The kit row keeps the 44pt target, switch role and checked state.
  const row = Switch(out.props);
  assert.equal(row.props.accessibilityRole, "switch");
  assert.equal(row.props["aria-checked"], true);
  assert.equal(row.props.accessibilityLabel, "Snap to grid");
  assert.equal(row.props.accessibilityHint, "Snaps moves");
  assert.equal(row.props.style[0].minHeight, 44);
  assert.match(text("forms/SettingSwitch.tsx"), /@deprecated Use `Switch`/);
});

test("shared shell files use the kit Switch, never react-native's or Expo UI's", () => {
  for (const file of ["shell/InspectorSection.tsx", "shell/FindReplaceContent.tsx", "forms/SettingSwitch.tsx"]) {
    const body = text(file);
    assert.match(body, /from "\.\.?\/(?:forms\/)?Switch\.kit\.tsx"/, file);
    assert.doesNotMatch(body, /import \{[^}]*\bSwitch\b[^}]*\} from "react-native"/, file);
    assert.doesNotMatch(body, /from "@expo\/ui/, file);
  }
});

test("shell/progress-model is a deprecated re-export of shell/job-feedback-model", () => {
  const legacy = load(src("shell/progress-model.ts")), model = load(src("shell/job-feedback-model.ts"));
  for (const name of ["validateFeedback", "jobActionLabel", "isDangerTone", "jobIsActive", "jobPercent"]) assert.equal(legacy[name], model[name], name);
  assert.match(text("shell/progress-model.ts"), /@deprecated Import from `@nyc-tron\/ui\/components\/shell\/job-feedback-model`/);
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.ok(pkg.exports["./components/shell/progress-model"] && pkg.exports["./components/shell/job-feedback-model"]);
});

test("notification tone error is a deprecated alias of danger", () => {
  const { isDangerTone, validateFeedback } = load(src("shell/job-feedback-model.ts"));
  assert.equal(isDangerTone("danger"), true);
  assert.equal(isDangerTone("error"), true);
  assert.equal(isDangerTone("info"), false);
  validateFeedback([{ id: "a", title: "Failed", tone: "danger" }, { id: "b", title: "Failed", tone: "error" }], []);
});

test("one percent rule; each old helper keeps its bad-input behaviour", () => {
  const { wholePercent, percentLabel } = load(src("feedback/progress-model.ts"));
  const { progressPercent } = load(src("shell/status-model.ts"));
  const { uploadPercent } = load(src("data/dashboard-actions-model.ts"));
  const { jobPercent } = load(src("shell/job-feedback-model.ts"));
  for (const f of [0, 0.004, 0.005, 0.456, 0.995, 1]) {
    const p = Math.round(f * 100);
    assert.equal(wholePercent(f), p); assert.equal(percentLabel(f), p + "%");
    assert.equal(progressPercent(f), p); assert.equal(uploadPercent(f), p); assert.equal(jobPercent({ progress: f }), p);
  }
  // percentLabel and uploadPercent clamp, progressPercent throws.
  assert.equal(percentLabel(1.5), "100%"); assert.equal(percentLabel(-1), "0%");
  assert.equal(uploadPercent(1.5), 100); assert.equal(uploadPercent(-1), 0);
  assert.equal(uploadPercent(Number.NaN), undefined); assert.equal(uploadPercent(undefined), undefined);
  assert.throws(() => progressPercent(1.5), { name: "RangeError" }); assert.throws(() => progressPercent(Number.NaN), { name: "RangeError" });
  assert.equal(progressPercent(undefined), undefined);
  assert.equal(jobPercent({ progress: null }), undefined);
});

test("job rows draw progress with ProgressBar and Spinner and keep their spoken values", () => {
  const { ToastAndProgress } = load(src("shell/ToastAndProgress.tsx"));
  const { KitProgressBar } = load(src("feedback/ProgressBar.shared.tsx"));
  const { Spinner } = load(src("feedback/Spinner.kit.tsx"));
  const jobs = [
    { id: "a", title: "Export", status: "running", progress: 0.456, actions: [] },
    { id: "b", title: "Upload", status: "queued", progress: null, actions: [] },
    { id: "c", title: "Render", status: "paused", progress: null, actions: [] },
  ];
  const tree = ToastAndProgress({ scope: "s", toasts: [{ id: "t", title: "Oops", tone: "error" }], jobs, onDismissToast() {} });
  const list = find(tree, node => typeof node.props?.renderItem === "function");
  const row = item => list.props.renderItem({ item });
  const toast = row({ kind: "toast", item: { id: "t", title: "Oops", tone: "error" } });
  assert.equal(find(toast, n => n.props?.role !== undefined).props.role, "alert");
  const expand = node => typeof node?.type === "function" && node.type.name === "JobProgress" ? node.type(node.props) : node;
  const progress = expand(find(row({ kind: "job", item: jobs[0] }), n => n.type?.name === "JobProgress"));
  assert.equal(progress.type, KitProgressBar);
  assert.equal(progress.props.value, 46);
  assert.equal(progress.props.accessibilityLabel, "Export");
  assert.equal(progress.props.valueText(46), "46 percent");
  const bar = KitProgressBar(progress.props);
  assert.equal(bar.props.accessibilityRole, "progressbar");
  assert.deepEqual({ ...bar.props.accessibilityValue }, { min: 0, max: 100, now: 46, text: "46 percent" });
  // React Native Web drops accessibilityValue, so the web build needs ARIA too.
  assert.deepEqual([bar.props["aria-valuemin"], bar.props["aria-valuemax"], bar.props["aria-valuenow"], bar.props["aria-valuetext"]], [0, 100, 46, "46 percent"]);
  const busy = KitProgressBar({ accessibilityLabel: "Export", indeterminate: true });
  assert.equal("aria-valuenow" in busy.props, false);
  const spinner = expand(find(row({ kind: "job", item: jobs[1] }), n => n.type?.name === "JobProgress"));
  assert.equal(spinner.type, Spinner);
  assert.equal(spinner.props.label, "Upload");
  assert.equal(spinner.props.accessibilityValue.text, "Progress not reported");
  const note = expand(find(row({ kind: "job", item: jobs[2] }), n => n.type?.name === "JobProgress"));
  assert.equal(note.props.accessibilityRole, "progressbar");
  assert.equal(note.props["aria-valuetext"], "Progress not reported");
  assert.doesNotMatch(text("shell/ToastAndProgress.tsx"), /ActivityIndicator/);
});

test("StatusBar draws render progress with the shared ProgressBar", () => {
  const body = text("shell/StatusBar.tsx");
  assert.match(body, /<KitProgressBar accessibilityLabel=\{announcement\|\|"Rendering"\} value=\{percent\} indeterminate=\{percent===undefined\}/);
  assert.doesNotMatch(body, /accessibilityRole="progressbar"/);
});

const allText = node => {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(allText).join("");
  return allText(node.props?.children);
};

test("Select takes description and error, with hint and errorText as deprecated aliases", () => {
  const { Select } = load(src("Select.tsx"));
  const base = { label: "Mode", value: "a", onValueChange() {}, options: [{ value: "a", label: "Walk" }] };
  for (const [extra, message, invalid] of [
    [{ description: "Pick one" }, "Pick one", false], [{ hint: "Pick one" }, "Pick one", false],
    [{ error: "Required" }, "Required", true], [{ errorText: "Required" }, "Required", true],
    [{ description: "New", hint: "Old" }, "New", false], [{ error: "New", errorText: "Old" }, "New", true],
  ]) {
    const tree = Select({ ...base, ...extra });
    const trigger = find(tree, n => n.props?.role === "combobox");
    assert.equal(trigger.props.accessibilityHint, message, JSON.stringify(extra));
    assert.equal(find(tree, n => n.props?.accessibilityRole === "alert") !== undefined, invalid);
    assert.ok(allText(tree).includes(message));
  }
  assert.match(text("Select.tsx"), /@deprecated Use `description`[^]*@deprecated Use `error`/);
});

test("OptionPicker takes description, with hint as a deprecated alias", () => {
  const { createOptionPicker } = load(src("forms/OptionPicker.shared.tsx"));
  const OptionPicker = createOptionPicker({ Group: host("Group"), Item: host("Item") });
  const base = { label: "Plan", options: [{ value: "a", label: "A" }], onValueChange() {} };
  for (const [extra, shown] of [[{ description: "Pick" }, "Pick"], [{ hint: "Pick" }, "Pick"], [{ description: "New", hint: "Old" }, "New"], [{ error: "Bad", description: "Pick" }, "Bad"]]) {
    const helper = find(OptionPicker({ ...base, ...extra }), n => n.type?.name === "HelperText");
    assert.equal(helper.props.children, shown, JSON.stringify(extra));
  }
  assert.match(text("forms/OptionPicker.shared.tsx"), /@deprecated Use `description`/);
});

test("UnitInput takes description and an app error", () => {
  const { UnitInput } = load(src("shell/UnitInput.tsx"));
  const tree = UnitInput({ label: "Width", value: 10, onCommit() {}, description: "In pixels", error: "Too wide" });
  const input = find(tree, n => n.type?.displayName === "TextInput");
  assert.equal(input.props["aria-invalid"], true);
  assert.equal(input.props["aria-describedby"], "unit-error-Width unit-description-Width");
  assert.equal(input.props.accessibilityHint, "In pixels");
  assert.ok(allText(tree).includes("Too wide") && allText(tree).includes("In pixels"));
  const plain = find(UnitInput({ label: "Width", value: 10, onCommit() {} }), n => n.type?.displayName === "TextInput");
  assert.equal(plain.props["aria-invalid"], false);
  assert.equal(plain.props["aria-describedby"], undefined);
  assert.equal(plain.props.accessibilityHint, undefined);
});

test("InspectorSection takes label, open and onOpenChange like Collapsible; old names still work", () => {
  const { InspectorSection } = load(src("shell/InspectorSection.tsx"));
  for (const props of [
    { label: "Layer", open: true, onOpenChange: v => seen.push(v) },
    { title: "Layer", expanded: true, onExpandedChange: v => seen.push(v) },
    { label: "Layer", title: "Old", open: true, expanded: false, onOpenChange: v => seen.push(v), onExpandedChange: () => seen.push("old") },
  ]) {
    var seen = [];
    const tree = InspectorSection({ ...props, children: null });
    assert.equal(tree.props.accessibilityLabel, "Layer");
    const header = find(tree, n => n.props?.accessibilityRole === "button" && n.props?.accessibilityLabel === "Layer");
    assert.equal(header.props.accessibilityState.expanded, true);
    assert.equal(header.props["aria-expanded"], true);
  }
  assert.throws(() => InspectorSection({ label: "Layer", children: null }), { name: "TypeError" });
  assert.throws(() => InspectorSection({ open: true, onOpenChange() {}, children: null }), { name: "RangeError" });
  assert.match(text("shell/InspectorSection.tsx"), /@deprecated Use `label`[^]*@deprecated Use `open`[^]*@deprecated Use `onOpenChange`/);
});

test("CommandPopover draws checked commands and named sections from flat items", () => {
  const { CommandPopover } = load(src("overlays/CommandPopover.tsx"));
  const items = [
    { id: "cut", label: "Cut" },
    { id: "grid", label: "Show grid", checked: true, section: "View" },
    { id: "rulers", label: "Show rulers", checked: false, section: "View" },
    { id: "delete", label: "Delete", danger: true, disabled: true, section: "Danger zone" },
  ];
  const tree = CommandPopover({ visible: true, onDismiss() {}, onSelect() {}, anchor: { x: 10, y: 10, width: 40, height: 20 },
    usableRegions: [{ x: 0, y: 0, width: 800, height: 600 }], items, testID: "menu", initialFocus: "last" });
  const rows = [];
  (function walk(node) { if (!node || typeof node !== "object") return; if (Array.isArray(node)) return node.forEach(walk);
    if (node.props?.accessibilityRole === "menuitem") rows.push(node); walk(node.props?.children); })(tree);
  assert.deepEqual(rows.map(r => r.key), ["cut", "grid", "rulers", "delete"]);
  const grid = rows[1];
  assert.equal(grid.props.role, "menuitem", "native keeps menuitem; web would use menuitemcheckbox");
  assert.equal(grid.props["aria-checked"], true);
  assert.equal(grid.props.accessibilityState.checked, true);
  assert.equal(rows[2].props.accessibilityState.checked, false);
  assert.equal(rows[0].props.accessibilityState.checked, undefined);
  assert.equal(rows[0].props.testID, "menu-item-cut");
  const groups = [];
  (function walk(node) { if (!node || typeof node !== "object") return; if (Array.isArray(node)) return node.forEach(walk);
    if (node.props?.role === "group") groups.push(node); walk(node.props?.children); })(tree);
  assert.deepEqual(groups.map(g => g.props["aria-labelledby"]), ["menu-section-1", "menu-section-2"]);
  assert.equal(allText(groups[0]).startsWith("View"), true);
  assert.match(text("overlays/CommandPopover.tsx"), /initialFocus==="last"\?enabledIds\[enabledIds\.length-1\]:enabledIds\[0\]/);
});
