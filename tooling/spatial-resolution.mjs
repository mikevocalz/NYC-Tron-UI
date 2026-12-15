// Copied into the external npm consumer so Node resolves its installed packages.
import { readFileSync, realpathSync, statSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const condition = process.argv[2];
const manifests = JSON.parse(readFileSync("spatial.json", "utf8"));
let count = 0;
for (const manifest of manifests) {
  const root = join(realpathSync("node_modules"), manifest.name);
  const entries = Object.entries(manifest.exports ?? {});
  if (!entries.length) throw new Error("Missing spatial exports for " + manifest.name);
  for (const [key, targets] of entries) {
    const spec = key === "." ? manifest.name : manifest.name + key.slice(1);
    const expected = targets[condition] ?? targets.default;
    const actual = realpathSync(fileURLToPath(import.meta.resolve(spec)));
    if (!expected || actual !== resolve(root, expected) || !actual.startsWith(root + sep) || !statSync(actual).isFile()) {
      throw new Error("Unexpected " + condition + " target for " + spec + ": " + actual);
    }
    count++;
  }
}
console.log("Resolved " + count + " installed spatial subpaths under " + condition);
