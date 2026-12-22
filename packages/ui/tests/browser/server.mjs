import {build} from "esbuild";
import {execFileSync} from "node:child_process";
import {existsSync,readdirSync,readFileSync} from "node:fs";
import {createServer} from "node:http";
import {dirname,resolve} from "node:path";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
import {publicSubpathFor,resolveBrowserExport} from "../../../../tooling/v2/public-subpath.mjs";

const here=dirname(fileURLToPath(import.meta.url));
const css=execFileSync(resolve(here,"node_modules/.bin/tailwindcss"),["-i",resolve(here,"theme.css")],{cwd:here,encoding:"utf8"});
// One bundle per fixture: fixture.tsx at "/", primitives.tsx at "/primitives",
// and each fixtures/<name>.tsx at "/<name>". The editor-control fixtures moved
// with the controls to Nitro Forge (packages/editor-controls/tests/browser).
const fixtures=[["",resolve(here,"fixture.tsx")],["primitives",resolve(here,"primitives.tsx")],
  ...readdirSync(resolve(here,"fixtures")).filter(f=>f.endsWith(".tsx")).map(f=>[f.slice(0,-4),resolve(here,"fixtures",f)])];
const uiRequire=createRequire(resolve(here,"../../package.json"));
const expoControlsRequire=createRequire(resolve(here,"../../../expo-controls/package.json"));
// UI_ACCEPTANCE_CONSUMER names a clean app that installed the packed release
// archives (tooling/v2/browser-consumer.mjs). Every @nyc-tron specifier then
// resolves to those installed bytes, and a fixture import of a source file
// under packages/ui/src/components becomes its public subpath. A fixture that
// reaches a module the package does not export fails the build.
const consumer=process.env.UI_ACCEPTANCE_CONSUMER?resolve(process.env.UI_ACCEPTANCE_CONSUMER):undefined;
const readJson=file=>JSON.parse(readFileSync(file,"utf8"));
const consumerResolve=specifier=>resolveBrowserExport(specifier,name=>resolve(consumer,"node_modules",name),readJson);
// Workspace mode: other @nyc-tron packages resolve from their workspace
// directories with the browser condition, as a web bundler would.
const workspaceDirs=new Map(readdirSync(resolve(here,"../../.."),{withFileTypes:true}).filter(entry=>entry.isDirectory())
  .map(entry=>resolve(here,"../../..",entry.name)).filter(dir=>existsSync(resolve(dir,"package.json")))
  .map(dir=>[readJson(resolve(dir,"package.json")).name,dir]));
