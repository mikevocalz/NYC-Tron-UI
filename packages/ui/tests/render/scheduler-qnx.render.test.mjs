// Scheduler as a QNX or Marathon app loads it: the package export is resolved
// with the "qnx" (or "marathon") condition, and the source graph runs with a
// small React Native host surface and no DOM, Gesture Handler or Reanimated.
// The Marathon R1 ships Hermes built with HERMES_ENABLE_INTL=OFF, so these
// renders also run with the global Intl deleted.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createContext, runInContext } from "node:vm";
import ts from "@typescript/typescript6";
import { createStore } from "zustand/vanilla";

const uiRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const manifest = JSON.parse(readFileSync(resolve(uiRoot, "package.json"), "utf8"));
const entry = manifest.exports["./components/data/Scheduler"];

function sourcePath(target) {
  const base = resolve(uiRoot, target.replace(/^\.\/dist\//, "src/").replace(/\.js$/, ""));
  const path = [base + ".tsx", base + ".ts"].find(existsSync);
  assert.ok(path, `no source for ${target}`);
  return path;
}

// One render pass: function components are called with hook slots keyed by
// tree path, host elements are kept as plain objects.
function harness(condition, { intl, theme = null }) {
  const imports = new Set(), cache = new Map(), frames = new Map();
  let frame = null;
  const slot = () => { const index = frame.cursor++; return [frame.slots, index]; };
  const element = (type, props, key) => ({ type, props, key });
  class ValueXY { constructor() { this.value = { x: 0, y: 0 }; } setValue(value) { this.value = value; } getTranslateTransform() { return [{ translateX: this.value.x }, { translateY: this.value.y }]; } }
  const mocks = {
    react: {
      useRef: value => { const [slots, index] = slot(); return slots[index] ??= { current: value }; },
      useMemo: fn => { const [slots, index] = slot(); return slots[index] ??= fn(); },
      useSyncExternalStore: (_subscribe, get) => get(),
      // useTronTheme reads the nearest provider; `theme` stands in for one.
      createContext: value => ({ Provider: "Provider", value }),
      useContext: () => theme && { theme, colorScheme: "light", variables: {} },
    },
    "react/jsx-runtime": { jsx: element, jsxs: element, Fragment: "Fragment" },
    "react-native": new Proxy({
      Platform: { OS: condition }, StyleSheet: { hairlineWidth: 0.5 }, View: "View", Text: "Text", Pressable: "Pressable", ScrollView: "ScrollView",
      Animated: { View: "Animated.View", ValueXY },
      PanResponder: { create: handlers => ({ panHandlers: handlers }) },
    }, { get: (object, key) => { assert.ok(key in object, `Scheduler used a React Native API the harness does not model: ${String(key)}`); return object[key]; } }),
    "zustand/vanilla": { createStore },
  };
  const context = createContext({ console });
  if (!intl) runInContext("delete globalThis.Intl", context);
  function load(path) {
    if (cache.has(path)) return cache.get(path);
    const exports = {}; cache.set(path, exports);
    const code = ts.transpileModule(readFileSync(path, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    context.exports = exports;
    context.require = name => {
      imports.add(name);
      if (name in mocks) return mocks[name];
      assert.ok(name.startsWith("."), `unexpected runtime dependency under ${condition}: ${name}`);
      return load(resolve(dirname(path), name));
    };
    runInContext(`(function(exports,require){${code}\n})(exports,require)`, context, { filename: path });
    return exports;
  }
  function expand(node, path = "root") {
    if (Array.isArray(node)) return node.map((child, index) => expand(child, path + "/" + (child?.key ?? index)));
    if (!node || typeof node !== "object" || !node.props) return node;
    if (typeof node.type === "function") {
      const previous = frame;
      frame = frames.get(path) ?? { slots: [], cursor: 0 }; frames.set(path, frame); frame.cursor = 0;
      try { return expand(node.type(node.props), path + "/render"); } finally { frame = previous; }
    }
    return { ...node, props: { ...node.props, children: expand(node.props.children, path + "/children") } };
  }
  return {
    imports, context,
    module: () => load(sourcePath(entry[condition])),
    render: (Component, props) => expand(element(Component, props)),
  };
}

function all(node, predicate, found = []) {
  if (Array.isArray(node)) { for (const child of node) all(child, predicate, found); return found; }
  if (!node || typeof node !== "object" || !node.props) return found;
  if (predicate(node)) found.push(node);
  all(node.props.children, predicate, found);
  return found;
}
const texts = tree => all(tree, node => node.type === "Text").map(node => [node.props.children].flat().join("").trim());
const eventLabels = tree => all(tree, node => node.type === "Pressable" && /, .* – /.test(node.props.accessibilityLabel ?? ""))
  .map(node => node.props.accessibilityLabel);

// Runs fn with the main realm's Intl removed as well and a fixed device zone,
// then puts both back.
function withoutIntl(timeZone, fn) {
  const saved = Object.getOwnPropertyDescriptor(globalThis, "Intl");
  const savedTz = process.env.TZ;
  process.env.TZ = timeZone;
  delete globalThis.Intl;
  try { return fn(); } finally {
    Object.defineProperty(globalThis, "Intl", saved);
    if (savedTz === undefined) delete process.env.TZ; else process.env.TZ = savedTz;
  }
}

const resources = [{ id: "a", label: "Room A" }, { id: "b", label: "Room B" }];
const lesson = (id, start, end, resourceId = "a") => ({ id, resourceId, title: id, start: new Date(start), end: new Date(end) });
const schedule = (timeZone, dayStart, events) => ({ dayStart: new Date(dayStart), timeZone, startHour: 8, endHour: 12, resources, events });

test("the qnx and marathon conditions select the Animated and PanResponder build", () => {
  assert.equal(entry.qnx, "./dist/components/data/Scheduler.web.js");
  assert.equal(entry.marathon, entry.qnx);
  const keys = Object.keys(entry);
  assert.ok(keys.indexOf("qnx") < keys.indexOf("react-native") && keys.indexOf("marathon") < keys.indexOf("react-native"));
  // Node's own resolver agrees with the manifest for both conditions.
  for (const condition of ["qnx", "marathon"]) {
    const url = execFileSync(process.execPath, [`--conditions=${condition}`, "--conditions=react-native", "--input-type=module", "-e",
      "console.log(import.meta.resolve('@nyc-tron/ui/components/data/Scheduler'))"], { cwd: uiRoot, encoding: "utf8" }).trim();
    assert.ok(fileURLToPath(url).replaceAll("\\", "/").endsWith("dist/components/data/Scheduler.web.js"), `${condition}: ${url}`);
  }
});

for (const condition of ["qnx", "marathon"]) {
  test(`${condition}: Scheduler renders day and week view with Intl absent, in the device zone`, () => {
    withoutIntl("America/New_York", () => {
      const h = harness(condition, { intl: false });
      assert.equal(runInContext("typeof Intl", h.context), "undefined");
      const { Scheduler, SCHEDULER_LOCAL_TIME_ZONE } = h.module();
      assert.equal(SCHEDULER_LOCAL_TIME_ZONE, "local");
      // 13:30Z is 9:30 AM in New York during daylight time.
      const events = [lesson("Standup", "2026-06-15T13:30:00Z", "2026-06-15T14:45:00Z")];
      const day = schedule(SCHEDULER_LOCAL_TIME_ZONE, "2026-06-15T12:00:00Z", events);
      const now = new Date("2026-06-15T14:00:00Z");

      const dayTree = h.render(Scheduler, { day, now, view: "day" });
      const dayTexts = texts(dayTree);
      for (const label of ["8AM", "9AM", "10AM", "11AM", "12PM"]) assert.ok(dayTexts.includes(label), `hour label ${label}`);
      assert.ok(dayTexts.includes("2026-06-15"), "the day key comes from local getters");
      assert.deepEqual(eventLabels(dayTree), ["Standup, 9:30 AM – 10:45 AM"]);
      assert.ok(dayTexts.includes("9:30 AM – 10:45 AM"));
      // The event sits 1.5 hours below the 8 AM rule at the default 64px hour.
      const drag = all(dayTree, node => node.type === "Animated.View" && node.props.onPanResponderRelease)[0];
      assert.equal(drag.props.style[0].top, 96);

      const weekTree = h.render(Scheduler, { day, now, view: "week", focusedResourceId: "a" });
      const weekTexts = texts(weekTree);
      for (const label of ["Sun 14", "Mon 15", "Sat 20", "8AM", "11AM"]) assert.ok(weekTexts.includes(label), label);
      assert.deepEqual(eventLabels(weekTree), ["Standup, 9:30 AM – 10:45 AM"]);
      assert.equal([...h.imports].some(name => /gesture-handler|reanimated|react-dom/.test(name)), false);
    });
  });
}

test("qnx: Scheduler with Intl absent lays out a UTC schedule from the UTC getters", () => {
  // Tokyo is far from UTC, so a device-zone fallback would land on other hours.
  withoutIntl("Asia/Tokyo", () => {
    const h = harness("qnx", { intl: false });
    const { Scheduler } = h.module();
    const events = [
      lesson("Review", "2026-03-02T08:00:00Z", "2026-03-02T09:15:00Z"),
      lesson("Lunch", "2026-03-02T11:30:00Z", "2026-03-02T12:00:00Z", "b"),
    ];
    const day = schedule("UTC", "2026-03-02T00:00:00Z", events);
    const now = new Date("2026-03-02T10:00:00Z");
    const dayTree = h.render(Scheduler, { day, now, view: "day" });
    const dayTexts = texts(dayTree);
    assert.ok(dayTexts.includes("2026-03-02"));
    assert.deepEqual(eventLabels(dayTree).sort(), ["Lunch, 11:30 AM – 12:00 PM", "Review, 8:00 AM – 9:15 AM"]);
    const weekTree = h.render(Scheduler, { day, now, view: "week", focusedResourceId: "a" });
    const weekTexts = texts(weekTree);
    for (const label of ["Sun 1", "Mon 2", "Sat 7", "8AM", "12PM"]) assert.ok(weekTexts.includes(label), label);
    assert.deepEqual(eventLabels(weekTree), ["Review, 8:00 AM – 9:15 AM"]);
  });
  assert.equal(typeof Intl.DateTimeFormat, "function", "the main realm's Intl is restored");
});

test("qnx: with Intl present the same UTC schedule formats identically", () => {
  const h = harness("qnx", { intl: true });
  const { Scheduler } = h.module();
  const day = schedule("UTC", "2026-03-02T00:00:00Z", [lesson("Review", "2026-03-02T08:00:00Z", "2026-03-02T09:15:00Z")]);
  const tree = h.render(Scheduler, { day, now: new Date("2026-03-02T10:00:00Z"), view: "day" });
  assert.deepEqual(eventLabels(tree), ["Review, 8:00 AM – 9:15 AM"]);
});

// A theme no stock preset uses, so every value seen below must come from it.
const theme = {
  colors: {
    primary: "#a01070", onPrimary: "#fff1f8", surfaceRaised: "#10203a", surfaceSunken: "#0a1426",
    border: "#3d5a80", text: "#f4f1de", textMuted: "#98c1d9", focus: "#ee6c4d", accent: "#e0fbfc",
    danger: "#ff3366", success: "#2ec4b6",
  },
  shape: { controlRadius: 3, cardRadius: 11, borderWidth: 2 },
  density: "touch", motion: { fastMs: 90, standardMs: 180 },
};
const flat = style => Object.assign({}, ...[style].flat(Infinity).filter(Boolean));

test("qnx: gutter labels, grid lines, the now line and event blocks take their colours from the theme", () => {
  const h = harness("qnx", { intl: false, theme });
  const { Scheduler } = h.module();
  const day = schedule("UTC", "2026-03-02T00:00:00Z", [lesson("Review", "2026-03-02T08:00:00Z", "2026-03-02T09:15:00Z")]);
  const tree = h.render(Scheduler, { day, now: new Date("2026-03-02T10:00:00Z"), view: "day", selectedEventId: null });
  const label = all(tree, node => node.type === "Text" && node.props.children === "8AM")[0];
  assert.equal(flat(label.props.style).color, theme.colors.textMuted);
  const rules = all(tree, node => node.type === "View" && flat(node.props.style).position === "absolute" && flat(node.props.style).height === theme.shape.borderWidth);
  assert.ok(rules.length >= 5, "one rule per hour, as tall as the theme's border width");
  for (const rule of rules) assert.equal(flat(rule.props.style).backgroundColor, theme.colors.border);
  const now = all(tree, node => node.type === "View" && flat(node.props.style).zIndex === 20)[0];
  assert.equal(flat(now.props.style).backgroundColor, theme.colors.accent);
  assert.equal(flat(now.props.style).height, theme.shape.borderWidth * 2);
  const block = all(tree, node => node.type === "Pressable" && /^Review, /.test(node.props.accessibilityLabel ?? ""))[0];
  const style = flat(block.props.style);
  assert.deepEqual([style.backgroundColor, style.borderColor, style.borderWidth, style.borderRadius],
    [theme.colors.surfaceRaised, theme.colors.border, theme.shape.borderWidth, theme.shape.controlRadius]);
  const title = all(block, node => node.type === "Text" && [node.props.children].flat().join("").trim() === "Review")[0];
  assert.equal(flat(title.props.style).color, theme.colors.text);
  const range = all(block, node => node.type === "Text" && /AM/.test([node.props.children].flat().join("")))[0];
  assert.equal(flat(range.props.style).color, theme.colors.textMuted);

  const selected = h.render(Scheduler, { day, now: new Date("2026-03-02T10:00:00Z"), view: "day", selectedEventId: "Review" });
  const on = flat(all(selected, node => node.type === "Pressable" && /^Review, /.test(node.props.accessibilityLabel ?? ""))[0].props.style);
  assert.deepEqual([on.backgroundColor, on.borderColor], [theme.colors.surfaceSunken, theme.colors.primary]);
});

test("qnx: without a theme provider no inline colour is set and the theme classes apply", () => {
  const h = harness("qnx", { intl: false });
  const { Scheduler } = h.module();
  const day = schedule("UTC", "2026-03-02T00:00:00Z", [lesson("Review", "2026-03-02T08:00:00Z", "2026-03-02T09:15:00Z")]);
  const tree = h.render(Scheduler, { day, now: new Date("2026-03-02T10:00:00Z"), view: "day" });
  const colored = all(tree, node => { const style = flat(node.props.style); return "color" in style || "backgroundColor" in style || "borderColor" in style; });
  assert.deepEqual(colored, []);
  const label = all(tree, node => node.type === "Text" && node.props.children === "8AM")[0];
  assert.match(label.props.className, /text-text-muted/);
});

test("qnx: formatHour and formatTime replace every hour label and event time", () => {
  const h = harness("qnx", { intl: false });
  const { Scheduler, formatSchedulerHour, formatSchedulerTime } = h.module();
  assert.equal(formatSchedulerHour(15), "3PM");
  assert.equal(formatSchedulerTime(570), "9:30 AM");
  const pad = n => String(n).padStart(2, "0");
  const formatHour = hour => `${pad(hour)}:00`;
  const formatTime = minute => `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;
  const day = { ...schedule("UTC", "2026-03-02T00:00:00Z", [lesson("Review", "2026-03-02T09:30:00Z", "2026-03-02T15:00:00Z")]), startHour: 8, endHour: 16 };
  const tree = h.render(Scheduler, { day, now: new Date("2026-03-02T10:00:00Z"), view: "day", formatHour, formatTime, onEmptySlotPress: () => {} });
  const shown = texts(tree);
  for (const label of ["08:00", "09:00", "15:00", "16:00"]) assert.ok(shown.includes(label), label);
  assert.equal(shown.some(text => /AM|PM/.test(text)), false, "no 12-hour text is left");
  assert.deepEqual(eventLabels(tree), ["Review, 09:30 – 15:00"]);
  assert.ok(shown.includes("09:30 – 15:00"));
  const slot = all(tree, node => node.type === "Pressable" && /^Create event/.test(node.props.accessibilityLabel ?? ""))
    .map(node => node.props.accessibilityLabel);
  assert.ok(slot.includes("Create event for Room A at 15:00"));
});

const gridOf = tree => all(tree, node => node.type === "ScrollView" && node.props.onContentSizeChange)[0];
function scrollAfterLayout(tree) {
  const grid = gridOf(tree), calls = [];
  grid.props.ref.current = { scrollTo: options => calls.push(options) };
  grid.props.onContentSizeChange(0, 1000);
  grid.props.onContentSizeChange(0, 1000);
  return JSON.parse(JSON.stringify(calls));
}

test("qnx: showViewSwitcher={false} draws no toolbar row", () => {
  const h = harness("qnx", { intl: false });
  const { Scheduler } = h.module();
  const day = schedule("UTC", "2026-03-02T00:00:00Z", []);
  const shown = texts(h.render(Scheduler, { day, now: new Date("2026-03-02T10:00:00Z"), view: "week" }));
  assert.ok(shown.includes("Day") && shown.includes("Week view"));
  const hidden = h.render(Scheduler, { day, now: new Date("2026-03-02T10:00:00Z"), view: "week", showViewSwitcher: false });
  const left = texts(hidden);
  for (const text of ["Day", "Week", "Week view"]) assert.equal(left.includes(text), false, text);
  assert.equal(all(hidden, node => node.props.role === "status").length, 0);
});

test("qnx: the hour grid scrolls once to initialScrollMinute, or near now on today", () => {
  const h = harness("qnx", { intl: false });
  const { Scheduler } = h.module();
  const day = { ...schedule("UTC", "2026-03-02T00:00:00Z", []), startHour: 0, endHour: 24 };
  const now = new Date("2026-03-02T10:30:00Z");
  // 9:00 with 64-unit hours.
  assert.deepEqual(scrollAfterLayout(h.render(Scheduler, { day, now, view: "day", initialScrollMinute: 540 })), [{ y: 576, animated: false }]);
  // Today, no explicit minute: one hour above 10:30.
  const today = harness("qnx", { intl: false });
  assert.deepEqual(scrollAfterLayout(today.render(today.module().Scheduler, { day, now, view: "day" })), [{ y: 608, animated: false }]);
  // Another day, no explicit minute: stays at the top.
  const fresh = harness("qnx", { intl: false });
  assert.deepEqual(scrollAfterLayout(fresh.render(fresh.module().Scheduler, { day, now: new Date("2026-03-05T10:30:00Z"), view: "day" })), []);
});

test("qnx: formatColumnLabel shortens headers and keeps the full label as the name", () => {
  const h = harness("qnx", { intl: false });
  const { Scheduler } = h.module();
  const day = schedule("UTC", "2026-03-02T00:00:00Z", []);
  const tree = h.render(Scheduler, { day, now: new Date("2026-03-02T10:00:00Z"), view: "week", formatColumnLabel: column => column.label.split(" ")[0] });
  const headers = all(tree, node => node.type === "Text" && node.props.numberOfLines === 1 && /^(Sun|Mon|Tue|Wed|Thu|Fri|Sat)/.test(node.props.accessibilityLabel ?? ""));
  assert.deepEqual(headers.map(node => node.props.children), ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]);
  assert.deepEqual(headers.map(node => node.props.accessibilityLabel), ["Sun 1", "Mon 2", "Tue 3", "Wed 4", "Thu 5", "Fri 6", "Sat 7"]);
});

test("qnx: labels override the week status line and the empty state", () => {
  const h = harness("qnx", { intl: false });
  const { Scheduler } = h.module();
  const day = schedule("UTC", "2026-03-02T00:00:00Z", []);
  const week = texts(h.render(Scheduler, { day, now: new Date("2026-03-02T10:00:00Z"), view: "week", labels: { weekView: "Semaine" } }));
  assert.ok(week.includes("Semaine") && !week.includes("Week view"));
  const empty = texts(h.render(Scheduler, { day: { ...day, resources: [] }, now: new Date("2026-03-02T10:00:00Z"), view: "day", labels: { noResources: "Aucune salle" } }));
  assert.ok(empty.includes("Aucune salle") && !empty.includes("No resources to display"));
});

test("qnx: an event's name repeats its visible text in order", () => {
  const h = harness("qnx", { intl: false });
  const { Scheduler } = h.module();
  const event = { ...lesson("Review", "2026-03-02T08:00:00Z", "2026-03-02T09:15:00Z"), kind: "Lesson", conflict: true };
  const tree = h.render(Scheduler, { day: schedule("UTC", "2026-03-02T00:00:00Z", [event]), now: new Date("2026-03-02T10:00:00Z"), view: "day" });
  const block = all(tree, node => node.type === "Pressable" && /^Review, /.test(node.props.accessibilityLabel ?? ""))[0];
  assert.equal(block.props.accessibilityLabel, "Review, 8:00 AM – 9:15 AM, Lesson, Conflict");
  assert.deepEqual(texts(block), ["Review", "8:00 AM – 9:15 AM", "Lesson", "Conflict"]);
});

test("qnx: the column header row sits outside the vertical scroller, so an initial scroll keeps it on screen", () => {
  const h = harness("qnx", { intl: false });
  const { Scheduler } = h.module();
  const day = { ...schedule("UTC", "2026-03-02T00:00:00Z", []), startHour: 0, endHour: 24 };
  const tree = h.render(Scheduler, { day, now: new Date("2026-03-02T10:30:00Z"), view: "week", initialScrollMinute: 540 });
  const grid = gridOf(tree);
  assert.equal(grid.props.stickyHeaderIndices, undefined);
  const isHeader = node => node.type === "Text" && node.props.accessibilityLabel === "Mon 2";
  assert.equal(all(grid, isHeader).length, 0, "header is not inside the vertical scroller");
  const horizontal = all(tree, node => node.type === "ScrollView" && node.props.horizontal)[0];
  assert.equal(all(horizontal, isHeader).length, 1, "header scrolls sideways with the columns");
  assert.deepEqual(scrollAfterLayout(tree), [{ y: 576, animated: false }]);
});
