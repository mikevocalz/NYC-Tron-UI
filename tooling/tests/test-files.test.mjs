import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { test } from "node:test";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { discoverTests } from "../test-files.mjs";

const files = discoverTests();

test("discovery lists every package test directory, not a hand-kept subset", () => {
  for (const expected of [
    "packages/core/tests/folds.test.mjs",
    "packages/panes/tests/adaptive-pane-host.test.mjs",
    "packages/native-controls/tests/native-ports.test.mjs",
    "packages/native-navigation/tests/rail.test.mjs",
    "packages/windows-fluent/rnw-fabric/tests/fabric-source.test.mjs",
    "packages/ui/tests/render/screen-reader-audit.render.test.mjs",
    "packages/icons/tests/ownership.test.js",
    "packages/expo-controls/tests/date-range-model.test.mjs",
    "tooling/v2/nitro/tests/nitro-runtime-lock.test.mjs",
  ]) {
    assert.ok(files.includes(expected), "missing " + expected);
  }
});

test("no package keeps a test under src/, where discovery never looks", () => {
  const stray = [];
  const walk = (dir, inSrc) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "node_modules") continue;
      if (entry.isDirectory()) walk(join(dir, entry.name), inSrc || entry.name === "src");
      else if (inSrc && /\.test\.(mjs|js)$/.test(entry.name)) stray.push(join(dir, entry.name));
    }
  };
  walk(fileURLToPath(new URL("../../packages/", import.meta.url)), false);
  assert.deepEqual(stray, []);
});

test("discovery skips Playwright browser suites and fixtures", () => {
  assert.equal(files.filter((f) => /\/(browser|fixtures|node_modules)\//.test(f)).length, 0);
});

test("discovery returns forward-slash relative paths, sorted", () => {
  assert.ok(files.every((f) => !f.includes("\\") && !f.startsWith("/")));
  assert.deepEqual(files, [...files].sort());
});

 test("Qt downstream case-study verification is optional historical work", () => {
 assert.ok(!files.includes("tooling/tests/historical/qt-component-coverage.test.mjs"));
 });
