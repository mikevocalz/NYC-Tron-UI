import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { adjacentSheetSnap, androidSheetSnap, isSheetSnapIndex, nearestSheetSnap, requireCloseLabel, requireSheetTitle, resolveSnapPoints, sheetPresentation, sheetSnapHeight, sheetViewport, visibleSheetSnapHeight } from "../src/components/overlays/sheet-model.ts";

const pkg=JSON.parse(readFileSync(new URL("../package.json",import.meta.url),"utf8"));
const src=p=>readFileSync(new URL("../src/components/overlays/"+p,import.meta.url),"utf8").replace(/\r\n/g,"\n");
const header=text=>{const m=text.match(/^\/\*\n([\s\S]*?)\n \*\/\n/);return m?m[1].replace(/^ \* ?/gm,"").replace(/\n/g," "):"";};
const PROVENANCE=/^Behaviour adapted from NYC-MON packages\/ui\/BottomSheet\.tsx \(MIT\), mikevocalz\/nyc-mon commit 5ed8cf8322c685c86dbe03f4ac7b801255d1b907\. Copyright \(c\) 2025 Gursel Cakar, MIT\. Notices: THIRD_PARTY_NOTICES\.md\. Modified for NYC-Tron UI \(2026-11\): \S/;

test("snap points: half, full, fractions in (0, 1] and positive heights; empty means content-sized",()=>{
  assert.equal(resolveSnapPoints(undefined),undefined);
  assert.equal(resolveSnapPoints([]),undefined);
  const points=["half",{fraction:0.55},{fraction:1},{height:320},"full"];
  const out=resolveSnapPoints(points);
  assert.deepEqual(out,points);
  assert.notEqual(out,points,"returns a copy");
  for(const bad of [[{fraction:0}],[{fraction:1.2}],[{fraction:Number.NaN}],[{height:0}],[{height:-4}],
    [{height:Infinity}],["third"],[null],[{}],[{fraction:"0.5"}]]){
    assert.throws(()=>resolveSnapPoints(bad),RangeError,JSON.stringify(bad));
  }
  assert.throws(()=>resolveSnapPoints("half"),RangeError,"not an array");
});

test("title and close label are required, trimmed text",()=>{
  assert.equal(requireSheetTitle("  Filters "),"Filters");
  assert.equal(requireCloseLabel(" Close filters"),"Close filters");
  for(const bad of [undefined,""," \n",42]){
    assert.throws(()=>requireSheetTitle(bad),TypeError);
    assert.throws(()=>requireCloseLabel(bad),TypeError);
  }
});

test("snap indices are explicit and navigation uses visual heights",()=>{
  for(const index of [-1,1.1,NaN,Infinity,3])assert.equal(isSheetSnapIndex(index,3),false);
  assert.equal(isSheetSnapIndex(0,0),false);
  assert.equal(isSheetSnapIndex(2,3),true);
  const heights=[760,380,520];
  assert.equal(adjacentSheetSnap(heights,1,"ArrowUp"),2);
  assert.equal(adjacentSheetSnap(heights,2,"ArrowDown"),1);
  assert.equal(adjacentSheetSnap(heights,0,"Home"),1);
  assert.equal(adjacentSheetSnap(heights,1,"End"),0);
  assert.equal(adjacentSheetSnap(heights,1,"Escape"),1);
  assert.equal(nearestSheetSnap(heights,450,1),1,"equal distances retain the current height");
  assert.equal(nearestSheetSnap(heights,480,1),2);
});

