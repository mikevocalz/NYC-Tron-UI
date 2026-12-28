import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { LEGACY_PROGRAM_ARCHIVE, LEGACY_PROGRAM_LEDGER, readLegacyProgramSnapshot, validateComponentProgram } from "../../internal/completion/reports/2026-11-22-forge-program/historical-program-reader.mjs";
import { generateCrossReference } from "../../internal/forge-imports/library-cross-reference.mjs";
import { packageDirectories } from "../library-components.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const json = path => JSON.parse(readFileSync(join(root, path), "utf8"));
const MOVED_PREFIX = "packages/ui/src/components/forge/";

// The archived validator checks every row against the live tree. D10 moved the
// editor-control sources to Nitro Forge, so rebuild the pre-D10 layout in a
// fixture: live sources and manifests, plus the removed forge exports restored
// from the frozen migration record and placeholder files at the moved paths.
// The program records now live under internal/completion/; the validator reads
// them at their original docs/completion/ paths, so copy back only the files
// it reads (the baseline and each row's decision and evidence records) and the
// archive itself.
const RECORDS = "internal/completion";
function programRecords(ledger) {
  const paths = new Set(["baseline-roster.tsv"]);
  for (const row of [...ledger.components, ...ledger.additions]) {
    for (const path of [row.decision, ...(row.evidence ?? []), ...Object.values(row.platformEvidence ?? {}).flatMap(gate => gate?.evidence ?? [])]) if (typeof path === "string") paths.add(path);
  }
  return [...paths].filter(path => existsSync(join(root, RECORDS, path)));
}
function preD10Fixture(directory, { placeholders = true } = {}) {
  const ledger = readLegacyProgramSnapshot();
  cpSync(join(root, LEGACY_PROGRAM_ARCHIVE), join(directory, LEGACY_PROGRAM_ARCHIVE), { recursive: true });
  for (const path of programRecords(ledger)) {
    mkdirSync(dirname(join(directory, "docs/completion", path)), { recursive: true });
    copyFileSync(join(root, RECORDS, path), join(directory, "docs/completion", path));
  }
  mkdirSync(join(directory, "tooling"), { recursive: true });
  copyFileSync(join(root, "tooling/library-components.mjs"), join(directory, "tooling/library-components.mjs"));
  const migration = json("docs/library/editor-controls-migration.json");
  for (const directoryPath of packageDirectories(root)) {
    const name = relative(join(root, "packages"), directoryPath).replaceAll("\\", "/"), file = join(directoryPath, "package.json");
    if (!existsSync(file)) continue;
    const manifest = JSON.parse(readFileSync(file, "utf8"));
    if (name === "ui") for (const [subpath, entry] of Object.entries(migration.subpaths)) {
      const [first, second] = entry.runtimeTargets.map(target => "./" + target.slice("packages/ui/".length));
      manifest.exports[subpath] = second ? { "react-native": first, default: second } : { default: first };
    }
    mkdirSync(join(directory, "packages", name), { recursive: true });
    writeFileSync(join(directory, "packages", name, "package.json"), JSON.stringify(manifest));
  }
  const moved = [];
  for (const source of new Set([...ledger.components, ...ledger.additions].flatMap(row => row.sourceCandidates))) {
    if (existsSync(join(root, source))) {
      mkdirSync(join(directory, dirname(source)), { recursive: true });
      copyFileSync(join(root, source), join(directory, source));
    } else {
      moved.push(source);
      if (!placeholders) continue;
      mkdirSync(join(directory, dirname(source)), { recursive: true });
      writeFileSync(join(directory, source), "// Moved to @nitro-forge/editor-controls (docs/V1_DECISIONS.md D10).\n");
    }
  }
  return moved;
}

