#!/usr/bin/env node
// Builds r/*.json (including the r/registry.json index), registry-excluded.json and
// components.json for the @nyc-tron shadcn registry. Deterministic: same tree in, same
// bytes out. No timestamps. The shadcn build input (registry.json) is written to the
// ignored stage dir, so r/registry.json is the only tracked copy of the index.
//
//   node tooling/registry/build-registry.mjs              generate everything, run shadcn build
//   node tooling/registry/build-registry.mjs --no-build   stop after the stage dir (including its registry.json)
//
// The package registry and signatures are read-only inputs. Rewrite imports in the
// staged copies only. The export inventory remains owned by tooling/llms.mjs.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { scan, rewriteSpecifiers, unscannedModuleForms } from "./scan-imports.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const cfg = JSON.parse(fs.readFileSync(path.join(here, "config.json"), "utf8"));
const args = new Set(process.argv.slice(2));

const readJson = (p) => JSON.parse(fs.readFileSync(path.join(root, p), "utf8"));
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const writeText = (p, text) => {
  fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true });
  fs.writeFileSync(path.join(root, p), text);
};
const writeJson = (p, v) => writeText(p, JSON.stringify(v, null, 2) + "\n");

// ---------------------------------------------------------------------------------------
// Source tree

const SRC_EXT = /\.(ts|tsx)$/;
function walk(dir, out = []) {
  const abs = path.join(root, dir);
  if (!fs.existsSync(abs)) return out;
  for (const e of fs.readdirSync(abs, { withFileTypes: true }).sort((a, b) => cmp(a.name, b.name))) {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) {
      if (e.name !== "node_modules" && e.name !== "dist") walk(rel, out);
    } else if (SRC_EXT.test(e.name) && !e.name.endsWith(".d.ts")) out.push(rel);
  }
  return out;
}
const PACKAGES = {
  ui: { name: "@nyc-tron/ui", dir: "packages/ui" },
  core: { name: "@nyc-tron/core", dir: "packages/core" },
};
const sourceFiles = new Set([...walk("packages/ui/src"), ...walk("packages/core/src")]);
const pkgJson = Object.fromEntries(Object.entries(PACKAGES).map(([k, v]) => [k, readJson(`${v.dir}/package.json`)]));
// A source copy cannot link Expo native modules. Use the rail's existing
// portable path explicitly, keeping the optional Compose loader in packages.
const railLoader = "packages/ui/src/components/android-rail.ts";
const text = (file) => fs.readFileSync(path.join(root, file === railLoader ? "tooling/registry/portable-rail.ts" : file), "utf8").replaceAll("\r\n", "\n");

// ---------------------------------------------------------------------------------------
// Metadata inputs

const sig = readJson("docs/api-signatures.json");
const catalog = new Map();
for (const item of readJson("agent-index/components.json").items) {
  if (item.preferred && !catalog.has(item.importPath)) catalog.set(item.importPath, item);
}
const license = "/*\n" + text("LICENSE").trim() + "\n*/\n";

// Subpath -> source files

const stem = (f) => f.replace(SRC_EXT, "");
const rel = (file, pkg) => file.slice(`${PACKAGES[pkg].dir}/src/`.length);

