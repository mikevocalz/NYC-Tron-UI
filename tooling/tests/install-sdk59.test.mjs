import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { expoTemplate, selectIosPods, verifyExpo59 } from "../install-paths/sdk59.mjs";

test("both install paths select the SDK 59 templates built for RN 0.89.1", () => {
  assert.equal(expoTemplate("new"), "blank-typescript@59.0.5");
  assert.equal(expoTemplate("existing"), "default@59.0.5");
  assert.throws(() => expoTemplate("other"), /Unknown Expo install path/);
});

test("installed SDK is checked before iOS prebuild and preserves the template configuration", t => {
  const dir = mkdtempSync(join(tmpdir(), "install-sdk-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const module = (name, version) => {
    const path = join(dir, "node_modules", name);
    mkdirSync(path, { recursive: true });
    writeFileSync(join(path, "package.json"), JSON.stringify({ version }));
  };
  const file = join(dir, "app.json");
  const expo = { scheme: "example", orientation: "default", ios: { supportsTablet: true }, plugins: ["expo-router"] };
  writeFileSync(file, JSON.stringify({ expo }));
  module("expo", "58.1.4");
  assert.throws(() => selectIosPods(dir), /Expected SDK 59/);
  assert.deepEqual(JSON.parse(readFileSync(file)), { expo });
  module("expo", "59.0.5");
  module("@expo/ui", "58.0.28");
  assert.throws(() => verifyExpo59(dir, ["expo", "@expo/ui"]), /Expected SDK 59 for @expo\/ui/);
  module("@expo/ui", "59.0.4");
  verifyExpo59(dir, ["expo", "@expo/ui"]);
  selectIosPods(dir);
  assert.deepEqual(JSON.parse(readFileSync(file)), { expo: { ...expo, ios: { ...expo.ios, useCocoaPods: true } } });
});

test("only the minimum-peer job requests a gesture handler override before installing Tron", () => {
  const source = file => readFileSync(new URL(file, import.meta.url), "utf8");
  const floor = source("../../.github/workflows/gesture-handler-floor.yml");
  assert.match(floor, /prepare existing .* --gesture --gesture-floor/);
  assert.doesNotMatch(source("../../.github/workflows/install-paths.yml"), /--gesture-floor/);
  const harness = source("../install-paths/install-path.mjs");
  assert.match(harness, /if \(floor\) must\(run\("npm".*"react-native-gesture-handler@~3\.3\.0"[^]*app before NYC-Tron[^]*record.command =/);
});
