import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import ts from "@typescript/typescript6";
import * as model from "../../src/components/overlays/sheet-model.ts";

const file=new URL("../../src/components/overlays/Sheet.ios.tsx",import.meta.url);
const source=ts.transpileModule(readFileSync(file,"utf8"),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX},
}).outputText;

test("iOS bounds scrollable content to the presented sheet across resizes and reopening",()=>{
  const jsx=(type,props)=>({type,props});
  let generation=1,slot=0;
  const stores=[];
  const modules={
    "react/jsx-runtime":{jsx,jsxs:jsx},
    "react-native":{useWindowDimensions:()=>({width:466,height:678})},
    "@expo/ui":{Host:"Host"},
    "@expo/ui/swift-ui":{BottomSheet:"BottomSheet",Group:"Group",RNHostView:"RNHostView"},
    "@expo/ui/swift-ui/modifiers":{
      frame:v=>v,onGeometryChange:resize=>({resize}),interactiveDismissDisabled:v=>v,
      presentationDetents:v=>v,presentationDragIndicator:v=>v,
    },
    "./sheet-model.ts":model,
    // No TronThemeProvider: the theme target is the 44pt default.
    "../theme/theme-context.ts":{useTargetSize:()=>44},
    "./Sheet.shared.tsx":{
      SheetSurface:"SheetSurface",
      useSheet:props=>({visible:true,snaps:props.snapPoints,index:0,commands:{}}),
      useSheetPresentation:()=>{
        const captured=generation;
        return {generation,phase:"presented",isPresented:()=>generation===captured};
      },
    },
    "../useLocalStore.ts":{useLocalStore:init=>{
      const i=slot++;
      if(!(i in stores))stores[i]=init();
      return [stores[i],{set:fn=>stores[i]=fn(stores[i])}];
    }},
  };
  const exports={};
  runInNewContext(source,{exports,require:name=>modules[name]},{filename:file.pathname});
  function render(props={snapPoints:["half","full"]}){
    slot=0;
    const group=exports.Sheet(props).props.children.props.children;
    const surface=group.props.children.props.children.props.props;
    return {resize:group.props.modifiers.find(m=>m?.resize)?.resize,style:surface.style?.at(-1)};
  }
  const {resize,style}=render();
  assert.equal(style.height,339);
  for(const height of [312,650,284,650]){
    resize({width:430,height});
    assert.equal(render().style.height,height);
    assert.equal(render().style.width,430);
  }
  for(const height of [0,-1,NaN,Infinity])resize({width:430,height});
  assert.equal(render().style.height,650);
  generation++;
  resize({width:400,height:200});
  assert.equal(render().style.height,339);
  assert.equal(render({}).resize,undefined);
  assert.equal(render({}).style,undefined);
});
