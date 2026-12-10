import assert from "node:assert/strict";
import test from "node:test";
import {
  loadedRowIds, selectedDataTableIds, validateServerPage,
} from "../src/components/data/table-controls.ts";

test("read only the app's selected IDs, including off-page records", () => {
  const selection = Object.freeze({ a: true, b: false, offPage: true });
  assert.deepEqual(selectedDataTableIds(selection), ["a", "offPage"]);
  assert.deepEqual(selectedDataTableIds(Object.create({ inherited: true })), []);
});

test("controlled selection uses stable app IDs, never page-relative array positions", () => {
  const rows = [{ id: "task-91" }, { id: "task-53" }];
  assert.deepEqual(loadedRowIds(rows, row => row.id), ["task-91", "task-53"]);
  assert.deepEqual(loadedRowIds([...rows].reverse(), row => row.id), ["task-53", "task-91"]);
  assert.throws(() => loadedRowIds([], undefined), /requires getRowId/);
  assert.throws(() => loadedRowIds(rows, () => "same"), /unique/);
  assert.throws(() => loadedRowIds(rows, () => " "), /nonempty/);
});

test("a server total may be zero or shrink without implicitly mutating page state", () => {
  const page = Object.freeze({ pageIndex: 2, pageSize: 25 });
  assert.doesNotThrow(() => validateServerPage(page, 0));
  assert.deepEqual(page, { pageIndex: 2, pageSize: 25 });
  for (const [value, count] of [
    [{ pageIndex: -1, pageSize: 25 }, 12],
    [{ pageIndex: 1.5, pageSize: 25 }, 12],
    [{ pageIndex: 0, pageSize: 0 }, 12],
    [{ pageIndex: 0, pageSize: Infinity }, 12],
    [{ pageIndex: 0, pageSize: 25 }, -1],
    [{ pageIndex: 0, pageSize: 25 }, NaN],
  ]) assert.throws(() => validateServerPage(value, count), RangeError);
});
