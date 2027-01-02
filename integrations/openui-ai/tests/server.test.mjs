import assert from "node:assert/strict";
import test from "node:test";
import { MockLanguageModelV4 } from "ai/test";
import { simulateReadableStream, tool } from "ai";
import { z } from "zod";
import { streamSpatialTurn, createSpatialTurnResponse } from "../src/server.ts";
import { ProgramDecoder } from "../src/program-decoder.ts";
import { createSpatialSession, reduceSpatialStream, visiblePanelContext } from "@nyc-tron/openui-spatial/session";
import { createSpatialRuntime, readSpatialNDJSON } from "@nyc-tron/openui-spatial/runtime";

const program = [
  'root = Root([profile])',
  'profile = SpatialPanel("profile", "Character profile", "world", 1.2, 0.8, 2, [portrait, intro, pin])',
  'portrait = Image("portrait", "hero-portrait", "Portrait")',
  'intro = Text("intro", "Héllo 😃, \\"friend\\".")',
  'pin = SpatialAction("pin", "Keep open", "pin-profile", "profile", "pin")',
].join("\n");
const usage = { inputTokens: { total: 5, noCache: 5 }, outputTokens: { total: 20, text: 20 } };
const finish = (unified = "stop") => ({ type: "finish", finishReason: { unified, raw: undefined }, usage });
const text = (delta, id = "t") => ({ type: "text-delta", id, delta });
const start = (id = "ui") => ({ type: "tool-input-start", id, toolName: "emitSpatialUI" });
const chunk = (delta, id = "ui") => ({ type: "tool-input-delta", id, delta });
const call = (p = program, id = "ui") => ({ type: "tool-call", toolCallId: id, toolName: "emitSpatialUI", input: JSON.stringify({ program: p }) });
const end = (id = "ui") => ({ type: "tool-input-end", id });
function mock(...steps) {
  let i = 0;
  return new MockLanguageModelV4({ doStream: async () => {
    const chunks = steps[i++];
    assert.ok(chunks, "Unexpected tool loop step");
    return { stream: simulateReadableStream({ chunks, initialDelayInMs: null, chunkDelayInMs: null }) };
  } });
}
const options = (model, extra = {}) => ({
  turnId: "demo-turn",
  model,
  messages: [{ role: "user", content: "Show me the red hero." }],
  allowedAssetIds: ["hero-portrait"],
  allowedActionIds: ["pin-profile"],
  ...extra,
});
async function collect(model, extra) {
  const events = [];
  for await (const event of streamSpatialTurn(options(model, extra))) events.push(event);
  return events;
}
function reduce(events) {
  let state = createSpatialSession();
  for (const event of events) state = reduceSpatialStream(state, event);
  return state;
}
function assertOrdered(events) {
  assert.equal(events[0].type, "turn.start");
  assert.deepEqual(events.slice(1).map(e => e.sequence), events.slice(1).map((_, i) => i + 1));
  assert.equal(events.filter(e => e.type === "turn.finish" || e.type === "turn.cancel" || e.type === "turn.error").length, 1);
}

test("real AI SDK full stream separates dialogue from progressively decoded UI tool events", async () => {
  const raw = JSON.stringify({ program });
  const split = raw.indexOf('portrait = Image');
  const model = mock([
    { type: "text-start", id: "t" }, text("Here is "),
    start(), ...[...raw.slice(0, split)].map(s => chunk(s)),
    text("the profile."),
    ...[...raw.slice(split)].map(s => chunk(s)), end(), call(),
    { type: "text-end", id: "t" }, finish("tool-calls"),
  ]);
  const events = await collect(model);
  assertOrdered(events);
  assert.equal(events.at(-1).type, "turn.finish");
  const ui = events.filter(e => e.type === "ui.delta");
  assert.ok(ui.length > 1, "stream should make several progressive UI emissions");
  const dialogue = events.filter(e => e.type === "dialogue.delta");
  assert.equal(dialogue.map(e => e.delta).join(""), "Here is the profile.");
  assert.equal(ui.map(e => e.delta).join(""), program);
  assert.ok(events.indexOf(ui[0]) < events.indexOf(dialogue[1]));
  const partialState = reduce(events.slice(0, events.indexOf(dialogue[1])));
  assert.equal(visiblePanelContext(partialState).panels[0].panelId, "profile");
  const turn = reduce(events).turns[0];
  assert.equal(turn.phase, "complete");
  assert.equal(turn.response, program);
  assert.equal(turn.dialogue, "Here is the profile.");
});

test("read-only tool executes using the real bounded AI SDK tool loop", async () => {
  let reads = 0;
  const model = mock([
    { type: "tool-call", toolCallId: "lookup", toolName: "readProfile", input: '{"id":"hero"}' },
    finish("tool-calls"),
  ], [{type: "text-start", id: "t"}, text("Retrieved."), {type: "text-end", id: "t"}, call(), finish("tool-calls")]);
  const events = await collect(model, { readOnlyTools: {
    readProfile: tool({
      inputSchema: z.object({ id: z.string() }),
      execute: async ({ id }) => { assert.equal(id, "hero"); reads++; return { name: "Hero" }; },
    }),
  } });
  assert.equal(reads, 1);
  assert.equal(events.at(-1).type, "turn.finish");
  assert.equal(reduce(events).turns[0].response, program);
});

