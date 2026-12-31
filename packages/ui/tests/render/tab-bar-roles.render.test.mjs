import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "@typescript/typescript6";

// Runs the real TabBar with mocked React Native hosts for each platform and
// checks the roles each platform's accessibility bridge needs. RN maps role
// "tab" to no iOS trait, so iOS uses buttons inside a "tabbar" container.
const View = Symbol("View"), Pressable = Symbol("Pressable"), Text = Symbol("Text");
const element = (type, props) => ({ type, props });
function load(os) {
  const cache = new Map([
    // createContext/useContext serve theme-context.ts; no provider, so useContext gives null.
    ["react", { useRef: () => ({ current: [] }), createContext: value => ({ value }), useContext: context => context.value }],
    ["react-native", { View, Pressable, Text, Platform: { OS: os }, I18nManager: { isRTL: false } }],
    ["react/jsx-runtime", { jsx: element, jsxs: element, Fragment: Symbol("Fragment") }],
  ]);
  const visit = url => {
    if (cache.has(url.href)) return cache.get(url.href);
    const exports = {};
    cache.set(url.href, exports);
    const code = ts.transpileModule(readFileSync(url, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    runInNewContext(code, { exports, require: id => id.startsWith(".") ? visit(new URL(id, url)) : cache.get(id) }, { filename: url.pathname });
    return exports;
  };
  return visit(new URL("../../src/components/TabBar.tsx", import.meta.url)).TabBar;
}
const tabs = [{ key: "p", label: "Profile", active: true }, { key: "r", label: "Runtime" }];
const items = bar => [].concat(bar.props.children);
const plain = value => JSON.parse(JSON.stringify(value));

for (const os of ["ios", "android", "web"]) {
  test(`${os}: tabs expose the tab role and selected state inside a tab container`, () => {
    const bar = load(os)({ tabs, "aria-label": "Sections" });
    const [first, second] = items(bar);
    if (os === "ios") {
      assert.equal(bar.props.accessibilityRole, "tabbar");
      assert.equal(bar.props.role, undefined);
      for (const tab of [first, second]) { assert.equal(tab.props.accessibilityRole, "button"); assert.equal(tab.props.role, undefined); }
    } else {
      assert.equal(bar.props.role, "tablist");
      for (const tab of [first, second]) assert.equal(tab.props.role, "tab");
    }
    assert.equal(bar.props["aria-label"], "Sections");
    assert.deepEqual(plain(first.props.accessibilityState), { selected: true, disabled: false });
    assert.deepEqual(plain(second.props.accessibilityState), { selected: false, disabled: false });
    assert.equal(first.props["aria-label"], "Profile");
  });
}

test("navigation semantics keep links on every platform", () => {
  for (const os of ["ios", "android", "web"]) {
    const bar = load(os)({ tabs, semantics: "navigation" });
    assert.equal(bar.props.role, "navigation", os);
    for (const tab of items(bar)) { assert.equal(tab.props.role, "link", os); assert.equal(tab.props.accessibilityRole, undefined, os); }
  }
});
