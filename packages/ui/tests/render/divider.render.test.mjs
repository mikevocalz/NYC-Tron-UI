import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "@typescript/typescript6";

const View = Symbol("View");
const element = (type, props) => ({ type, props });
const modules = new Map([
  ["react-native", { View }],
  ["react/jsx-runtime", { jsx: element }],
]);
function load(url) {
  if (modules.has(url.href)) return modules.get(url.href);
  const exports = {};
  const code = ts.transpileModule(readFileSync(url, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  runInNewContext(code, { exports, require: id => {
    if (id.startsWith(".")) return load(new URL(id, url));
    assert.ok(modules.has(id), "unexpected runtime dependency: " + id);
    return modules.get(id);
  } }, { filename: url.pathname });
  modules.set(url.href, exports);
  return exports;
}
const { Divider } = load(new URL("../../src/components/layout/Divider.tsx", import.meta.url));
const plain = value => JSON.parse(JSON.stringify(value));

test("Divider defaults to one decorative horizontal View with the semantic border color", () => {
  const { type, props } = Divider({});
  assert.equal(type, View);
  assert.equal(props.className, "bg-border");
  assert.deepEqual(plain(props.style[0]), { alignSelf: "stretch", height: 1 });
  assert.equal(props.accessibilityRole, undefined);
  assert.equal(props.accessibilityLabel, undefined);
  assert.equal(props.role, undefined);
  assert.equal(props.children, undefined);
});

test("Divider uses the canonical spacing values on the axis of the line", () => {
  const expected = [[0, 0], [0.25, 1], [0.5, 2], [0.75, 3], [1, 4],
    [1.5, 6], [2, 8], [2.5, 10], [3, 12], [3.5, 14], [4, 16]];
  for (const [inset, margin] of expected) {
    assert.deepEqual(plain(Divider({ inset }).props.style[0]), {
      alignSelf: "stretch", height: 1, marginHorizontal: margin,
    });
    assert.deepEqual(plain(Divider({ inset, orientation: "vertical" }).props.style[0]), {
      alignSelf: "stretch", width: 1, marginVertical: margin,
    });
  }
  assert.equal(Divider({ inset: 99 }).props.style[0].marginHorizontal, undefined);
});

test("Divider forwards View props and keeps caller styles last", () => {
  const style = { height: 3, alignSelf: "center" };
  const { props } = Divider({ className: "self-center", testID: "section-line", style, role: "separator" });
  assert.equal(props.className, "bg-border self-center");
  assert.equal(props.testID, "section-line");
  assert.equal(props.role, "separator");
  assert.equal(props.style[0].height, 1);
  assert.equal(props.style[1], style);
  assert.equal("orientation" in props, false);
  assert.equal("inset" in props, false);
});
