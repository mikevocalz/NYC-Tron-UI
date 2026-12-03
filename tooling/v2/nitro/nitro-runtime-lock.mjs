import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const tracked = new Set(["nitro-core", "react-native-nitro-modules", "nitrogen"]);

/** Rows for an npm v2/v3 package-lock. */
function npmRows(lock) {
  return Object.entries(lock.packages).flatMap(([path, entry]) => {
    if (!path.includes("node_modules/") || entry?.link) return [];
    const defaultName = path.split("node_modules/").at(-1);
    const name = entry?.name ?? defaultName;
    if (!tracked.has(name)) return [];
    if (typeof entry?.version !== "string") throw new TypeError("No locked version for " + path);
    return [{ name, path, version: entry.version }];
  });
}

/** Rows for a text bun.lock: packages map keys to ["name@version", ...]. */
function bunRows(lock) {
  return Object.entries(lock.packages).flatMap(([path, entry]) => {
    const spec = Array.isArray(entry) ? entry[0] : undefined;
    if (typeof spec !== "string") throw new TypeError("No locked version for " + path);
    const at = spec.lastIndexOf("@");
    const name = spec.slice(0, at);
    if (!tracked.has(name)) return [];
    const version = spec.slice(at + 1);
    if (!version || version.startsWith("workspace:") || version.startsWith("file:")) return [];
    return [{ name, path, version }];
  });
}

/** Parse bun.lock, which is JSON with trailing commas. */
export function parseBunLock(text) {
  return JSON.parse(text.replace(/,(\s*[}\]])/g, "$1"));
}

/** Check version alignment in one npm or bun host graph, not native linkage. */
export function inspectNitroRuntimeLock(lock, expectedVersion) {
  const isBun = lock && lock.lockfileVersion === 1 && lock.packages && typeof lock.packages === "object" && "workspaces" in lock;
  if (!lock || (!isBun && ![2, 3].includes(lock.lockfileVersion)) || !lock.packages || typeof lock.packages !== "object" || Array.isArray(lock.packages)) {
    throw new TypeError("Expected an npm v2 or v3 package-lock or a bun.lock with a packages map");
  }
  const packages = isBun ? bunRows(lock) : npmRows(lock);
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
    console.error("Usage: node nitro-runtime-lock.mjs <package-lock.json | bun.lock> [expectedVersion]");
    process.exitCode = 2;
  } else {
    try {
      const text = readFileSync(path, "utf8");
      const lock = path.endsWith("bun.lock") ? parseBunLock(text) : JSON.parse(text);
      const result = inspectNitroRuntimeLock(lock, expectedVersion);
      console.log(JSON.stringify(result, null, 2));
      if (!result.passesVersionCheck) process.exitCode = 1;
    } catch (error) {
      console.error(error.message);
      process.exitCode = 2;
    }
  }
}