function srcForTarget(pkg, target) {
  const base = `${PACKAGES[pkg].dir}/src/` + target.replace(/^\.\/dist\//, "").replace(/\.(d\.ts|js)$/, "");
  return [`${base}.ts`, `${base}.tsx`].find((f) => sourceFiles.has(f)) || null;
}

function exportedSubpaths(pkg) {
  const entries = new Map(); // key -> {files:Set, conditions}
  const sigPkg = sig.packages[PACKAGES[pkg].name] || {};
  const exportsField = pkgJson[pkg].exports || {};
  const keys = Object.keys(exportsField);
  for (const key of [...keys].sort(cmp)) {
    const conditions = exportsField[key];
    const files = new Set();
    for (const [c, t] of Object.entries(conditions)) {
      if (c === "types" || typeof t !== "string") continue;
      const f = srcForTarget(pkg, t);
      if (f) files.add(f);
    }
    const symbols = sigPkg[key] && sigPkg[key][0] ? Object.keys(sigPkg[key][0].symbols || {}) : [];
    entries.set(key, { files: [...files].sort(cmp), conditions, symbols, inSignatures: Boolean(sigPkg[key]) });
  }
  return entries;
}
const uiExports = exportedSubpaths("ui");
const coreExports = exportedSubpaths("core");

const itemNameForUi = (key) => (key === "." ? "root" : key.replace(/^\.\/components\//, ""));
const itemNameForCore = (key) => "core/" + key.slice(2);

// owners: repo file -> {pkg, key, name}
const ownerOfFile = new Map();
const itemByKey = { ui: new Map(), core: new Map() };
for (const [key, e] of uiExports) {
  if (key !== "." && !key.startsWith("./components/")) throw new Error(`unexpected ui subpath ${key}`);
  const name = itemNameForUi(key);
  itemByKey.ui.set(key, { name, pkg: "ui", key, ...e });
  for (const f of e.files) {
    if (ownerOfFile.has(f)) throw new Error(`${f} is exported twice: ${ownerOfFile.get(f).key} and ${key}`);
    ownerOfFile.set(f, { pkg: "ui", key, name });
  }
}
for (const [key, e] of coreExports) {
  if (key === ".") continue; // the core barrel re-exports everything; it is not installable on its own here
  const name = itemNameForCore(key);
  itemByKey.core.set(key, { name, pkg: "core", key, ...e });
  for (const f of e.files) ownerOfFile.set(f, { pkg: "core", key, name });
}

// ---------------------------------------------------------------------------------------
// Import resolution

function resolveRelative(from, spec) {
  const base = path.posix.normalize(path.posix.join(path.posix.dirname(from), spec));
  const tries = SRC_EXT.test(base)
    ? [base]
    : /\.js$/.test(base)
      ? [base.replace(/\.js$/, ".ts"), base.replace(/\.js$/, ".tsx")]
      : [`${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`];
  return tries.find((f) => sourceFiles.has(f)) || null;
}

const peerRange = (pkg, name) => {
  const j = pkgJson[pkg];
  return (j.peerDependencies && j.peerDependencies[name]) || (j.dependencies && j.dependencies[name]) || null;
};
const packageOf = (spec) => (spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0]);

// Where an installed file lands, and how other installed files import it.
const targetOf = (file, pkg) => `${cfg.targets[pkg]}/${rel(file, pkg)}`;
const importPathOf = (file, pkg) => `${cfg.imports[pkg]}/${stem(rel(file, pkg))}`;

// One walk over the files an item needs. Files that are not exported subpaths are bundled
// into the item and walked too; imports of other exported subpaths become registryDependencies.
function analyse(item) {
  const files = new Set(item.files);
  const queue = [...item.files];
  const registryDeps = new Set();
  const deps = new Map(); // npm name -> range|null
  const peers = new Set();
  const unresolved = [];
  const mapping = new Map(); // `${file}\0${spec}` -> replacement
  const note = (file, spec, reason) => unresolved.push({ file, specifier: spec, reason });

  if (!queue.length) note(item.key, item.name, "no source for this public export");
  while (queue.length) {
    const file = queue.shift();
    // A platform require must never be eagerly loaded or silently dropped.
    // Sheet.native selects its iOS/Android module at runtime. Keep the entire
    // item on the package path until the copy scanner can preserve that choice.
    for (const ref of unscannedModuleForms(text(file))) {
      note(file, ref.form, "runtime or type module reference outside the static copy graph, line " + ref.line);
    }
    // Keep legacy React state hooks out of new consumer source. Do not
    // rewrite the original component or change its package contract here.
    if (/\buseState\s*(?:<|\()/.test(text(file))) {
      note(file, "React state hook", "legacy component state requires the package implementation");
    }
    for (const d of scan(text(file))) {
      const spec = d.spec;
      const key = `${file}\0${spec}`;
      if (spec.startsWith(".")) {
        const target = resolveRelative(file, spec);
        if (!target) { note(file, spec, "relative import does not resolve to a source file"); continue; }
        const owner = ownerOfFile.get(target);
        const targetPkg = owner ? owner.pkg : target.startsWith("packages/core/") ? "core" : "ui";
        mapping.set(key, importPathOf(target, targetPkg));
        if (owner && owner.name !== item.name) registryDeps.add(owner.name);
        else if (!files.has(target)) { files.add(target); queue.push(target); }
        continue;
      }
      if (spec === "@nyc-tron/ui" || spec.startsWith("@nyc-tron/ui/") || spec === "@nyc-tron/core" || spec.startsWith("@nyc-tron/core/")) {
        const pkg = spec.startsWith("@nyc-tron/ui") ? "ui" : "core";
        const sub = spec.slice(PACKAGES[pkg].name.length);
        const subKey = sub === "" ? "." : `.${sub}`;
        const target = itemByKey[pkg].get(subKey);
        if (!target) { note(file, spec, `${PACKAGES[pkg].name}${sub} is not an exported subpath installable by this registry`); continue; }
        if (target.name !== item.name) registryDeps.add(target.name);
        mapping.set(key, pkg === "ui" ? `${cfg.imports.ui}/${subKey === "." ? "index" : subKey.slice(2)}` : `${cfg.imports.core}/${subKey.slice(2)}`);
        continue;
      }
      if (spec.startsWith("@nyc-tron/")) { note(file, spec, "another @nyc-tron package; not part of this registry"); continue; }
      const name = packageOf(spec);
      if (cfg.allowlist.includes(name)) { peers.add(name); continue; }
      const owningPkg = file.startsWith("packages/core/") ? "core" : "ui";
      const range = peerRange(owningPkg, name);
      if (range === null) { note(file, spec, `package ${name} is not declared in ${PACKAGES[owningPkg].dir}/package.json`); continue; }
      deps.set(name, range);
    }
  }
  return { files: [...files].sort(cmp), registryDeps, deps, peers, unresolved, mapping };
}

// ---------------------------------------------------------------------------------------
const splitName = (n) => n.replace(/[-_/]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").trim();

const fileType = (f) => (f.endsWith(".tsx") ? "registry:ui" : "registry:lib");

function buildItem(item) {
  const a = analyse(item);
  const out = { item, analysis: a };
  return out;
}

const analysed = new Map(); // name -> {item, analysis}
for (const item of itemByKey.ui.values()) analysed.set(item.name, buildItem(item));
for (const item of itemByKey.core.values()) analysed.set(item.name, buildItem(item));

// Exclusions: native packages, unresolved imports, then everything that depends on an excluded item.
const excluded = new Map(); // name -> {reason, kind, detail}
for (const [name, { analysis }] of analysed) {
  if (analysis.unresolved.length) {
    excluded.set(name, {
      kind: "unresolved-import",
      reason: `${analysis.unresolved.length} import(s) cannot be installed by a registry add`,
      unresolved: analysis.unresolved.map((u) => ({ file: u.file, specifier: u.specifier, reason: u.reason })),
    });
  }
}
for (let changed = true; changed; ) {
  changed = false;
  for (const [name, { analysis }] of analysed) {
    if (excluded.has(name)) continue;
    const bad = [...analysis.registryDeps].filter((d) => excluded.has(d)).sort(cmp);
    if (bad.length) {
      excluded.set(name, { kind: "depends-on-excluded", reason: `registryDependencies include excluded item(s): ${bad.join(", ")}`, dependsOn: bad });
      changed = true;
    }
  }
}

// Support items (core modules) are emitted only when an included item needs them.
const included = new Set();
const need = [];
for (const [name, { item }] of analysed) if (item.pkg === "ui" && !excluded.has(name)) need.push(name);
while (need.length) {
  const n = need.pop();
  if (included.has(n)) continue;
  included.add(n);
  for (const d of analysed.get(n).analysis.registryDeps) need.push(d);
}

function describeCore(item) {

  const head = "Pure TypeScript module from @nyc-tron/core, no React.";
  let out = head;
  const names = item.symbols.filter((s) => /^[A-Za-z_]/.test(s));
  for (const n of names) {
    const next = `${out === head ? `${head} Exports ` : `${out}, `}${n}`;
    if (next.length > 139) break;
    out = next;
  }
  return out === head ? head : `${out}.`;
}

const registryItems = [];
const stageFiles = new Map(); // repo path -> rewritten text

for (const name of [...included].sort(cmp)) {
  const { item, analysis } = analysed.get(name);
  const isUi = item.pkg === "ui";
  const subpath = PACKAGES[item.pkg].name + (item.key === "." ? "" : "/" + item.key.slice(2));
  const entry = catalog.get(subpath);
  const title = entry?.title || splitName(name);
  const description = isUi ? "React Native source for " + subpath + "." : describeCore(item);

  const files = analysis.files.map((f) => {
    const pkg = f.startsWith("packages/core/") ? "core" : "ui";
    // shadcn trims leading comments while installing files. Keep copyright
    // attribution and license terms inside the module, after its last export.
    const source = text(f);
    const header = source.match(/^\s*\/\*[\s\S]*?\*\//)?.[0] ?? "";
    const attribution = /copyright/i.test(header) ? header : "";
    const rewritten = rewriteSpecifiers(source.slice(attribution.length).trimStart(),
      (spec) => analysis.mapping.get(`${f}\0${spec}`) ?? null) + "\n" + attribution + "\n" + license;
    if (stageFiles.has(f) && stageFiles.get(f) !== rewritten) throw new Error(`${f} rewrites differently in two items`);
    stageFiles.set(f, rewritten);
    return { path: `${cfg.stageDir}/${f}`, type: fileType(f), target: targetOf(f, pkg), repoPath: f };
  });

  const deps = [...analysis.deps].sort((x, y) => cmp(x[0], y[0])).map(([n, r]) => (r ? `${n}@${r}` : n));
  const optional = [...analysis.deps.keys()].filter((n) => {
    const m = pkgJson.ui.peerDependenciesMeta && pkgJson.ui.peerDependenciesMeta[n];
    return Boolean(m && m.optional);
  }).sort(cmp);
  const peers = {};
  for (const n of [...analysis.peers].sort(cmp)) peers[n] = peerRange("ui", n);

  const meta = { package: PACKAGES[item.pkg].name, subpath, exports: item.symbols };
  if (analysis.files.includes(railLoader)) meta.renderer = "Portable React Native rail. Install the package for automatic Android Compose support.";
  if (!isUi) meta.support = true;
  if (entry) meta.packageDocs = entry.docs;
  if (Object.keys(peers).length) meta.peers = peers;
  if (optional.length) meta.optionalPeers = optional;
  if (deps.some((d) => cfg.nativeNpmPackages.includes(d.replace(/(?<!^)@.*/, "")))) meta.requiresNativeRebuild = true;

  const categories = [entry?.category || (isUi ? "utility" : "core")];

  const reg = {
    name,
    type: item.files.some((f) => f.endsWith(".tsx")) ? "registry:ui" : "registry:lib",
    title,
    description,
    categories,
  };
  if (deps.length) reg.dependencies = deps;
  if (analysis.registryDeps.size) reg.registryDependencies = [...analysis.registryDeps].sort(cmp).map((d) => `${cfg.namespace}/${d}`);
  reg.files = files.map(({ path: p, type, target }) => ({ path: p, type, target }));
  reg.meta = meta;
  registryItems.push(reg);
}

registryItems.sort((a, b) => cmp(a.name, b.name));

// ---------------------------------------------------------------------------------------
// Excluded: native packages (no install path through a file copy) and unresolved ui items.

const NATIVE_EXT = [
  [/\.swift$/, "Swift"], [/\.(mm|m)$/, "Objective-C"], [/\.kt$/, "Kotlin"], [/\.java$/, "Java"],
  [/\.(cpp|cc|h|hpp)$/, "C++"], [/\.cs$/, "C#"], [/\.xaml$/, "XAML"], [/\.podspec$/, "CocoaPods"],
  [/(^|\/)build\.gradle$/, "Gradle"], [/(^|\/)CMakeLists\.txt$/, "CMake"], [/(^|\/)Package\.swift$/, "Swift"],
];
function nativeKinds(dir) {
  const counts = new Map();
  const visit = (d) => {
    for (const e of fs.readdirSync(path.join(root, d), { withFileTypes: true })) {
      if (e.name === "node_modules" || e.name === "dist" || e.name === "build" || e.name === ".gradle") continue;
      const p = `${d}/${e.name}`;
      if (e.isDirectory() && d !== dir && fs.existsSync(path.join(root, p, "package.json"))) continue; // a nested package is listed on its own
      if (e.isDirectory()) visit(p);
      else for (const [re, kind] of NATIVE_EXT) if (re.test(e.name)) { counts.set(kind, (counts.get(kind) || 0) + 1); break; }
    }
  };
  visit(dir);
  return counts;
}
function packageDirs() {
  const dirs = [];
  for (const e of fs.readdirSync(path.join(root, "packages"), { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    const d = `packages/${e.name}`;
    if (fs.existsSync(path.join(root, d, "package.json"))) dirs.push(d);
    for (const s of fs.readdirSync(path.join(root, d), { withFileTypes: true })) {
      if (s.isDirectory() && s.name !== "node_modules" && fs.existsSync(path.join(root, d, s.name, "package.json"))) dirs.push(`${d}/${s.name}`);
    }
  }
  return dirs.sort(cmp);
}

const excludedEntries = [];
for (const dir of packageDirs()) {
  const pj = readJson(`${dir}/package.json`);
  const kinds = nativeKinds(dir);
  if (!kinds.size) continue;
  const sigPkg = sig.packages[pj.name] || null;
  const subpaths = sigPkg ? Object.keys(sigPkg) : Object.keys(pj.exports || {});
  const kindList = [...kinds.entries()].sort((a, b) => cmp(a[0], b[0])).map(([k, n]) => `${k} ${n}`);
  for (const sp of subpaths.sort(cmp)) {
    const symbols = sigPkg && sigPkg[sp] && sigPkg[sp][0] ? Object.keys(sigPkg[sp][0].symbols || {}) : [];
    const shown = symbols.slice(0, 8).join(", ");
    excludedEntries.push({
      kind: "native",
      package: pj.name,
      subpath: sp === "." ? pj.name : `${pj.name}/${sp.slice(2)}`,
      nativeFiles: kindList,
      reason: "The package ships native code. A registry add copies files; it cannot run pod install, gradle, CMake, nitrogen or a WinUI build.",
      install: `Install ${pj.name} from the release tarball (README, Installing from a release), then rebuild the native app.`,
      exports: symbols,
      description: `JS-side entry of ${pj.name}${shown ? `, exports ${shown}${symbols.length > 8 ? ` and ${symbols.length - 8} more` : ""}` : ""}. Backed by native code (${kindList.join(", ")}).`,
    });
  }
}
for (const [name, e] of [...excluded].sort((a, b) => cmp(a[0], b[0]))) {
  const { item } = analysed.get(name);
  excludedEntries.push({
    kind: e.kind,
    package: PACKAGES[item.pkg].name,
    subpath: item.key === "." ? PACKAGES[item.pkg].name : `${PACKAGES[item.pkg].name}/${item.key.slice(2)}`,
    item: name,
    reason: e.reason,
    ...(e.unresolved ? { unresolved: e.unresolved } : {}),
    ...(e.dependsOn ? { dependsOn: e.dependsOn } : {}),
    exports: item.symbols,
    description: item.symbols.slice(0, 6).join(", "),
  });
}

// ---------------------------------------------------------------------------------------
// Output

const registry = {
  $schema: "https://ui.shadcn.com/schema/registry.json",
  name: cfg.registryName,
  homepage: cfg.homepage,
  items: registryItems,
};

const uiItemCount = registryItems.filter((i) => !(i.meta && i.meta.support)).length;
const supportCount = registryItems.length - uiItemCount;
const excludedUi = [...excluded.keys()].filter((n) => analysed.get(n).item.pkg === "ui").length;
const excludedDoc = {
  schema: 1,
  about: "Items that a `shadcn add` cannot install, with the reason and the original package exports. Generated by tooling/registry/build-registry.mjs.",
  counts: {
    uiSubpaths: itemByKey.ui.size,
    installableUiItems: uiItemCount,
    supportItems: supportCount,
    excludedUiSubpaths: excludedUi,
    excludedNativeSubpaths: excludedEntries.filter((e) => e.kind === "native").length,
  },
  entries: excludedEntries,
};

const rawBase = `${cfg.rawBase}/${cfg.repo}/${cfg.ref}/r/{name}.json`;
const components = {
  $schema: "https://ui.shadcn.com/schema.json",
  style: cfg.components.style,
  rsc: false,
  tsx: true,
  tailwind: { css: cfg.components.tailwind.css, baseColor: cfg.components.tailwind.baseColor },
  aliases: cfg.components.aliases,
  registries: { [cfg.namespace]: rawBase },
};

// Stage dir: rewritten sources that `shadcn build` inlines. Recreated on every run.
fs.rmSync(path.join(root, cfg.stageDir), { recursive: true, force: true });
for (const [f, t] of [...stageFiles].sort((a, b) => cmp(a[0], b[0]))) writeText(`${cfg.stageDir}/${f}`, t);
writeJson(`${cfg.stageDir}/registry.json`, registry);
writeJson("registry-excluded.json", excludedDoc);
writeJson("components.json", components);

console.log(`items: ${registryItems.length} (${uiItemCount} @nyc-tron/ui subpaths + ${supportCount} support)`);
console.log(`ui subpaths: ${itemByKey.ui.size}; excluded ui: ${excludedUi}; excluded native subpaths: ${excludedDoc.counts.excludedNativeSubpaths}`);
console.log(`stage files: ${stageFiles.size}`);


if (!args.has("--no-build")) {
  fs.rmSync(path.join(root, "r"), { recursive: true, force: true });
  const r = spawnSync("npx", ["--yes", `shadcn@${cfg.shadcnVersion}`, "build", `${cfg.stageDir}/registry.json`, "-o", "r"], {
    cwd: root,
    stdio: ["ignore", "inherit", "inherit"],
    encoding: "utf8",
  });
  if (r.status !== 0) {
    console.error(`shadcn build failed with exit code ${r.status}`);
    process.exit(r.status || 1);
  }
  // The stage path is an implementation detail. Point `path` back at the repo source file.
  const prefix = `${cfg.stageDir}/`;
  const visit = (dir) => {
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true }).sort((a, b) => cmp(a.name, b.name))) {
      const p = `${dir}/${e.name}`;
      if (e.isDirectory()) { visit(p); continue; }
      if (!e.name.endsWith(".json")) continue;
      const j = readJson(p);
      let touched = false;
      // Item files list their sources under `files`; the r/registry.json index lists them per item.
      for (const f of [...(j.files || []), ...(j.items || []).flatMap((i) => i.files || [])]) {
        if (typeof f.path === "string" && f.path.startsWith(prefix)) { f.path = f.path.slice(prefix.length); touched = true; }
      }
      if (touched) writeJson(p, j);
    }
  };
  visit("r");
  console.log("shadcn build ok");
}
