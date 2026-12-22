import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "@typescript/typescript6";
import * as navigationModel from "../src/navigation-model.ts";

const path=new URL("../src/NativeNavigationRail.native.tsx",import.meta.url);
const compile=ts.transpileModule(readFileSync(path,"utf8"),{compilerOptions:{
 module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,
}}).outputText;
const node=(type,props)=>({type,props});
const mocks={
 "@expo/ui":{Host:"Host"},
 "react-native":{Platform:{OS:"android"}},
 expo:{requireOptionalNativeModule:name=>name==="NYCTronNavigation"?{}:null,requireNativeView:()=>"TronNavigationRailView"},
 "react/jsx-runtime":{jsx:node},
 "./navigation-model.js":navigationModel,
};
const exports={};
runInNewContext(compile,{exports,require:key=>mocks[key]},{filename:path.pathname});
const bridge=(colors={})=>exports.NativeNavigationRail({
 items:[{id:"home",label:"Home"}],selectedId:"home",onSelectionChange:()=>{},...colors,
}).props.children.props;

test("native indicator defaults are resolved by the renderer, not encoded in CSS RGBA order",()=>{
 const props=bridge({activeColor:"#B2A7FF"});
 assert.equal(props.activeColor,"#B2A7FF");
 assert.equal(Object.hasOwn(props,"indicatorColor"),false);
 assert.equal(navigationModel.defaultIndicatorColor("#B2A7FF"),"#B2A7FF26","the browser still receives its CSS form");
 const android=readFileSync(new URL("../android/src/main/java/com/nyctron/navigation/TronNavigationRailView.kt",import.meta.url),"utf8");
 assert.match(android,/themedColor\(props\.indicatorColor, accent\.copy\(alpha = \.15f\)\)/);
});

test("the native bridge still forwards explicitly authored indicator and theme colors",()=>{
 const colors={activeColor:"#B2A7FF",foregroundColor:"#332244",backgroundColor:"#D8E3D4",indicatorColor:"#B0AEC1"};
 const props=bridge(colors);
 for(const [name,value] of Object.entries(colors))assert.equal(props[name],value);
});
