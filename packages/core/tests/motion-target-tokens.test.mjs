import test from "node:test";
import assert from "node:assert/strict";
import { tronDarkTheme, tronLightTheme } from "../src/presets/tron.ts";
import {
  createTronTheme, cssEasing, minTargetSize, themeCssVariables, themeMotion, themeTargetSize, validateTheme,
  TRON_CONNECTED_MS, TRON_EASING, TRON_TARGET_SIZE,
} from "../src/theme.ts";

const base={
  colors:{primary:"#1f5fd1",onPrimary:"#fff",surfaceRaised:"#fff",surfaceSunken:"#f1f3f6",
    border:"#7a8799",text:"#15181d",textMuted:"#5a626e",focus:"#1f5fd1"},
  shape:{controlRadius:8,cardRadius:12,borderWidth:1},density:"comfortable",motion:{fastMs:120,standardMs:240},
};

test("themeMotion fills connectedMs and the curves a theme leaves out",()=>{
  assert.deepEqual(themeMotion(validateTheme(base)),{fastMs:120,standardMs:240,connectedMs:280,easing:TRON_EASING});
  assert.deepEqual(themeMotion(),{fastMs:120,standardMs:240,connectedMs:TRON_CONNECTED_MS,easing:TRON_EASING});
  assert.deepEqual(themeMotion(null),themeMotion());
  const slow=createTronTheme(tronDarkTheme,{motion:{connectedMs:400}});
  assert.equal(themeMotion(slow).connectedMs,400);
  assert.equal(themeMotion(slow).fastMs,120);
});

test("default curves are the design values and render as CSS",()=>{
  assert.deepEqual([...TRON_EASING.standard],[0.2,0,0,1]);
  assert.deepEqual([...TRON_EASING.emphasized],[0.3,0,0,1]);
  assert.deepEqual([...TRON_EASING.exit],[0.3,0,1,1]);
  assert.equal(cssEasing(TRON_EASING.standard),"cubic-bezier(0.2, 0, 0, 1)");
  for(const theme of [tronLightTheme,tronDarkTheme]){
    assert.equal(theme.motion.connectedMs,280);
    assert.deepEqual(theme.motion.easing,TRON_EASING);
  }
});

test("validateTheme rejects a bad connected length or curve and copies valid ones",()=>{
  assert.throws(()=>validateTheme({...base,motion:{...base.motion,connectedMs:-1}}),/metric/);
  assert.throws(()=>validateTheme({...base,motion:{...base.motion,connectedMs:Number.NaN}}),/metric/);
  const curve=c=>({...base,motion:{...base.motion,easing:{...TRON_EASING,emphasized:c}}});
  assert.throws(()=>validateTheme(curve([0.3,0,0])),/emphasized/);
  assert.throws(()=>validateTheme(curve([1.2,0,0,1])),/emphasized/,"x outside 0..1 is not a CSS cubic-bezier");
  assert.throws(()=>validateTheme(curve([0.3,0,0,Number.POSITIVE_INFINITY])),/emphasized/);
  assert.doesNotThrow(()=>validateTheme(curve([0.3,-0.5,0,1.5])),"y may overshoot");
  const t=validateTheme({...base,motion:{...base.motion,connectedMs:300,easing:TRON_EASING,extra:1}});
  assert.deepEqual(t.motion,{fastMs:120,standardMs:240,connectedMs:300,easing:TRON_EASING},"unknown motion keys are not carried");
});

test("canvas and scrim are optional tokens with CSS variables",()=>{
  assert.ok(!("--color-canvas" in themeCssVariables(validateTheme(base))),"absent tokens are not invented");
  const vars=themeCssVariables(validateTheme({...base,colors:{...base.colors,canvas:"#000",scrim:"rgba(0, 0, 0, 0.6)"}}));
  assert.equal(vars["--color-canvas"],"#000");
  assert.equal(vars["--color-scrim"],"rgba(0, 0, 0, 0.6)");
  assert.throws(()=>validateTheme({...base,colors:{...base.colors,scrim:""}}),/scrim/);
  for(const theme of [tronLightTheme,tronDarkTheme]){
    assert.equal(theme.colors.canvas,"#000000");
    assert.equal(theme.colors.scrim,"rgba(0, 0, 0, 0.6)");
  }
});

test("minTargetSize is the larger of 44 units and 7 mm on the panel",()=>{
  // R1: 480 x 640 on a 277.8 ppi panel at pixel ratio 1. 44 units is 4.5 mm; 7 mm is 76.6 px.
  assert.equal(minTargetSize({ppi:277.8,pixelRatio:1}),80);
  assert.ok(44/277.8*25.4<4.6,"44 units on the R1 is under 4.6 mm");
  // 160 dpi baseline: 44 units is 6.98 mm, so the unit floor holds.
  assert.equal(minTargetSize({ppi:160,pixelRatio:1}),44);
  // A 460 ppi phone at ratio 3 has about 153 units per inch.
  assert.equal(minTargetSize({ppi:460,pixelRatio:3}),44);
  assert.equal(minTargetSize({ppi:277.8,pixelRatio:1},{grid:1}),77);
  assert.equal(minTargetSize({ppi:277.8,pixelRatio:1},{minMillimetres:9}),100);
  assert.equal(minTargetSize({ppi:160,pixelRatio:1},{minUnits:48}),48);
  for(const bad of [{ppi:0,pixelRatio:1},{ppi:160,pixelRatio:0},{ppi:Number.NaN,pixelRatio:1}])
    assert.throws(()=>minTargetSize(bad),/target size/);
  assert.throws(()=>minTargetSize({ppi:160,pixelRatio:1},{grid:0}),/grid/);
  assert.throws(()=>minTargetSize({ppi:160,pixelRatio:1},{minMillimetres:-1}),/minMillimetres/);
});

test("targetSize is optional, at least 44, survives createTronTheme and reads as 44 when unset",()=>{
  assert.equal(themeTargetSize(),TRON_TARGET_SIZE);
  assert.equal(themeTargetSize(null),44);
  const plain=validateTheme(base);
  assert.ok(!("targetSize" in plain),"an unset target is not invented");
  assert.equal(themeTargetSize(plain),44);
  for(const theme of [tronLightTheme,tronDarkTheme])assert.equal(themeTargetSize(theme),44,"presets keep 44");
  assert.equal(validateTheme({...base,targetSize:80}).targetSize,80);
  for(const bad of [43,0,-1,Number.NaN,Number.POSITIVE_INFINITY,"80"])
    assert.throws(()=>validateTheme({...base,targetSize:bad}),/target size/,String(bad));
  const r1=createTronTheme(tronDarkTheme,{targetSize:minTargetSize({ppi:277.8,pixelRatio:1})});
  assert.equal(r1.targetSize,80);
  assert.equal(themeTargetSize(r1),80);
  assert.equal(createTronTheme(r1,{colors:{primary:"#7c3aed"}}).targetSize,80,"other overrides keep the base target");
  assert.equal(createTronTheme(r1,{targetSize:undefined}).targetSize,80,"undefined leaves the base value");
  assert.equal(createTronTheme(r1,{targetSize:96}).targetSize,96);
  assert.throws(()=>createTronTheme(tronDarkTheme,{targetSize:40}),/target size/);
  assert.ok(!("--target-size" in themeCssVariables(r1)),"targetSize is a native metric with no CSS variable");
});
