import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve } from "node:path";

const registryPath = fileURLToPath(new URL("../../docs/library/components.json", import.meta.url));
const nonblank = value => typeof value === "string" && value.trim().length > 0;

export function assessWebParity(components, evidence = [], candidate) {
  if (!Array.isArray(components) || !Array.isArray(evidence)) throw new TypeError("Expected component and evidence arrays");
  const ids = new Set();
  for (const component of components) {
    if (!nonblank(component?.id) || ids.has(component.id)) throw new Error("Invalid or duplicate component identity");
    ids.add(component.id);
  }
  const receipts = new Map();
  for (const row of evidence) {
    if (!ids.has(row?.id) || receipts.has(row.id)) throw new Error("Unknown or duplicate evidence identity");
    receipts.set(row.id, row);
  }
  return components.map(component => {
    const row = receipts.get(component.id);
    const passed = typeof candidate === "string" && /^[a-f0-9]{40}$/.test(candidate) &&
      row?.candidate === candidate && row?.status === "passed" && nonblank(row.receipt) && nonblank(row.scenario);
    return { id: component.id, previousWebStatus: component.platforms?.web?.status ?? "not verified", v2WebStatus: passed ? "passed" : "missing evidence" };
  });
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [, , mode, evidencePath, candidate] = process.argv;
  if (mode !== undefined && (mode !== "--require-pass" || !evidencePath || !/^[a-f0-9]{40}$/.test(candidate ?? ""))) {
    throw new Error("Usage: web-parity.mjs [--require-pass evidence.json candidate-sha]");
  }
  const registry = JSON.parse(readFileSync(registryPath, "utf8"));
  const evidence = evidencePath ? JSON.parse(readFileSync(evidencePath, "utf8")) : [];
  const rows = assessWebParity(registry.components, evidence, candidate);
  const missing = rows.filter(row => row.v2WebStatus !== "passed").length;
  console.log(JSON.stringify({ total: rows.length, missing, rows }, null, 2));
  if (mode === "--require-pass" && (rows.length === 0 || missing)) process.exitCode = 1;
}
