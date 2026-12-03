import assert from "node:assert/strict";
import test from "node:test";
import { inspectNitroRuntimeLock, parseBunLock } from "../nitro-runtime-lock.mjs";

const ui = "1.0.0-alpha.nightly.137.gd4793c40b8b8";
const starter = "1.0.0-alpha.nightly.138.g43e09c161101";
const lock = versions => ({ lockfileVersion: 3,
  packages: Object.fromEntries(Object.entries(versions).map(([path, version]) => [path, { version }])) });

test("separately pinned NitroUI and Starter runtime versions fail the one-host check", () => {
  const report = inspectNitroRuntimeLock(lock({
    "node_modules/nitro-core": starter,
    "node_modules/nitro-ui-renderer/node_modules/nitro-core": ui,
  }), starter);
  assert.equal(report.passesVersionCheck, false);
  assert.deepEqual(report.packages.map(row => row.version), [starter, ui]);
  assert.match(report.issues[0], /mismatch/);
});

test("matching native and codegen versions pass the lock-level check only", () => {
  assert.equal(inspectNitroRuntimeLock(lock({
    "node_modules/nitro-core": ui,
    "node_modules/react-native-nitro-modules": ui,
    "node_modules/nitrogen": ui,
    "node_modules/not-nitro-core": starter,
  }), ui).passesVersionCheck, true);
});

test("a stale generator or a missing runtime fails closed", () => {
  assert.equal(inspectNitroRuntimeLock(lock({
    "node_modules/nitro-core": ui, "node_modules/nitrogen": starter,
  })).passesVersionCheck, false);
  assert.equal(inspectNitroRuntimeLock(lock({ "node_modules/nitrogen": ui })).passesVersionCheck, false);
  assert.throws(() => inspectNitroRuntimeLock({ lockfileVersion: 1 }), /v2 or v3/);
  assert.throws(() => inspectNitroRuntimeLock({ lockfileVersion: 1, packages: {} }), /bun.lock/);
});

test("a bun.lock with an overridden runtime passes only when no nested copy remains", () => {
  const text = (nested) => `{
  "lockfileVersion": 1,
  "workspaces": { "": { "name": "ref" }, },
  "overrides": { "nitro-core": "${starter}", },
  "packages": {
    "nitro-core": ["nitro-core@${starter}", "", {}, "sha512-a"],
    "nitrogen": ["nitrogen@${starter}", "", {}, "sha512-b"],
    "nitro-ui-renderer": ["nitro-ui-renderer@0.3.0", "", {}, "sha512-c"],${nested ? `
    "nitro-ui-cli/nitro-core": ["nitro-core@${ui}", "", {}, "sha512-d"],` : ""}
  }
}`;
  assert.equal(inspectNitroRuntimeLock(parseBunLock(text(false)), starter).passesVersionCheck, true);
  const nested = inspectNitroRuntimeLock(parseBunLock(text(true)), starter);
  assert.equal(nested.passesVersionCheck, false);
  assert.ok(nested.packages.some(row => row.path === "nitro-ui-cli/nitro-core" && row.version === ui));
});
