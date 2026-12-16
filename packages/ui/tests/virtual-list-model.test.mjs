import assert from "node:assert/strict";
import test from "node:test";
import { fixedRowLayout, isListOffset } from "../src/components/data/virtual-list-model.ts";

test("programmatic offsets accept zero and positive logical offsets only", () => {
  for (const offset of [0, 0.5, 200]) assert.equal(isListOffset(offset), true);
  for (const offset of [-1, NaN, Infinity, -Infinity]) assert.equal(isListOffset(offset), false);
});

test("fixed rows give the virtualizer exact offsets without measuring preceding items", () => {
  assert.equal(fixedRowLayout(undefined), undefined);
  const layout = fixedRowLayout(24.5);
  assert.deepEqual(layout(undefined, 0), { index: 0, length: 24.5, offset: 0 });
  assert.deepEqual(layout(undefined, 999), { index: 999, length: 24.5, offset: 24475.5 });
  for (const height of [0, -24, NaN, Infinity]) assert.throws(() => fixedRowLayout(height), /positive and finite/);
});
