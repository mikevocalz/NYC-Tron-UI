import assert from "node:assert/strict";
import {test} from "node:test";
import {readFileSync} from "node:fs";
import {clampLightboxIndex,fitLightboxImage,lightboxArrowDelta} from "../src/components/overlays/lightbox-model.ts";

const source=(path)=>readFileSync(new URL(`../src/components/${path}`,import.meta.url),"utf8");

test("lightbox guards invalid and changing indices and empty lists",()=>{
  for(const invalid of [NaN,Infinity,-1])assert.equal(clampLightboxIndex(invalid,3),0);
  assert.equal(clampLightboxIndex(2,0),0);
  assert.equal(clampLightboxIndex(2,1),0);
  assert.equal(clampLightboxIndex(2.8,4),2);
  assert.equal(clampLightboxIndex(20,3),2);
});

test("sized photo fits its own proportions within narrow and wide frames",()=>{
  assert.deepEqual(fitLightboxImage({width:220,height:440},{width:200,height:100}),{width:220,height:110});
  assert.deepEqual(fitLightboxImage({width:440,height:220},{width:100,height:200}),{width:110,height:220});
  assert.deepEqual(fitLightboxImage({width:440,height:220},{width:0,height:200}),{width:440,height:220});
  assert.deepEqual(fitLightboxImage({width:440,height:220}),{width:440,height:220});
});
test("physical keyboard arrows follow gallery direction without handling Escape",()=>{
  assert.equal(lightboxArrowDelta("ArrowLeft",false),-1);
  assert.equal(lightboxArrowDelta("ArrowRight",false),1);
  assert.equal(lightboxArrowDelta("ArrowLeft",true),1);
  assert.equal(lightboxArrowDelta("ArrowRight",true),-1);
  assert.equal(lightboxArrowDelta("Escape",false),0);
});
test("lightbox reuses the platform dialog and does not register a global key handler",()=>{
  assert.match(source("overlays/Lightbox.web.tsx"),/from "\.\/Dialog\.web\.tsx"/);
  assert.match(source("overlays/Lightbox.native.tsx"),/from "\.\/Dialog\.native\.tsx"/);
  const body=source("overlays/Lightbox.shared.tsx");
  assert.match(body,/onOpenChange={next=>{if\(!next\)onClose\(\);}}/);
  assert.match(body,/aria-live="polite"/);
  assert.doesNotMatch(body,/document\.addEventListener|solito\/image/);
});
test("StatCard composes the package Card, explicit trend and app-owned chart",()=>{
  const stat=source("data/StatCard.tsx");
  assert.match(stat,/from "\.\.\/Card\.tsx"/);
  assert.match(stat,/sparkline\?:ReactNode/);
  assert.match(stat,/accessibilityLabel={direction\?/);
  assert.match(stat,/text-success/);
  assert.match(stat,/text-danger/);
  assert.doesNotMatch(stat,/@acme\/|NeonSparkline|@expo|@nyc-tron\/native-charts(?:\W|$)/);
});
