import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "@typescript/typescript6";

// Button and Banner are stubbed: this checks what StorageStatus asks them for.
const Text = Symbol("Text"), View = Symbol("View"), Button = Symbol("Button"), Banner = Symbol("Banner");
const element = (type, props) => ({ type, props });
const src = new URL("../../src/components/", import.meta.url);
const modules = new Map([
  ["react-native", { Text, View }],
  ["react/jsx-runtime", { jsx: element, jsxs: element }],
  [new URL("Button.tsx", src).href, { Button }],
  [new URL("feedback/Banner.tsx", src).href, { Banner }],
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
const { StorageStatus, remainingLabel, deletePromptCopy } = load(new URL("feedback/StorageStatus.tsx", src));
const plain = value => JSON.parse(JSON.stringify(value));
const buttons = banner => [banner.props.action.props.children].flat().filter(Boolean);
const noop = () => {};

test("remaining capacity rounds down above ten and is exact below", () => {
  assert.equal(remainingLabel(168), "About 160 photos left");
  assert.equal(remainingLabel(47), "About 40 photos left");
  assert.equal(remainingLabel(10), "About 10 photos left");
  assert.equal(remainingLabel(9), "9 photos left");
  assert.equal(remainingLabel(1), "1 photo left");
  assert.equal(remainingLabel(0), "Storage full");
  assert.equal(remainingLabel(23, { one: "clip", other: "clips" }), "About 20 clips left");
  for (const bad of [-1, 2.5, NaN]) assert.throws(() => remainingLabel(bad), { name: "RangeError" });
});

test("near full: muted, tabular text with no danger tone", () => {
  const near = StorageStatus({ remaining: 4, onDeleteItems: noop, testID: "storage" });
  assert.equal(near.type, Text);
  assert.equal(near.props.children, "4 photos left");
  assert.equal(near.props.accessibilityLiveRegion, "polite");
  assert.match(near.props.className, /\btext-text-muted\b/);
  assert.match(near.props.className, /\btabular-nums\b/);
  assert.doesNotMatch(near.props.className, /danger/, "never red while there is room");
  assert.equal(near.props.testID, "storage");
});

test("full: a danger notice with Delete photos, and Recently Deleted only when offered", () => {
  let deleted = 0, opened = 0;
  const full = StorageStatus({ remaining: 0, onDeleteItems: () => deleted++, onOpenRecentlyDeleted: () => opened++ });
  assert.equal(full.type, Banner);
  assert.equal(full.props.tone, "danger");
  assert.equal(full.props.live, "alert");
  assert.equal(full.props.title, "Storage full");
  assert.equal(full.props.description, "Camera and Photos share this space. Delete photos to take more.");
  const [del, trash] = buttons(full);
  assert.deepEqual(plain([del.props.title, del.props.variant, trash.props.title, trash.props.variant]),
    ["Delete photos", "primary", "Recently Deleted", "secondary"]);
  del.props.onPress(); trash.props.onPress();
  assert.deepEqual([deleted, opened], [1, 1]);

  const noTrash = StorageStatus({ remaining: 0, onDeleteItems: noop });
  assert.deepEqual(buttons(noTrash).map(b => b.props.title), ["Delete photos"]);
});

test("delete prompt says the space is shared and names the action", () => {
  assert.deepEqual(plain(deletePromptCopy(3)), {
    title: "Delete 3 photos?",
    body: "Camera and Photos share the same storage. Deleted photos go to Recently Deleted and are cleared first when space runs out.",
    confirm: "Delete photos",
    cancel: "Keep photos",
  });
  assert.equal(deletePromptCopy(1).title, "Delete this photo?");
  assert.equal(deletePromptCopy(1).confirm, "Delete photo");
  assert.throws(() => deletePromptCopy(0), { name: "RangeError" });
});
