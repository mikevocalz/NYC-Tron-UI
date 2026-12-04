// Writes one Markdown row per public root and subpath export of every
// @nyc-tron package: its components, the module a React Native bundler loads,
// the module or equivalent a browser loads, and the recorded browser status.
//   node tooling/v2/export-inventory.mjs [--coverage coverage.json] [--out file.md]
// `coverage.json` comes from tooling/v2/browser-coverage.mjs. A row is
// "rendered" only when a spec in the packed-candidate run visits a page that
// imports it; source reading alone never marks a row rendered.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const json = file => JSON.parse(readFileSync(file, "utf8"));

/** Browser equivalents for the desktop-only hosts, which cannot load in a browser. */
export const DESKTOP_EQUIVALENTS = {
  "@nyc-tron/macos-appkit/anchored-inspector": "`@nyc-tron/ui/components/shell/InspectorPanel` in `overlays/AnchoredPopover`",
  "@nyc-tron/macos-appkit/button": "`@nyc-tron/ui/components/Button`",
  "@nyc-tron/macos-appkit/drag-drop": "`@nyc-tron/ui/components/files/DropZone`",
  "@nyc-tron/macos-appkit/popover": "`@nyc-tron/ui/components/overlays/AnchoredPopover`",
  "@nyc-tron/macos-appkit/segmented-control": "`@nyc-tron/ui/components/SegmentedControl`",
  "@nyc-tron/macos-appkit/select": "`@nyc-tron/ui/components/Select`",
  "@nyc-tron/macos-appkit/sidebar": "`@nyc-tron/ui/components/NavigationRail`",
  "@nyc-tron/macos-appkit/split-view": "`@nyc-tron/ui/components/shell/PaneSplitter`",
  "@nyc-tron/macos-appkit/text-field": "`@nyc-tron/ui/components/TextField`",
  "@nyc-tron/macos-appkit/tooltip": "`@nyc-tron/expo-controls/Tooltip`",
  "@nyc-tron/windows-fluent-fabric": "`@nyc-tron/ui/components/NavigationRail`",
  "@nyc-tron/windows-fluent-fabric/navigation-host": "`@nyc-tron/ui/components/NavigationRail` (NavigationShell)",
  "@nyc-tron/windows-fluent-fabric/drag-drop": "`@nyc-tron/ui/components/DragGrabHandle` and `files/DropZone`",
  "@nyc-tron/windows-fluent-fabric/overlays": "`shell/ContextMenu`, `shell/InspectorPanel`, `shell/MenuButton`, `overlays/AnchoredPopover`, `@nyc-tron/expo-controls/Tooltip`",
};
const DESKTOP = new Set(["@nyc-tron/macos-appkit", "@nyc-tron/windows-fluent-fabric", "@nyc-tron/windows-fluent"]);

export function workspacePackages(base = root) {
  const dirs = [];
  for (const entry of readdirSync(join(base, "packages"), { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = join(base, "packages", entry.name);
    if (existsSync(join(dir, "package.json"))) dirs.push(dir);
    for (const nested of ["spark", "rnw-fabric"]) if (existsSync(join(dir, nested, "package.json"))) dirs.push(join(dir, nested));
  }
  return dirs.map(dir => ({ dir, manifest: json(join(dir, "package.json")) })).filter(p => p.manifest.exports);
}

const target = (entry, conditions) => {
  if (typeof entry === "string") return entry;
  for (const condition of conditions) if (typeof entry?.[condition] === "string") return entry[condition];
  return undefined;
};
const short = path => path ? "`" + path.replace(/^\.\/(?:dist|src)\//, "") + "`" : "none";

export function inventoryRows({ base = root, coverage } = {}) {
  const catalog = json(join(base, "docs/library/components.json")).components;
  const bySpecifier = new Map();
  for (const component of catalog) {
    const list = bySpecifier.get(component.importPath) ?? [];
    list.push(component);
    bySpecifier.set(component.importPath, list);
  }
  const covered = new Map((coverage?.rows ?? []).map(row => [row.id, row]));
  const rows = [];
  for (const { manifest } of workspacePackages(base)) {
    for (const [key, entry] of Object.entries(manifest.exports)) {
      if (key === "./package.json" || key.endsWith(".css")) continue;
      const specifier = manifest.name + (key === "." ? "" : key.slice(1));
      const components = bySpecifier.get(specifier) ?? [];
      const nativeTarget = target(entry, ["react-native", "default"]);
      const browserTarget = target(entry, ["browser", "default"]);
      const desktop = DESKTOP.has(manifest.name);
      let browser, status;
      if (desktop) {
        browser = components.length ? (DESKTOP_EQUIVALENTS[specifier] ?? "none recorded") : "not applicable (desktop host module)";
        status = components.length ? "desktop host; browser equivalent listed" : "module, no UI";
      } else {
        browser = browserTarget === nativeTarget ? `${short(browserTarget)} (shared through React Native Web)` : short(browserTarget);
        if (!components.length) status = "module, no UI";
        else {
          const rendered = components.filter(c => covered.get(c.id)?.specs?.length);
          status = rendered.length === components.length ? `rendered: ${[...new Set(rendered.flatMap(c => covered.get(c.id).specs))].join(", ")}`
            : rendered.length ? `partly rendered (${rendered.length}/${components.length})` : "not rendered";
        }
      }
      rows.push({ specifier, components: components.map(c => c.symbol), native: desktop ? short(nativeTarget) + (manifest.name.includes("macos") ? " (AppKit via Spark)" : " (WinUI via RNW 0.85)") : short(nativeTarget), browser, status });
    }
  }
  return rows;
}

export function inventoryMarkdown(rows) {
  const lines = ["| Export | Components | Native implementation | Browser equivalent | Status |", "| --- | --- | --- | --- | --- |"];
  for (const row of rows) lines.push(`| \`${row.specifier}\` | ${row.components.join(", ") || "—"} | ${row.native} | ${row.browser} | ${row.status} |`);
  return lines.join("\n") + "\n";
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2), arg = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
  const coverage = arg("--coverage") ? json(arg("--coverage")) : undefined;
  const rows = inventoryRows({ coverage });
  const markdown = inventoryMarkdown(rows);
  if (arg("--out")) writeFileSync(arg("--out"), markdown); else process.stdout.write(markdown);
  const ui = rows.filter(row => row.components.length);
  console.error(`${rows.length} exports; ${ui.length} with components; ${ui.filter(r => r.status.startsWith("rendered")).length} fully rendered in the browser run.`);
}
