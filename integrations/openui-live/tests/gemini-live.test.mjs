import { test } from "node:test";
import assert from "node:assert/strict";
import { connectGeminiSpatialLive, createGeminiSpatialLiveConfig } from "../src/gemini-live.ts";
import { createSpatialLiveRuntime } from "@nyc-tron/openui-spatial/live-runtime";
import { createSpatialSession, reduceSpatialStream } from "@nyc-tron/openui-spatial/session";
import { parseSpatialResponse } from "@nyc-tron/openui-spatial/schema";

const PCM = "AAABAP//"; // Three signed int16 mono samples.
const program = [
  "root = Root([profile])",
  'profile = SpatialPanel("profile", "Character", "world", 1.2, 0.8, 2, [portrait, pin])',
  'portrait = Image("portrait", "hero", "Hero portrait")',
  'pin = SpatialAction("pin", "Keep this open", "pin-profile", "profile", "pin")',
].join("\n");

function makeHarness(overrides = {}, { defer = false, early = [] } = {}) {
  const replies = [], sent = [], events = [], frames = [], stops = [], ends = [], input = [], output = [];
  let callback, config, selectedModel, closeCount = 0, turnNumber = 0, state = createSpatialSession(), finishSetup;
  const session = {
    sendRealtimeInput(frame) { sent.push(frame); },
    sendToolResponse(response) { replies.push(response.functionResponses); },
    close() { closeCount++; },
  };
  const client = { live: { connect: async params => {
    callback = params.callbacks;
    config = params.config;
    selectedModel = params.model;
    for (const message of early) callback.onmessage(message);
    if (defer) await new Promise(resolve => { finishSetup = resolve; });
    return session;
  } } };
  const connect = connectGeminiSpatialLive({
    client, model: "configured-live-model", allowedAssetIds: ["hero"], allowedActionIds: ["pin-profile"],
    nextTurnId: () => "turn-" + ++turnNumber,
    onEvent: event => { events.push(event); state = reduceSpatialStream(state, event); },
    onOutputAudio: f => frames.push(f), onOutputStop: e => stops.push(e),
    onInputTranscription: t => input.push(t), onOutputTranscription: t => output.push(t),
    onConnectionEnd: reason => ends.push(reason),
    ...overrides,
  });
  return {
    connect, replies, sent, events, frames, stops, ends, input, output, get state() { return state; },
    get config() { return config; }, get model() { return selectedModel; }, get closed() { return closeCount; },
    message: msg => callback.onmessage(msg), error: () => callback.onerror({ message: "private token" }),
    closeEvent: () => callback.onclose({ code: 1006 }), setup: () => finishSetup(),
  };
}
const audio = (data = PCM, mimeType = "audio/pcm;rate=24000") => ({ inlineData: { data, mimeType } });
const tool = (id, args = { program }, name = "emitSpatialUI") => ({ toolCall: { functionCalls: [{ id, name, args }] } });
const done = { serverContent: { turnComplete: true } };

