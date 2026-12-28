import test from "node:test";
import assert from "node:assert/strict";
import {
  assertCivilBounds, daysInMonth, isCivilDay, isLeapYear, parseCivil, withinCivilBounds,
} from "../src/components/forms/civil-date.ts";

test("civil days follow the Gregorian calendar from year 1 to 9999", () => {
  for (const good of ["0001-01-01", "2000-02-29", "2028-02-29", "9999-12-31"]) assert.equal(isCivilDay(good), true, good);
  for (const bad of ["", "0000-03-01", "2026-02-29", "1900-02-29", "2026-3-01", "2026-01-33", "2026-10-00", "2026-13-01", " 2026-01-01"]) {
    assert.equal(isCivilDay(bad), false, bad);
  }
  assert.deepEqual(parseCivil("2024-02-29"), { year: 2024, month: 2, day: 29 });
  assert.equal(parseCivil("2023-02-29"), undefined);
  assert.deepEqual([1900, 2000, 2024, 2026].map(isLeapYear), [false, true, true, false]);
  assert.deepEqual([[2024, 2], [2026, 2], [2026, 4], [2026, 12]].map(([y, m]) => daysInMonth(y, m)), [29, 28, 30, 31]);
});

test("bounds must be civil and chronological, with the caller's message", () => {
  assert.doesNotThrow(() => assertCivilBounds({}));
  assert.doesNotThrow(() => assertCivilBounds({ min: "2026-01-01", max: "2026-01-01" }));
  assert.throws(() => assertCivilBounds({ min: "2026-12-31", max: "2026-12-01" }), /chronological order/);
  assert.throws(() => assertCivilBounds({ max: "2026-02-30" }, "custom bounds"), { name: "RangeError", message: "custom bounds" });
  assert.throws(() => assertCivilBounds({ min: "" }), RangeError);
});

test("a day is inside bounds only when it is a civil date between them, inclusive", () => {
  const bounds = { min: "2026-12-01", max: "2026-12-15" };
  assert.deepEqual(["2026-11-30", "2026-12-01", "2026-12-15", "2026-12-16", "2026-12-32"].map(d => withinCivilBounds(d, bounds)),
    [false, true, true, false, false]);
  assert.equal(withinCivilBounds("2026-02-28", {}), true);
});
