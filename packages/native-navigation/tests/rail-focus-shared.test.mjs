// The rail keeps its own copy of the vertical roving rule because this
// package depends on no other Tron package. This pins the copy to the rule
// the Tron controls share (ui components/roving-focus) so the two cannot drift.
import test from "node:test";
import assert from "node:assert/strict";
import { nextRailTab } from "../src/rail-focus.ts";
import { nextEnabledIndex } from "../../ui/src/components/roving-focus.ts";

test("nextRailTab is the shared vertical, wrapping roving rule", () => {
  const keys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "PageDown", "Enter", ""];
  for (let bits = 0; bits < 64; bits++) {
    const enabled = [0, 1, 2, 3, 4, 5].filter(i => bits & (1 << i));
    for (const current of [-1, 0, 1, 2, 3, 4, 5, 6]) for (const key of keys) {
      const shared = nextEnabledIndex(enabled, current, key, { axis: "vertical", wrap: true });
      assert.equal(nextRailTab(enabled, current, key), shared ?? undefined, `${enabled} ${current} ${key}`);
    }
  }
});