test("SDK-shaped connect config, ordered simultaneous dialogue/audio/UI, and no premature action enable", async () => {
  const h = makeHarness();
  const live = await h.connect;
  assert.equal(h.model, "configured-live-model");
  assert.deepEqual(h.config.responseModalities, ["AUDIO"]);
  assert.deepEqual(h.config.inputAudioTranscription, {});
  assert.deepEqual(h.config.outputAudioTranscription, {});
  assert.equal(h.config.realtimeInputConfig.activityHandling, "START_OF_ACTIVITY_INTERRUPTS");
  assert.equal(h.config.tools[0].functionDeclarations[0].name, "emitSpatialUI");
  live.sendAudio(PCM);
  live.endAudio();
  live.sendText("Show me a character portrait");
  assert.deepEqual(h.sent, [{ audio: { data: PCM, mimeType: "audio/pcm;rate=16000" } }, { audioStreamEnd: true }, { text: "Show me a character portrait" }]);
  h.message({ serverContent: { inputTranscription: { text: "Show a character", finished: true } } });
  h.message({ serverContent: { modelTurn: { parts: [audio()] }, outputTranscription: { text: "Here it is." } } });
  assert.equal(h.frames[0].turnId, "turn-1");
  assert.deepEqual(h.frames[0], { turnId: "turn-1", pcmBase64: PCM, sampleRate: 24000, channels: 1 });
  h.message(tool("call1"));
  assert.deepEqual(h.replies[0], [{ id: "call1", name: "emitSpatialUI", response: { output: { accepted: true } } }]);
  assert.equal(h.state.turns[0].phase, "streaming");
  assert.equal(h.state.turns[0].response, program);
  assert.equal(h.state.turns[0].dialogue, "Here it is.");
  assert.equal(parseSpatialResponse(h.state.turns[0].response, true).complete, false);
  h.message({ serverContent: { generationComplete: true } });
  assert.equal(h.state.turns[0].phase, "streaming");
  h.message(done);
  assert.equal(h.state.turns[0].phase, "complete");
  assert.equal(parseSpatialResponse(h.state.turns[0].response, false).complete, true);
  assert.deepEqual(h.events.slice(1).map(e => e.sequence), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(h.input, [{ text: "Show a character", finished: true, interim: false, turnId: null }]);
  assert.equal(h.output[0].turnId, "turn-1");
  assert.equal(h.stops.length, 0); // Let successful audio drain queued frames.
  live.close();
  assert.equal(h.closed, 1);
  assert.deepEqual(h.stops, [{ reason: "closed", turnId: "turn-1" }]);
});

test("only schema-valid, allowlisted UI proposals accepted; duplicates and arbitrary tools do not execute", async () => {
  const h = makeHarness();
  await h.connect;
  h.message(tool("unauthorized", { program: program.replace('"hero"', '"unknown"') }));
  h.message(tool("invalid-action", { program: program.replace('"pin-profile"', '"other-command"') }));
  h.message(tool("unsafe", { program: 'root = fetch("https://evil.invalid")' }));
  h.message(tool("extra-fields", { program, url: "https://evil.invalid" }));
  h.message(tool("external", { program }, "movePanel"));
  h.message(tool("valid"));
  h.message(tool("valid")); // Duplicate provider delivery.
  h.message(tool("second"));
  assert.equal(h.replies.length, 7);
  assert.equal(h.replies.filter(r => r[0].response.output?.accepted).length, 1);
  assert.equal(h.replies.filter(r => r[0].response.error).length, 6);
  assert.equal(h.events.filter(e => e.type === "turn.start").length, 1);
  assert.equal(h.state.turns[0].response, program);
  h.message(done);
  assert.equal(h.state.turns[0].phase, "complete");
});

test("host-confirmed barge-in immediately cancels UI and stops audio, discards stale messages, then starts next turn", async () => {
  const h = makeHarness({}, {});
  const live = await h.connect;
  h.message(tool("call1"));
  h.message({ serverContent: { modelTurn: { parts: [audio()] } } });
  live.startAudio(); // host VAD
  assert.deepEqual(h.stops, [{ reason: "interrupted", turnId: "turn-1" }]);
  assert.equal(h.state.turns[0].phase, "cancelled");
  assert.equal(h.state.turns[0].response, "");
  live.sendAudio(PCM);
  h.message({ serverContent: { modelTurn: { parts: [audio()] }, outputTranscription: { text: "stale" } } });
  h.message(tool("stale"));
  h.message({ serverContent: { interrupted: true, inputTranscription: { text: "Stop", finished: true } } });
  assert.equal(h.frames.length, 1);
  assert.equal(h.replies.length, 1);
  assert.equal(h.input.length, 1);
  h.message(done);
  h.message({ serverContent: { modelTurn: { parts: [audio()] }, outputTranscription: { text: "Okay." } } });
  h.message(done);
  assert.equal(h.frames.length, 2);
  assert.equal(h.frames[1].turnId, "turn-2");
  assert.equal(h.state.turns[1].phase, "complete");
  assert.equal(h.state.turns[1].dialogue, "Okay.");
});

test("provider cancellation alone revokes already accepted visual proposals", async () => {
  const h = makeHarness();
  await h.connect;
  h.message(tool("call1"));
  h.message({ toolCallCancellation: { ids: ["unrelated"] } });
  assert.equal(h.state.turns[0].phase, "streaming");
  h.message({ toolCallCancellation: { ids: ["call1"] } });
  assert.equal(h.state.turns[0].phase, "cancelled");
  h.message(done);
  assert.equal(h.state.turns[0].phase, "cancelled");
});

test("manual VAD sends activity signals and refuses audio outside explicit activity", async () => {
  const h = makeHarness({ manualVad: true });
  const live = await h.connect;
  assert.equal(h.config.realtimeInputConfig.automaticActivityDetection.disabled, true);
  assert.throws(() => live.sendAudio(PCM), /Start manual audio/);
  live.startAudio();
  live.startAudio();
  live.sendAudio(PCM);
  assert.throws(() => live.sendText("text during mic activity"));
  live.endAudio();
  live.endAudio();
  live.sendText("Follow-up");
  assert.deepEqual(h.sent, [{ activityStart: {} }, { audio: { data: PCM, mimeType: "audio/pcm;rate=16000" } }, { activityEnd: {} }, { activityStart: {} }, { text: "Follow-up" }, { activityEnd: {} }]);
});

test("malformed input, unsupported output formats, model thoughts and orphan transcript cannot generate media or phantom turns", async () => {
  const h = makeHarness();
  const live = await h.connect;
  assert.throws(() => live.sendAudio("not-base64!"));
  assert.throws(() => live.sendAudio("AA==")); // Odd PCM byte count.
  assert.throws(() => live.sendAudio("AAAA".repeat(30000)));
  h.message({ serverContent: { outputTranscription: { text: "Unattributed", finished: true } } });
  assert.equal(h.output[0].turnId, null);
  h.message({ serverContent: { modelTurn: { parts: [audio(PCM, "audio/mp3"), audio("AA=="), { ...audio(), thought: true }] } } });
  assert.equal(h.frames.length, 0);
  assert.equal(h.events.length, 0);
  h.message({ serverContent: { modelTurn: { parts: [audio()] } } });
  h.message(done);
  h.message({ serverContent: { outputTranscription: { text: "Late transcript" } } });
  assert.equal(h.output.at(-1).turnId, null);
  assert.equal(h.state.turns.length, 1);
});

test("network errors stop audio, end pending turn, and ignore later deliveries without leaking provider error", async () => {
  const h = makeHarness();
  const live = await h.connect;
  h.message(tool("call1"));
  h.error();
  assert.equal(live.closed, true);
  assert.equal(h.closed, 1);
  assert.deepEqual(h.stops, [{ reason: "error", turnId: "turn-1" }]);
  assert.deepEqual(h.ends, ["error"]);
  assert.equal(h.state.turns[0].phase, "error");
  h.message(tool("late"));
  h.closeEvent();
  assert.equal(h.events.filter(e => e.type === "turn.start").length, 1);
  assert.throws(() => live.sendAudio(PCM), /closed/);
});

test("abort during SDK setup rejects immediately and closes any late-arriving session", async () => {
  const controller = new AbortController();
  const h = makeHarness({ signal: controller.signal }, { defer: true });
  controller.abort();
  await assert.rejects(h.connect, /Gemini Live connection failed/);
  assert.deepEqual(h.ends, ["cancelled"]);
  h.setup();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.closed, 1);
});

