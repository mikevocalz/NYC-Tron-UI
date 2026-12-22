import assert from "node:assert/strict";
import test from "node:test";
import { editDateRange, isDateRange, sameDateRange } from "../src/components/date-range-model.ts";

const bounds = { min: "2028-02-28", max: "2028-03-02" };
test("starting a selection stays partial until an inclusive end is selected", () => {
  const start = editDateRange(null, "start", "2028-02-29", bounds);
  assert.deepEqual(start, { start: "2028-02-29", end: null });
  assert.deepEqual(editDateRange(start, "end", "2028-02-29", bounds), {
    start: "2028-02-29", end: "2028-02-29",
  });
  assert.equal(editDateRange(null, "end", "2028-02-29", bounds), undefined);
});
test("bounds reject impossible, reversed, and out-of-window edits without resetting selection", () => {
  const prior = { start: "2028-02-29", end: "2028-03-01" };
  assert.equal(editDateRange(prior, "start", "2028-03-02", bounds), undefined);
  assert.equal(editDateRange(prior, "end", "2028-02-28", bounds), undefined);
  assert.equal(editDateRange(prior, "end", "2028-03-03", bounds), undefined);
  assert.equal(editDateRange(prior, "start", "2028-02-30", bounds), undefined);
  assert.deepEqual(prior, { start: "2028-02-29", end: "2028-03-01" });
});
test("presets can span boundaries and compare by civil dates, not object identity", () => {
  const preset = { start: bounds.min, end: bounds.max };
  assert.equal(isDateRange(preset, bounds), true);
  assert.equal(sameDateRange({ ...preset }, preset), true);
  assert.equal(isDateRange({ ...preset, end: "2028-03-03" }, bounds), false);
  assert.equal(isDateRange({ start: "1900-02-29", end: null }, {}), false);
  assert.equal(sameDateRange({ ...preset, end: null }, preset), false);
  assert.equal(sameDateRange(null, null), true);
});
