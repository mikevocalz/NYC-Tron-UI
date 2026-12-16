import assert from "node:assert/strict";
import test from "node:test";
import { moveById, toggleRelatedId, uploadPercent } from "../src/components/data/dashboard-actions-model.ts";

test("reorder keeps stable ids, does not mutate, and fails closed on invalid lists", () => {
  const rows = [{ id: "a" }, { id: "b" }, { id: "c" }];
  assert.deepEqual(moveById(rows, "b", -1).map(row => row.id), ["b", "a", "c"]);
  assert.deepEqual(rows.map(row => row.id), ["a", "b", "c"]);
  assert.equal(moveById(rows, "a", -1), rows);
  assert.equal(moveById(rows, "missing", 1), rows);
  const duplicate = [...rows, rows[0]];
  assert.equal(moveById(duplicate, "a", 1), duplicate);
});

test("relationship identity survives a filtered page and respects the cap", () => {
  const selected = ["outside-page"];
  const next = toggleRelatedId(selected, "visible", 2);
  assert.deepEqual(next, ["outside-page", "visible"]);
  assert.equal(toggleRelatedId(next, "third", 2), next);
  assert.deepEqual(toggleRelatedId(next, "visible", 2), selected);
});

test("transfer progress uses real values only", () => {
  assert.equal(uploadPercent(), undefined);
  assert.equal(uploadPercent(Infinity), undefined);
  assert.equal(uploadPercent(-1), 0);
  assert.equal(uploadPercent(0.431), 43);
  assert.equal(uploadPercent(5), 100);
});