test("read-only tool loops stop with an error if the four-step budget is exhausted", async () => {
  let reads = 0;
  const steps = Array.from({ length: 4 }, (_, i) => [
    { type: "tool-call", toolCallId: "lookup-" + i, toolName: "readProfile", input: "{}" }, finish("tool-calls"),
  ]);
  const events = await collect(mock(...steps), { readOnlyTools: {
    readProfile: tool({ inputSchema: z.object({}), execute: async () => { reads++; return {}; } }),
  } });
  assert.equal(reads, 4);
  assertOrdered(events);
  assert.equal(events.at(-1).type, "turn.error");
});

test("dialogue-only provider responses finish without inventing a panel", async () => {
  const events = await collect(mock([{ type: "text-start", id: "t" }, text("Hello."), { type: "text-end", id: "t" }, finish()]));
  assertOrdered(events);
  assert.equal(events.at(-1).type, "turn.finish");
  assert.equal(reduce(events).turns[0].response, "");
});

test("non-streaming tool inputs are validated and emitted as one delta", async () => {
  const events = await collect(mock([call(), finish("tool-calls")]));
  assertOrdered(events);
  assert.equal(events.at(-1).type, "turn.finish");
  assert.equal(events.filter(e => e.type === "ui.delta").length, 1);
});

test("invalid or unauthorized asset/action programs terminate and are cleared", async () => {
  for (const p of [
    program.replace("hero-portrait", "other-secret"),
    program.replace("pin-profile", "admin-action"),
    program + "\nroot = Root([])",
    program.replace('"profile", "pin")', '"missing", "pin")'),
  ]) {
    const events = await collect(mock([start(), chunk(JSON.stringify({program: p})), end(), call(p), finish("tool-calls")]));
    assertOrdered(events);
    assert.equal(events.at(-1).type, "turn.error");
    assert.equal(reduce(events).turns[0].response, "");
  }
});

test("duplicate tool calls, unfinished streamed inputs and mismatched final arguments fail closed", async () => {
  for (const chunks of [
    [call(), call(program, "other"), finish("tool-calls")],
    [start(), chunk('{"program":"root ='), end(), call(), finish("tool-calls")],
    [start(), chunk(JSON.stringify({ program })), end(), call(program.replace("Héllo", "Goodbye")), finish("tool-calls")],
    [start(), chunk(JSON.stringify({ program }).slice(0, -1)), finish("stop")],
  ]) {
    const events = await collect(mock(chunks));
    assertOrdered(events);
    assert.equal(events.at(-1).type, "turn.error");
    assert.equal(reduce(events).turns[0].response, "");
  }
});

test("provider error or interrupted/length finish is reported without private provider content", async () => {
  for (const chunks of [
    [{ type: "error", error: new Error("private-provider-details") }],
    [{ type: "text-start", id: "t" }, text("Incomplete"), { type: "text-end", id: "t" }, finish("length")],
  ]) {
    const events = await collect(mock(chunks));
    assertOrdered(events);
    assert.equal(events.at(-1).type, "turn.error");
    assert.equal(JSON.stringify(events).includes("private-provider-details"), false);
  }
});

test("abort invalidates the stream while a model turn is in flight", async () => {
  const controller = new AbortController();
  const model = mock([{ type: "text-start", id: "t" }, text("Hello."), text("Do not deliver."), { type: "text-end", id: "t" }, finish()]);
  const events = [];
  for await (const event of streamSpatialTurn(options(model, { signal: controller.signal }))) {
    events.push(event);
    if (event.type === "dialogue.delta") controller.abort();
  }
  assertOrdered(events);
  assert.equal(events.at(-1).type, "turn.cancel");
  assert.equal(JSON.stringify(events).includes("Do not deliver."), false);
  assert.equal(reduce(events).turns[0].phase, "cancelled");
});

test("pre-aborted requests do not invoke a provider", async () => {
  const controller = new AbortController();
  controller.abort();
  const model = mock();
  const events = await collect(model, { signal: controller.signal });
  assert.deepEqual(events.map(e => e.type), ["turn.start", "turn.cancel"]);
  assert.equal(model.doStreamCalls.length, 0);
});

test("reserved tool names and nonfunction tools are rejected", async () => {
  const events = await collect(mock(), { readOnlyTools: { emitSpatialUI: tool({ inputSchema: z.object({}), execute: async () => { throw new Error("must never execute"); } }) } });
  assert.deepEqual(events.map(e => e.type), ["turn.start", "turn.error"]);
});

