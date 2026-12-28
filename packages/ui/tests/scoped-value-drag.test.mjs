// useScopedValueDrag is the scaffold SliderField, RangeSlider and RotaryKnob
// share. A small hook runner (refs and layout effects with dependency
// checks) drives it the way React does: render, then layout effects.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { createStore } from "zustand/vanilla";
import ts from "@typescript/typescript6";

const here = dirname(fileURLToPath(import.meta.url));

function runner() {
  const slots = [], effects = new Map();
  let cursor = 0, queue = [];
  const same = (a, b) => a && b && a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
  const react = {
    useRef: value => { const i = cursor++; return slots[i] ?? (slots[i] = { current: value }); },
    useLayoutEffect: (fn, deps) => { queue.push({ i: cursor++, fn, deps }); },
  };
  const I18nManager = { isRTL: false };
  const cache = new Map();
  const load = path => {
    if (cache.has(path)) return cache.get(path);
    const exports = {};
    cache.set(path, exports);
    const code = ts.transpileModule(readFileSync(path, "utf8"), { compilerOptions: {
      module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, verbatimModuleSyntax: false } }).outputText;
    const mocks = { react, "react-native": { I18nManager }, "zustand/vanilla": { createStore } };
    runInNewContext(code, { exports, globalThis, require: name => mocks[name] ?? load(resolve(dirname(path), name)) }, { filename: path });
    return exports;
  };
  const { useScopedValueDrag } = load(resolve(here, "../src/components/shell/useScopedValueDrag.ts"));
  return {
    I18nManager,
    render(options) {
      cursor = 0; queue = [];
      const result = useScopedValueDrag(options);
      for (const { i, fn, deps } of queue) {
        const prior = effects.get(i);
        if (prior && deps && same(prior.deps, deps)) continue;
        prior?.cleanup?.();
        effects.set(i, { deps, cleanup: fn() });
      }
      return result;
    },
    unmount() { for (const { cleanup } of effects.values()) cleanup?.(); effects.clear(); },
  };
}

function control() {
  const log = [];
  const options = (boundary, extra = {}) => ({
    boundary, disabled: false, values: { boundary, disabled: extra.disabled ?? false },
    initial: () => ({ preview: undefined }),
    geometry: {
      read: (x, _y, width) => Number.isFinite(x) && width > 0 ? { x, width } : undefined,
      same: (a, b) => a.x === b.x && a.width === b.width,
      measured: () => log.push("measured"),
    },
    drag: {
      start: () => log.push("start"),
      move: point => log.push(["move", point.x]),
      commit: valid => log.push(["commit", valid]),
      cancel: valid => log.push(["cancel", valid]),
    },
    ...extra,
  });
  return { log, options };
}

test("a drag previews, then commits once inside the boundary it started in", () => {
  const hook = runner(), { log, options } = control();
  const scaffold = hook.render(options("a"));
  assert.deepEqual(log, [], "mounting with no drag cancels nothing");
  scaffold.drag.begin();
  scaffold.drag.move({ x: 4, y: 0 });
  scaffold.drag.release();
  scaffold.drag.release();
  assert.deepEqual(log, ["start", ["move", 4], ["commit", true]]);
  assert.equal(scaffold.allowed(), true);
  assert.equal(typeof scaffold.store.getState, "function");
  assert.equal(scaffold.store, hook.render(options("a")).store, "one store per instance");
});

test("a new boundary cancels a drag as invalid, and a stale render is no longer allowed", () => {
  const hook = runner(), { log, options } = control();
  const first = hook.render(options("a"));
  first.drag.begin();
  const second = hook.render(options("b"));
  assert.deepEqual(log, ["start", ["cancel", false]]);
  second.drag.move({ x: 1, y: 1 });
  assert.equal(first.allowed(), false, "the old render's handlers are out of scope");
  assert.equal(second.allowed(), true);
  second.drag.begin();
  hook.render(options("b"));
  second.drag.move({ x: 2, y: 0 });
  assert.deepEqual(log.slice(2), ["start", ["move", 2]], "an unchanged boundary keeps the drag");
  hook.unmount();
  assert.deepEqual(log.at(-1), ["cancel", false], "unmounting cancels without committing");
  assert.equal(second.allowed(), false);
});

