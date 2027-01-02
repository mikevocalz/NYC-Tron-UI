// The keyboard, gesture and measuring helpers that moved onto one shared
// implementation (@nyc-tron/core/roving-focus, gestures/gesture-lifecycle,
// overlays/window-frame) must answer exactly as the copies they replaced.
// Each "legacy" function below is the previous implementation, verbatim.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "@typescript/typescript6";
import * as choice from "../src/components/forms/choice-keys.ts";
import * as shell from "../src/components/shell/shell-keys.ts";
import { adjustKey } from "../src/components/gestures/adjust-keys.ts";
import { createDragController } from "../src/components/gestures/drag-controller.ts";
import { createValueGesture } from "../src/components/gestures/value-gesture.ts";
import { measureAnchor } from "../src/components/overlays/measure-anchor.ts";
import { measurableView, measureWindowFrame } from "../src/components/overlays/window-frame.ts";

// --- previous implementations ------------------------------------------------
const legacyChoiceArrowStep = (key, axis, rtl) => {
  const horizontal = axis !== "vertical", vertical = axis !== "horizontal";
  if (horizontal && key === "ArrowRight") return rtl ? -1 : 1;
  if (horizontal && key === "ArrowLeft") return rtl ? 1 : -1;
  if (vertical && key === "ArrowDown") return 1;
  if (vertical && key === "ArrowUp") return -1;
  return null;
};
function legacyNextChoiceIndex(current, key, disabled, { axis = "horizontal", rtl = false, wrap = true } = {}) {
  const enabled = disabled.map((off, i) => off ? -1 : i).filter(i => i >= 0);
  if (!enabled.length) return null;
  if (key === "Home") return enabled[0];
  if (key === "End") return enabled[enabled.length - 1];
  const step = legacyChoiceArrowStep(key, axis, rtl);
  if (step === null) return null;
  const pos = enabled.indexOf(current);
  if (pos < 0) return step === 1 ? enabled[0] : enabled[enabled.length - 1];
  const next = pos + step;
  if (wrap) return enabled[(next + enabled.length) % enabled.length];
  return enabled[Math.max(0, Math.min(enabled.length - 1, next))];
}
function legacyRovingStop(selected, disabled) {
  if (selected >= 0 && selected < disabled.length && !disabled[selected]) return selected;
  return disabled.findIndex(off => !off);
}
function legacyShellArrowStep(key, axis, rtl) {
  if (axis === "horizontal") {
    if (key === "ArrowRight") return rtl ? -1 : 1;
    if (key === "ArrowLeft") return rtl ? 1 : -1;
    return null;
  }
  if (key === "ArrowDown") return 1;
  if (key === "ArrowUp") return -1;
  return null;
}
function legacyRovingTarget(current, key, disabled, axis, rtl) {
  const enabled = disabled.flatMap((off, i) => off ? [] : [i]);
  if (!enabled.length) return null;
  if (key === "Home") return enabled[0];
  if (key === "End") return enabled[enabled.length - 1];
  const step = legacyShellArrowStep(key, axis, rtl);
  if (step === null) return null;
  const at = enabled.indexOf(current);
  if (at < 0) return step === 1 ? enabled[0] : enabled[enabled.length - 1];
  return enabled[(at + step + enabled.length) % enabled.length];
}
function legacyAdjustKey(key, rtl = false) {
  switch (key) {
    case "ArrowRight": return { kind: "step", direction: rtl ? -1 : 1 };
    case "ArrowLeft": return { kind: "step", direction: rtl ? 1 : -1 };
    case "ArrowUp": return { kind: "step", direction: 1 };
    case "ArrowDown": return { kind: "step", direction: -1 };
    case "PageUp": return { kind: "page", direction: 1 };
    case "PageDown": return { kind: "page", direction: -1 };
    case "Home": return { kind: "min" };
    case "End": return { kind: "max" };
    case "Escape": return { kind: "cancel" };
    default: return undefined;
  }
}
function legacyDragController(callbacks) {
  let active = false;
  const cancel = () => { if (!active) return; active = false; callbacks.cancel(); };
  return {
    begin() { cancel(); if (callbacks.disabled()) return; active = true; callbacks.start(); },
    move(point) { if (!active) return; if (callbacks.disabled()) cancel(); else callbacks.move(point); },
    release() { if (!active) return; active = false; if (callbacks.disabled()) callbacks.cancel(); else callbacks.commit(); },
    cancel,
  };
}
function legacyValueGesture(callbacks) {
  let session;
  const cancel = () => { if (!session) return; const { start } = session; session = undefined; callbacks.preview(start); };
  return {
    get active() { return session !== undefined; },
    begin(start) { cancel(); if (callbacks.disabled()) return; session = { start, current: start }; },
    update(next) {
      if (!session) return;
      if (callbacks.disabled()) { cancel(); return; }
      if (callbacks.equals(next, session.current)) return;
      session.current = next;
      callbacks.preview(next);
    },
    release() {
      if (!session) return;
      const { start, current } = session;
      session = undefined;
      if (callbacks.disabled()) { callbacks.preview(start); return; }
      if (!callbacks.equals(start, current)) callbacks.commit(current);
    },
    cancel,
  };
}

