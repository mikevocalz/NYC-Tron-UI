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
  useId: () => ":r0:", useCallback: fn => fn, use: () => undefined, createContext: value => ({ Provider: host("Provider"), value }),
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
