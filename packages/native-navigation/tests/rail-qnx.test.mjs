import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "@typescript/typescript6";
import * as model from "../src/navigation-model.ts";

const manifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const source = readFileSync(new URL("../src/NativeNavigationRail.qnx.tsx", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
});
const node = (type, props) => ({ type, props });
const modules = {
  "react/jsx-runtime": { jsx: node, jsxs: node },
  "react-native": { ScrollView: "ScrollView", Text: "Text", Pressable: "Pressable" },
  "./navigation-model.js": model,
};
const exports = {};
runInNewContext(outputText, { exports, require(name) {
  assert.ok(Object.hasOwn(modules, name), "unexpected QNX dependency " + name);
  return modules[name];
} });

test("QNX rail resolves before mobile with no Expo peer required", () => {
  const leaf = manifest.exports["./NativeNavigationRail"];
  assert.equal(leaf.qnx, "./dist/NativeNavigationRail.qnx.js");
  assert.ok(Object.keys(leaf).indexOf("qnx") < Object.keys(leaf).indexOf("react-native"));
  for (const name of ["expo", "@expo/ui"]) assert.equal(manifest.peerDependenciesMeta[name].optional, true);
});

test("QNX rail preserves selection until the router updates and skips disabled destinations", () => {
  const calls = [];
  const rail = (enabled, selectedId) => exports.NativeNavigationRail({
    items: [{ id: "one", label: "One" }, { id: "two", label: "Two" }, { id: "off", label: "Off", disabled: true }],
    selectedId, enabled, expanded: true, height: 140, indicatorColor: "accent",
    onSelectionChange: id => calls.push(id),
  }).props;
  const first = rail(true, "one");
  assert.equal(first.style.height, 140);
  assert.equal(first.style.width, 208);
  for (const item of first.children) item.props.onPress();
  assert.equal(first.children[0].props.accessibilityState.selected, true);
  assert.equal(first.children[2].props.focusable, false);
  const second = rail(false, "two");
  assert.equal(second.children[1].props.style({ pressed: false }).backgroundColor, "accent");
  for (const item of second.children) item.props.onPress();
  assert.deepEqual(calls, ["two"]);
  assert.throws(() => rail(true, "missing"), /destination/);
});
