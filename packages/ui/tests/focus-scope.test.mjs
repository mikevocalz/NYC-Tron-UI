import test from "node:test";
import assert from "node:assert/strict";
import { createFocusScope, focusScopeKey } from "../src/components/shell/focus-scope.ts";

const items = (scope, ...ids) => ids.map(id => scope.register({ id }));

test("the wheel steps through enabled items in mount order and wraps", () => {
  const scope = createFocusScope();
  items(scope, "shutter", "flip", "gallery");
  scope.register({ id: "flash", disabled: true });
  assert.equal(scope.getState().focused, null);
  assert.equal(scope.step(1), "shutter", "the first step lands on the first item");
  assert.equal(scope.step(1), "flip");
  assert.equal(scope.step(2), "shutter", "wraps past the end and skips disabled items");
  assert.equal(scope.step(-1), "gallery");
  assert.equal(createFocusScope().step(1), null, "an empty scope focuses nothing");
  const fresh = createFocusScope(); items(fresh, "a", "b");
  assert.equal(fresh.step(-1), "b", "stepping back first lands on the last item");
  assert.throws(() => scope.step(0.5), RangeError);
});

test("without wrap the ends hold", () => {
  const scope = createFocusScope({ wrap: false });
  items(scope, "a", "b");
  scope.step(1); scope.step(1); scope.step(1);
  assert.equal(scope.getState().focused, "b");
  scope.step(-5);
  assert.equal(scope.getState().focused, "a");
});

test("activate runs the focused item; back runs the scope's onBack", () => {
  const ran = [];
  const scope = createFocusScope({ onBack: () => ran.push("back") });
  scope.register({ id: "shutter", onActivate: () => ran.push("shutter") });
  scope.register({ id: "label" });
  assert.equal(scope.activate(), false, "nothing focused");
  scope.focus("shutter");
  assert.equal(scope.activate(), true);
  scope.focus("label");
  assert.equal(scope.activate(), false, "an item without onActivate");
  assert.equal(scope.back(), true);
  assert.deepEqual(ran, ["shutter", "back"]);
  assert.equal(createFocusScope().back(), false);
});

test("focus moves the screen reader through onFocus; disabled and unknown ids are refused", () => {
  const seen = [];
  const scope = createFocusScope();
  scope.register({ id: "a", onFocus: () => seen.push("a") });
  scope.register({ id: "b", disabled: true, onFocus: () => seen.push("b") });
  assert.equal(scope.focus("a"), true);
  assert.equal(scope.focus("b"), false);
  assert.equal(scope.focus("zzz"), false);
  assert.deepEqual(seen, ["a"]);
});

test("unregistering the focused item clears focus; re-registering replaces in place", () => {
  const scope = createFocusScope();
  const [, offB] = items(scope, "a", "b", "c");
  scope.focus("b");
  offB();
  assert.equal(scope.getState().focused, null);
  assert.deepEqual(scope.getState().items.map(i => i.id), ["a", "c"]);
  scope.register({ id: "a", disabled: true });
  assert.deepEqual(scope.getState().items.map(i => [i.id, !!i.disabled]), [["a", true], ["c", false]]);
  assert.throws(() => scope.register({ id: "" }), TypeError);
});

test("keys: arrows step, Enter and Space activate, Escape goes back, Tab is left alone", () => {
  assert.deepEqual(focusScopeKey("ArrowDown"), { step: 1 });
  assert.deepEqual(focusScopeKey("ArrowRight"), { step: 1 });
  assert.deepEqual(focusScopeKey("ArrowUp"), { step: -1 });
  assert.deepEqual(focusScopeKey("ArrowLeft"), { step: -1 });
  assert.equal(focusScopeKey("Enter"), "activate");
  assert.equal(focusScopeKey(" "), "activate");
  assert.equal(focusScopeKey("Escape"), "back");
  assert.equal(focusScopeKey("Tab"), null);
  assert.equal(focusScopeKey("a"), null);
});
