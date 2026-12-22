import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolvePanePlan } from "../../core/src/pane-plan.ts";

const master = {
  present: true,
  minWidth: 260,
  preferredWidth: 316,
  minHeight: 160,
};
const detail = { minWidth: 320, minHeight: 180 };
const container = { x: 20, y: 72, width: 820, height: 560 };
const plan = (extra) =>
  resolvePanePlan({ container, master, detail, features: [], ...extra });

test("SplitView is independently importable and uses the shared host", () => {
  const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
  const entry = JSON.parse(read("../package.json")).exports["./SplitView"];
  assert.equal(entry["react-native"], "./dist/components/SplitView.js");
  assert.equal(entry.qnx, "./dist/components/SplitView.qnx.js");
  assert.equal(entry.marathon, entry.qnx);
  assert.match(read("../src/components/SplitView.qnx.ts"), /AdaptiveSplitView as SplitView/);
  assert.match(read("../src/index.ts"), /export \{ AdaptiveSplitView \}/);
  assert.match(read("../src/components/SplitView.tsx"), /<AdaptivePaneHost/);
});

test("a reduced window collapses at the combined column minimum", () => {
  for (const width of [579, 580]) {
    const p = plan({ container: { ...container, width } });
    assert.equal(p.arrangement, width === 579 ? "single" : "side-by-side");
    assert.equal(p.detail.rect.width, width === 579 ? 579 : 320);
  }
});

test("window-space hinge after a header and safe inset leaves two local columns", () => {
  const features = [
    {
      bounds: { x: 409, y: 0, width: 22, height: 690 },
      separating: true,
      occlusion: "full",
      orientation: "vertical",
    },
  ];
  const p = plan({ features });
  assert.equal(p.arrangement, "book");
  assert.equal(p.master.rect.width, 389);
  assert.equal(p.detail.rect.x, 411);
  assert.equal(plan({ features, isRTL: true }).master.rect.x, 411);
  assert.equal(
    plan({ features, master: { ...master, present: false } }).detail.rect.width,
    409,
  );
});

test("tabletop content and inspector stay above the fold", () => {
  const p = plan({
    posture: "tabletop",
    features: [
      {
        bounds: { x: 0, y: 350, width: 1000, height: 0 },
        separating: true,
        occlusion: "none",
        orientation: "horizontal",
      },
    ],
    inspector: { open: true, minWidth: 240, preferredWidth: 310 },
  });
  assert.equal(p.arrangement, "tabletop");
  assert.equal(p.master.rect.y, 278);
  assert.equal(p.detail.rect.height, 278);
  assert.equal(p.inspector.rect.height, 278);
});

import { presentSplit } from "../src/components/split-presentation.ts";
const options = {
  rtl: false,
  behavior: "tile",
  hasSidebar: true,
  inspectorMinimum: 260,
};
const inspector = { open: true, minWidth: 260, preferredWidth: 316 };
test("an expanded inspector shares only the secondary region, including RTL", () => {
  for (const rtl of [true, false]) {
    const input = plan({
      container: { ...container, width: 1200 },
      isRTL: rtl,
      inspector,
    });
    const result = presentSplit(input, { ...options, rtl }, 320);
    assert.equal(result.inspector.rect.width, 316);
    assert.equal(result.detail.rect.width, 568);
    assert.equal(result.inspector.rect.x, rtl ? 0 : 884);
    assert.equal(result.detail.rect.x, 316);
  }
});
test("a compact inspector covers the detail without crossing a hinge", () => {
  const compact = plan({ container: { ...container, width: 390 }, inspector });
  const result = presentSplit(compact, options, 320);
  assert.equal(result.inspector.placement, "contained-sheet");
  assert.deepEqual(result.inspector.rect, compact.detail.rect);
  const book = plan({
    features: [
      {
        bounds: { x: 410, y: 0, width: 20, height: 800 },
        orientation: "vertical",
        separating: true,
        occlusion: "full",
      },
    ],
    inspector,
  });
  const folded = presentSplit(book, { ...options, behavior: "overlay" }, 320);
  assert.equal(folded.master.placement, "tiled");
  assert.deepEqual(folded.inspector.rect, book.detail.rect);
});
test("overlay and displace modes preserve a full detail in a contiguous region", () => {
  const tiled = plan({});
  const overlay = presentSplit(tiled, { ...options, behavior: "overlay" }, 320);
  assert.equal(overlay.master.placement, "overlay");
  assert.equal(overlay.detail.rect.x, 0);
  assert.equal(overlay.detail.rect.width, 820);
  const displaced = presentSplit(
    tiled,
    { ...options, behavior: "displace" },
    320,
  );
  assert.equal(displaced.detail.rect.x, 316);
  assert.equal(displaced.detail.rect.width, 820);
});
