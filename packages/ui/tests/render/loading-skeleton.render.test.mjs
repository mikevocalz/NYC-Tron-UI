import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "@typescript/typescript6";

const src = new URL("../../src/components/feedback/LoadingSkeleton.tsx", import.meta.url);
const element = (type, props) => ({ type, props });
const mocks = {
  "react/jsx-runtime": { jsx: element, jsxs: element },
  "react-native": { View: "View" },
  "../styles.ts": { joinClasses: (...values) => values.filter(Boolean).join(" ") },
};
const exports = {};
const output = ts.transpileModule(readFileSync(src, "utf8"), { compilerOptions: {
  module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX,
} }).outputText;
runInNewContext(output, { exports, require: name => {
  assert.ok(name in mocks, "unexpected dependency: " + name);
  return mocks[name];
} });
const { LoadingSkeleton } = exports;

test("default is a static, decorative text placeholder", () => {
  const { props } = LoadingSkeleton({ testID: "loading" });
  assert.equal(props.testID, "loading");
  assert.equal(props["aria-hidden"], true);
  assert.equal(props.accessibilityElementsHidden, true);
  assert.match(props.className, /bg-surface-sunken.*h-4/);
  assert.doesNotMatch(props.className, /animate|pulse|shimmer/);
});

test("repeated avatar and custom blocks retain the caller style", () => {
  const style = { width: 20 };
  const { props } = LoadingSkeleton({ variant: "avatar", count: 3, style, className: "test", testID: "group" });
  assert.equal(props.testID, "group");
  assert.equal(props.children.length, 3);
  for (const row of props.children) {
    assert.equal(row.props.style, style);
    assert.match(row.props.className, /rounded-full test$/);
    assert.equal(row.props.importantForAccessibility, "no-hide-descendants");
  }
  assert.equal(LoadingSkeleton({ variant: "custom", style }).props.style, style);
});

test("bad or unbounded counts cannot allocate unbounded placeholders", () => {
  assert.equal(LoadingSkeleton({ count: Infinity }).props.children, undefined);
  assert.equal(LoadingSkeleton({ count: -5 }).props.children, undefined);
  assert.equal(LoadingSkeleton({ count: 1000 }).props.children.length, 64);
});