test("early SDK callbacks are safely drained after connect; goAway requests explicit host reconnect", async () => {
  let reconnect = 0;
  const h = makeHarness({ onGoAway: () => reconnect++ }, { early: [tool("early-tool")] });
  const live = await h.connect;
  assert.equal(h.replies.length, 1);
  assert.equal(h.state.turns[0].phase, "streaming");
  h.message({ goAway: { timeLeft: "1s" } });
  assert.equal(reconnect, 1);
  assert.equal(live.closed, true);
  assert.equal(h.state.turns[0].phase, "cancelled");
  assert.deepEqual(h.ends, ["closed"]);
});

test("rejects reused turn IDs rather than resurrecting old state", async () => {
  const h = makeHarness({ nextTurnId: () => "same-turn" });
  const live = await h.connect;
  h.message({ serverContent: { modelTurn: { parts: [audio()] } } });
  h.message(done);
  h.message({ serverContent: { modelTurn: { parts: [audio()] } } });
  assert.equal(live.closed, true);
  assert.equal(h.state.turns.length, 1);
  assert.equal(h.frames.length, 1);
});

test("host-authenticated ephemeral token config can reuse same bounded allowlist and explicit read/display tools", () => {
  const config = createGeminiSpatialLiveConfig({ allowedAssetIds: ["hero", "hero", "https://evil.invalid"], allowedActionIds: ["pin-profile"] });
  assert.equal(config.tools.length, 1);
  assert.deepEqual(config.tools[0].functionDeclarations.map(d => d.name), ["emitSpatialUI", "getSpatialContext"]);
  assert.match(config.systemInstruction, /hero/);
  assert.doesNotMatch(config.systemInstruction, /evil.invalid/);
  assert.equal(config.realtimeInputConfig.automaticActivityDetection.disabled, false);
});

