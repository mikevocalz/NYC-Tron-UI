import assert from "node:assert/strict";
import test from "node:test";
import { tooltipDescriptionIDs } from "../src/components/tooltip-model.ts";

test("tooltip description appends its reference after the app's references", () => {
  assert.equal(tooltipDescriptionIDs(undefined, "tooltip"), "tooltip");
  assert.equal(tooltipDescriptionIDs("  shortcut \t details ", "tooltip"), "shortcut details tooltip");
  assert.equal(tooltipDescriptionIDs(["shortcut", "details"], "tooltip"), "shortcut details tooltip");
  assert.equal(tooltipDescriptionIDs("shortcut tooltip shortcut", "tooltip"), "shortcut tooltip");
});
