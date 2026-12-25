import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "@typescript/typescript6";

// Loads FilterBar.tsx with a stub react-native for one Platform.OS. Button is
// stubbed because ToggleChip does not render it.
function loadFor(os) {
  const Pressable = Symbol("Pressable"), Text = Symbol("Text"), View = Symbol("View");
  const jsx = (type, props) => ({ type, props });
  const modules = new Map([
    ["react-native", { Platform: { OS: os }, Pressable, Text, View }],
    ["react/jsx-runtime", { jsx, jsxs: jsx }],
    [new URL("../../src/components/Button.tsx", import.meta.url).href, { Button: Symbol("Button") }],
  ]);
  const load = url => {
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
  };
  const mod = load(new URL("../../src/components/data/FilterBar.tsx", import.meta.url));
  const glyphs = load(new URL("../../src/components/feedback/glyphs.tsx", import.meta.url));
  return { ...mod, Pressable, CheckGlyph: glyphs.CheckGlyph };
}
const key = (k, extra = {}) => {
  const event = { nativeEvent: { key: k, ...extra }, prevented: 0 };
  event.preventDefault = () => { event.prevented++; };
  return event;
};
// Objects built inside the vm context have another realm's prototypes.
const plain = value => JSON.parse(JSON.stringify(value));
const children = node => [node.props.children].flat().filter(Boolean);

test("native: a togglebutton with checked state, a 44pt target and a check mark when on", () => {
  const { ToggleChip, Pressable, CheckGlyph } = loadFor("android");
  const off = ToggleChip({ label: "Videos", selected: false, onSelectedChange: () => {} });
  assert.equal(off.type, Pressable);
  assert.equal(off.props.accessibilityRole, "togglebutton");
  assert.deepEqual(plain(off.props.accessibilityState), { checked: false, disabled: false });
  assert.equal(off.props.role, undefined, "role would override togglebutton on native");
  assert.equal(off.props.accessibilityLabel, "Videos");
  assert.deepEqual(plain(off.props.style), { minHeight: 44, minWidth: 44 });
  assert.equal(children(off).filter(c => c.type === CheckGlyph).length, 0);
  assert.match(off.props.className, /border-border bg-surface-raised/);
  assert.equal(off.props.onKeyDown, undefined);
  const on = ToggleChip({ label: "Videos", selected: true, onSelectedChange: () => {} });
  assert.equal(children(on).filter(c => c.type === CheckGlyph).length, 1, "selection is not shown by color alone");
  assert.match(on.props.className, /border-primary bg-primary/);
  assert.deepEqual(plain(on.props.accessibilityState), { checked: true, disabled: false });
});

test("web: role button with aria-pressed", () => {
  const { ToggleChip } = loadFor("web");
  const on = ToggleChip({ label: "Favourites", selected: true, onSelectedChange: () => {} });
  assert.equal(on.props.role, "button");
  assert.equal(on.props["aria-pressed"], true);
});

for (const os of ["web", "qnx", "marathon"]) {
  test(`${os}: Space and Enter toggle once; the keyup press and held repeats do nothing`, () => {
    const { ToggleChip } = loadFor(os);
    const seen = [];
    const chip = ToggleChip({ label: "Photos", selected: false, onSelectedChange: v => seen.push(v) });
    chip.props.onKeyDown(key(" "));
    chip.props.onKeyDown(key("Enter"));
    chip.props.onKeyDown(key(" ", { repeat: true }));
    chip.props.onKeyDown(key("ArrowRight"));
    chip.props.onKeyDown(key("Enter", { metaKey: true }));
    chip.props.onPress({ nativeEvent: { type: "keyup" } });
    assert.deepEqual(seen, [true, true]);
    chip.props.onPress({ nativeEvent: { type: "press" } });
    assert.deepEqual(seen, [true, true, true]);
  });
}

test("disabled chips ignore input, and a label is required", () => {
  const { ToggleChip } = loadFor("qnx");
  const seen = [];
  const chip = ToggleChip({ label: "Photos", selected: true, onSelectedChange: v => seen.push(v), disabled: true });
  chip.props.onKeyDown(key(" "));
  chip.props.onPress({ nativeEvent: { type: "press" } });
  assert.deepEqual(seen, []);
  assert.match(chip.props.className, /opacity-50/);
  assert.throws(() => ToggleChip({ label: "", selected: false, onSelectedChange: () => {} }), /label/);
});
