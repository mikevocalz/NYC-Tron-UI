import assert from "node:assert/strict";
import test from "node:test";
import { createPicoContentWindow } from "../../../examples/pico-spatial/contentWindow.ts";

const intent = {
  id: "main", role: "content", preferredPresentation: "system-window", fallback: "inline",
};

function fixture({
  sdkLinked = true, spatialPlatform = true, primitive = "window-container-planar",
  result = { kind: "requested", id: "main" }, closeResult = true,
} = {}) {
  const calls = [];
  const bridge = {
    getLayoutBridgeStatus() {
      calls.push("status");
      return { sdkLinked, spatialPlatform, reason: spatialPlatform ? null : "OS6_REQUIRED" };
    },
    openWindowContainer() { throw new Error("Use the upstream host"); },
    closeWindowContainer() { throw new Error("Use the upstream host"); },
  };
  const provider = {
    PicoWindowContainerHost: class {
      constructor(actualBridge) { assert.equal(actualBridge, bridge); }
      open(id) { calls.push(["open", id]); return result; }
      close() { calls.push("close"); return closeResult; }
      dispose() { calls.push("dispose"); return closeResult; }
    },
    resolvePicoSurface(actualIntent, capabilities) {
      calls.push(["resolve", actualIntent, capabilities]);
      return { id: actualIntent.id, primitive };
    },
  };
  return { calls, session: createPicoContentWindow(bridge, provider) };
}

test("only activity-backed planar content is delegated to the upstream host", () => {
  const { calls, session } = fixture();
  assert.deepEqual(session.open(intent), { kind: "requested", id: "main" });
  assert.deepEqual(calls, [
    "status",
    ["resolve", intent, { isSpatialAvailable: true, supportsWindowContainer: true }],
    ["open", "main"],
  ]);
});

test("OS 5 and unlinked SDK never opt in to OS 6", () => {
  for (const flags of [{ sdkLinked: false }, { spatialPlatform: false }]) {
    const { calls, session } = fixture(flags);
    assert.equal(session.open(intent).kind, "fallback");
    assert.deepEqual(calls, ["status"]);
  }
});

test("non-content surfaces and drop fallback do not request a native window", () => {
  const { calls, session } = fixture();
  for (const input of [{ ...intent, role: "inspector" }, { ...intent, fallback: "drop" }]) {
    assert.equal(session.open(input).kind, "fallback");
  }
  assert.deepEqual(calls, []);
});

test("native rejection and failed cleanup are passed back to the app", () => {
  const result = { kind: "fallback", reason: "SDK_CALL_FAILED" };
  const { calls, session } = fixture({ result, closeResult: false });
  assert.equal(session.open(intent), result);
  assert.equal(session.close(), false);
  assert.equal(session.dispose(), false);
  assert.deepEqual(calls.slice(-2), ["close", "dispose"]);
});

test("a provider that declines planar placement keeps content inline", () => {
  const { calls, session } = fixture({ primitive: "inline" });
  assert.deepEqual(session.open(intent), { kind: "fallback", reason: "PICO_PLANAR_WINDOW_NOT_SELECTED" });
  assert.equal(calls.length, 2);
});