test("read-only context uses real spatial runtime selection and revokes the next turn on interruption", async () => {
  let state = createSpatialSession();
  const begins = [], frames = [], stopped = [], errors = [];
  const runtime = createSpatialLiveRuntime({
    store: { getState: () => state, update: reduce => { state = reduce(state); } },
    audio: { begin(id) { begins.push(id); return true; }, enqueue(frame) { frames.push(frame); return true; }, stop(id) { stopped.push(id); } },
    onError: error => errors.push(error),
  });
  const h = makeHarness({
    onEvent: runtime.onEvent,
    onOutputAudio: runtime.onOutputAudio,
    onOutputStop: runtime.onOutputStop,
    getAllowedTargetPanelIds: runtime.getAllowedTargetPanelIds,
    getPanelContext: runtime.getPanelContext,
  });
  const live = await h.connect;
  h.message(tool("first"));
  h.message(done);
  runtime.input({ turnId: "turn-1", panelId: "profile", kind: "focus", source: "gaze" });
  assert.equal(runtime.selectFocused(), true);
  live.sendText("Tell me about this.");
  h.message(tool("context", {}, "getSpatialContext"));
  assert.deepEqual(h.replies.at(-1), [{
    id: "context", name: "getSpatialContext", response: { output: {
      selected: { turnId: "turn-1", panelId: "profile" },
      panels: [{ turnId: "turn-1", panelId: "profile", title: "Character" }],
    } },
  }]);
  const followup = [
    'root = Root([details])',
    'details = SpatialPanel("details", "Details", "world", 1.2, 0.8, 2, [action])',
    'action = SpatialAction("pin", "Keep this open", "pin-profile", "profile", "pin")',
  ].join("\n");
  h.message(tool("details", { program: followup }));
  h.message({ serverContent: { modelTurn: { parts: [audio()] }, outputTranscription: { text: "This is the character." } } });
  assert.equal(state.turns[1].response, followup);
  assert.equal(state.turns[1].phase, "streaming");
  assert.deepEqual(begins, ["turn-2"]);
  assert.equal(frames.length, 1);
  live.interrupt();
  assert.deepEqual(stopped, ["turn-2"]);
  assert.equal(state.turns[1].phase, "cancelled");
  assert.equal(state.turns[0].phase, "complete");
  assert.deepEqual(state.selected, { turnId: "turn-1", panelId: "profile" });
  h.message(done);
  assert.deepEqual(errors, []);
  runtime.dispose();
});

test("context is bounded and excludes unknown selection, invalid IDs, duplicate refs and extra pose fields", async () => {
  const h = makeHarness({ getPanelContext: () => ({
    selected: { turnId: "t-one", panelId: "missing" },
    panels: [
      { turnId: "t-one", panelId: "panel", title: "A".repeat(180), position: [10, 20, 30] },
      { turnId: "t-one", panelId: "panel", title: "Duplicate" },
      { turnId: "https://example.com", panelId: "panel", title: "Invalid" },
    ],
  }) });
  await h.connect;
  h.message(tool("context", {}, "getSpatialContext"));
  assert.deepEqual(h.replies[0][0].response.output, {
    selected: null, panels: [{ turnId: "t-one", panelId: "panel", title: "A".repeat(160) }],
  });
  h.message(tool("context-extra", { position: [1, 2, 3] }, "getSpatialContext"));
  assert.ok(h.replies[1][0].response.error);
});

test("larger legitimate PCM messages split at two-second sample boundaries for the host audio driver", async () => {
  const h = makeHarness();
  await h.connect;
  const payload = Buffer.alloc(96_002, 1).toString("base64");
  h.message({ serverContent: { modelTurn: { parts: [audio(payload)] } } });
  assert.deepEqual(h.frames.map(f => Buffer.from(f.pcmBase64, "base64").length), [96_000, 2]);
  assert.equal(h.frames.map(f => f.pcmBase64).join(""), payload);
  assert.ok(h.frames.every(f => f.turnId === "turn-1"));
});
