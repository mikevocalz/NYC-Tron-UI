import test from "node:test";
import assert from "node:assert/strict";
import {
  arrowStep, enabledIndexes, nextEnabledIndex, nextRovingIndex, nodeIsRTL, rovingStop,
} from "../src/components/roving-focus.ts";

test("arrows step along their axis and only horizontal arrows follow reading direction", () => {
  assert.equal(arrowStep("ArrowRight", "horizontal", false), 1);
  assert.equal(arrowStep("ArrowRight", "horizontal", true), -1);
  assert.equal(arrowStep("ArrowLeft", "horizontal", true), 1);
  assert.equal(arrowStep("ArrowDown", "horizontal", false), null);
  assert.equal(arrowStep("ArrowDown", "vertical", true), 1);
  assert.equal(arrowStep("ArrowUp", "vertical", true), -1);
  assert.equal(arrowStep("ArrowLeft", "vertical", false), null);
  assert.deepEqual(["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Tab"].map(k => arrowStep(k, "both", true)), [-1, 1, 1, -1, null]);
});

test("next enabled stop wraps, clamps, jumps with Home and End and enters from outside", () => {
  const enabled = [0, 2, 3];
  assert.equal(nextEnabledIndex(enabled, 3, "ArrowRight"), 0);
  assert.equal(nextEnabledIndex(enabled, 3, "ArrowRight", { wrap: false }), 3);
  assert.equal(nextEnabledIndex(enabled, 0, "ArrowLeft", { wrap: false }), 0);
  assert.equal(nextEnabledIndex(enabled, 0, "ArrowLeft", { rtl: true }), 2);
  assert.equal(nextEnabledIndex(enabled, 2, "Home"), 0);
  assert.equal(nextEnabledIndex(enabled, 0, "End"), 3);
  assert.equal(nextEnabledIndex(enabled, -1, "ArrowDown", { axis: "vertical" }), 0);
  assert.equal(nextEnabledIndex(enabled, 1, "ArrowUp", { axis: "vertical" }), 3, "a disabled current enters from the end going back");
  assert.equal(nextEnabledIndex(enabled, 0, "Enter"), null);
  assert.equal(nextEnabledIndex([], 0, "Home"), null);
});

test("disabled flags become the enabled list in order", () => {
  assert.deepEqual(enabledIndexes([false, true, false, false]), [0, 2, 3]);
  assert.equal(nextRovingIndex(0, "ArrowRight", [false, true, false]), 2);
  assert.equal(nextRovingIndex(0, "ArrowRight", [true, true]), null);
});

test("the roving tab stop is the selection when usable, else the first enabled entry", () => {
  assert.equal(rovingStop(2, [false, false, false]), 2);
  assert.equal(rovingStop(1, [true, true, false]), 2);
  assert.equal(rovingStop(-1, [true, false]), 1);
  assert.equal(rovingStop(5, [false]), 0);
  assert.equal(rovingStop(0, [true, true]), -1);
});

test("reading direction comes from computed style and fails closed", () => {
  const saved = globalThis.getComputedStyle;
  try {
    assert.equal(nodeIsRTL({}), false, "no getComputedStyle in node");
    globalThis.getComputedStyle = node => ({ direction: node.dir });
    assert.equal(nodeIsRTL({ dir: "rtl" }), true);
    assert.equal(nodeIsRTL({ dir: "ltr" }), false);
    assert.equal(nodeIsRTL(null), false);
    globalThis.getComputedStyle = () => { throw new Error("detached"); };
    assert.equal(nodeIsRTL({}), false);
  } finally {
    if (saved === undefined) delete globalThis.getComputedStyle; else globalThis.getComputedStyle = saved;
  }
});
