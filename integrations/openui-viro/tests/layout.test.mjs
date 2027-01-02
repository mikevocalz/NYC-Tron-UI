import test from "node:test";
import assert from "node:assert/strict";
import { activePage, chartRatio, fitMedia, layoutPanel, validPanelSize, validVector, wrapLines } from "../src/layout.ts";
test("paging keeps all children inside meter-sized panels", () => {
  for (const [w, h] of [[0.7, 0.45], [1.1, 0.8], [3, 2]]) {
    const leaves = [
      { type: "Text", key: "t", text: "hello ".repeat(220) },
      { type: "ImageGallery", key: "g", assetIds: ["a","b","c"], alt: "images" },
      { type: "Chart", key: "c", label: "data", values: [-4, 2, 8], labels: ["a","b","c"] },
      { type: "Model3D", key: "m", assetId: "asset", label: "model" },
      { type: "ActionButton", key: "x", id: "do-it", label: "Go" },
    ];
    const layout = layoutPanel(w,h,leaves);
    const rows = layout.pages.flat();
    assert.equal(rows.filter(row => row.leaf.type === "ImageGallery").length,3);
    assert.equal(rows.filter(row => row.leaf.type === "Chart").length,3);
    for (const page of layout.pages) assert.ok(page.reduce((sum,row)=>sum+row.height,0) + Math.max(0,page.length-1)*0.025 <= layout.bodyHeight + 1e-8);
    assert.equal(new Set(rows.map(row=>row.key)).size,rows.length);
  }
});
test("invalid geometry and page values fail closed", () => {
  assert.equal(validPanelSize(Infinity,1),false);
  assert.equal(validVector([0,NaN,0]),false);
  assert.throws(() => layoutPanel(0.1,1,[]));
  assert.equal(activePage(-2,3),0);
  assert.equal(activePage(99,3),2);
  assert.equal(activePage(NaN,3),0);
});
test("chart scale handles signed and zero values", () => {
  assert.equal(chartRatio([-4,8], -4),-0.5);
  assert.equal(chartRatio([-4,8],8),1);
  assert.equal(chartRatio([0,0],0),0);
});
test("image fitting preserves approved asset ratio",()=> {
  assert.deepEqual(fitMedia(1,0.5,1), {width:0.5,height:0.5});
  assert.deepEqual(fitMedia(1,0.5,2), {width:1,height:0.5});
});
test("unicode wrapping keeps surrogate pairs intact", () => {
  assert.deepEqual(wrapLines("🛰️🛰️🛰️",2).join(""),"🛰️🛰️🛰️");
});
