import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "@typescript/typescript6";

// A minimal hook host: refs persist across renders, layout effects run when
// their deps change, and cleanups run on unmount.
function hookHost() {
  let slots = [], cursor = 0, effects = [], pending = [];
  const react = {
    useRef: initial => (slots[cursor] ??= { current: initial }, slots[cursor++]),
    useLayoutEffect: (fn, deps) => {
      const i = cursor++, prev = slots[i];
      const changed = !prev || !deps || deps.some((d, k) => !Object.is(d, prev.deps[k]));
      slots[i] = { deps: deps ?? [], cleanup: prev?.cleanup };
      if (changed) pending.push(i => { slots[i].cleanup?.(); const c = fn(); slots[i].cleanup = typeof c === "function" ? c : undefined; }), effects.push(i);
    },
  };
  return {
    react,
    render(run) { cursor = 0; pending = []; effects = []; run(); pending.forEach((f, k) => f(effects[k])); },
    unmount() { for (const s of slots) s?.cleanup?.(); },
  };
}

function load(os) {
  const host = hookHost();
  const events = [];
  const modules = new Map([
    ["react", host.react],
    ["react-native", {
      Platform: { OS: os },
      AccessibilityInfo: { sendAccessibilityEvent: (node, type) => events.push([node.name, type]) },
    }],
  ]);
  const cache = new Map();
  const loadUrl = url => {
    if (cache.has(url.href)) return cache.get(url.href);
    const exports = {};
    const code = ts.transpileModule(readFileSync(url, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS },
    }).outputText;
    runInNewContext(code, { exports, require: id => {
      if (id.startsWith(".")) return loadUrl(new URL(id, url));
      assert.ok(modules.has(id), "unexpected runtime dependency: " + id);
      return modules.get(id);
    } }, { filename: url.pathname });
    cache.set(url.href, exports);
    return exports;
  };
  const mod = loadUrl(new URL("../../src/components/overlays/return-focus.ts", import.meta.url));
  return { ...mod, host, events };
}

const opener = () => { const node = { name: "opener", focused: 0, focus() { this.focused++; } }; return { node, ref: { current: node } }; };

test("QNX: closing hands keyboard and screen-reader focus back to the opener", () => {
  const { useReturnFocus, host, events } = load("qnx");
  const { node, ref } = opener();
  host.render(() => useReturnFocus(false, ref));
  assert.equal(node.focused, 0, "never opened, nothing to return");
  host.render(() => useReturnFocus(true, ref));
  assert.equal(node.focused, 0, "opening does not move focus to the opener");
  host.render(() => useReturnFocus(false, ref));
  assert.equal(node.focused, 1);
  assert.deepEqual(events, [["opener", "focus"]]);
  host.render(() => useReturnFocus(false, ref));
  assert.equal(node.focused, 1, "staying closed does not refocus");
});

test("Marathon: unmounting while open returns focus; unmounting closed does not", () => {
  const a = load("marathon"), first = opener();
  a.host.render(() => a.useReturnFocus(true, first.ref));
  a.host.unmount();
  assert.equal(first.node.focused, 1);

  const b = load("marathon"), second = opener();
  b.host.render(() => b.useReturnFocus(true, second.ref));
  b.host.render(() => b.useReturnFocus(false, second.ref));
  b.host.unmount();
  assert.equal(second.node.focused, 1, "closed then unmounted returns focus once");
});

test("web leaves focus restoration to useRestoreFocus", () => {
  const { useReturnFocus, host, events } = load("web");
  const { node, ref } = opener();
  host.render(() => useReturnFocus(true, ref));
  host.render(() => useReturnFocus(false, ref));
  assert.equal(node.focused, 0);
  assert.deepEqual(events, []);
});

test("returnFocusTo reports an unmounted target instead of failing silently", () => {
  const { returnFocusTo } = load("qnx");
  assert.equal(returnFocusTo(undefined), false);
  assert.equal(returnFocusTo({ current: null }), false);
});
