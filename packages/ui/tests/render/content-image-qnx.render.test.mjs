// Image and Photo as a QNX or Marathon app loads them: the package export is
// resolved with the "qnx" (or "marathon") condition and the source graph runs
// with a small React Native host surface. The R1 bundle has no expo-image
// module and cannot include solito, so any import outside React Native,
// React and zustand fails the harness.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createContext, runInContext } from "node:vm";
import ts from "@typescript/typescript6";
import { createStore } from "zustand/vanilla";

const uiRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const manifest = JSON.parse(readFileSync(resolve(uiRoot, "package.json"), "utf8"));
const exportsOf = name => manifest.exports[`./components/content/${name}`];

function sourcePath(target) {
  const base = resolve(uiRoot, target.replace(/^\.\/dist\//, "src/").replace(/\.js$/, ""));
  const path = [base + ".tsx", base + ".ts"].find(existsSync);
  assert.ok(path, `no source for ${target}`);
  return path;
}

// One render pass per call: function components run with hook slots keyed by
// tree path, so a second render sees the state the first one stored.
function harness(condition, { scheme = "light" } = {}) {
  const imports = new Set(), cache = new Map(), frames = new Map();
  let frame = null;
  const slot = () => { const index = frame.cursor++; return [frame.slots, index]; };
  const element = (type, props, key) => ({ type, props, key });
  const mocks = {
    react: {
      useRef: value => { const [slots, index] = slot(); return slots[index] ??= { current: value }; },
      useSyncExternalStore: (_subscribe, get) => get(),
    },
    "react/jsx-runtime": { jsx: element, jsxs: element, Fragment: "Fragment" },
    "react-native": new Proxy({
      Image: "Image", View: "View", useColorScheme: () => scheme,
    }, { get: (object, key) => { assert.ok(key in object, `Image used a React Native API the harness does not model: ${String(key)}`); return object[key]; } }),
    "zustand/vanilla": { createStore },
  };
  const context = createContext({ console });
  function load(path) {
    if (cache.has(path)) return cache.get(path);
    const exports = {}; cache.set(path, exports);
    const code = ts.transpileModule(readFileSync(path, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    context.exports = exports;
    context.require = name => {
      imports.add(name);
      if (name in mocks) return mocks[name];
      assert.ok(name.startsWith("."), `unexpected runtime dependency under ${condition}: ${name}`);
      return load(resolve(dirname(path), name));
    };
    runInContext(`(function(exports,require){${code}\n})(exports,require)`, context, { filename: path });
    return exports;
  }
  function expand(node, path = "root") {
    if (Array.isArray(node)) return node.map((child, index) => expand(child, path + "/" + (child?.key ?? index)));
    if (!node || typeof node !== "object" || !node.props) return node;
    if (typeof node.type === "function") {
      const previous = frame;
      frame = frames.get(path) ?? { slots: [], cursor: 0 }; frames.set(path, frame); frame.cursor = 0;
      try { return expand(node.type(node.props), path + "/render"); } finally { frame = previous; }
    }
    return { ...node, props: { ...node.props, children: expand(node.props.children, path + "/children") } };
  }
  return {
    imports,
    module: name => load(sourcePath(exportsOf(name)[condition])),
    render: (Component, props) => expand(element(Component, props)),
  };
}

function all(node, predicate, found = []) {
  if (Array.isArray(node)) { for (const child of node) all(child, predicate, found); return found; }
  if (!node || typeof node !== "object" || !node.props) return found;
  if (predicate(node)) found.push(node);
  all(node.props.children, predicate, found);
  return found;
}
const pictures = tree => all(tree, node => node.type === "Image");
const uris = tree => pictures(tree).map(node => node.props.source.uri ?? node.props.source);
const fallbackGlyph = { type: "View", props: { testID: "missing-photo" }, key: null };

test("the qnx and marathon conditions select the React Native Image build of Image and Photo", () => {
  for (const name of ["Image", "Photo"]) {
    const entry = exportsOf(name);
    assert.equal(entry.qnx, `./dist/components/content/${name}.qnx.js`);
    assert.equal(entry.marathon, entry.qnx);
    const keys = Object.keys(entry);
    assert.ok(keys.indexOf("qnx") < keys.indexOf("react-native") && keys.indexOf("marathon") < keys.indexOf("react-native"));
    for (const condition of ["qnx", "marathon"]) {
      const url = execFileSync(process.execPath, [`--conditions=${condition}`, "--conditions=react-native", "--input-type=module", "-e",
        `console.log(import.meta.resolve('@nyc-tron/ui/components/content/${name}'))`], { cwd: uiRoot, encoding: "utf8" }).trim();
      const file = fileURLToPath(url).replaceAll("\\", "/");
      assert.ok(file.endsWith(`dist/components/content/${name}.qnx.js`), `${condition}: ${url}`);
      assert.ok(existsSync(file), `${condition}: ${file} is built`);
    }
  }
});

for (const condition of ["qnx", "marathon"]) {
  test(`${condition}: Image draws React Native Image, never solito or expo-image`, () => {
    const h = harness(condition);
    const { Image } = h.module("Image");
    const tree = h.render(Image, { source: "https://example.test/bridge.jpg", alt: "Brooklyn Bridge at dusk", fit: "contain", testID: "hero" });
    assert.deepEqual([...h.imports].filter(name => !name.startsWith(".")).sort(), ["react", "react-native", "react/jsx-runtime", "zustand/vanilla"]);
    assert.equal([...h.imports].some(name => /solito|expo-image|next\//.test(name)), false);
    assert.equal(all(tree, node => typeof node.type === "string" && node.type !== "View" && node.type !== "Image").length, 0, "no other host element");
    const [picture] = pictures(tree);
    assert.deepEqual({ ...picture.props.source }, { uri: "https://example.test/bridge.jpg" });
    assert.equal(picture.props.resizeMode, "contain");
    assert.equal(picture.props.accessible, false);
    assert.deepEqual({ ...picture.props.style }, { position: "absolute", width: "100%", height: "100%" });
    // The frame keeps one accessible name; the layers are hidden from readers.
    assert.equal(tree.type, "View");
    assert.equal(tree.props.testID, "hero");
    assert.equal(tree.props.accessible, true);
    assert.equal(tree.props.accessibilityRole, "image");
    assert.equal(tree.props.accessibilityLabel, "Brooklyn Bridge at dusk");
    assert.equal(tree.props.children.props.accessible, false);
    assert.equal(tree.props.children.props.importantForAccessibility, "no-hide-descendants");
  });
}

test("qnx: the placeholder shows until the picture loads", () => {
  const h = harness("qnx");
  const { Image } = h.module("Image");
  const props = { source: { src: "https://example.test/full.jpg", width: 1600, height: 900 }, placeholder: "https://example.test/blur.jpg", alt: "Harbor" };
  const loading = h.render(Image, props);
  assert.deepEqual(uris(loading), ["https://example.test/blur.jpg", "https://example.test/full.jpg"]);
  assert.equal(loading.props.style[0].aspectRatio, 1600 / 900);
  pictures(loading)[1].props.onLoad();
  const ready = h.render(Image, props);
  assert.deepEqual(uris(ready), ["https://example.test/full.jpg"]);
  assert.equal(ready.props.accessibilityLabel, "Harbor");
});

test("qnx: a failed picture shows the fallback and keeps the name", () => {
  const h = harness("qnx");
  const { Image } = h.module("Image");
  const props = { source: "https://example.test/gone.jpg", alt: "Old pier", fallback: fallbackGlyph };
  pictures(h.render(Image, props))[0].props.onError();
  const failed = h.render(Image, props);
  assert.deepEqual(pictures(failed), []);
  assert.equal(all(failed, node => node.props.testID === "missing-photo").length, 1);
  assert.equal(failed.props.accessibilityLabel, "Old pier");
  assert.equal(failed.props.accessibilityRole, "image");
});

test("qnx: Metro asset numbers, dark sources, decorative alt and repeat keep the default build's behaviour", () => {
  const h = harness("qnx", { scheme: "dark" });
  const { Image } = h.module("Image");
  const tree = h.render(Image, { source: 7, darkSource: 8, alt: " ", fit: "repeat", rounded: false });
  assert.deepEqual(pictures(tree).map(node => [node.props.source, node.props.resizeMode]), [[8, "repeat"]]);
  assert.equal(tree.props.accessible, false);
  assert.equal(tree.props.accessibilityLabel, undefined);
  assert.equal(tree.props.importantForAccessibility, "no-hide-descendants");
  assert.doesNotMatch(tree.props.className, /rounded-control/);
  assert.equal(pictures(h.render(Image, { source: 7, alt: "Map" }))[0].props.resizeMode, "cover");
  assert.throws(() => h.render(Image, { source: 7, alt: "Map", aspectRatio: 0 }), { name: "RangeError", message: /positive and finite/ });
});

test("qnx: Photo is a cover-cropped QNX Image with its placeholder", () => {
  const h = harness("qnx");
  const { Photo } = h.module("Photo");
  const tree = h.render(Photo, { image: { src: "https://example.test/p.jpg", placeholder: "https://example.test/p-blur.jpg" }, alt: "Storefront", fit: "contain" });
  assert.deepEqual(uris(tree), ["https://example.test/p-blur.jpg", "https://example.test/p.jpg"]);
  assert.deepEqual(pictures(tree).map(node => node.props.resizeMode), ["cover", "cover"]);
  assert.equal(tree.props.accessibilityLabel, "Storefront");
  assert.equal([...h.imports].some(name => /solito|expo-image/.test(name)), false);
});

test("the default build still draws through solito, so the two builds share only the frame", () => {
  const body = readFileSync(resolve(uiRoot, "src/components/content/Image.tsx"), "utf8");
  assert.match(body, /from "solito\/image"/);
  assert.match(body, /from "\.\/Image\.shared\.tsx"/);
  for (const file of ["Image.qnx.tsx", "Image.shared.tsx", "Photo.qnx.tsx"]) {
    assert.doesNotMatch(readFileSync(resolve(uiRoot, "src/components/content", file), "utf8"), /(?:from|import)\s*\(?\s*"[^"]*(?:solito|expo-image)/, file);
  }
});
