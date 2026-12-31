import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "@typescript/typescript6";

// Runs the real CalendarMonthGrid once with stub React hooks and React Native
// hosts, then reads the element tree. `intl: false` hides Intl inside the vm,
// as on a Hermes build without ICU.
const View = Symbol("View"), Pressable = Symbol("Pressable"), Text = Symbol("Text");
const element = (type, props) => ({ type, props });
function load(os, { intl = true } = {}) {
  const cache = new Map([
    ["react", {
      useId: () => "title", useRef: initial => ({ current: initial }), useLayoutEffect: () => {},
    }],
    ["react-native", { View, Pressable, Text, Platform: { OS: os }, I18nManager: { isRTL: false } }],
    ["react/jsx-runtime", { jsx: element, jsxs: element, Fragment: Symbol("Fragment") }],
    // One render needs only the initial roving-focus state.
    [new URL("../../src/components/useLocalStore.ts", import.meta.url).href, {
      useLocalStore: initial => [initial(), { set: () => {} }],
    }],
  ]);
  const globals = intl ? {} : { Intl: undefined };
  const visit = url => {
    if (cache.has(url.href)) return cache.get(url.href);
    const exports = {};
    cache.set(url.href, exports);
    const code = ts.transpileModule(readFileSync(url, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    runInNewContext(code, { ...globals, exports, require: id => {
      if (id.startsWith(".")) return visit(new URL(id, url));
      assert.ok(cache.has(id), "unexpected runtime dependency: " + id);
      return cache.get(id);
    } }, { filename: url.pathname });
    return exports;
  };
  return visit(new URL("../../src/components/forms/CalendarMonthGrid.tsx", import.meta.url)).CalendarMonthGrid;
}

const children = node => [node?.props?.children].flat(Infinity).filter(child => child && typeof child === "object");
function days(tree) {
  const found = new Map();
  const walk = node => {
    if (node.type === Pressable && /\d{4}/.test(node.props.accessibilityLabel ?? "")) {
      const date = node.props.accessibilityLabel;
      found.set(date, node);
    }
    children(node).forEach(walk);
  };
  walk(tree);
  return found;
}
const dot = cell => children(cell).find(child => child.type === View && child.props["aria-hidden"]);
const cellFor = (tree, prefix) => [...days(tree)].find(([name]) => name.startsWith(prefix))?.[1];
const base = { label: "Delivery date", today: "2026-12-03", onValueChange: () => {} };

for (const os of ["qnx", "web"]) {
  test(`${os}: a marked day shows a hidden dot and adds its count to the name`, () => {
    const Grid = load(os);
    const tree = Grid({ ...base, value: "2026-12-10", markedDates: { "2026-12-03": 1, "2026-12-10": 3, "2026-12-04": 0 } });
    const one = cellFor(tree, "Thursday, December 3, 2026");
    assert.equal(one.props.accessibilityLabel, "Thursday, December 3, 2026, 1 event");
    assert.equal(one.props["aria-label"], "Thursday, December 3, 2026, 1 event");
    const mark = dot(one);
    assert.ok(mark, "marked day draws a dot");
    assert.equal(mark.props.importantForAccessibility, "no-hide-descendants");
    assert.equal(mark.props.style.position, "absolute", "the dot sits outside the layout flow");
    assert.match(mark.props.className, /(^| )bg-primary( |$)/);
    assert.doesNotMatch(mark.props.className, /#[0-9a-f]{3,8}\b|rgb\(/i);

    const selected = cellFor(tree, "Thursday, December 10, 2026");
    assert.equal(selected.props.accessibilityLabel, "Thursday, December 10, 2026, 3 events");
    assert.match(dot(selected).props.className, /(^| )bg-on-primary( |$)/, "the selected day's dot contrasts with the selected fill");

    const zero = cellFor(tree, "Friday, December 4, 2026");
    assert.equal(zero.props.accessibilityLabel, "Friday, December 4, 2026", "0 is unmarked");
    assert.equal(dot(zero), undefined);
    const plain = cellFor(tree, "Saturday, December 5, 2026");
    assert.equal(plain.props.accessibilityLabel, "Saturday, December 5, 2026");
    assert.equal(dot(plain), undefined);
    assert.deepEqual(JSON.parse(JSON.stringify(plain.props.style)), JSON.parse(JSON.stringify(one.props.style)),
      "marked and unmarked cells keep the same size");
  });
}

test("labels.events replaces the English count text", () => {
  const tree = load("android")({ ...base, locale: "en-US", markedDates: { "2026-12-08": 2 },
    labels: { events: count => `${count} rendez-vous` } });
  assert.equal(cellFor(tree, "Tuesday, December 8, 2026").props.accessibilityLabel, "Tuesday, December 8, 2026, 2 rendez-vous");
});

test("without Intl the day names, counts and dots still render", () => {
  const tree = load("qnx", { intl: false })({ ...base, markedDates: { "2026-12-03": 2 } });
  const today = cellFor(tree, "Thursday, December 3, 2026");
  assert.equal(today.props.accessibilityLabel, "Thursday, December 3, 2026, 2 events");
  assert.ok(dot(today));
  assert.equal(dot(cellFor(tree, "Monday, December 7, 2026")), undefined);
});

test("a visible count that is negative or fractional throws", () => {
  const Grid = load("qnx");
  assert.throws(() => Grid({ ...base, markedDates: { "2026-12-03": -1 } }), { name: "RangeError", message: /whole number/ });
  assert.throws(() => Grid({ ...base, markedDates: { "2026-12-03": 1.5 } }), { name: "RangeError" });
  assert.doesNotThrow(() => Grid({ ...base, markedDates: { "2027-06-01": -1 } }), "days outside the shown month are not read");
});
