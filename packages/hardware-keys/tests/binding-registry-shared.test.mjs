// hardware-keys keeps its own registry because it does not depend on
// @nyc-tron/core (core is only an optional peer of @nyc-tron/ui). This pins
// it to the shared @nyc-tron/core/binding-registry, which nitro-layouts uses,
// so the two cannot drift.
import test from "node:test";
import assert from "node:assert/strict";
import { createBindingRegistry } from "../src/binding-registry.ts";
import { createBindingRegistry as createShared } from "../../core/src/binding-registry.ts";

function rng(seed) { return () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648; }

test("the hardware-keys registry pushes exactly what the shared registry pushes", () => {
  const ids = ["Mod+S", "Mod+O", "Mod+F", "Escape"];
  for (let seed = 1; seed <= 100; seed++) {
    const run = make => {
      const random = rng(seed), pushes = [], live = [];
      const registry = make(list => pushes.push(list.map(b => b.binding + ":" + b.title)));
      for (let step = 0; step < 30; step++) {
        if (random() < 0.6 || !live.length) {
          const list = ids.filter(() => random() < 0.5).map(binding => ({ binding, title: binding + "#" + step }));
          live.push(registry.register(list));
        } else {
          live[Math.floor(random() * live.length)].remove();
        }
      }
      return pushes;
    };
    assert.deepEqual(run(createBindingRegistry), run(createShared), "seed " + seed);
  }
});
