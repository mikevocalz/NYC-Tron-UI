// Audit today's registry. Reuse only the source tracer, never the archived
// component inventory or the historical React Native export profile.
import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { createSourceAuditor } from "./qt-component-coverage.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const desktop = new Set(["@nyc-tron/windows-fluent-fabric", "@nyc-tron/macos-appkit"]);

export function auditQnx(directory = root) {
  const registry = JSON.parse(readFileSync(join(directory, "agent-index/components.json"), "utf8"));
  const auditor = createSourceAuditor(directory, "qnx");
  const seen = new Set();
  const rows = registry.items.map(({ id, importPath, package: pkg, preferred }) => {
    if (!id || seen.has(id)) throw new Error(`Missing or duplicate registry ID: ${id}`);
    seen.add(id);
    const row = { id, preferred, runtimeAcceptance: "unverified" };
    // Platform-specific public APIs stay visible in the denominator.
    if (desktop.has(pkg)) return { ...row, category: "desktop-only" };
    const file = auditor.exportedFile(importPath);
    if (!file) return { ...row, category: "unresolved", unresolvedImports: [importPath] };

    const { sourceFiles, reactNativeExports, additionalDependencies, unresolvedImports,
      computedImports, nativeProviderCalls } = auditor.audit([file]);
    const native = nativeProviderCalls.length || additionalDependencies.some(
      name => /^(?:@expo\/|expo(?:$|[-/])|react-native\/Libraries\/)/.test(name)
    );
    const category = unresolvedImports.length || computedImports.length ? "unresolved"
      : native ? "native-review"
      : additionalDependencies.length ? "dependency-review"
      : "shared-source";
    return {
      ...row, category, entry: relative(directory, file).replaceAll("\\", "/"),
      sourceFiles, reactNativeExports, additionalDependencies, unresolvedImports,
      computedImports, nativeProviderCalls,
    };
  });
  if (!rows.length || rows.length !== registry.summary.componentCount) {
    throw new Error("QNX audit requires the complete component registry");
  }
  const counts = {};
  for (const { category } of rows) counts[category] = (counts[category] ?? 0) + 1;
  return { summary: { exports: rows.length, preferred: rows.filter(row => row.preferred).length,
    counts, runtimeUnverified: rows.length }, rows };
}

if (import.meta.main) {
  const report = auditQnx();
  console.log(JSON.stringify(process.argv.includes("--json") ? report : report.summary, null, 2));
  if (report.summary.counts.unresolved) process.exitCode = 1;
}
