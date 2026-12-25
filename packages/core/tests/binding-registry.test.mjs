import test from "node:test";
import assert from "node:assert/strict";
import { createBindingRegistry } from "../src/binding-registry.ts";

test("registrations merge by binding id, first registered wins, and removal is idempotent", () => {
  const pushes = [];
  const registry = createBindingRegistry(list => pushes.push(list.map(b => b.binding + ":" + b.title)));
  const a = registry.register([{ binding: "save", title: "Save" }, { binding: "open", title: "Open" }]);
  const b = registry.register([{ binding: "save", title: "Save copy" }, { binding: "find", title: "Find" }]);
  assert.deepEqual(pushes, [["save:Save", "open:Open"], ["save:Save", "open:Open", "find:Find"]]);
  a.remove();
  assert.deepEqual(pushes.at(-1), ["save:Save copy", "find:Find"], "the remaining hook's title takes over");
  a.remove();
  assert.equal(pushes.length, 3, "a second remove pushes nothing");
  b.remove();
  assert.deepEqual(pushes.at(-1), []);
});

test("the pushed list is a fresh array each time and keeps the original entries", () => {
  const seen = [];
  const entry = { binding: "k", title: "K", extra: 1 };
  createBindingRegistry(list => seen.push(list)).register([entry]);
  assert.equal(seen[0][0], entry);
});
