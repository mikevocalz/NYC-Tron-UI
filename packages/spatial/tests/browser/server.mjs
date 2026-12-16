// Serves one page: fixture.tsx bundled with esbuild through React Native Web,
// styled by Tailwind v4 from the reference tokens. The spatial sources, the
// shared contract and the UI Button are bundled from the workspace sources.
import {build} from "esbuild";
import {execFileSync} from "node:child_process";
import {createServer} from "node:http";
import {dirname,resolve} from "node:path";
import {fileURLToPath} from "node:url";

const here=dirname(fileURLToPath(import.meta.url));
const packages=resolve(here,"../../..");
const css=execFileSync(resolve(here,"node_modules/.bin/tailwindcss"),["-i",resolve(here,"theme.css")],{cwd:here,encoding:"utf8"});
const bundle=build({
  plugins:[{name:"workspace-sources",setup(builder){
    builder.onResolve({filter:/^@nyc-tron\/core\/spatial-provider$/},()=>({path:resolve(packages,"core/src/spatial-provider.ts")}));
    builder.onResolve({filter:/^@nyc-tron\/ui\/components\/Button$/},()=>({path:resolve(packages,"ui/src/components/Button.tsx")}));
  }}],
  entryPoints:[resolve(here,"fixture.tsx")],bundle:true,write:false,format:"iife",jsx:"automatic",platform:"browser",
  resolveExtensions:[".web.tsx",".web.ts",".tsx",".ts",".jsx",".js",".json"],
  alias:{"react-native":resolve(here,"rn-shim.tsx"),react:resolve(here,"node_modules/react"),
    "react-dom":resolve(here,"node_modules/react-dom"),zustand:resolve(here,"node_modules/zustand")},
  nodePaths:[resolve(here,"node_modules")],
  define:{global:"globalThis","process.env.NODE_ENV":'"development"',__DEV__:"true"}
}).then(r=>r.outputFiles[0].contents);
const doc='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Spatial entry</title><link rel="stylesheet" href="/theme.css"></head><body><div id="root" style="min-height:100vh;display:flex"></div><script src="/bundle.js"></script></body></html>';
createServer(async(req,res)=>{
  try{
    const path=(req.url??"/").split("?")[0];
    if(path==="/bundle.js"){res.writeHead(200,{"Content-Type":"text/javascript"});res.end(await bundle);}
    else if(path==="/theme.css"){res.writeHead(200,{"Content-Type":"text/css"});res.end(css);}
    else if(path==="/"){res.writeHead(200,{"Content-Type":"text/html"});res.end(doc);}
    else{res.writeHead(404);res.end();}
  }catch(error){console.error(error);if(!res.headersSent)res.writeHead(500);res.end("Fixture could not be built");}
}).listen(Number(process.env.SPATIAL_ACCEPTANCE_PORT??4189),"127.0.0.1");