// --- inputs -------------------------------------------------------------------
const KEYS = ["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown", "Escape", "Enter", " ", "a", "", undefined];
const patterns = n => Array.from({ length: 2 ** n }, (_, bits) => Array.from({ length: n }, (_, i) => !!(bits & (1 << i))));
const DISABLED = [[], ...[1, 2, 3, 4].flatMap(patterns)];

test("choice-keys answers exactly as before for every key, axis, direction and disabled pattern", () => {
  for (const disabled of DISABLED) for (const key of KEYS) for (const rtl of [false, true]) {
    for (const axis of ["horizontal", "vertical", "both", undefined]) {
      for (const current of [-1, ...disabled.keys(), disabled.length]) for (const wrap of [true, false, undefined]) {
        const options = { axis, rtl, wrap };
        assert.equal(choice.nextChoiceIndex(current, key, disabled, options), legacyNextChoiceIndex(current, key, disabled, options));
      }
      if (axis) assert.equal(choice.arrowStep(key, axis, rtl), legacyChoiceArrowStep(key, axis, rtl));
    }
    for (const selected of [-1, ...disabled.keys(), disabled.length]) {
      assert.equal(choice.rovingStop(selected, disabled), legacyRovingStop(selected, disabled));
    }
  }
  assert.equal(choice.nextChoiceIndex(0, "ArrowRight", [false, false]), legacyNextChoiceIndex(0, "ArrowRight", [false, false]));
});

test("shell-keys answers exactly as before, including the vertical reading of any non-horizontal axis", () => {
  for (const disabled of DISABLED) for (const key of KEYS) for (const rtl of [false, true]) {
    for (const axis of ["horizontal", "vertical", "both", "diagonal"]) {
      assert.equal(shell.arrowStep(key, axis, rtl), legacyShellArrowStep(key, axis, rtl), `${key} ${axis}`);
      for (const current of [-1, ...disabled.keys(), disabled.length]) {
        assert.equal(shell.rovingTarget(current, key, disabled, axis, rtl), legacyRovingTarget(current, key, disabled, axis, rtl));
      }
    }
  }
});

test("domIsRTL and nodeIsRTL stay the same answer", () => {
  const saved = globalThis.getComputedStyle;
  try {
    for (const style of [undefined, () => ({ direction: "rtl" }), () => ({ direction: "ltr" }), () => ({}), () => { throw new Error("x"); }]) {
      if (style) globalThis.getComputedStyle = style; else delete globalThis.getComputedStyle;
      for (const node of [null, undefined, {}, 0]) {
        const expected = !!node && typeof style === "function" && (() => { try { return style(node).direction === "rtl"; } catch { return false; } })();
        assert.equal(choice.domIsRTL(node), expected);
        assert.equal(shell.nodeIsRTL(node), expected);
      }
    }
  } finally {
    if (saved === undefined) delete globalThis.getComputedStyle; else globalThis.getComputedStyle = saved;
  }
});

test("adjustKey keeps its intents while reading the slider key map", () => {
  for (const key of [...KEYS, "Spacebar", "ArrowLeftx", null]) for (const rtl of [false, true, undefined, 0, 1]) {
    assert.deepEqual(adjustKey(key, rtl), legacyAdjustKey(key, rtl), `${key} ${rtl}`);
  }
  assert.deepEqual(adjustKey("ArrowRight"), legacyAdjustKey("ArrowRight"));
});

// A seeded walk of begin/move/release/cancel with the control flipping
// disabled, logging every callback and what `active` read inside it.
function rng(seed) { return () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648; }
const pick = (random, list) => list[Math.floor(random() * list.length)];