test("keyboard geometry fits the visible web viewport; Android uses its two anchors",()=>{
  assert.deepEqual(sheetViewport(800,490,10),{height:490,bottom:300});
  assert.deepEqual(sheetViewport(800,1000,-5),{height:800,bottom:0});
  assert.deepEqual(sheetViewport(800,200,900),{height:0,bottom:0});
  assert.equal(sheetSnapHeight("half",490),245);
  assert.equal(sheetSnapHeight({height:600},490),490);
  assert.equal(sheetSnapHeight({fraction:0.6},490),294);
  assert.equal(androidSheetSnap("half",800),"partial");
  assert.equal(androidSheetSnap("full",800),"expanded");
  assert.equal(androidSheetSnap({height:450},800),"partial");
  assert.equal(androidSheetSnap({fraction:0.75},800),"expanded");
});

test("an owner that rejects a native dismissal gets a fresh presentation",()=>{
  const presented={phase:"presented",generation:3};
  const closing=sheetPresentation(presented,{type:"closing",generation:3});
  assert.deepEqual(closing,{phase:"dismissing",generation:3});
  assert.equal(sheetPresentation(closing,{type:"sync",open:true}),closing,"wait for the native close to finish");
  const closed=sheetPresentation(closing,{type:"closed",generation:3});
  const reopened=sheetPresentation(closed,{type:"sync",open:true});
  assert.deepEqual(reopened,{phase:"presented",generation:4});
  assert.equal(sheetPresentation(reopened,{type:"closed",generation:3}),reopened,"late event cannot dismiss the fresh sheet");
  assert.deepEqual(sheetPresentation(closed,{type:"sync",open:false}),{phase:"hidden",generation:4});
});

test("reopening during a programmatic native dismissal waits then honors the latest owner",()=>{
  const presented={phase:"presented",generation:8};
  const closing=sheetPresentation(presented,{type:"sync",open:false});
  assert.deepEqual(closing,{phase:"dismissing",generation:8});
  assert.equal(sheetPresentation(closing,{type:"sync",open:true}),closing);
  const closed=sheetPresentation(closing,{type:"closed",generation:8});
  assert.deepEqual(sheetPresentation(closed,{type:"sync",open:true}),{phase:"presented",generation:9});
  assert.deepEqual(sheetPresentation(closed,{type:"sync",open:false}),{phase:"hidden",generation:9});
});

test("small web detents reserve the accessible chrome",()=>{
  assert.equal(visibleSheetSnapHeight({height:1},800,52),52);
  assert.equal(visibleSheetSnapHeight({fraction:0.001},800,96),96);
  assert.equal(visibleSheetSnapHeight({height:1},40,52),40,"never exceeds the available viewport");
});

test("Sheet keeps independent, type-compatible platform entry points",()=>{
  const e=pkg.exports["./components/overlays/Sheet"];
  assert.deepEqual(e,{
    types:"./dist/components/overlays/Sheet.d.ts",
    marathon:"./dist/components/overlays/Sheet.qnx.js",
    qnx:"./dist/components/overlays/Sheet.qnx.js",
    browser:"./dist/components/overlays/Sheet.js",
    "react-native":"./dist/components/overlays/Sheet.native.js",
    default:"./dist/components/overlays/Sheet.js",
  });
  const web=src("Sheet.tsx"),shared=src("Sheet.shared.tsx"),ios=src("Sheet.ios.tsx"),android=src("Sheet.android.tsx");
  assert.doesNotMatch(web+shared,/from ["']@expo\/ui\/(?:swift-ui|jetpack-compose)/,"web is not linked to a native UI module");
  assert.match(ios,/presentationDetents\(detents,\{selection:detents\[index\]/);
  assert.match(android,/current\.expand\(\):current\.partialExpand\(\)/);
  assert.match(android,/sheetGesturesEnabled=\{dismissible\}/);
  assert.match(shared,/automaticallyAdjustKeyboardInsets=\{Platform\.OS==="ios"\}/);
  assert.match(shared,/bodyMode==="custom"\?/);
  assert.doesNotMatch(web+shared+ios+android,/\buseState\b|from\s+["']@nitro-forge/);
  for(const f of ["Sheet.tsx","Sheet.types.ts","sheet-model.ts"])assert.match(header(src(f)),PROVENANCE,f+" provenance");
});