test("a disabled control never starts, and disabling mid-drag cancels on the next move", () => {
  const hook = runner(), { log, options } = control();
  let scaffold = hook.render(options("a", { disabled: true, values: { boundary: "a", disabled: true } }));
  scaffold.drag.begin();
  assert.deepEqual(log, []);
  assert.equal(scaffold.allowed(), false);
  scaffold = hook.render(options("a"));
  scaffold.drag.begin();
  scaffold = hook.render({ ...options("a"), values: { boundary: "a", disabled: true } });
  scaffold.drag.move({ x: 3, y: 0 });
  assert.deepEqual(log, ["start", ["cancel", false]]);
});

test("measuring keeps the last usable frame and cancels a drag when the target moves", () => {
  const hook = runner(), { log, options } = control();
  const frames = [[10, 0, 100, 20], [10, 0, 0, 20], [10, 0, 100, 20], [30, 0, 100, 20]];
  let scaffold = hook.render(options("a"));
  scaffold.target.current = { measureInWindow: callback => callback(...frames.shift()) };
  scaffold.measure();
  assert.deepEqual({ ...scaffold.geometry.current }, { x: 10, width: 100 });
  scaffold.measure();
  assert.deepEqual({ ...scaffold.geometry.current }, { x: 10, width: 100 }, "a zero-width frame is ignored");
  scaffold.drag.begin();
  scaffold.measure();
  assert.deepEqual(log, ["measured", "measured", "start", "measured"], "the same frame keeps the drag");
  scaffold.measure();
  assert.deepEqual(log.slice(4), [["cancel", true], "measured"]);
  assert.deepEqual({ ...scaffold.geometry.current }, { x: 30, width: 100 });
  scaffold.target.current = { measureInWindow: callback => callback(50, 0, 10, 10) };
  const next = hook.render(options("b"));
  assert.deepEqual({ ...next.geometry.current }, { x: 50, width: 10 }, "a new boundary measures again");
  scaffold.target.current = { measureInWindow: callback => callback(70, 0, 10, 10) };
  scaffold.measure();
  assert.deepEqual({ ...next.geometry.current }, { x: 50, width: 10 }, "an old render's measurement is dropped");
});

test("slider keys: Escape cancels, Ctrl or Cmd pass through, arrows flip only when asked", () => {
  const hook = runner(), { log, options } = control();
  const scaffold = hook.render(options("a"));
  const actions = [];
  const press = (handler, key, extra = {}) => {
    let prevented = false;
    handler({ nativeEvent: { key, ...extra }, preventDefault: () => { prevented = true; } });
    return prevented;
  };
  const flipping = scaffold.keyDown(action => actions.push(action), { flipInRTL: true });
  const fixed = scaffold.keyDown(action => actions.push(action), { flipInRTL: false });
  hook.I18nManager.isRTL = true;
  assert.equal(press(flipping, "ArrowRight"), true);
  assert.equal(press(fixed, "ArrowRight", { shiftKey: true }), true);
  assert.equal(press(fixed, "ArrowLeft", { altKey: true }), true);
  assert.equal(press(flipping, "s", { ctrlKey: true }), false);
  assert.equal(press(flipping, "ArrowUp", { metaKey: true }), false);
  assert.equal(press(flipping, "Tab"), false);
  assert.deepEqual(JSON.parse(JSON.stringify(actions)), [{ kind: "step", steps: -1 }, { kind: "step", steps: 10 }, { kind: "step", steps: -0.1 }]);
  scaffold.drag.begin();
  assert.equal(press(flipping, "Escape"), false);
  assert.deepEqual(log, ["start", ["cancel", true]]);
  hook.render(options("b"));
  assert.equal(press(flipping, "Home"), false, "a stale render's key handler does nothing");
  assert.equal(actions.length, 3);
});
