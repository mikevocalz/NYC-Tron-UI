import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";
import {runInNewContext} from "node:vm";
import ts from "@typescript/typescript6";

const flatten = items => Object.assign({}, ...[items].flat(Infinity).filter(Boolean));
const element = (type, props) => ({type, props});
const Platform = {OS: "ios"};
const modules = {
  "react/jsx-runtime": {jsx: element, jsxs: element},
  "react-native": {Pressable: "Pressable", View: "View", Text: "Text", ActivityIndicator: "ActivityIndicator", Platform, StyleSheet: {flatten}},
  "./styles.ts": {joinClasses: (...values) => values.filter(Boolean).join(" ")},
  // No TronThemeProvider: the theme target is the 44pt default.
  "./theme/theme-context.ts": {useTargetSize: () => 44},
};
// Button maps its accessibility state through the real web role table.
const load = (file, exportsObject = {}) => {
  const url = new URL(file, import.meta.url);
  const {outputText: code} = ts.transpileModule(readFileSync(url, "utf8"), {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX},
  });
  runInNewContext(code, {exports: exportsObject, require: name => modules[name]}, {filename: url.pathname});
  return exportsObject;
};
modules["./web-aria-state.ts"] = load("../src/components/web-aria-state.ts");
const path = new URL("../src/components/Button.tsx", import.meta.url);
const {outputText} = ts.transpileModule(readFileSync(path, "utf8"), {
  compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX},
});
const exports = {};
runInNewContext(outputText, {exports, require: name => modules[name]}, {filename: path.pathname});
const {Button} = exports;
const render = options => Button({title: "Save", ...options}).props;
const idle = {pressed: false};
const dimensions = props => flatten(props.style(idle));

test("compact and invalid requested targets normalize without losing the hit area", () => {
  for (const targetSize of [NaN, Infinity, -Infinity, -20, 0, 32, 44, 56]) {
    const props = render({targetSize, size: "sm"});
    const expected = Number.isFinite(targetSize) ? Math.max(targetSize, 44) : 44;
    assert.deepEqual(dimensions(props), {minWidth: expected, minHeight: expected});
    assert.equal(props.hitSlop, undefined);
  }
  assert.deepEqual(dimensions(render({size: "lg"})), {minWidth: 44, minHeight: 48});
});

test("root style callbacks still receive state and a larger minimum survives", () => {
  const ref = {current: null};
  const hitSlop = {left: 3, right: 1};
  const props = render({targetSize: 52, ref, hitSlop, testID: "save", className: "toolbar-action",
    style: ({pressed}) => [{minWidth: 90}, {minWidth: pressed ? 110 : 92, minHeight: 20, opacity: pressed ? 0.8 : 1}]});
  assert.deepEqual(flatten(props.style({pressed: true})), {minWidth: 110, minHeight: 52, opacity: 0.8});
  assert.equal(props.ref, ref);
  assert.equal(props.hitSlop, hitSlop);
  assert.equal(props.testID, "save");
  assert.match(props.className, /toolbar-action/);
});

test("percentage minimums keep responsive styles wherever the host can combine constraints", () => {
  const style = [{minWidth: "20%"}, {minWidth: "80%", minHeight: "60%"}];
  assert.deepEqual(dimensions(render({style})), {minWidth: "80%", minHeight: "60%"});
  assert.deepEqual(dimensions(render({style: () => style, targetSize: 52})), {minWidth: 52, minHeight: 52});
  Platform.OS = "web";
  try {
    assert.deepEqual(dimensions(render({style})), {minWidth: "max(44px, 80%)", minHeight: "max(44px, 60%)"});
    assert.deepEqual(dimensions(render({style: () => style, targetSize: 52})),
      {minWidth: "max(52px, 80%)", minHeight: "max(52px, 60%)"});
    assert.deepEqual(dimensions(render({style: {minWidth: "calc(80% - 4px)", minHeight: "8rem"}})),
      {minWidth: "max(44px, calc(80% - 4px))", minHeight: "max(44px, 8rem)"});
    assert.deepEqual(dimensions(render({style: {minWidth: "max-content"}})),
      {minWidth: "max-content", minHeight: 44});
  } finally {
    Platform.OS = "ios";
  }
});

test("unstyled removes visual defaults without removing busy or disabled semantics", () => {
  const props = render({unstyled: true, size: "lg", loading: true, accessibilityLabel: "Save document",
    accessibilityState: {selected: true}, icon: "glyph", iconClassName: "my-icon", labelClassName: "my-label"});
  assert.equal(props.disabled, true);
  assert.equal(props.accessibilityRole, "button");
  assert.equal(props.accessibilityLabel, "Save document");
  assert.deepEqual({...props.accessibilityState}, {selected: true, disabled: true, busy: true});
  assert.equal(props.className, "");
  assert.deepEqual(dimensions(props), {minWidth: 44, minHeight: 44});
  const [spinner, icon, label] = props.children;
  assert.equal(spinner, null);
  assert.equal(icon.props.className, "my-icon");
  assert.equal(label.props.className, "my-label");
  assert.equal(label.props.style, undefined);
});
