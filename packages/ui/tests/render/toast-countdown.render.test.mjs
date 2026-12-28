import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "@typescript/typescript6";

const Text = Symbol("Text"), View = Symbol("View"), Button = Symbol("Button");
const element = (type, props) => ({ type, props });
const src = new URL("../../src/components/", import.meta.url);
const noop = () => {};
const modules = new Map([
  ["react", {
    createContext: () => ({ Provider: Symbol("Provider") }), useContext: () => null, useMemo: f => f(),
    useEffect: noop, useRef: v => ({ current: v }), useSyncExternalStore: (_s, get) => get(),
  }],
  ["react-native", {
    Text, View, Pressable: Symbol("Pressable"), Platform: { OS: "qnx" },
    AccessibilityInfo: {}, Animated: { View: Symbol("Animated.View"), Value: class {} }, Easing: {},
  }],
  ["react/jsx-runtime", { jsx: element, jsxs: element, Fragment: Symbol("Fragment") }],
  [new URL("Button.tsx", src).href, { Button }],
]);
function load(url) {
  if (modules.has(url.href)) return modules.get(url.href);
  const exports = {};
  const code = ts.transpileModule(readFileSync(url, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  runInNewContext(code, { exports, setInterval, clearInterval, require: id => {
    if (id.startsWith(".")) return load(new URL(id, url));
    // The real motion tokens, read from source so the test needs no build.
    if (id === "@nyc-tron/core/theme") return load(new URL("../../../core/src/theme.ts", import.meta.url));
    assert.ok(modules.has(id), "unexpected runtime dependency: " + id);
    return modules.get(id);
  } }, { filename: url.pathname });
  modules.set(url.href, exports);
  return exports;
}
const { Toast, ToastCountdown, toastAnnouncement } = load(new URL("feedback/Toast.shared.tsx", src));
const { createToastStore } = load(new URL("feedback/toast-model.ts", src));
const find = (node, pred) => {
  if (!node || typeof node !== "object") return null;
  if (pred(node)) return node;
  for (const child of [node.props?.children].flat()) { const hit = find(child, pred); if (hit) return hit; }
  return null;
};

test("the announcement names the action so a screen reader user knows to reach it", () => {
  const undo = { label: "Undo", onPress: noop };
  assert.equal(toastAnnouncement({ title: "Deleted 3 photos", action: undo }), "Deleted 3 photos. Undo available.");
  assert.equal(toastAnnouncement({ title: "Deleted 3 photos.", action: undo }), "Deleted 3 photos. Undo available.");
  assert.equal(toastAnnouncement({ title: "Saved", description: "Synced to your library" }), "Saved. Synced to your library");
  assert.equal(toastAnnouncement({ title: "Saved" }), "Saved");
});

test("an undo toast draws whole seconds left beside the action, hidden from screen readers", () => {
  let now = 0;
  const store = createToastStore({ scheduler: { now: () => now, set: () => 1, clear: noop } });
  const id = store.show({ title: "Deleted 3 photos", action: { label: "Undo", onPress: noop }, duration: 6000 });
  const tick = ToastCountdown({ store, id });
  const card = Toast({ title: "Deleted 3 photos", action: { label: "Undo", onPress: noop }, countdown: tick });
  const row = find(card, n => n.type === View && [n.props.children].flat().some(c => c?.type === Button));
  const [button, countdown] = [row.props.children].flat().filter(Boolean);
  assert.equal(button.props.title, "Undo");
  assert.equal(countdown, tick, "the countdown sits after the action");

  assert.equal(tick.type, Text);
  assert.equal(tick.props.children, "6s");
  assert.match(tick.props.className, /\btabular-nums\b/);
  assert.equal(tick.props.accessibilityElementsHidden, true);
  assert.equal(tick.props.importantForAccessibility, "no-hide-descendants");
  assert.equal(tick.props["aria-hidden"], true);
  assert.equal(tick.props.style, undefined, "no animated style: the same with reduce motion on");

  now = 1200;
  assert.equal(ToastCountdown({ store, id }).props.children, "5s", "whole seconds, rounded up");
  store.pause("focus");
  now = 60000;
  assert.equal(ToastCountdown({ store, id }).props.children, "5s", "focus holds it");
});

test("a toast that stays until dismissed draws no countdown", () => {
  const store = createToastStore({ scheduler: { now: () => 0, set: () => 1, clear: noop } });
  const id = store.show({ title: "Deleted 3 photos", action: { label: "Undo", onPress: noop } });
  assert.equal(ToastCountdown({ store, id }), null);
});
