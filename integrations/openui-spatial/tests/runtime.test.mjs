import test from "node:test";
import assert from "node:assert/strict";
import { createSpatialRuntime, readSpatialNDJSON, decodeSpatialEvent } from "../src/spatial-runtime.ts";
import { createSpatialSession, reduceSpatialStream } from "../src/spatial-session.ts";

const panel = 'root = Root([p])\np = SpatialPanel("profile","Profile","world",1,1,2,[t])\nt = Text("bio","Profile")\n';
function fixture(transport, opts = {}) {
  let state = createSpatialSession();
  const store = { getState: () => state, update: fn => { state = fn(state); } };
  return {store, runtime: createSpatialRuntime({store,transport,...opts})};
}
const event = (type, turnId, sequence, delta) => ({type,turnId,...(sequence == null ? {} : {sequence}),...(delta == null ? {} : {delta})});
test("typed/voice input, progressive UI and spoken text, explicit gaze selection and followup", async () => {
  const requests = [];
  const {runtime, store} = fixture(async function*(request) {
    requests.push(request);
    yield event("turn.start",request.turnId);
    yield event("dialogue.delta",request.turnId,1,"Here it is.");
    yield event("ui.delta",request.turnId,2,panel);
    yield event("turn.finish",request.turnId,3);
  });
  assert.equal(await runtime.submit("one","Show a profile","voice"),"complete");
  assert.equal(store.getState().turns[0].dialogue,"Here it is.");
  runtime.input({kind:"focus",turnId:"one",panelId:"profile",source:"gaze"});
  assert.equal(runtime.context().selected,null);
  assert.ok(runtime.selectFocused());
  assert.equal(await runtime.submit("two","Tell me more","voice"),"complete");
  assert.deepEqual(requests[1].context.selected,{turnId:"one",panelId:"profile"});
  assert.equal(requests[1].modality,"voice");
  assert.equal(runtime.requestCommand("close"),false); // default deny
});
test("only explicit authorized host commands affect scene", async () => {
  const {runtime}=fixture(async function*({turnId}) {
    yield event("ui.delta",turnId,1,panel); yield event("turn.finish",turnId,2);
  },{authorizeCommand: p => p.operation === "close"});
  await runtime.submit("one","show");
  runtime.input({kind:"select",turnId:"one",panelId:"profile",source:"hand"});
  assert.equal(runtime.requestCommand("move"),false);
  assert.equal(runtime.requestCommand("close"),true);
  assert.equal(runtime.context().panels.length,0);
  assert.equal(runtime.context().selected,null);
});
test("cancel synchronously and do not allow stale or wrong turn deliveries", async () => {
  let release, ready;
  const started = new Promise(resolve => {ready=resolve;});
  const {runtime,store}=fixture(async function*({turnId},signal) {
    if (turnId === "one") {
      ready(); await new Promise(resolve => {release=resolve;});
      assert.equal(signal.aborted,true);
      yield event("ui.delta",turnId,1,panel);
    } else {
      yield event("ui.delta","one",1,panel);
    }
  });
  const first = runtime.submit("one","show");
  await started;
  assert.equal(await runtime.submit("two","other"),"error");
  release(); assert.equal(await first,"cancelled");
  assert.equal(store.getState().turns[0].response,"");
  await assert.rejects(runtime.submit("one","reuse"));
});
test("truncated streams fail closed and remote starts cannot authorize extra targets", async () => {
  const {runtime,store}=fixture(async function*({turnId}) {
    yield {type:"turn.start",turnId,allowedTargetPanelIds:["invented"]};
    yield event("ui.delta",turnId,1,panel);
  });
  assert.equal(await runtime.submit("one","show"),"error");
  assert.deepEqual(store.getState().turns[0].allowedTargetPanelIds,[]);
  assert.equal(store.getState().turns[0].response,"");
  assert.throws(() => decodeSpatialEvent({type:"shell",turnId:"one",sequence:1}));
});
test("NDJSON decodes split UTF-8 and rejects malformed and truncated input", async () => {
  const encoded = new TextEncoder().encode(JSON.stringify(event("dialogue.delta","one",1,"🚀"))+"\n");
  const stream = new ReadableStream({start(controller) { for(const byte of encoded)controller.enqueue(Uint8Array.of(byte));controller.close();}});
  const got = [];
  for await(const chunk of readSpatialNDJSON(stream))got.push(chunk);
  assert.equal(got[0].delta,"🚀");
  const broken = new ReadableStream({start(c){c.enqueue(new TextEncoder().encode('{"type":'));c.close();}});
  await assert.rejects(async()=>{for await(const _ of readSpatialNDJSON(broken)){}},/Truncated/);
});

import { createSpatialLiveRuntime } from "../src/spatial-live-runtime.ts";
test("duplex callback bridge plays in order, drains completed turn, stops stale audio and uses selected context", () => {
  let state = createSpatialSession();
  const log = [], errors = [];
  const live = createSpatialLiveRuntime({
    store:{getState:()=>state,update:fn=>{state=fn(state);}},
    audio:{begin(id){log.push(["begin",id]);return true;},enqueue(frame){log.push(["audio",frame.turnId]);return true;},stop(id){log.push(["stop",id]);}},
    onError:error=>errors.push(error),
  });
  live.onEvent(event("turn.start","one"));
  live.onEvent(event("ui.delta","one",1,panel));
  live.input({kind:"select",turnId:"one",panelId:"profile",source:"hand"});
  live.onOutputAudio({turnId:"one",pcmBase64:"AAA=",sampleRate:24000,channels:1});
  live.onEvent(event("turn.finish","one",2));
  assert.equal(live.getPanelContext().selected.panelId,"profile");
  assert.deepEqual(live.getAllowedTargetPanelIds(),["profile"]);
  assert.deepEqual(log,[["begin","one"],["audio","one"]]);
  live.onEvent(event("turn.start","two"));
  live.onOutputAudio({turnId:"two",pcmBase64:"AAA=",sampleRate:24000,channels:1});
  live.onOutputStop({turnId:"one"});
  live.onOutputStop({turnId:"two"});
  live.onOutputAudio({turnId:"two",pcmBase64:"AAA=",sampleRate:24000,channels:1});
  live.onEvent(event("turn.cancel","two",1));
  live.onOutputAudio({turnId:"two",pcmBase64:"AAA=",sampleRate:24000,channels:1});
  assert.equal(state.turns[1].phase,"cancelled");
  assert.deepEqual(log,[["begin","one"],["audio","one"],["begin","two"],["audio","two"],["stop","two"]]);
  assert.equal(errors.length,0);
});
