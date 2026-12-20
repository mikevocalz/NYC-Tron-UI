import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { maestroSessionLimits } from "../native/ui-transport.mjs";

const prewarm = new URL("../native/prewarm-ios.mjs", import.meta.url);
const simulate = `
  import child from "node:child_process";
  import { syncBuiltinESMExports } from "node:module";
  let attempts = 0;
  child.spawnSync = (command, args) => {
    if (command !== "xcrun") throw new Error("Unexpected command");
    if (args[1] === "list") return { status: 0, stdout: JSON.stringify({ devices: { ios: [
      { isAvailable: true, name: "iPhone", state: "Booted", udid: "other" },
      { isAvailable: true, name: "iPhone", state: "Booted", udid: "chosen" }
    ] } }) };
    if (args.join(" ") !== "simctl bootstatus chosen -b") throw new Error("Unexpected target");
    if (++attempts === 2 && process.env.MODE === "recover") return { status: 0, stdout: "ready" };
    const code = process.env.MODE === "fatal" ? "EIO" : "ETIMEDOUT";
    return { status: null, error: Object.assign(new Error(code), { code }), stderr: code };
  };
  syncBuiltinESMExports();
  await import(${JSON.stringify(prewarm.href)});
`;

for (const mode of ["recover", "fatal", "timeout"]) {
  test("iOS prewarm on a selected simulator: " + mode, t => {
    const temp = mkdtempSync(join(tmpdir(), "tron-prewarm-"));
    t.after(() => rmSync(temp, { recursive: true, force: true }));
    const envFile = join(temp, "env");
    const run = spawnSync(process.execPath, ["--input-type=module", "-e", simulate], {
      encoding: "utf8", env: { ...process.env, MODE: mode, RUNNER_TEMP: temp, GITHUB_ENV: envFile, NYC_TRON_IOS_UDID: "chosen" },
    });
    const log = name => readFileSync(join(temp, "nyc-tron-ios-boot", name + ".log"), "utf8");
    assert.equal(log("bootstatus"), mode === "fatal" ? "EIO" : "ETIMEDOUT");
    if (mode === "fatal") assert.throws(() => log("bootstatus-retry"), { code: "ENOENT" });
    else assert.equal(log("bootstatus-retry"), mode === "recover" ? "ready" : "ETIMEDOUT");
    if (mode === "recover") {
      assert.equal(run.status, 0, run.stderr);
      assert.equal(readFileSync(envFile, "utf8"), "NYC_TRON_IOS_UDID=chosen\n");
    } else {
      assert.equal(run.status, 1);
      assert.throws(() => readFileSync(envFile), { code: "ENOENT" });
    }
  });
}

test("install-path iOS runs the original flow after the hosted simulator settles", () => {
  const workflow = readFileSync(new URL("../../.github/workflows/install-paths.yml", import.meta.url), "utf8");
  const ios = workflow.split("\n  ios:")[1].split("\n  android:")[0];
  assert.ok(ios.includes("MAESTRO_DRIVER_STARTUP_TIMEOUT: '" + maestroSessionLimits.driverStartupMs + "'"));
  assert.match(ios, /xcrun simctl install[^]*waitForHostToSettle\(\)[^]*--device "\$udid" test/);
});
