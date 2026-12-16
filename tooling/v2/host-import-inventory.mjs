import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const hostPackage = /^(?:react-native(?:-web)?|react-native-[^/]+|@expo\/ui|expo(?:-[^/]+)?|uniwind|nitro-ui-[^/]+|nitro-core)(?:\/|$)/;

// Lexical candidates only. Comments, type-only imports and generated files
// need follow-up review; this is not a bundler dependency graph.
export function findHostSpecifiers(source) {
  const found = new Set();
  const pattern = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*)["']([^"']+)["']/g;
  for (const match of source.matchAll(pattern)) {
    if (hostPackage.test(match[1])) found.add(match[1]);
  }
  return [...found].sort();
}

function walk(directory, files) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!["dist", "node_modules", "nitrogen", "build", ".git"].includes(entry.name)) walk(path, files);
    } else if (/\.[cm]?[jt]sx?$/.test(entry.name)) files.push(path);
  }
}
export function inventory(repoRoot = root) {
  const files = [];
  walk(join(repoRoot, "packages"), files);
  return files.sort().flatMap(path => {
    const imports = findHostSpecifiers(readFileSync(path, "utf8"));
    return imports.length ? [{ path: relative(repoRoot, path).split("\\").join("/"), imports }] : [];
  });
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  console.log(JSON.stringify({ status: "lexical inventory; not runtime evidence", files: inventory() }, null, 2));
}
