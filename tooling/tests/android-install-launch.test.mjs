import { test } from "node:test";
import assert from "node:assert/strict";
import { offlineAtLaunch } from "../install-paths/android-launch.mjs";

test("install path retries only the same offline device at initial app launch", () => {
  const appId = "com.anonymous.app";
  const rows = [
    { command: { defineVariablesCommand: { env: { MAESTRO_DEVICE_UDID: "emulator-5554" } } }, metadata: { status: "COMPLETED" } },
    { command: { applyConfigurationCommand: { config: { appId } } }, metadata: { status: "COMPLETED" } },
    { command: { launchAppCommand: { appId, clearState: true } }, metadata: { status: "FAILED",
      error: { message: "Command failed (host:transport:emulator-5554): device offline" } } },
  ];
  assert.equal(offlineAtLaunch(rows, appId), true);
  assert.equal(offlineAtLaunch(rows, "other.app"), false);
  assert.equal(offlineAtLaunch([...rows, { command: { assertConditionCommand: {} } }], appId), false);
  for (const message of ["App crashed", "Command failed (host:transport:emulator-5556): device offline"]) {
    rows[2].metadata.error.message = message;
    assert.equal(offlineAtLaunch(rows, appId), false);
  }
});