test("the drag controller runs the same lifecycle as before", () => {
  for (let seed = 1; seed <= 200; seed++) {
    const run = make => {
      const random = rng(seed), log = [];
      let disabled = false;
      const ctl = make({
        disabled: () => { log.push("disabled?"); return disabled; },
        start: (...args) => log.push(["start", args.length]),
        move: (...args) => log.push(["move", ...args]),
        commit: (...args) => log.push(["commit", args.length]),
        cancel: (...args) => log.push(["cancel", args.length]),
      });
      for (let step = 0; step < 40; step++) {
        const op = pick(random, ["begin", "move", "release", "cancel", "toggle"]);
        if (op === "toggle") disabled = !disabled;
        else if (op === "move") ctl.move({ x: step, y: -step });
        else ctl[op]();
        log.push("|" + op);
      }
      return log;
    };
    assert.deepEqual(run(createDragController), run(legacyDragController), "seed " + seed);
  }
});

test("the value gesture runs the same lifecycle as before, active flag included", () => {
  for (let seed = 1; seed <= 300; seed++) {
    const run = make => {
      const random = rng(seed), log = [];
      let disabled = false, gesture;
      gesture = make({
        disabled: () => { log.push(["disabled?", gesture?.active]); return disabled; },
        equals: (a, b) => { log.push(["equals", a, b, gesture.active]); return a === b; },
        preview: value => log.push(["preview", value, gesture.active]),
        commit: value => log.push(["commit", value, gesture.active]),
      });
      for (let step = 0; step < 40; step++) {
        const op = pick(random, ["begin", "update", "update", "release", "cancel", "toggle"]);
        if (op === "toggle") disabled = !disabled;
        else if (op === "begin") gesture.begin(Math.floor(random() * 3));
        else if (op === "update") gesture.update(Math.floor(random() * 3));
        else gesture[op]();
        log.push(["|" + op, gesture.active]);
      }
      return log;
    };
    assert.deepEqual(run(createValueGesture), run(legacyValueGesture), "seed " + seed);
  }
});

test("a value gesture begun from inside its own preview keeps the outer start, as before", () => {
  const run = make => {
    const log = [];
    let gesture, nested = false;
    gesture = make({
      disabled: () => false, equals: (a, b) => a === b,
      preview: value => { log.push(["preview", value]); if (!nested) { nested = true; gesture.begin("inner"); } },
      commit: value => log.push(["commit", value]),
    });
    gesture.begin("first");
    gesture.begin("outer");
    gesture.update("moved");
    gesture.cancel();
    return log;
  };
  assert.deepEqual(run(createValueGesture), run(legacyValueGesture));
});

test("window frames: anchors keep zero-size frames, trigger menus need a laid-out frame", async () => {
  const view = frame => ({ measureInWindow(callback) { callback(...frame); } });
  for (const frame of [[1, 2, 3, 4], [0, 0, 0, 0], [1, 2, 0, 9], [1, 2, -1, 4], [NaN, 0, 1, 1], [0, Infinity, 1, 1]]) {
    const [x, y, width, height] = frame;
    const finite = frame.every(Number.isFinite);
    const anchor = finite && width >= 0 && height >= 0 ? { x, y, width, height } : undefined;
    assert.deepEqual(await measureAnchor(view(frame)), anchor, "measureAnchor " + frame);
    let seen = "not called";
    measureWindowFrame(view(frame), rect => { seen = rect; }, { nonEmpty: true });
    assert.deepEqual(seen, finite && width > 0 && height > 0 ? { x, y, width, height } : undefined,
      "the menu callbacks run synchronously inside measureInWindow " + frame);
  }
  for (const node of [null, undefined, 0, {}, { measureInWindow: 1 }]) {
    assert.equal(measurableView(node), undefined);
    assert.equal(await measureAnchor(node), undefined);
  }
  const host = view([0, 0, 1, 1]);
  assert.equal(measurableView(host), host);
});

test("the Qt host check reads Platform.OS on every call", () => {
  const path = new URL("../src/components/platform-host.ts", import.meta.url);
  const Platform = { OS: "ios" };
  const exports = {};
  const code = ts.transpileModule(readFileSync(path, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  runInNewContext(code, { exports, require: name => { assert.equal(name, "react-native"); return { Platform }; } });
  const seen = [];
  for (const OS of ["ios", "android", "web", "windows", "macos", "qnx", "marathon", "QNX"]) {
    Platform.OS = OS;
    seen.push(exports.isQtHost());
  }
  assert.deepEqual(seen, [false, false, false, false, false, true, true, false]);
});