const workspaceResolve=specifier=>resolveBrowserExport(specifier,name=>{const dir=workspaceDirs.get(name);if(!dir)throw new Error(`No workspace package ${name}`);return dir;},readJson);
const uiSource=resolve(here,"../../src/components")+"/";
const consumerUiExports=consumer?JSON.parse(readFileSync(resolve(consumer,"node_modules/@nyc-tron/ui/package.json"),"utf8")).exports:undefined;
const publicSubpath=file=>{
  const specifier=publicSubpathFor("src/components/"+file.slice(uiSource.length),consumerUiExports);
  if(!specifier)throw new Error(`Fixture imports ${file}, which no @nyc-tron/ui export is built from`);
  return specifier;
};
const bundleOf=entry=>build({
  plugins:[{name:"public-ui-exports",setup(builder){
    if(entry===resolve(here,"fixtures/split-navigation.tsx")){
      builder.onResolve({filter:/^(?:expo-router(?:\/unstable-split-view)?|expo-screen-orientation|react-native-screens|react-native-safe-area-context)$/},
        ()=>({path:resolve(here,"split-peers.tsx")}));
    }
    builder.onResolve({filter:/^react-native\/(?:asset-registry|Libraries\/Image\/AssetRegistry)$/},args=>({path:args.path,external:true}));
    if(consumer){
      builder.onResolve({filter:/^@nyc-tron\//},args=>({path:consumerResolve(args.path)}));
      builder.onResolve({filter:/src\/components\//},args=>{
        if(!args.importer.startsWith(here+"/")||args.importer.includes("/node_modules/"))return undefined;
        const file=resolve(dirname(args.importer),args.path);
        return file.startsWith(uiSource)?{path:consumerResolve(publicSubpath(file))}:undefined;
      });
    }
    builder.onResolve({filter:/^@nyc-tron\/ui(?:\/|$)/},args=>({path:uiRequire.resolve(args.path)}));
    builder.onResolve({filter:/^@nyc-tron\/expo-controls(?:\/|$)/},args=>({path:expoControlsRequire.resolve(args.path)}));
    builder.onResolve({filter:/^@nyc-tron\/(?:native-controls|native-charts|native-navigation|panes|reserved-regions|icons|spatial|core)(?:\/|$)/},args=>({path:workspaceResolve(args.path)}));
  }}],entryPoints:[entry],bundle:true,write:false,
  format:"iife",jsx:"automatic",platform:"browser",
  // Match web-aware consumers when a package ships platform file siblings.
  resolveExtensions:[".web.tsx",".web.ts",".web.jsx",".web.js",".tsx",".ts",".jsx",".js",".json"],
  // Pin one React and one zustand: the component sources sit in packages/ui,
  // whose own node_modules (after a workspace install) would otherwise win.
  alias:{"react-native":resolve(here,"rn-shim.tsx"),
    "react-native-gesture-handler":resolve(here,"../../node_modules/react-native-gesture-handler"),
    react:resolve(here,"node_modules/react"),"react-dom":resolve(here,"node_modules/react-dom"),
    zustand:resolve(here,"node_modules/zustand"),
    // Uniwind's web ScopedTheme, reproduced (see uniwind-shim.tsx).
    uniwind:resolve(here,"uniwind-shim.tsx"),
    // NativeSeekBar renders @expo/ui's universal web build (plain RN Views).
    "@expo/ui":resolve(here,"node_modules/@expo/ui/build/universal/index.js")},
  nodePaths:[resolve(here,"node_modules")],
  define:{'process.env':'{}',global:"globalThis","process.env.NODE_ENV":'"development"',__DEV__:"true"}});
const entries=new Map(fixtures),bundles=new Map();
// A targeted run should compile its own fixtures, not every unrelated native/GPU example.
const bundleFor=name=>{
  if(!bundles.has(name))bundles.set(name,bundleOf(entries.get(name)).then(result=>result.outputFiles[0].contents).catch(error=>{bundles.delete(name);throw error;}));
  return bundles.get(name);
};
// Only the test document bootstrap is HTML. The rendered UI is React Native components.
const doc=script=>'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>UI acceptance</title><link rel="stylesheet" href="/theme.css"></head><body><div id="root" style="min-height:100vh;display:flex"></div><script src="'+script+'"></script></body></html>';
createServer(async(req,res)=>{
 try{
  const path=(req.url??"/").split("?")[0];
  const name=path.slice(1);
  if(path==="/decoder.webm"){res.writeHead(200,{"Content-Type":"video/webm"});res.end(readFileSync(resolve(here,"../../../platform-services/tests/fixtures/decoder.webm")));}
  else if(path==="/bundle.js"){const script=await bundleFor("");res.writeHead(200,{"Content-Type":"text/javascript"});res.end(script);}
  else if(name.endsWith(".js")&&entries.has(name.slice(0,-3))){const script=await bundleFor(name.slice(0,-3));res.writeHead(200,{"Content-Type":"text/javascript"});res.end(script);}
  else if(path==="/theme.css"){res.writeHead(200,{"Content-Type":"text/css"});res.end(css);}
  else if(entries.has(name)){res.writeHead(200,{"Content-Type":"text/html"});res.end(doc(name?"/"+name+".js":"/bundle.js"));}
  else{res.writeHead(404);res.end();}
 }catch(error){console.error(error);if(!res.headersSent)res.writeHead(500,{"Content-Type":"text/plain"});res.end("Fixture could not be built");}
}).listen(Number(process.env.UI_ACCEPTANCE_PORT??4179),"127.0.0.1");
