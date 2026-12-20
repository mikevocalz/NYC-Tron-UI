// Counts the Nitro runtimes linked into a built iOS app bundle or Android APK.
//
//   node tooling/v2/nitro/nitro-native-link.mjs <App.app | app.apk> [expectedVersion]
//
// Nitro writes NITRO_VERSION (NitroDefines.hpp) into one translation unit,
// HybridNitroModulesProxy.cpp, so each linked copy of the runtime carries the
// version string once, even in a stripped release binary. Where a binary still
// has a symbol table, the check also counts the images that define
// margelo::nitro::HybridObjectRegistry. An APK is checked per ABI: every ABI
// must hold exactly one runtime image.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const versionPattern = /(?:1\.0\.0-(?:alpha\.)?nightly\.\d+\.g[0-9a-f]{12}|0\.\d+\.\d+(?:-nightly\.\d+\.g[0-9a-f]{12})?)/g;
const registrySymbol = "margelo5nitro20HybridObjectRegistry";
const proxyMarker = "HybridNitroModulesProxy";

/** Version strings that sit next to Nitro's proxy marker in one binary. */
export function findNitroVersions(buffer) {
  const text = buffer.toString("latin1");
  if (!text.includes(proxyMarker) && !text.includes(registrySymbol)) return [];
  const found = new Set();
  for (const match of text.matchAll(versionPattern)) {
    // Only a NUL-terminated C string counts; this skips version numbers that
    // appear inside longer strings such as URLs or other packages' metadata.
    const before = text[match.index - 1];
    const after = text[match.index + match[0].length];
    if (after === "\0" && (before === "\0" || before === undefined)) found.add(match[0]);
  }
  return [...found].sort();
}

/**
 * Decide whether a group of linked images holds exactly one Nitro runtime.
 * images: [{ name, versions: string[], definesRegistry: boolean | null }]
 * definesRegistry is null when the image has no symbol table to inspect.
 */
export function inspectNitroLinkage(images, expectedVersion) {
  if (!Array.isArray(images)) throw new TypeError("Expected an array of images");
  const runtimeImages = images.filter(image => image.versions.length > 0 || image.definesRegistry === true);
  const versions = [...new Set(images.flatMap(image => image.versions))].sort();
  const issues = [];
  if (runtimeImages.length === 0) issues.push("No linked Nitro runtime found");
  if (runtimeImages.length > 1) issues.push("Nitro runtime linked into more than one image: " + runtimeImages.map(image => image.name).join(", "));
  for (const image of runtimeImages) {
    if (image.versions.length > 1) issues.push(image.name + " carries more than one Nitro version: " + image.versions.join(", "));
  }
  if (versions.length > 1) issues.push("Nitro version mismatch: " + versions.join(", "));
  if (expectedVersion && versions.some(version => version !== expectedVersion)) {
    issues.push("Linked Nitro versions do not all match " + expectedVersion);
  }
  return { passesLinkCheck: issues.length === 0, runtimeImages: runtimeImages.map(image => image.name), versions, issues };
}

function definesRegistry(path) {
  try {
    const out = execFileSync("nm", ["--defined-only", path], { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] });
    if (!out.trim()) return null;
    return out.includes(registrySymbol);
  } catch {
    return null;
  }
}

function imageRow(path, name) {
  return { name, versions: findNitroVersions(readFileSync(path)), definesRegistry: definesRegistry(path) };
}

function isMachO(path) {
  const fd = readFileSync(path).subarray(0, 4);
  const magic = fd.readUInt32BE(0);
  return [0xfeedface, 0xfeedfacf, 0xcefaedfe, 0xcffaedfe, 0xcafebabe].includes(magic);
}

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isSymbolicLink()) return [];
    return entry.isDirectory() ? walk(path) : [path];
  });
}

/** Every Mach-O image inside an .app bundle is one group: the app process. */
export function inspectAppBundle(appPath, expectedVersion) {
  const images = walk(appPath)
    .filter(path => statSync(path).size >= 4 && isMachO(path))
    .map(path => imageRow(path, relative(appPath, path)));
  return { groups: [{ group: basename(appPath), images, ...inspectNitroLinkage(images, expectedVersion) }] };
}

/** Each ABI directory in an APK is checked on its own. */
export function inspectApk(apkPath, expectedVersion) {
  const work = mkdtempSync(join(tmpdir(), "nitro-apk-"));
  try {
    execFileSync("unzip", ["-q", "-o", apkPath, "lib/*", "-d", work], { stdio: ["ignore", "ignore", "pipe"] });
    const libRoot = join(work, "lib");
    if (!existsSync(libRoot)) return { groups: [{ group: "lib", images: [], ...inspectNitroLinkage([], expectedVersion) }] };
    const groups = readdirSync(libRoot).sort().map(abi => {
      const images = readdirSync(join(libRoot, abi)).filter(name => name.endsWith(".so")).sort()
        .map(name => imageRow(join(libRoot, abi, name), name));
      return { group: abi, images, ...inspectNitroLinkage(images, expectedVersion) };
    });
    return { groups };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [target, expectedVersion, ...extra] = process.argv.slice(2);
  if (!target || extra.length) {
    console.error("Usage: node nitro-native-link.mjs <App.app | app.apk> [expectedVersion]");
    process.exitCode = 2;
  } else {
    try {
      const report = target.endsWith(".apk") ? inspectApk(target, expectedVersion) : inspectAppBundle(target, expectedVersion);
      const summary = report.groups.map(({ images, ...rest }) => ({
        ...rest,
        imagesScanned: images.length,
        runtimeImageDetail: images.filter(image => rest.runtimeImages.includes(image.name)),
      }));
      console.log(JSON.stringify({ target, expectedVersion: expectedVersion ?? null, groups: summary }, null, 2));
      if (report.groups.some(group => !group.passesLinkCheck)) process.exitCode = 1;
    } catch (error) {
      console.error(error.message);
      process.exitCode = 2;
    }
  }
}
