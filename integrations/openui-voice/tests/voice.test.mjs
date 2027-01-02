import assert from "node:assert/strict";
import test from "node:test";
import { encodePcm16Mono, pcmDuration, validListener, voiceEnvelope } from "../src/pcm.ts";
import { createOrderedPlayback } from "../src/playback.ts";

const frame = (id = "talk") => ({ turnId: id, pcmBase64: encodePcm16Mono(new Float32Array(160)), sampleRate: 16000, channels: 1 });
test("PCM encoder clips and emits signed little-endian samples", () => {
  assert.deepEqual([...Buffer.from(encodePcm16Mono(Float32Array.of(-2, 1, 0, NaN)), "base64")], [0,128,255,127,0,0,0,0]);
  assert.equal(pcmDuration(frame()), 0.01);
  assert.throws(() => pcmDuration({ ...frame(), channels: 2 }));
  assert.throws(() => pcmDuration({ ...frame(), pcmBase64: "AA==" }));
  assert.throws(() => pcmDuration({ ...frame(), pcmBase64: "xx?!" }));
});
test("pose and envelope guard real audio samples", () => {
  assert.equal(validListener({position:[0,0,0],forward:[0,0,-1],up:[0,1,0]}), true);
  assert.equal(validListener({position:[0,0,0],forward:[0,0,-1],up:[0,0,1]}), false);
  const loud = voiceEnvelope(Float32Array.of(0.5,-0.5));
  assert.ok(loud.speaking && loud.jawOpen > 0);
  const quiet = voiceEnvelope(new Float32Array(8), loud.jawOpen);
  assert.ok(!quiet.speaking && quiet.jawOpen < loud.jawOpen);
});
function fixture(decode = async value => value) {
  const log = [], errors = [], endings = [];
  const playback = createOrderedPlayback({
    decode,
    create(ended) {
      let index = 0;
      endings.push(ended);
      return { enqueue(buffer) { log.push(["enqueue",buffer.turnId]); return String(++index); }, start() { log.push(["start"]); }, stop() { log.push(["stop"]); } };
    }
  }, error => errors.push(error));
  return { playback, log, errors, endings };
}
test("queue preserves order, starts once and accounts native completion", async () => {
  const {playback, log, endings} = fixture();
  assert.ok(playback.begin("talk"));
  assert.ok(playback.enqueue(frame()));
  assert.ok(playback.enqueue(frame()));
  await playback.idle();
  assert.deepEqual(log, [["enqueue","talk"],["start"],["enqueue","talk"]]);
  assert.equal(playback.bufferedSeconds, 0.02);
  endings[0]("1"); endings[0]("1");
  assert.equal(playback.bufferedSeconds, 0.01);
  endings[0]("2");
  assert.equal(playback.bufferedSeconds, 0);
});
test("barge-in fences pending decodes and late frames; stale stop cannot mute new turn", async () => {
  let release;
  const {playback, log} = fixture(value => value.turnId === "talk" ? new Promise(resolve => { release = () => resolve(value); }) : Promise.resolve(value));
  playback.begin("talk"); playback.enqueue(frame()); await Promise.resolve();
  playback.stop("talk"); playback.begin("next");
  release(); assert.equal(playback.enqueue(frame()), false);
  playback.stop("talk");
  playback.enqueue(frame("next")); await playback.idle(); await Promise.resolve();
  assert.deepEqual(log, [["stop"],["enqueue","next"],["start"]]);
  assert.equal(playback.begin("talk"), false);
});
test("queue capacity is bounded before async decoding and invalid audio fails closed", async () => {
  const {playback, errors} = fixture(() => new Promise(() => {}));
  playback.begin("talk");
  for(let i=0;i<512;i++) assert.equal(playback.enqueue(frame()), true);
  assert.equal(playback.enqueue(frame()), false);
  assert.equal(playback.turnId, null);
  assert.equal(errors.length, 1);
  playback.begin("new");
  assert.equal(playback.enqueue({...frame("new"), sampleRate: 0}), false);
  assert.equal(playback.turnId, null);
});