test("strict incremental tool frame handles every one-unit split including escaped unicode", () => {
  const expected = 'root = Root([])\n 😃 "quote" \\ slash';
  for (const data of [JSON.stringify({program: expected}), ' { "program" : "root = Root([])\\n \\uD83D\\uDE03 \\"quote\\" \\\\ slash" } ']) {
    const decoder = new ProgramDecoder(100);
    for (let i = 0; i < data.length; i++) decoder.push(data[i]);
    assert.equal(decoder.complete, true);
    assert.equal(decoder.program, expected);
  }
  for (const data of ['{"program":"a","program":"b"}', '{"wrong":"a"}', '{"program":"\\q"}', '{"program":"a"} garbage']) {
    assert.throws(() => new ProgramDecoder(100).push(data));
  }
});

test("parallel read-only calls share one total per-turn execution budget", async () => {
  let reads = 0;
  const chunks = Array.from({length: 20}, (_, i) => ({
    type: "tool-call", toolCallId: "read-" + i, toolName: "readProfile", input: "{}",
  }));
  const events = await collect(mock([...chunks, finish("tool-calls")]), { readOnlyTools: {
    readProfile: tool({ inputSchema: z.object({}), execute: () => { reads++; return {}; } }),
  } });
  assert.ok(reads > 0 && reads <= 16);
  assert.equal(events.at(-1).type, "turn.error");
});

test("NDJSON Response is read by the production spatial decoder and reducer", async () => {
  const model = mock([{type: "text-start", id: "t"}, text("Here is the profile 😃."), {type: "text-end", id: "t"}, call(), finish("tool-calls")]);
  const response = createSpatialTurnResponse(options(model));
  assert.equal(response.headers.get("content-type"), "application/x-ndjson; charset=utf-8");
  assert.equal(model.doStreamCalls.length, 0, "no provider work until a body pull");
  const events = [];
  for await (const event of readSpatialNDJSON(response.body)) events.push(event);
  assertOrdered(events);
  assert.equal(events.at(-1).type, "turn.finish");
  assert.equal(reduce(events).turns[0].response, program);
});

test("NDJSON reader cancellation propagates to the in-flight provider", async () => {
  let providerSignal;
  const model = new MockLanguageModelV4({ doStream: async ({abortSignal}) => {
    providerSignal = abortSignal;
    return {stream: new ReadableStream({start(controller) {
      controller.enqueue({type: "text-start", id: "t"});
      controller.enqueue(text("Waiting"));
      // Deliberately don't finish; the network consumer cancels.
    }})};
  } });
  const response = createSpatialTurnResponse(options(model));
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const startEvent = JSON.parse(decoder.decode((await reader.read()).value));
  assert.equal(startEvent.type, "turn.start");
  const dialogueEvent = JSON.parse(decoder.decode((await reader.read()).value));
  assert.equal(dialogueEvent.type, "dialogue.delta");
  await reader.cancel();
  assert.equal(providerSignal.aborted, true);
});

test("voice transcript to AI SDK NDJSON to live spatial runtime retains speech text and panel", async () => {
  let state = createSpatialSession();
  const model = mock([
    {type:"text-start", id:"t"}, text("Here is the character."), {type:"text-end", id:"t"},
    start(), chunk(JSON.stringify({program})), end(), call(), finish("tool-calls"),
  ]);
  const runtime = createSpatialRuntime({
    store: { getState: () => state, update: reducer => { state = reducer(state); } },
    transport(request, signal) {
      assert.equal(request.modality, "voice");
      assert.equal(request.text, "Show the character.");
      assert.deepEqual(request.context.panels, []);
      const response = createSpatialTurnResponse(options(model, {
        turnId: request.turnId, signal,
        messages: [{role: "user", content: request.text}],
      }));
      return readSpatialNDJSON(response.body, signal);
    },
  });
  assert.equal(await runtime.submit("live-turn", "Show the character.", "voice"), "complete");
  assert.equal(state.turns[0].dialogue, "Here is the character.");
  assert.equal(state.turns[0].response, program);
  assert.deepEqual(runtime.context().panels.map(p => p.panelId), ["profile"]);
  runtime.dispose();
});

test("a remote target allowlist cannot expand the local runtime's visible panel authority", async () => {
  let state = createSpatialSession();
  const forbidden = program.replace('"profile", "pin")', '"absent-target", "pin")');
  const model = mock([call(forbidden), finish("tool-calls")]);
  const runtime = createSpatialRuntime({
    store: {getState: () => state, update: reducer => { state = reducer(state); }},
    transport(request, signal) {
      const response = createSpatialTurnResponse(options(model, {
        turnId: request.turnId, signal, allowedTargetPanelIds: ["absent-target"],
      }));
      return readSpatialNDJSON(response.body, signal);
    },
  });
  assert.equal(await runtime.submit("live-turn", "Pin that."), "error");
  assert.equal(state.turns[0].response, "");
  assert.deepEqual(state.turns[0].allowedTargetPanelIds, []);
  runtime.dispose();
});
