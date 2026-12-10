import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import ts from "@typescript/typescript6";
import * as model from "../../src/components/overlays/dialog-model.ts";

const file=new URL("../../src/components/overlays/Dialog.native.tsx",import.meta.url);
const source=ts.transpileModule(readFileSync(file,"utf8"),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX},
}).outputText;

function render(os,props){
  const jsx=(type,props)=>({type,props});
  const modules={
    "react":{useLayoutEffect:fn=>fn(),useRef:current=>({current})},
    "react/jsx-runtime":{jsx,jsxs:jsx},
    "react-native":{Platform:{OS:os},ScrollView:"ScrollView",Text:"Text",View:"View",
      useWindowDimensions:()=>({width:390,height:844})},
    "@expo/ui":{BottomSheet:"SwiftUIBottomSheet",Host:"ExpoHost",RNHostView:"RNHostView"},
    "@expo/ui/swift-ui/modifiers":{interactiveDismissDisabled:value=>value},
    "@expo/ui/jetpack-compose":{BasicAlertDialog:"ComposeAlert",RNHostView:"ComposeHostView"},
    "./Dialog.web.tsx":{Dialog:"KitDialog"},
    "./dialog-model.ts":model,
    "../Button.tsx":{Button:"Button"},
    "../styles.ts":{joinClasses:(...values)=>values.filter(Boolean).join(" ")},
  };
  const exports={};
  runInNewContext(source,{exports,require:name=>{assert.ok(modules[name],name);return modules[name];}},{filename:file.pathname});
  const native=exports.Dialog(props);
  return native.type(native.props);
}

function find(node,predicate){
  if(!node||typeof node!=="object")return undefined;
  if(predicate(node))return node;
  for(const child of [node.props?.children].flat(Infinity)){
    const match=find(child,predicate);
    if(match)return match;
  }
}

for(const os of ["ios","android"]){
  test(`${os} dialog names an accessible heading anchor without grouping its actions`,()=>{
    const actions=[];
    const own={open:true,showCloseButton:true,testID:"settings",
      onDismiss:reason=>actions.push(reason),onOpenChange:open=>actions.push(open)};
    const tree=render(os,{...own,accessibilityLabel:"Document settings"});
    const panel=find(tree,node=>node.props.testID==="settings");
    assert.equal(panel.props.accessibilityViewIsModal,true);
    assert.notEqual(panel.props.accessible,true);
    const anchor=find(panel,node=>node.props.accessibilityLabel==="Document settings");
    assert.equal(anchor.type,"View");
    assert.equal(anchor.props.accessible,true);
    assert.equal(anchor.props.accessibilityRole,"header");
    assert.equal(anchor.props.collapsable,false);
    assert.equal(anchor.props.children,undefined);
    assert.equal(anchor.props.accessibilityElementsHidden,undefined);
    const button=find(panel,node=>node.type==="Button");
    assert.equal(button.props.title,"Close");
    button.props.onPress();
    assert.deepEqual(actions,["action",false]);
    const visible=render(os,{...own,title:"Shown title",accessibilityLabel:"Different name"});
    const heading=find(visible,node=>node.props.accessibilityRole==="header");
    assert.equal(heading.type,"Text");
    assert.equal(heading.props.children,"Shown title");
    assert.equal(heading.props.accessibilityLabel,"Different name");
  });
}
