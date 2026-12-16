import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";
const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const read=path=>readFileSync(resolve(root,path),"utf8");
const manifest=JSON.parse(read("package.json"));

test("every native view has a browser build behind the browser condition",()=>{
 for(const [key,web] of [[".","index.web"],["./ArcKnob","ArcKnob.web"],["./XYPad","XYPad.web"],["./DisplayP3DiscLayer","DisplayP3DiscLayer.web"],["./NativeVideoPlayer","NativeVideoPlayer.web"],["./NativePointerInput","NativePointerInput.web"]]){
  assert.equal(manifest.exports[key].browser,`./dist/${web}.js`,key);
  assert.notEqual(manifest.exports[key]["react-native"],manifest.exports[key].browser,key);
 }
 assert.equal(manifest.peerDependenciesMeta["@nyc-tron/ui"].optional,true);
});
test("browser builds never load the Expo native views",()=>{
 for(const file of ["ArcKnob.web.tsx","XYPad.web.tsx","DisplayP3DiscLayer.web.tsx","NativeVideoPlayer.web.tsx","index.web.ts"]){
  const body=read("src/"+file);
  assert.doesNotMatch(body,/requireNativeView|from ["']expo["']|@expo\/ui/,file);
 }
});
test("browser builds compose NYC-Tron owners and keep the native contracts",()=>{
 assert.match(read("src/ArcKnob.web.tsx"),/@nyc-tron\/ui\/components\/shell\/RotaryKnob/);
 assert.match(read("src/XYPad.web.tsx"),/@nyc-tron\/ui\/components\/shell\/SliderField/);
 assert.match(read("src/XYPad.web.tsx"),/1 - event\.nativeEvent\.locationY/);
 assert.match(read("src/DisplayP3DiscLayer.web.tsx"),/conic-gradient\(in display-p3/);
 const video=read("src/NativeVideoPlayer.web.tsx");
 assert.match(video,/assertVideoRequest/);
 for(const status of ["loading","ready","playing","paused","ended","error"])assert.ok(video.includes(`"${status}"`),status);
 assert.match(read("src/NativeVideoPlayer.tsx"),/assertVideoRequest/);
});
