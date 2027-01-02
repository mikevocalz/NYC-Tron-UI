import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import ts from "@typescript/typescript6";

// Renders the real controls with stub React and React Native hosts, once with
// no TronThemeProvider and once inside one whose theme sets targetSize: 80
// (the Rabbit R1's 7 mm floor). Function components are expanded so a Button
// inside Toast, SearchBar or AlertDialog is checked where it lands.
const requireReal = createRequire(new URL("../../package.json", import.meta.url));
const flatten = style => Object.assign({}, ...[style].flat(Infinity).filter(s => s && typeof s === "object"));
const element = (type, props, key) => ({ type, props: props ?? {}, key });
const Fragment = Symbol("Fragment");

function loader(os) {
  const hostNames = new Map();
  const host = name => { if (!hostNames.has(name)) hostNames.set(name, name); return hostNames.get(name); };
  const AnimatedValue = class { constructor(v) { this.v = v; } interpolate() { return 0; } setValue() {} stopAnimation() {} };
  const native = {
    Platform: { OS: os, select: o => o[os] ?? o.default },
    I18nManager: { isRTL: false },
    StyleSheet: { flatten, create: s => s, hairlineWidth: 1, absoluteFill: {} },
    AccessibilityInfo: {
      isReduceMotionEnabled: () => Promise.resolve(false), isScreenReaderEnabled: () => Promise.resolve(false),
      addEventListener: () => ({ remove() {} }), announceForAccessibility() {}, announceForAccessibilityWithOptions() {},
    },
    Animated: { Value: AnimatedValue, View: host("Animated.View"), timing: () => ({ start() {}, stop() {} }) },
    Easing: { bezier: () => x => x },
    PanResponder: { create: () => ({ panHandlers: {} }) },
    useWindowDimensions: () => ({ width: 480, height: 640, scale: 1, fontScale: 1 }),
    useColorScheme: () => "light",
  };
  const modules = new Map([
    ["react", {
      createContext: value => { const c = { value, isContext: true }; c.Provider = { providerOf: c }; return c; }, useContext: context => context.value, use: context => context.value,
      useRef: current => ({ current }), useMemo: fn => fn(), useCallback: fn => fn, useEffect() {}, useLayoutEffect() {},
      useImperativeHandle() {}, useSyncExternalStore: (_subscribe, get) => get(), useId: () => ":r0:",
      cloneElement: (el, props) => ({ ...el, props: { ...el.props, ...props } }), Children: { toArray: c => [c].flat(Infinity).filter(Boolean) },
      isValidElement: v => !!v && typeof v === "object" && "props" in v, Fragment,
    }],
    ["react/jsx-runtime", { jsx: element, jsxs: element, Fragment }],
    ["react-native", new Proxy(native, { get: (t, k) => (k in t ? t[k] : host(String(k))) })],
    ["zustand", { useStore: (store, select = s => s) => select(store.getState()) }],
    ["zustand/vanilla", requireReal("zustand/vanilla")],
  ]);
  const load = url => {
    if (modules.has(url.href)) return modules.get(url.href);
    const exports = {};
    modules.set(url.href, exports);
    const code = ts.transpileModule(readFileSync(url, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    runInNewContext(code, { exports, setTimeout, clearTimeout, require: id => {
      if (id.startsWith(".")) return load(new URL(id, url));
      if (id.startsWith("@nyc-tron/core/")) return load(new URL("../../../core/src/" + id.slice(15) + ".ts", import.meta.url));
      assert.ok(modules.has(id), "unexpected runtime dependency: " + id + " in " + url.pathname);
      return modules.get(id);
    } }, { filename: url.pathname });
    return exports;
  };
  const src = path => load(new URL("../../src/components/" + path, import.meta.url));
  const context = src("theme/theme-context.ts").TronThemeContext;
  // Renders `node` with the given provider theme (null for no provider) and expands every function component.
  const render = (node, theme) => {
    context.value = theme ? { theme, colorScheme: "light", variables: {} } : null;
    const expand = n => {
      if (Array.isArray(n)) return n.map(expand);
      if (!n || typeof n !== "object" || !("props" in n)) return n;
      if (typeof n.type === "function") return expand(n.type(n.props));
      // <Context value> (React 19) or <Context.Provider value>: the value holds while its children render.
      const provided = n.type?.isContext ? n.type : n.type?.providerOf;
      if (provided) {
        const outer = provided.value;
        provided.value = n.props.value;
        try { return expand(n.props.children); } finally { provided.value = outer; }
      }
      const children = n.props.children;
      return { ...n, props: { ...n.props, children: typeof children === "function" ? children : expand(children) } };
    };
    try { return expand(node); } finally { context.value = null; }
  };
  return { src, render, host };
}

const all = (tree, match, out = []) => {
  if (Array.isArray(tree)) { for (const n of tree) all(n, match, out); return out; }
  if (!tree || typeof tree !== "object" || !("props" in tree)) return out;
  if (match(tree)) out.push(tree);
  all(tree.props.children, match, out);
  return out;
};
const one = (tree, match, what) => {
  const found = all(tree, match);
  assert.equal(found.length, 1, "expected one " + what + ", found " + found.length);
  return found[0];
};
const styleOf = node => flatten(typeof node.props.style === "function" ? node.props.style({ pressed: false }) : node.props.style);
const minimum = node => { const s = styleOf(node); return { minWidth: s.minWidth, minHeight: s.minHeight }; };
const label = text => n => n.props.accessibilityLabel === text || n.props["aria-label"] === text;
const R1 = { targetSize: 80 };
const noop = () => {};

for (const os of ["qnx", "web"]) {
  test(`${os}: Button, IconButton and the Button inside Toast, SearchBar and AlertDialog take the theme target`, () => {
    const { src, render } = loader(os);
    const { Button } = src("Button.tsx");
    const { IconButton } = src("IconButton.tsx");
    const button = theme => minimum(one(render(element(Button, { title: "Save" }), theme), label("Save"), "button"));
    assert.deepEqual(button(null), { minWidth: 44, minHeight: 44 });
    assert.deepEqual(button(R1), { minWidth: 80, minHeight: 80 });
    const large = theme => minimum(one(render(element(Button, { title: "Save", size: "lg" }), theme), label("Save"), "button"));
    assert.deepEqual(large(null), { minWidth: 44, minHeight: 48 }, "lg keeps its 48pt height");
    assert.deepEqual(large(R1), { minWidth: 80, minHeight: 80 });
    const explicit = theme => minimum(one(render(element(Button, { title: "Save", targetSize: 96 }), theme), label("Save"), "button"));
    assert.deepEqual(explicit(R1), { minWidth: 96, minHeight: 96 }, "a larger explicit targetSize wins");
    const below = minimum(one(render(element(Button, { title: "Save", targetSize: 60 }), R1), label("Save"), "button"));
    assert.deepEqual(below, { minWidth: 80, minHeight: 80 }, "a smaller explicit targetSize never shrinks below the theme");

    const icon = (theme, props = {}) => minimum(one(render(element(IconButton, { icon: null, "aria-label": "Close", ...props }), theme), label("Close"), "icon button"));
    assert.deepEqual(icon(null, { size: "sm" }), { minWidth: 44, minHeight: 44 });
    assert.deepEqual(icon(null), { minWidth: 48, minHeight: 48 }, "md keeps 48");
    assert.deepEqual(icon(R1, { size: "sm" }), { minWidth: 80, minHeight: 80 });
    assert.deepEqual(icon(R1, { targetSize: 96 }), { minWidth: 96, minHeight: 96 });
    const pinned = (theme, props = {}) => minimum(one(render(element(IconButton, { icon: null, "aria-label": "Close", style: { minWidth: 20, minHeight: 20 }, ...props }), theme), label("Close"), "icon button"));
    assert.deepEqual(pinned(null), { minWidth: 20, minHeight: 20 }, "without a provider an authored style still wins, as before");
    assert.deepEqual(pinned(R1), { minWidth: 80, minHeight: 80 }, "a raised theme target holds over an authored style");

    const { Toast } = src("feedback/Toast.shared.tsx");
    const toast = theme => render(element(Toast, { title: "Saved", action: { label: "Undo", onPress: noop }, onDismiss: noop }), theme);
    for (const [theme, size] of [[null, 44], [R1, 80]]) {
      const tree = toast(theme);
      assert.deepEqual(minimum(one(tree, label("Dismiss Saved"), "dismiss")), { minWidth: size, minHeight: size }, "toast dismiss");
      assert.deepEqual(minimum(one(tree, label("Undo"), "action")), { minWidth: size, minHeight: size }, "toast action");
    }

    const { SearchBar } = src("forms/SearchBar.tsx");
    for (const [theme, size] of [[null, 44], [R1, 80]]) {
      const tree = render(element(SearchBar, { value: "tea", onChangeText: noop, label: "Search" }), theme);
      assert.deepEqual(minimum(one(tree, label("Clear search"), "clear")), { minWidth: size, minHeight: size }, "search clear");
    }

    const { AlertDialog } = src("overlays/AlertDialog.web.tsx");
    for (const [theme, size] of [[null, 44], [R1, 80]]) {
      const tree = render(element(AlertDialog, { open: true, onOpenChange: noop, title: "Delete", confirmLabel: "Delete", onConfirm: noop }), theme);
      for (const name of ["Cancel", "Delete"]) {
        const buttons = all(tree, n => label(name)(n) && n.props.accessibilityRole === "button");
        assert.ok(buttons.length >= 1, "alert " + name);
        for (const b of buttons) assert.deepEqual(minimum(b), { minWidth: size, minHeight: size }, "alert " + name);
      }
    }
  });

  test(`${os}: kit Switch, SettingSwitch, Checkbox and Radio rows take the theme target`, () => {
    const { src, render } = loader(os);
    const { Switch } = src("forms/Switch.kit.tsx");
    const { SettingSwitch } = src("forms/SettingSwitch.tsx");
    const { Checkbox } = src("forms/Checkbox.kit.tsx");
    const { RadioGroup, RadioGroupItem } = src("forms/Radio.kit.tsx");
    for (const [theme, size] of [[null, 44], [R1, 80]]) {
      const expected = { minWidth: size, minHeight: size };
      const sw = render(element(Switch, { label: "Wi-Fi", value: true, onValueChange: noop }), theme);
      assert.deepEqual(minimum(one(sw, n => n.props.accessibilityRole === "switch", "switch")), expected, "switch");
      const setting = render(element(SettingSwitch, { label: "Grid", on: false, onChange: noop }), theme);
      assert.equal(styleOf(one(setting, n => n.props.accessibilityLabel === "Grid" && n.props.style, "setting row")).minHeight, size, "setting switch");
      const cb = render(element(Checkbox, { label: "Agree", checked: false, onCheckedChange: noop }), theme);
      assert.deepEqual(minimum(one(cb, n => n.props.accessibilityRole === "checkbox" || n.props.role === "checkbox", "checkbox")), expected, "checkbox");
      const radio = render(element(RadioGroup, { value: "a", onValueChange: noop, "aria-label": "Size",
        children: element(RadioGroupItem, { value: "a", label: "Small" }) }), theme);
      assert.deepEqual(minimum(one(radio, n => n.props.accessibilityRole === "radio" || n.props.role === "radio", "radio")), expected, "radio");
    }
  });

  test(`${os}: SegmentedControl, TabBar, ListItem and TextField raise their class-name minimum inline`, () => {
    const { src, render } = loader(os);
    const { SegmentedControl } = src("SegmentedControl.tsx");
    const { TabBar } = src("TabBar.tsx");
    const { ListItem } = src("List.tsx");
    const { TextField } = src("TextField.tsx");
    const options = [{ value: "a", label: "A" }, { value: "b", label: "B" }];
    for (const [theme, size] of [[null, 44], [R1, 80]]) {
      const seg = render(element(SegmentedControl, { options, value: "a", onChange: noop, "aria-label": "Mode" }), theme);
      for (const s of all(seg, n => n.props.role === "radio")) assert.deepEqual(minimum(s), { minWidth: size, minHeight: size }, "segment");
    }
    const tabs = [{ key: "p", label: "Profile", active: true }, { key: "r", label: "Runtime" }];
    for (const density of ["navigation", "compact"]) {
      const plain = all(render(element(TabBar, { tabs, density }), null), n => label("Profile")(n));
      assert.equal(plain.length, 1);
      assert.match(plain[0].props.className, /min-h-11 min-w-11/, "44 comes from the classes without a provider");
      assert.equal(plain[0].props.style, undefined, "no inline minimum without a provider");
      const raised = one(render(element(TabBar, { tabs, density }), R1), label("Profile"), "tab");
      assert.deepEqual(minimum(raised), { minWidth: 80, minHeight: 80 }, density + " tab");
    }
    const row = theme => one(render(element(ListItem, { children: "Battery", onPress: noop }), theme), n => n.props.accessibilityRole === "button", "row");
    assert.match(row(null).props.className, /min-h-11/);
    assert.equal(styleOf(row(null)).minHeight, undefined);
    assert.equal(styleOf(row(R1)).minHeight, 80);
    const still = one(render(element(ListItem, { children: "Battery" }), R1), n => n.props.className?.includes("min-h-11"), "static row");
    assert.equal(styleOf(still).minHeight, undefined, "a row without onPress is not a press target");
    const input = theme => one(render(element(TextField, { id: "name", label: "Name", value: "", onChangeText: noop }), theme), n => n.props.className?.includes("flex-1 min-h-11"), "input");
    assert.equal(styleOf(input(null)).minHeight, undefined);
    assert.equal(styleOf(input(R1)).minHeight, 80);
  });

  test(`${os}: SliderField row, Reset and track take the theme target`, () => {
    const { src, render } = loader(os);
    const { SliderField } = src("shell/SliderField.tsx");
    const props = { label: "Volume", value: 3, min: 0, max: 10, step: 1, defaultValue: 5, onCommit: noop, testID: "vol" };
    for (const [theme, size] of [[null, 44], [R1, 80]]) {
      const tree = render(element(SliderField, props), theme);
      const reset = one(tree, label("Reset Volume"), "reset");
      if (theme) assert.deepEqual(minimum(reset), { minWidth: size, minHeight: size }, "reset");
      else { assert.match(reset.props.className, /min-h-11 min-w-11/); assert.equal(reset.props.style, undefined); }
      assert.equal(styleOf(one(tree, n => n.props.accessibilityRole === "adjustable", "track")).minHeight, size, "track");
      const rows = all(tree, n => styleOf(n).flexDirection === "row" && styleOf(n).gap === 8);
      assert.ok(rows.some(r => styleOf(r).minHeight === size), "label row");
    }
  });
}

test("qnx: Sheet close control and grip take the theme target", () => {
  const { src, render } = loader("qnx");
  const { Sheet } = src("overlays/Sheet.qnx.tsx");
  for (const [theme, size] of [[null, 44], [R1, 80]]) {
    const tree = render(element(Sheet, { open: true, onOpenChange: noop, title: "Filters", closeLabel: "Close filters", snapPoints: ["half", "full"] }), theme);
    assert.deepEqual(minimum(one(tree, label("Close filters"), "close")), { minWidth: size, minHeight: size }, "close");
    assert.equal(styleOf(one(tree, label("Sheet height"), "grip")).height, size, "grip");
  }
});

test("web: Sheet grip height follows a raised theme target and keeps its class otherwise", () => {
  const { src, render } = loader("web");
  const { Sheet } = src("overlays/Sheet.tsx");
  const props = { open: true, onOpenChange: noop, title: "Filters", closeLabel: "Close filters", snapPoints: ["half", "full"] };
  const grip = tree => all(tree, n => typeof n.props.className === "string" && n.props.className.includes("cursor-grab"));
  for (const [theme, size] of [[null, 44], [R1, 80]]) {
    const tree = render(element(Sheet, props), theme);
    assert.deepEqual(minimum(one(tree, label("Close filters"), "close")), { minWidth: size, minHeight: size }, "close");
    for (const g of grip(tree)) {
      assert.match(g.props.className, /h-11/);
      assert.equal(styleOf(g).height, theme ? size : undefined, "grip");
    }
  }
});
