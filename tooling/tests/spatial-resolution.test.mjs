import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("external spatial consumer checks actual files and conditional target order", t => {
  const cwd = mkdtempSync(join(tmpdir(), "tron-resolve-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  copyFileSync(new URL("../spatial-resolution.mjs", import.meta.url), join(cwd, "check.mjs"));
  const name = "@nyc-tron/spatial-test";
  const pkg = join(cwd, "node_modules", name);
  mkdirSync(pkg, { recursive: true });
  const manifest = { name, exports: { "./probe": { types: "./index.d.ts", "react-native": "./native.js", default: "./index.js" } } };
  writeFileSync(join(cwd, "spatial.json"), JSON.stringify([manifest]));
  writeFileSync(join(pkg, "package.json"), JSON.stringify(manifest));
  writeFileSync(join(pkg, "index.js"), "");
  writeFileSync(join(pkg, "native.js"), "");
  const run = condition => execFileSync(process.execPath, ["--conditions=" + condition, "check.mjs", condition], { cwd, stdio: "pipe" });
  for (const condition of ["default", "browser", "react-native"]) assert.match(String(run(condition)), /Resolved 1/);
  assert.throws(() => run("types"), /ENOENT/);
  manifest.exports["./probe"] = { default: "./index.js", "react-native": "./native.js" };
  writeFileSync(join(pkg, "package.json"), JSON.stringify(manifest));
  assert.throws(() => run("react-native"), /Unexpected react-native target/);
});
