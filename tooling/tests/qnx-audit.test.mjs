import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import registry from "../../agent-index/components.json" with { type: "json" };
import { auditQnx } from "../qnx-audit.mjs";

test("QNX traces every public import and keeps hardware acceptance separate", () => {
  const { rows, summary } = auditQnx();
  assert.deepEqual(rows.map(row => row.id), registry.items.map(item => item.id));
  assert.equal(summary.preferred, registry.summary.preferredImportCount);
  assert.ok(rows.every(row => row.runtimeAcceptance === "unverified"));
  assert.deepEqual(rows.filter(row => row.category === "unresolved"), []);
  assert.deepEqual(rows.filter(row => row.category === "native-review").map(row => row.id), []);
  const dropdown = rows.find(row => row.id === "@nyc-tron/expo-controls/NativeDropdown#NativeDropdown");
  assert.equal(dropdown.category, "shared-source");
  assert.ok(dropdown.reactNativeExports.includes("Text"));
});

test("a QNX entry can still reach a native provider through another export", t => {
  const root = mkdtempSync(join(tmpdir(), "tron-qnx-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const write = (file, data) => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), typeof data === "string" ? data : JSON.stringify(data));
  };
  const item = { id: "sample#Control", package: "sample", importPath: "sample" };
  write("agent-index/components.json", { summary: { componentCount: 1 }, items: [item] });
  write("packages/sample/package.json", { name: "sample", exports: {
    ".": { qnx: "./dist/qnx.js", "react-native": "./dist/mobile.js" },
  } });
  write("packages/sample/src/qnx.ts", 'export * from "./inner.ts";');
  const inner = "packages/sample/src/inner.ts";
  write(inner, 'import {requireNativeView} from "expo"; export const Control = requireNativeView("Sample");');
  assert.equal(auditQnx(root).rows[0].category, "native-review");
  write(inner, 'import "react-native-svg";');
  assert.equal(auditQnx(root).rows[0].category, "dependency-review");
  write(inner, 'import type { Props } from "expo"; export const Control = require(name);');
  assert.equal(auditQnx(root).rows[0].category, "unresolved");
  write(inner, 'export * from "./missing.ts";');
  assert.equal(auditQnx(root).rows[0].category, "unresolved");
});
