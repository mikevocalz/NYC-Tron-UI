import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { scan, unscannedModuleForms } from "../registry/scan-imports.mjs";

const text = name => readFileSync(new URL("../../" + name, import.meta.url), "utf8").replaceAll("\r\n", "\n");
const json = name => JSON.parse(text(name));
const {items} = json("r/registry.json");
const excluded = json("registry-excluded.json").entries;

test("every UI package export has exactly one copy entry or a documented exclusion", () => {
  const pkg = json("packages/ui/package.json");
  const expected = Object.keys(pkg.exports).map(key => pkg.name + key.slice(1));
  const actual = [...items.map(item => item.meta), ...excluded].filter(entry => entry.package === pkg.name);
  assert.deepEqual(actual.map(entry => entry.subpath).sort(), expected.sort());
  assert.ok(items.some(item => item.name === "Button"));
  assert.ok(items.every(item => ["@nyc-tron/core", pkg.name].includes(item.meta.package)));
});

test("platform requires remain package-only until the scanner can preserve lazy loading", () => {
  const sheet = excluded.find(entry => entry.item === "overlays/Sheet");
  assert.ok(sheet.unresolved.some(ref => ref.specifier === "require()" && ref.file.endsWith("Sheet.native.tsx")));
  assert.deepEqual(scan('export { Sheet } from "./Sheet.tsx";').map(d => d.spec), ["./Sheet.tsx"]);
  assert.equal(unscannedModuleForms('// require("x")\nconst label = "require()";').length, 0);
  assert.equal(unscannedModuleForms('const module = require("./Sheet.ios.js");').length, 1);
});

test("source copies retain licenses, attribution, and working references to package docs", () => {
  const license = text("LICENSE").trim();
  for (const {name, meta} of items) {
    const item = json("r/" + name + ".json");
    assert.equal(item.name, name);
    assert.ok(item.files.length);
    if (meta.packageDocs) assert.ok(text(meta.packageDocs).length);
    for (const file of item.files) {
      assert.doesNotMatch(file.content, /\buseState\s*(?:<|\()/, file.path);
      assert.ok(file.content.endsWith(license + "\n*/\n"), file.path);
      for (const line of text(file.path).split("\n").filter(line => /copyright/i.test(line))) {
        assert.ok(file.content.includes(line), file.path);
      }
    }
  }
});

test("portable rail and root stay installable without loading a native bridge", () => {
  const rail = json("r/NavigationRail.json");
  assert.match(rail.meta.renderer, /Portable React Native/);
  assert.ok(json("r/root.json").registryDependencies.some(name => name.endsWith("/NavigationRail")));
  const loader = rail.files.find(file => file.path.endsWith("/android-rail.ts"));
  assert.ok(loader);
  assert.match(loader.content, /return null;/);
  assert.deepEqual(unscannedModuleForms(loader.content), []);
  assert.match(text("packages/ui/src/components/android-rail.ts"), /require\("@nyc-tron\/native-navigation\/NativeNavigationRail"\)/);
});
