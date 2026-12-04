// Maps a source file under packages/ui/src/components to the public
// `@nyc-tron/ui` subpath whose export targets build from it. The rendered UI
// lane uses this to turn a fixture's source import into the import a
// consumer of the packed archive would write.
const sourceOf = target => target.replace(/^\.\/dist\//, "src/").replace(/\.js$/, "");

/** Map from extension-less source path (`src/components/html/semantic.web`) to export key. */
export function exportSources(exportsMap) {
  const sources = new Map();
  for (const [key, value] of Object.entries(exportsMap)) {
    const targets = typeof value === "string" ? [value] : Object.values(value ?? {}).filter(item => typeof item === "string");
    for (const target of targets) if (target.startsWith("./dist/components/") && target.endsWith(".js")) {
      const source = sourceOf(target);
      if (!sources.has(source)) sources.set(source, key);
    }
  }
  return sources;
}

/**
 * The `@nyc-tron/ui/...` specifier for a source file path relative to the
 * package root (`src/components/forms/Switch.tsx`), or undefined when the
 * package exports nothing built from it.
 */
export function publicSubpathFor(relativeSource, exportsMap) {
  const bare = relativeSource.replace(/\\/g, "/").replace(/\.tsx?$/, "");
  const sources = exportSources(exportsMap);
  const key = sources.get(bare) ?? sources.get(bare.replace(/\.(?:web|native|shared)$/, ""))
    ?? (exportsMap["./components/" + bare.replace(/^src\/components\//, "").replace(/\.(?:web|native|shared)$/, "")] ? "./components/" + bare.replace(/^src\/components\//, "").replace(/\.(?:web|native|shared)$/, "") : undefined);
  return key === undefined ? undefined : "@nyc-tron/ui" + key.slice(1);
}

/**
 * Resolves a package specifier the way a web bundler does: the export
 * target under the first matching condition of `browser` then `default`.
 * `require.resolve` only matches `default`, which would load native builds.
 */
export function resolveBrowserExport(specifier, packageDirectory, readJson) {
  const match = /^(@[^/]+\/[^/]+|[^@/][^/]*)(\/.*)?$/.exec(specifier);
  if (!match) throw new Error(`Not a package specifier: ${specifier}`);
  const [, name, rest] = match;
  const directory = packageDirectory(name);
  const manifest = readJson(`${directory}/package.json`);
  const entry = manifest.exports?.["." + (rest ?? "")];
  if (entry === undefined) throw new Error(`${name} does not export .${rest ?? ""}`);
  const target = typeof entry === "string" ? entry : entry.browser ?? entry.default;
  if (typeof target !== "string") throw new Error(`${specifier} has no browser or default target`);
  return `${directory}/${target.replace(/^\.\//, "")}`;
}
