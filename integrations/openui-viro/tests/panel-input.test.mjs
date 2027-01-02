import test from "node:test";
import assert from "node:assert/strict";
import { createViroPanelInputBindings, resolveViroHandAnchors } from "../src/panel-input.ts";

const target = {turnId:"turn-one",panelId:"profile"};
const point = [1,2,3];

function setup(backend = "openxr") {
  const events = [];
  let context = { target, backend, emit: event => events.push(event) };
  const bindings = createViroPanelInputBindings(() => context);
  return { events, bindings, setContext: value => { context = value; } };
}

test("actual Viro gaze input is passive and not duplicated by onHover", () => {
  const {events,bindings} = setup();
  bindings.onHover(true,point,12);
  bindings.onGaze(true,point,12);
  bindings.onGaze(false,point,12);
  bindings.onHover(false,point,12);
  bindings.onClick(point,12);
  assert.deepEqual(events, [
    {type:"focus",target,input:"gaze",sourceId:12,position:point},
    {type:"blur",target,input:"gaze",sourceId:12,position:point},
  ]);
});

test("OpenXR does not guess whether a shared primary ray is a controller or hand", () => {
  const {events,bindings} = setup();
  bindings.onHover(true,point,1);
  bindings.onHover(true,point,4);
  bindings.onClick(point,1);
  bindings.onClick(point,4);
  bindings.onHover(false,point,1);
  // Menu, grip and face buttons are delivered by the bridge but not select.
  for (const source of [2,3,5,6,7,8,9,10,11,13]) bindings.onClick(point,source);
  assert.deepEqual(events.map(e => [e.type,e.input,e.side,e.sourceId]), [
    ["focus","hand-or-controller","right",1],
    ["focus","hand-or-controller","left",4],
    ["select","hand-or-controller","right",1],
    ["select","hand-or-controller","left",4],
    ["blur","hand-or-controller","right",1],
  ]);
});

test("visionOS input is hand ray, not eye gaze; touch backend is explicit", () => {
  const vision = setup("visionos");
  vision.bindings.onClick(point,2);
  vision.bindings.onClick(point,4);
  assert.equal(vision.events.length,1);
  assert.deepEqual(vision.events[0],{type:"select",target,input:"hand",side:"left",sourceId:2,position:point});
  const touch = setup("touch");
  touch.bindings.onClick(point,1);
  assert.equal(touch.events[0].input,"touch");
  const unknown = setup("unknown");
  unknown.bindings.onClick(point,1);
  assert.equal(unknown.events[0].input,"unknown");
});

test("stable panel target and hit coordinates are copied; stale/malformed events fail closed", () => {
  const {events,bindings,setContext} = setup();
  const mutablePoint = [4,5,6];
  bindings.onClick(mutablePoint,1);
  mutablePoint[0] = 99;
  assert.deepEqual(events[0].position,[4,5,6]);
  assert.notEqual(events[0].target,target);
  bindings.onHover(true,[0,NaN,0],4);
  assert.equal(events[1].position,undefined);
  setContext({target:{turnId:"bad id",panelId:"profile"},backend:"openxr",emit:e=>events.push(e)});
  bindings.onClick(point,1);
  setContext(null);
  bindings.onClick(point,1);
  bindings.onGaze(false,point,12);
  assert.equal(events.length,2);
});

test("real navigator hand joints retain measured positions and null on tracking loss", () => {
  const wrist = {position:[0.1,0.2,0.3],orientation:[0,0,0,1]};
  const indexTip = {position:[0.3,0.2,0.1]};
  const thumbTip = {position:[0.4,0.2,0.1]};
  const result = resolveViroHandAnchors({left:{wrist,indexTip,thumbTip},right:null});
  assert.deepEqual(result,{left:{wrist:[0.1,0.2,0.3],indexTip:[0.3,0.2,0.1],thumbTip:[0.4,0.2,0.1],wristOrientation:[0,0,0,1]},right:null});
  wrist.position[0]=99;
  assert.equal(result.left.wrist[0],0.1);
  assert.deepEqual(resolveViroHandAnchors({left:null,right:null}),{left:null,right:null});
  assert.deepEqual(resolveViroHandAnchors({left:{wrist,indexTip,thumbTip:{position:[NaN,0,0]}},right:{wrist}}),{left:null,right:null});
  assert.ok(!("wristOrientation" in resolveViroHandAnchors({left:{wrist:{position:point,orientation:[0,0,0,0]},indexTip,thumbTip},right:null}).left));
});
