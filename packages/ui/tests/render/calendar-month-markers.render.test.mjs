import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "@typescript/typescript6";

// Runs the real CalendarMonthGrid with stub React hooks and React Native hosts,
// then reads the element tree. Each load is one component instance: its local
// store persists across calls and layout effects run during the call.
// `intl: false` hides Intl inside the vm, as on a Hermes build without ICU.
const View = Symbol("View"), Pressable = Symbol("Pressable"), Text = Symbol("Text");
const element = (type, props) => ({ type, props });
function load(os, { intl = true } = {}) {
  let store;
  const cache = new Map([
    ["react", {
      useId: () => "title", useRef: initial => ({ current: initial }), useLayoutEffect: effect => { effect(); },
    }],
    ["react-native", { View, Pressable, Text, Platform: { OS: os }, I18nManager: { isRTL: false } }],
    ["react/jsx-runtime", { jsx: element, jsxs: element, Fragment: Symbol("Fragment") }],
    [new URL("../../src/components/useLocalStore.ts", import.meta.url).href, {
      useLocalStore: initial => {
        if (!store) {
          let state = initial();
          store = { get: () => state, set: next => { state = typeof next === "function" ? next(state) : next; } };
        }
        return [store.get(), store];
      },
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

const find = (tree, match) => {
  if (match(tree)) return tree;
  for (const child of children(tree)) { const hit = find(child, match); if (hit) return hit; }
  return undefined;
};
const button = (tree, name) => find(tree, node => node.type === Pressable && node.props.accessibilityLabel === name);
const title = tree => find(tree, node => node.type === Text && node.props.nativeID === "title").props.children;
const keydown = key => ({ key, preventDefault() {}, currentTarget: null });

test("onVisibleMonthChange reports month button steps, not the first render", () => {
  const Grid = load("qnx");
  const seen = [];
  const props = { ...base, onVisibleMonthChange: month => seen.push(month) };
  let tree = Grid(props);
  assert.deepEqual(seen, []);
  button(tree, "Next month").props.onPress();
  tree = Grid(props);
  assert.equal(title(tree), "January 2027");
  button(tree, "Previous month").props.onPress();
  button(Grid(props), "Previous month").props.onPress();
  assert.deepEqual(seen, ["2027-01-01", "2026-12-01", "2026-11-01"]);
});

test("onVisibleMonthChange fires when keyboard focus crosses a month edge", () => {
  const Grid = load("web");
  const seen = [];
  const props = { ...base, value: "2026-12-30", onVisibleMonthChange: month => seen.push(month) };
  cellFor(Grid(props), "Wednesday, December 30, 2026").props.onKeyDown(keydown("ArrowRight"));
  assert.deepEqual(seen, [], "a step inside the month does not fire");
  cellFor(Grid(props), "Thursday, December 31, 2026").props.onKeyDown(keydown("ArrowRight"));
  assert.deepEqual(seen, ["2027-01-01"]);
  assert.equal(title(Grid(props)), "January 2027");
});

test("pressing a neighbouring month's day reports the month once", () => {
  const Grid = load("web");
  const seen = [], chosen = [];
  const props = { ...base, onValueChange: date => chosen.push(date), onVisibleMonthChange: month => seen.push(month) };
  const cell = cellFor(Grid(props), "Friday, January 1, 2027");
  cell.props.onFocus();
  cell.props.onPress();
  assert.deepEqual(seen, ["2027-01-01"]);
  assert.deepEqual(chosen, ["2027-01-01"]);
});

test("a new value shows its month without calling onVisibleMonthChange", () => {
  const Grid = load("qnx");
  const seen = [];
  const props = { ...base, value: "2026-12-10", onVisibleMonthChange: month => seen.push(month) };
  assert.equal(title(Grid(props)), "December 2026");
  assert.equal(title(Grid({ ...props, value: "2027-03-15" })), "March 2027");
  const tree = Grid({ ...props, value: "2027-03-15" });
  assert.equal(title(tree), "March 2027");
  assert.equal(cellFor(tree, "Monday, March 15, 2027").props.accessibilityState.selected, true);
  button(tree, "Next month").props.onPress();
  assert.deepEqual(seen, ["2027-04-01"], "only the button step after the value change fires");
});
