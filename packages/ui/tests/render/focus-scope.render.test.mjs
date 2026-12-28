import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "@typescript/typescript6";
import { createStore } from "zustand/vanilla";

const View = Symbol("View"), Provider = Symbol("Provider");
const element = (type, props) => ({ type, props });
function load(os) {
  const modules = new Map([
    ["react", { createContext: () => ({ Provider }), useContext: () => null, useLayoutEffect: () => {}, useRef: v => ({ current: v }) }],
    ["react-native", { View, Platform: { OS: os }, AccessibilityInfo: { sendAccessibilityEvent: () => {} } }],
    ["react/jsx-runtime", { jsx: element, jsxs: element }],
    ["zustand", { useStore: (store, sel) => sel(store.getState()) }],
    ["zustand/vanilla", { createStore }],
  ]);
  const cache = new Map();
  const loadUrl = url => {
    if (cache.has(url.href)) return cache.get(url.href);
    const exports = {};
    const code = ts.transpileModule(readFileSync(url, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    runInNewContext(code, { exports, require: id => {
      if (id.startsWith(".")) return loadUrl(new URL(id, url));
      assert.ok(modules.has(id), "unexpected runtime dependency: " + id);
      return modules.get(id);
    } }, { filename: url.pathname });
    cache.set(url.href, exports);
    return exports;
  };
  return loadUrl(new URL("../../src/components/shell/FocusScope.tsx", import.meta.url));
}
const key = k => { const e = { nativeEvent: { key: k }, prevented: 0, preventDefault() { this.prevented++; }, stopPropagation() {} }; return e; };

test("FocusScope maps keys onto the scope on QNX and consumes only what it handled", () => {
  const { FocusScope, createFocusScope } = load("qnx");
  const ran = [];
  const scope = createFocusScope({ onBack: () => ran.push("back") });
  scope.register({ id: "shutter", onActivate: () => ran.push("shutter") });
  scope.register({ id: "flip" });
  const view = FocusScope({ scope, children: null }).props.children;
  assert.equal(view.type, View);
  const down = key("ArrowDown"); view.props.onKeyDown(down);
  assert.equal(scope.getState().focused, "shutter"); assert.equal(down.prevented, 1);
  view.props.onKeyDown(key("Enter"));
  view.props.onKeyDown(key("Escape"));
  assert.deepEqual(ran, ["shutter", "back"]);
  scope.focus("flip");
  const enter = key("Enter"); view.props.onKeyDown(enter);
  assert.equal(enter.prevented, 0, "an item without an action leaves Enter to the control");
  const tab = key("Tab"); view.props.onKeyDown(tab);
  assert.equal(tab.prevented, 0);
});

test("on iOS and Android the scope is driven by the app's input, not view keys", () => {
  const { FocusScope, createFocusScope } = load("ios");
  const view = FocusScope({ scope: createFocusScope() }).props.children;
  assert.equal(view.props.onKeyDown, undefined);
});

test("useFocusItem outside a scope is inert", () => {
  const { useFocusItem } = load("web");
  const item = useFocusItem({ id: "x" });
  assert.equal(item.focused, false);
  assert.equal(item.ringClassName, "");
});
