import test from "node:test";
import assert from "node:assert/strict";
import { NO_RESERVED_REGIONS, reservedRegionsEqual } from "../src/folds.ts";

const margins = { top: 0, left: 0, bottom: 0, right: 0 };
const hinge = { kind: "division", x: 400, y: 0, width: 20, height: 800, margins, active: true,
  orientation: "vertical", state: "flat", occlusionType: "full", separating: true };

test("the shared empty report is frozen and empty", () => {
  assert.equal(NO_RESERVED_REGIONS.length, 0);
  assert.ok(Object.isFrozen(NO_RESERVED_REGIONS));
});

test("region reports compare field by field and in order", () => {
  assert.ok(reservedRegionsEqual(NO_RESERVED_REGIONS, NO_RESERVED_REGIONS));
  assert.ok(reservedRegionsEqual([hinge], [{ ...hinge, margins: { ...margins } }]));
  for (const change of [{ x: 401 }, { active: false }, { state: "halfOpened" }, { orientation: undefined },
    { separating: false }, { occlusionType: "none" }, { margins: { ...margins, left: 1 } }, { kind: "occlusion" }]) {
    assert.ok(!reservedRegionsEqual([hinge], [{ ...hinge, ...change }]), JSON.stringify(change));
  }
  assert.ok(!reservedRegionsEqual([hinge], []));
  assert.ok(!reservedRegionsEqual([hinge, { ...hinge, x: 0 }], [{ ...hinge, x: 0 }, hinge]));
});
