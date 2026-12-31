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
function harness(condition, { intl }) {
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
    },
    "react/jsx-runtime": { jsx: element, jsxs: element, Fragment: "Fragment" },
    "react-native": new Proxy({
      Platform: { OS: condition }, View: "View", Text: "Text", Pressable: "Pressable", ScrollView: "ScrollView",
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
const texts = tree => all(tree, node => node.type === "Text").map(node => [node.props.children].flat().join(""));
const eventLabels = tree => all(tree, node => node.type === "Pressable" && /, .* to /.test(node.props.accessibilityLabel ?? ""))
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
      assert.deepEqual(eventLabels(dayTree), ["Standup, 9:30 AM to 10:45 AM"]);
      assert.ok(dayTexts.includes("9:30 AM – 10:45 AM"));
      // The event sits 1.5 hours below the 8 AM rule at the default 64px hour.
      const drag = all(dayTree, node => node.type === "Animated.View" && node.props.onPanResponderRelease)[0];
      assert.equal(drag.props.style[0].top, 96);

      const weekTree = h.render(Scheduler, { day, now, view: "week", focusedResourceId: "a" });
      const weekTexts = texts(weekTree);
      for (const label of ["Sun 14", "Mon 15", "Sat 20", "8AM", "11AM"]) assert.ok(weekTexts.includes(label), label);
      assert.deepEqual(eventLabels(weekTree), ["Standup, 9:30 AM to 10:45 AM"]);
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
    assert.deepEqual(eventLabels(dayTree).sort(), ["Lunch, 11:30 AM to 12:00 PM", "Review, 8:00 AM to 9:15 AM"]);
    const weekTree = h.render(Scheduler, { day, now, view: "week", focusedResourceId: "a" });
    const weekTexts = texts(weekTree);
    for (const label of ["Sun 1", "Mon 2", "Sat 7", "8AM", "12PM"]) assert.ok(weekTexts.includes(label), label);
    assert.deepEqual(eventLabels(weekTree), ["Review, 8:00 AM to 9:15 AM"]);
  });
  assert.equal(typeof Intl.DateTimeFormat, "function", "the main realm's Intl is restored");
});

test("qnx: with Intl present the same UTC schedule formats identically", () => {
  const h = harness("qnx", { intl: true });
  const { Scheduler } = h.module();
  const day = schedule("UTC", "2026-03-02T00:00:00Z", [lesson("Review", "2026-03-02T08:00:00Z", "2026-03-02T09:15:00Z")]);
  const tree = h.render(Scheduler, { day, now: new Date("2026-03-02T10:00:00Z"), view: "day" });
  // ICU puts a narrow no-break space before AM/PM; the fallback uses a plain space.
  assert.deepEqual(eventLabels(tree).map(label => label.replace(/\u202f/g, " ")), ["Review, 8:00 AM to 9:15 AM"]);
});
