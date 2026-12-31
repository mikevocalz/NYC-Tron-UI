import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "@typescript/typescript6";

// Loads SettingSwitch and the kit Switch it renders with a stub react-native
// for one Platform.OS, so the key handling can be checked per host without a
// renderer. render() returns the Switch row SettingSwitch produces.
function loadFor(os) {
  const Pressable = Symbol("Pressable"), Text = Symbol("Text"), View = Symbol("View");
  const AnimatedValue = class { constructor(v) { this.v = v; } interpolate(c) { return c; } setValue() {} stopAnimation() {} };
  const modules = new Map([
    ["react-native", {
      Platform: { OS: os }, Pressable, Text, View,
      AccessibilityInfo: { isReduceMotionEnabled: () => Promise.resolve(false), addEventListener: () => ({ remove() {} }) },
      Animated: { Value: AnimatedValue, View: Symbol("Animated.View"), timing: () => ({ start() {}, stop() {} }) },
      Easing: { bezier: () => x => x },
    }],
    ["react", {
      useEffect() {}, useRef: current => ({ current }), useSyncExternalStore: (_subscribe, get) => get(),
      createContext: value => ({ value }), useContext: context => context.value,
    }],
    ["react/jsx-runtime", { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) }],
  ]);
  const load = url => {
    if (modules.has(url.href)) return modules.get(url.href);
    const exports = {};
    modules.set(url.href, exports);
    const code = ts.transpileModule(readFileSync(url, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    runInNewContext(code, { exports, require: id => {
      if (id.startsWith(".")) return load(new URL(id, url));
      if (id.startsWith("@nyc-tron/core/")) return load(new URL("../../../core/src/" + id.slice(15) + ".ts", import.meta.url));
      assert.ok(modules.has(id), "unexpected runtime dependency: " + id);
      return modules.get(id);
    } }, { filename: url.pathname });
    return exports;
  };
  const { SettingSwitch } = load(new URL("../../src/components/forms/SettingSwitch.tsx", import.meta.url));
  const render = props => { const out = SettingSwitch(props); return out.type(out.props); };
  return { SettingSwitch: render, Pressable };
}
// Objects built inside the vm context have another realm's prototypes.
const plain = value => JSON.parse(JSON.stringify(value));
const key = (k, extra = {}) => {
  const event = { nativeEvent: { key: k, ...extra }, prevented: 0 };
  event.preventDefault = () => { event.prevented++; };
  return event;
};

test("disabled and styled are optional and default to an enabled, styled row", () => {
  const { SettingSwitch, Pressable } = loadFor("ios");
  const row = SettingSwitch({ label: "Grid", on: false, onChange: () => {} });
  assert.equal(row.type, Pressable);
  assert.equal(row.props.disabled, false);
  assert.deepEqual(plain(row.props.accessibilityState), { checked: false, disabled: false });
  assert.match(row.props.className, /rounded-control/);
  assert.equal(row.props.style[0].minHeight, 44);
  assert.equal(row.props.accessibilityLabel, "Grid");
  assert.equal(row.props.onKeyDown, undefined, "iOS delivers no key events to a Pressable");
  const unstyled = SettingSwitch({ label: "Grid", on: true, onChange: () => {}, styled: false });
  assert.doesNotMatch(unstyled.props.className, /rounded-control/, "styled false adds no recipe classes");
});

test("a label is required", () => {
  const { SettingSwitch } = loadFor("web");
  assert.throws(() => SettingSwitch({ label: " ", on: false, onChange: () => {} }), /label/);
});

for (const os of ["web", "qnx", "marathon"]) {
  test(`${os}: Space and Enter toggle once, a held key repeats nothing, and the keyup press is ignored`, () => {
    const { SettingSwitch } = loadFor(os);
    const seen = [];
    const row = SettingSwitch({ label: "Grid", on: false, onChange: v => seen.push(v) });
    const space = key(" ");
    row.props.onKeyDown(space);
    row.props.onKeyDown(key("Enter"));
    const held = key(" ", { repeat: true });
    row.props.onKeyDown(held);
    row.props.onKeyDown(key("Tab"));
    row.props.onKeyDown(key(" ", { ctrlKey: true }));
    assert.deepEqual(seen, [true, true]);
    assert.equal(space.prevented, 1);
    assert.equal(held.prevented, 1, "the repeat is swallowed");
    row.props.onPress({ nativeEvent: { type: "keyup" } });
    assert.deepEqual(seen, [true, true], "RN Web's keyup press does not toggle a second time");
    row.props.onPress({ nativeEvent: { type: "press" } });
    assert.deepEqual(seen, [true, true, true]);
  });
}

test("a disabled row ignores keys and presses", () => {
  const { SettingSwitch } = loadFor("qnx");
  const seen = [];
  const row = SettingSwitch({ label: "Grid", on: true, onChange: v => seen.push(v), disabled: true });
  row.props.onKeyDown(key(" "));
  row.props.onPress({ nativeEvent: { type: "press" } });
  assert.deepEqual(seen, []);
  assert.match(row.props.className, /opacity-50/);
});
