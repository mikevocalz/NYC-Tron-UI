// Maps every component row in docs/library/components.json to the browser
// fixtures that import it through a public specifier, and to the Playwright
// specs that load those fixtures. Static analysis only: it proves which public
// imports a browser page renders, not that a spec asserted their behavior.
// `node tooling/v2/browser-coverage.mjs [--json out.json]`
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { publicSubpathFor } from "./public-subpath.mjs";

const root = resolve(fileURLToPath(new URL("../..", import.meta.url)));
const browser = join(root, "packages/ui/tests/browser");

const IMPORT = /import\s+(?:type\s+)?\{([^}]*)\}\s+from\s+["']((?:@nyc-tron\/|(?:\.\.\/)+src\/components\/)[^"']+)["']/g;

const uiExports = JSON.parse(readFileSync(join(root, "packages/ui/package.json"), "utf8")).exports;

/**
 * The public specifier for an import. A relative import of a file under
 * packages/ui/src/components maps to the `@nyc-tron/ui` subpath built from
 * it, the same mapping the server applies in packed-consumer mode.
 */
export const publicSpecifier = specifier => specifier.startsWith("@nyc-tron/") ? specifier
  : publicSubpathFor(specifier.replace(/^(?:\.\.\/)+/, ""), uiExports) ?? specifier;

/** symbol@specifier pairs a source file imports as values. */
export function publicImports(text) {
  const pairs = new Set();
  for (const [, names, raw] of text.matchAll(IMPORT)) {
    const specifier = publicSpecifier(raw);
    for (const raw of names.split(",")) {
      const part = raw.trim();
      if (!part || part.startsWith("type ")) continue;
      pairs.add(`${part.split(/\s+as\s+/)[0].trim()}@${specifier}`);
    }
  }
  return pairs;
}

export function fixtureRoutes(dir = browser) {
  const routes = [["", "fixture.tsx"], ["primitives", "primitives.tsx"]];
  for (const file of readdirSync(join(dir, "fixtures"))) if (file.endsWith(".tsx")) routes.push([file.slice(0, -4), join("fixtures", file)]);
  return routes;
}

export function browserCoverage(components, dir = browser) {
  const specs = readdirSync(dir).filter(file => file.endsWith(".spec.mjs")).map(file => [file, readFileSync(join(dir, file), "utf8")]);
  const fixtures = fixtureRoutes(dir).map(([route, file]) => {
    const text = readFileSync(join(dir, file), "utf8");
    const visitedBy = specs.filter(([, spec]) => route === ""
      ? /goto\(\s*["'`]\/["'`?]/.test(spec)
      : new RegExp(`goto\\(\\s*["'\`]/${route}(?:["'\`?])`).test(spec)).map(([name]) => name);
    return { route: "/" + route, file, imports: publicImports(text), visitedBy };
  });
  return components.map(component => {
    const keys = [`${component.symbol}@${component.importPath}`,
      ...(component.aliases ?? []).map(alias => { const [path, symbol] = alias.split("#"); return `${symbol}@${path}`; })];
    const pages = fixtures.filter(fixture => keys.some(key => fixture.imports.has(key)));
    return {
      id: component.id,
      pages: pages.map(page => page.route),
      specs: [...new Set(pages.flatMap(page => page.visitedBy))].sort(),
    };
  });
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const registry = JSON.parse(readFileSync(join(root, "docs/library/components.json"), "utf8"));
  const rows = browserCoverage(registry.components);
  const covered = rows.filter(row => row.specs.length);
  const result = { total: rows.length, rendered: covered.length, rows };
  const at = process.argv.indexOf("--json");
  if (at > 0) writeFileSync(process.argv[at + 1], JSON.stringify(result, null, 2) + "\n");
  console.log(`${covered.length} of ${rows.length} component rows are imported by a browser page that a spec visits`);
  for (const row of rows) if (!row.specs.length) console.log("  not rendered:", row.id);
}
