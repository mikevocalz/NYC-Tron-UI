import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const tracked = new Set(["nitro-core", "react-native-nitro-modules", "nitrogen"]);

/** Check version alignment in one npm host graph, not native linkage. */
export function inspectNitroRuntimeLock(lock, expectedVersion) {
  if (!lock || ![2, 3].includes(lock.lockfileVersion) || !lock.packages || typeof lock.packages !== "object" || Array.isArray(lock.packages)) {
    throw new TypeError("Expected an npm v2 or v3 package-lock with a packages map");
  }
  const packages = Object.entries(lock.packages).flatMap(([path, entry]) => {
    if (!path.includes("node_modules/") || entry?.link) return [];
    const defaultName = path.split("node_modules/").at(-1);
    const name = entry?.name ?? defaultName;
    if (!tracked.has(name)) return [];
    if (typeof entry?.version !== "string") throw new TypeError("No locked version for " + path);
    return [{ name, path, version: entry.version }];
  });
  const versions = [...new Set(packages.map(row => row.version))].sort();
  const issues = [];
  if (!packages.some(row => row.name === "nitro-core")) issues.push("No resolved nitro-core package");
  if (versions.length > 1) issues.push("Nitro version mismatch: " + versions.join(", "));
  if (expectedVersion && packages.some(row => row.version !== expectedVersion)) {
    issues.push("Resolved Nitro versions do not all match " + expectedVersion);
  }
  return { passesVersionCheck: issues.length === 0, packages, issues };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [path, expectedVersion, ...extra] = process.argv.slice(2);
  if (!path || extra.length) {
    console.error("Usage: node nitro-runtime-lock.mjs <package-lock.json> [expectedVersion]");
    process.exitCode = 2;
  } else {
    try {
      const result = inspectNitroRuntimeLock(JSON.parse(readFileSync(path, "utf8")), expectedVersion);
      console.log(JSON.stringify(result, null, 2));
      if (!result.passesVersionCheck) process.exitCode = 1;
    } catch (error) {
      console.error(error.message);
      process.exitCode = 2;
    }
  }
}