test("old ledger links resolve to a pinned Forge home while the historical record retains all row fields", () => {
  const pointer = json("internal/completion/library-progress.json");
  assert.equal(pointer.status, "moved");
  assert.equal(pointer.owner, "mikevocalz/nitro-forge");
  assert.match(pointer.commit, /^[a-f0-9]{40}$/);
  assert.equal(pointer.url, `https://github.com/${pointer.owner}/blob/${pointer.commit}/${pointer.path}`);
  assert.equal(pointer.components, undefined, "the pointer must not masquerade as library inventory");
  const archive = json(LEGACY_PROGRAM_ARCHIVE + "/ARCHIVE.json");
  for (const [path, expected] of Object.entries(archive.sha256)) {
    assert.equal(createHash("sha256").update(readFileSync(join(root, LEGACY_PROGRAM_ARCHIVE, path))).digest("hex"), expected);
  }
  const ledger = readLegacyProgramSnapshot();
  assert.ok([...ledger.components, ...ledger.additions].every(row => row.acceptance === "unverified"));
  // The live tree no longer has the original docs/completion/ layout.
  assert.throws(() => validateComponentProgram(ledger), /needs the original docs\/completion\/ layout/);
  // With the records restored but the live sources, the record stops at the
  // first moved editor control.
  const live = mkdtempSync(join(tmpdir(), "tron-live-sources-"));
  try {
    preD10Fixture(live, { placeholders: false });
    assert.throws(() => validateComponentProgram(ledger, { rootDir: live }), /source candidate has a missing file: ui\/src\/components\/forge\//);
  } finally { rmSync(live, { recursive: true, force: true }); }
  const fixture = mkdtempSync(join(tmpdir(), "tron-pre-d10-"));
  try {
    const moved = preD10Fixture(fixture);
    assert.ok(moved.length > 250, "the moved editor-control sources must be the ones missing");
    assert.ok(moved.every(source => source.startsWith(MOVED_PREFIX)), "only D10 editor-control sources may be missing: " + moved.find(source => !source.startsWith(MOVED_PREFIX)));
    const result = validateComponentProgram(ledger, { rootDir: fixture });
    assert.equal(result.accepted, 0);
    assert.equal(result.additions.total, ledger.additions.length);
  } finally { rmSync(fixture, { recursive: true, force: true }); }
});

test("lookup accepts the adopted ledger's pinned source links without inventing external imports", () => {
  const original = readLegacyProgramSnapshot();
  const adopted = structuredClone(original);
  const prefix = "https://github.com/mikevocalz/NYC-Tron-UI/blob/0e09d3be8263b3dbb2eab1a78e5dd66b83b68e44/";
  for (const row of [...adopted.components, ...adopted.additions]) row.sourceCandidates = row.sourceCandidates.map(path => prefix + path);
  const local = generateCrossReference(original), remote = generateCrossReference(adopted);
  assert.deepEqual(Object.entries(local.rows).map(([id, row]) => [id, row.importPaths, row.forgeImportPaths]), Object.entries(remote.rows).map(([id, row]) => [id, row.importPaths, row.forgeImportPaths]));
  for (const row of Object.values(remote.rows).filter(row => row.ownership.startsWith("external"))) assert.deepEqual(row.importPaths, []);
  adopted.components[0].sourceCandidates[0] = prefix + "packages/../outside.ts";
  assert.throws(() => generateCrossReference(adopted), /Invalid pinned Tron source URL/);
});

test("archive checkout attributes preserve frozen bytes and the reader rejects changed historical values", t => {
  const fixture = mkdtempSync(join(tmpdir(), "tron-archive-bytes-"));
  t.after(() => rmSync(fixture, { recursive: true, force: true }));
  writeFileSync(join(fixture, ".gitattributes"), readFileSync(join(root, ".gitattributes")));
  const records = Object.keys(json(LEGACY_PROGRAM_ARCHIVE + "/ARCHIVE.json").sha256);
  for (const record of records) {
    const path = join(LEGACY_PROGRAM_ARCHIVE, record);
    mkdirSync(join(fixture, path, ".."), { recursive: true });
    writeFileSync(join(fixture, path), readFileSync(join(root, path)));
  }
  const git = args => execFileSync("git", ["-C", fixture, ...args], { stdio: ["ignore", "pipe", "pipe"] });
  git(["init", "--quiet"]);
  git(["add", ".gitattributes", LEGACY_PROGRAM_ARCHIVE]);
  const checkout = join(fixture, "windows-checkout");
  git(["-c", "core.autocrlf=true", "checkout-index", "--all", "--prefix=" + checkout.replaceAll("\\", "/") + "/"]);
  for (const record of records) {
    const path = join(LEGACY_PROGRAM_ARCHIVE, record);
    assert.deepEqual(readFileSync(join(checkout, path)), readFileSync(join(root, path)), "autocrlf must preserve archived bytes: " + record);
  }
  const file = join(checkout, LEGACY_PROGRAM_LEDGER);
  const bytes = readFileSync(join(root, LEGACY_PROGRAM_LEDGER));
  assert.deepEqual(readLegacyProgramSnapshot(checkout), readLegacyProgramSnapshot());
  const changed = JSON.parse(bytes);
  changed.components[0].acceptance = "accepted";
  writeFileSync(file, JSON.stringify(changed, null, 2) + "\n");
  assert.throws(() => readLegacyProgramSnapshot(checkout), /Historical program snapshot changed/);
});

test("archive CLI validates through a symlink or Windows junction and rejects a tampered archive", t => {
  const fixture = mkdtempSync(join(tmpdir(), "tron-bridge-cli-"));
  t.after(() => rmSync(fixture, { recursive: true, force: true }));
  const alias = join(fixture, "live-alias"), preD10 = join(fixture, "pre-d10");
  preD10Fixture(preD10);
  try { symlinkSync(preD10, alias, process.platform === "win32" ? "junction" : "dir"); }
  catch (error) {
    if (["EPERM", "EACCES", "ENOSYS"].includes(error.code)) { t.skip("filesystem does not permit test directory aliases: " + error.code); return; }
    throw error;
  }
  const invoke = directory => spawnSync(process.execPath, [join(directory, LEGACY_PROGRAM_ARCHIVE + "/historical-program-reader.mjs")], { encoding: "utf8", timeout: 30000 });
  const valid = invoke(alias);
  assert.equal(valid.status, 0, valid.stderr);
  assert.match(valid.stdout, /Historical program archive check:/, "an alias must validate, not silently return success");

  const tampered = join(fixture, "tampered"), badAlias = join(fixture, "tampered-alias");
  for (const path of [LEGACY_PROGRAM_ARCHIVE + "/historical-program-reader.mjs", "tooling/library-components.mjs", LEGACY_PROGRAM_ARCHIVE + "/tooling/verify-component-program.mjs"]) {
    mkdirSync(join(tampered, path, ".."), { recursive: true });
    copyFileSync(join(root, path), join(tampered, path));
  }
  const ledger = structuredClone(readLegacyProgramSnapshot());
  ledger.components[0].acceptance = "accepted";
  mkdirSync(join(tampered, LEGACY_PROGRAM_LEDGER, ".."), { recursive: true });
  writeFileSync(join(tampered, LEGACY_PROGRAM_LEDGER), JSON.stringify(ledger, null, 2) + "\n");
  symlinkSync(tampered, badAlias, process.platform === "win32" ? "junction" : "dir");
  const invalid = invoke(badAlias);
  assert.equal(invalid.status, 1, "a changed archive must fail even through an alias");
  assert.match(invalid.stderr, /Historical program snapshot changed/);
});
