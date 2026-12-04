import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { publicSubpathFor, resolveBrowserExport } from "../public-subpath.mjs";
import { BROWSER_PACKAGES, runtimeDependencies } from "../browser-consumer.mjs";
import { inventoryMarkdown, inventoryRows } from "../export-inventory.mjs";
import { publicImports } from "../browser-coverage.mjs";

const uiExports = JSON.parse(readFileSync(new URL("../../../packages/ui/package.json", import.meta.url), "utf8")).exports;

test("source files map to the public subpath built from them", () => {
  assert.equal(publicSubpathFor("src/components/html/semantic.web.tsx", uiExports), "@nyc-tron/ui/components/html");
  assert.equal(publicSubpathFor("src/components/forms/Switch.tsx", uiExports), "@nyc-tron/ui/components/forms/Switch");
  assert.equal(publicSubpathFor("src/components/files/DropZone.web.tsx", uiExports), "@nyc-tron/ui/components/files/DropZone");
  assert.equal(publicSubpathFor("src/components/forms/calendar-month-model.ts", uiExports), undefined);
});

test("browser resolution prefers the browser condition, then default", () => {
  const packages = { "@x/a": { exports: { ".": { "react-native": "./n.js", browser: "./w.js", default: "./d.js" }, "./b": { default: "./b.js" } } } };
  const read = file => packages[file.replace(/^\/nm\//, "").replace(/\/package\.json$/, "")];
  assert.equal(resolveBrowserExport("@x/a", name => `/nm/${name}`, read), "/nm/@x/a/w.js");
  assert.equal(resolveBrowserExport("@x/a/b", name => `/nm/${name}`, read), "/nm/@x/a/b.js");
  assert.throws(() => resolveBrowserExport("@x/a/c", name => `/nm/${name}`, read), /does not export/);
});

test("the consumer installs every browser package with exact runtime pins", () => {
  assert.deepEqual(BROWSER_PACKAGES.slice(0, 3), ["core", "ui", "expo-controls"]);
  for (const [name, version] of Object.entries(runtimeDependencies())) assert.match(version, /^\d+\.\d+\.\d+$/, name);
});

test("fixture source imports count under their public specifier", () => {
  const pairs = publicImports('import {Banner} from "../../src/components/feedback/Banner.tsx";\nimport { Pagination as P } from "@nyc-tron/ui/components/data/Pagination";');
  assert.ok(pairs.has("Banner@@nyc-tron/ui/components/feedback/Banner"));
  assert.ok(pairs.has("Pagination@@nyc-tron/ui/components/data/Pagination"));
});

test("the inventory lists every export once and names desktop equivalents", () => {
  const rows = inventoryRows();
  assert.equal(new Set(rows.map(row => row.specifier)).size, rows.length);
  assert.ok(rows.some(row => row.specifier === "@nyc-tron/ui/components/forms/CalendarMonthGrid"));
  const button = rows.find(row => row.specifier === "@nyc-tron/macos-appkit/button");
  assert.match(button.browser, /@nyc-tron\/ui\/components\/Button/);
  assert.match(inventoryMarkdown(rows), /^\| Export \| Components \| Native implementation \| Browser equivalent \| Status \|/);
});
