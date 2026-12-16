// Installs packed @nyc-tron release archives into a new, clean browser
// consumer so the rendered UI lane can run against the installed bytes:
//   node tooling/pack-release.mjs <packs> --packages core,ui,expo-controls
//   node tooling/v2/browser-consumer.mjs --packs <packs> --destination <new-dir>
//   UI_ACCEPTANCE_CONSUMER=<new-dir> npm --prefix packages/ui/tests/browser test
// The destination must not exist. candidate.json binds the source commit,
// archive digests and the npm lockfile integrity of each installed package.
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const json = file => JSON.parse(readFileSync(file, "utf8"));
const digest = (algorithm, bytes, encoding) => createHash(algorithm).update(bytes).digest(encoding);

/** The browser-installable packages. Desktop lanes (AppKit, RNW 0.85) cannot share an app with RN 0.88. */
export const BROWSER_PACKAGES = ["core", "ui", "expo-controls", "icons", "native-charts", "native-controls", "native-navigation", "panes", "reserved-regions", "spatial"];

/** Exact versions of the runtime peers the rendered lane needs, read from the workspace manifests. */
export function runtimeDependencies(sourceRoot = root) {
  const ui = json(join(sourceRoot, "packages/ui/package.json")).devDependencies;
  const lane = json(join(sourceRoot, "packages/ui/tests/browser/package.json")).dependencies;
  return {
    react: ui.react, "react-dom": ui["react-dom"], "react-native": ui["react-native"], "react-native-web": lane["react-native-web"],
    "@tanstack/react-form": ui["@tanstack/react-form"],
    "@tanstack/react-table": ui["@tanstack/react-table"], "react-native-gesture-handler": ui["react-native-gesture-handler"],
    uniwind: ui.uniwind, zustand: ui.zustand, "@expo/ui": ui["@expo/ui"], expo: ui.expo,
    "expo-drag-drop-content-view": ui["expo-drag-drop-content-view"],
    "react-native-svg": json(join(sourceRoot, "packages/icons/package.json")).devDependencies?.["react-native-svg"] ?? lockedVersion(sourceRoot, "react-native-svg"),
  };
}

/** Version the workspace lock resolved for a package that no manifest pins exactly. */
export function lockedVersion(sourceRoot, name) {
  const match = new RegExp(`\\n  ${name.replace(/[/@]/g, m => "\\" + m)}@([0-9][^:(\\s]*)`).exec(readFileSync(join(sourceRoot, "pnpm-lock.yaml"), "utf8"));
  if (!match) throw new Error(`The workspace lock has no ${name}`);
  return match[1];
}

export function candidateArchives(packs, names = BROWSER_PACKAGES) {
  return names.map(name => {
    const found = readdirSync(packs).filter(file => new RegExp(`^nyc-tron-${name}-[0-9][A-Za-z0-9.+-]*\\.tgz$`).test(file));
    if (found.length !== 1) throw new Error(`Expected exactly one ${name} archive in ${packs}`);
    const filename = found[0], bytes = readFileSync(join(packs, filename));
    const manifest = JSON.parse(execFileSync("tar", ["-xzOf", join(packs, filename), "package/package.json"], { encoding: "utf8" }));
    if (manifest.name !== `@nyc-tron/${name}`) throw new Error(`${filename} is not @nyc-tron/${name}`);
    return { package: manifest.name, filename, version: manifest.version, sha256: digest("sha256", bytes, "hex"),
      integrity: "sha512-" + digest("sha512", bytes, "base64") };
  });
}

export function prepareBrowserConsumer({ packs, destination, sourceRoot = root, install = true }) {
  packs = realpathSync(resolve(packs)); destination = resolve(destination);
  if (existsSync(destination)) throw new Error("The consumer destination must be new");
  const archives = candidateArchives(packs);
  const sourceCommit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: sourceRoot, encoding: "utf8" }).trim();
  const sourceDirty = execFileSync("git", ["status", "--porcelain"], { cwd: sourceRoot, encoding: "utf8" }).trim().length > 0;
  mkdirSync(join(destination, "vendor"), { recursive: true });
  const dependencies = runtimeDependencies(sourceRoot);
  for (const archive of archives) {
    cpSync(join(packs, archive.filename), join(destination, "vendor", archive.filename));
    dependencies[archive.package] = `file:./vendor/${archive.filename}`;
  }
  writeFileSync(join(destination, "package.json"), JSON.stringify({
    name: "nyc-tron-browser-consumer", private: true, type: "module", dependencies,
  }, null, 2) + "\n");
  const installCommand = ["npm", "install", "--allow-remote=all", "--no-audit", "--no-fund"];
  writeFileSync(join(destination, "candidate.json"), JSON.stringify({ schemaVersion: 1, sourceCommit, sourceDirty, archives, installCommand }, null, 2) + "\n");
  if (install) {
    const result = spawnSync(installCommand[0], installCommand.slice(1), { cwd: destination, stdio: "inherit", shell: process.platform === "win32" });
    if (result.error || result.status !== 0) throw new Error(`npm install failed (${result.error?.message ?? result.status})`);
    verifyBrowserConsumer(destination);
  }
  return { destination, archives, sourceCommit, sourceDirty };
}

export function verifyBrowserConsumer(destination) {
  const candidate = json(join(destination, "candidate.json")), lock = json(join(destination, "package-lock.json"));
  const modules = realpathSync(join(destination, "node_modules")) + sep;
  for (const archive of candidate.archives) {
    const installed = join(destination, "node_modules", archive.package);
    if (!realpathSync(installed).startsWith(modules)) throw new Error(`${archive.package} resolves outside the consumer's node_modules`);
    const manifest = json(join(installed, "package.json"));
    if (manifest.name !== archive.package || manifest.version !== archive.version) throw new Error(`${archive.package} identity or version differs`);
    if (digest("sha256", readFileSync(join(destination, "vendor", archive.filename)), "hex") !== archive.sha256) throw new Error(`${archive.filename} bytes changed`);
    if (lock.packages?.[`node_modules/${archive.package}`]?.integrity !== archive.integrity) throw new Error(`The lockfile does not bind ${archive.filename}`);
  }
  return candidate;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2), values = {};
  for (let i = 0; i < args.length; i += 2) {
    if (!["--packs", "--destination"].includes(args[i]) || !args[i + 1]) throw new Error("Usage: --packs <dir> --destination <new-dir>");
    values[args[i]] = args[i + 1];
  }
  const { archives, sourceCommit, sourceDirty } = prepareBrowserConsumer({ packs: values["--packs"], destination: values["--destination"] });
  console.log(`Browser consumer installed ${archives.map(a => `${a.package}@${a.version}`).join(", ")} from ${sourceCommit}${sourceDirty ? " (dirty source)" : ""}`);
}
