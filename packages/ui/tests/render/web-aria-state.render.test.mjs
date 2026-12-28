import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname,resolve} from "node:path";
import {runInNewContext} from "node:vm";
import ts from "@typescript/typescript6";
import * as sharedOverlays from "../../../core/src/overlays.ts";

// React Native Web 0.22 writes accessibilityState.selected, .checked and
// .expanded as aria-selected, aria-checked and aria-expanded on any role, and
// accessibilityValue as aria-value*. ARIA allows each only on some roles
// (axe-core's aria-allowed-attr rule fails a button with aria-selected). Each
// control renders here on a mocked web host and on a mocked iOS host; the web
// tree goes through the same mapping React Native Web applies, and every
// resulting attribute must be allowed for the element's role. iOS keeps the
// selected trait. This is a static check of host props, not a browser run.
const here=dirname(fileURLToPath(import.meta.url));
const src=resolve(here,"../../src/components");
const coreSrc=resolve(here,"../../../core/src");

function loader(os){
  let cursor=0;
  const slots=[];
  const element=(type,props,key)=>({type,props,key});
  const store=init=>{let value=init();return {getState:()=>value,setState:n=>{value={...value,...(typeof n==="function"?n(value):n)};},subscribe:()=>()=>{}};};
  const mocks={
    "@nyc-tron/core/overlays":sharedOverlays,
    react:{
      useRef:v=>{const i=cursor++;return slots[i]??(slots[i]={current:v});},
      useEffect:()=>{cursor++;},useLayoutEffect:()=>{cursor++;},
      useMemo:fn=>{cursor++;return fn();},useCallback:fn=>{cursor++;return fn;},
      useSyncExternalStore:(_sub,get)=>{cursor++;return get();},useId:()=>"id",use:ctx=>ctx?._value,useContext:ctx=>ctx?._value,
      useState:v=>{const i=cursor++;slots[i]??=[typeof v==="function"?v():v,()=>{}];return slots[i];},
      createContext:v=>({_value:v,Provider:"Provider"}),
      cloneElement:(el,extra)=>({...el,props:{...el.props,...extra}}),
      Children:{only:c=>Array.isArray(c)?c[0]:c,toArray:c=>[c].flat(Infinity).filter(x=>x!=null&&x!==false),map:(c,fn)=>[c].flat(Infinity).filter(x=>x!=null&&x!==false).map(fn)},
      isValidElement:e=>!!e&&typeof e==="object"&&"props" in e,
    },
    "react/jsx-runtime":{jsx:element,jsxs:element,Fragment:"Fragment"},
    "react-native":{View:"View",Text:"Text",Pressable:"Pressable",TextInput:"TextInput",ScrollView:"ScrollView",Modal:"Modal",
      ActivityIndicator:"ActivityIndicator",BackHandler:{addEventListener:()=>({remove(){}})},
      I18nManager:{isRTL:false},Platform:{OS:os,select:o=>o[os]??o.default},useWindowDimensions:()=>({width:1024,height:768}),
      PanResponder:{create:()=>({panHandlers:{}})},AccessibilityInfo:{sendAccessibilityEvent(){}},
      StyleSheet:{create:s=>s,hairlineWidth:1,flatten:s=>Array.isArray(s)?Object.assign({},...s.flat(Infinity).filter(Boolean)):s??{}}},
    "react-native-gesture-handler":{GestureDetector:"GestureDetector",usePanGesture:o=>o,useTapGesture:o=>o,useCompetingGestures:(...g)=>g},
    "zustand/vanilla":{createStore:store},
    zustand:{useStore:(s,sel)=>sel?sel(s.getState()):s.getState()},
    "@nyc-tron/core/folds":{},
  };
  const cache=new Map();
  function load(path){
    if(cache.has(path))return cache.get(path);
    const exports={};
    cache.set(path,exports);
    const code=ts.transpileModule(readFileSync(path,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,
      target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,verbatimModuleSyntax:false}}).outputText;
    const require=name=>mocks[name]
      ??(name==="@nyc-tron/core/window-chrome"?load(resolve(coreSrc,"window-chrome.ts")):load(resolve(dirname(path),name)));
    runInNewContext(code,{exports,globalThis,AbortController,console,require},{filename:path});
    return exports;
  }
  const expand=(node,depth=0)=>{
    if(Array.isArray(node))return node.map(n=>expand(n,depth));
    if(!node||typeof node!=="object"||!node.props)return node;
    if(typeof node.type==="function"&&depth<40)return expand(node.type(node.props),depth+1);
    const children=typeof node.props.children==="function"?node.props.children({pressed:false,hovered:false}):node.props.children;
    return {...node,props:{...node.props,children:expand(children,depth)}};
  };
  const render=(file,name,props)=>{cursor=0;return expand(load(resolve(src,file))[name](props));};
  render.module=file=>load(resolve(src,file));
  return render;
}

// WAI-ARIA 1.2 roles allowed to carry each state attribute (required ones
// included), as axe-core 4.14's standards table lists them.
const allowed={
  "aria-selected":new Set(["columnheader","gridcell","option","row","rowheader","tab","treeitem"]),
  "aria-checked":new Set(["checkbox","menuitemcheckbox","menuitemradio","option","radio","switch","treeitem"]),
  "aria-pressed":new Set(["button"]),
  "aria-valuetext":new Set(["meter","progressbar","scrollbar","separator","slider","spinbutton"]),
  "aria-valuenow":new Set(["meter","progressbar","scrollbar","separator","slider","spinbutton"]),
};
const noExpanded=new Set([undefined,"option","presentation","radio","scrollbar","separator","slider","spinbutton","textbox"]);
// React Native Web's role resolution (propsToAriaRole).
const webRoleNames={adjustable:"slider",header:"heading",image:"img",summary:"region",none:"presentation",
  imagebutton:null,keyboardkey:null,label:null,text:null};
function webRole(props){
  const role=props.role||props.accessibilityRole;
  if(!role)return undefined;
  const mapped=webRoleNames[role];
  return mapped===null?undefined:mapped??role;
}
// The aria-* attributes React Native Web 0.22 writes for one host's props.
function webAria(props){
  const out={};
  for(const [k,v] of Object.entries(props))if(k.startsWith("aria-")&&v!=null)out[k]=v;
  const state=props.accessibilityState??{};
  for(const key of ["busy","checked","expanded","selected"])
    if(out["aria-"+key]==null&&state[key]!=null)out["aria-"+key]=state[key];
  const value=props.accessibilityValue??{};
  for(const key of ["max","min","now","text"])
    if(out["aria-value"+key]==null&&value[key]!=null)out["aria-value"+key]=value[key];
  return out;
}
function hosts(node,out=[]){
  if(Array.isArray(node)){for(const n of node)hosts(n,out);return out;}
  if(!node||typeof node!=="object"||!node.props)return out;
  if(typeof node.type==="string")out.push(node);
  hosts(node.props.children,out);
  return out;
}
function disallowed(tree){
  const problems=[];
  for(const host of hosts(tree)){
    const role=webRole(host.props);
    for(const [attr,value] of Object.entries(webAria(host.props))){
      const ok=attr==="aria-expanded"?!noExpanded.has(role)
        :attr==="aria-valuemin"||attr==="aria-valuemax"?allowed["aria-valuenow"].has(role)
        :allowed[attr]?allowed[attr].has(role):true;
      if(!ok)problems.push(`${host.type}[role=${role??"generic"}] ${attr}="${value}"`);
    }
  }
  return problems;
}
const find=(tree,predicate)=>hosts(tree).find(h=>predicate(h.props));
const named=(tree,label)=>find(tree,p=>p.accessibilityLabel===label||p["aria-label"]===label);

const noop=()=>{};
const chrome={windowId:"w",subscribe:()=>noop,getSnapshot:()=>({status:"open",focused:true,zoomed:true}),run:async()=>({status:"done"}),dispose:noop};
const tools=["Text","Line","Shape"].map(id=>({id,label:id,icon:"·"}));
const controls=[
  ["Button.tsx","Button",{title:"Remove Canal St",accessibilityState:{selected:true,checked:true},onPress:noop},"Remove Canal St"],
  ["IconButton.tsx","IconButton",{"aria-label":"Bold",icon:"B",selected:true,onPress:noop},"Bold"],
  ["List.tsx","ListItem",{children:"Union Square",selected:true,onPress:noop},"Union Square"],
  ["List.tsx","ListItem",{children:"Union Square",selected:true},undefined],
  ["navigation/CollapsibleDrawer.tsx","CollapsibleDrawer",{mode:"compact",open:true,onOpenChange:noop,title:"Mail",
    items:[{id:"inbox",label:"Inbox"},{id:"sent",label:"Sent"}],selectedId:"inbox",onSelectionChange:noop,children:"Detail"},"Inbox"],
  ["shell/ToolRail.tsx","ToolRail",{edge:"bottom",expanded:true,activeToolId:"Text",onSelectTool:noop,tools},"Text"],
  ["shell/PresetGallery.tsx","PresetGallery",{label:"Type presets",selectedId:"Bold",onSelect:noop,onFavoriteChange:noop,onFilterChange:noop,filter:"all",
    presets:["Light","Bold"].map(name=>({id:name,name,favorite:name==="Bold",preview:"Aa"}))},"Remove Bold from favorites"],
  ["shell/RibbonTabs.tsx","RibbonTabs",{activeTabId:"File",onTabChange:noop,onCommand:noop,tabs:[{id:"File",label:"File",groups:[{id:"g",label:"Text",
    commands:[{id:"bold",label:"Bold",kind:"button",pressed:true}]}]}]},"Bold"],
  ["shell/ContextualToolbar.tsx","ContextualToolbar",{label:"Text actions",selectionKind:"text",onAction:noop,
    items:[{id:"bold",label:"Bold",pressed:true}]},"Bold"],
  ["window/WindowTitleBar.tsx","WindowTitleBar",{chrome,title:"Trip report",controls:{kind:"drawn",layout:"windows"}},"Restore down"],
  ["data/RelationshipPicker.tsx","RelationshipPicker",{label:"Stations",options:[{id:"0",label:"Canal St"},{id:"1",label:"Union Square"}],
    selectedIds:["0"],onSelectionChange:noop,query:"",onQueryChange:noop},"Remove Canal St"],
];

for(const [file,name,props,label] of controls){
  test(`${name}${label?"":" (static)"} writes only role-allowed ARIA on web and keeps the selected trait on iOS`,()=>{
    const web=loader("web")(file,name,props);
    assert.ok(hosts(web).length>0,`${name} rendered no host`);
    assert.deepEqual(disallowed(web),[]);
    const ios=loader("ios")(file,name,props);
    const host=label?named(ios,label):find(ios,p=>p.accessibilityState);
    assert.ok(host,`${name}: no iOS host named ${label}`);
    const state=host.props.accessibilityState??{};
    assert.ok(state.selected===true||state.checked===true,`${name}: iOS lost the selected state`);
    assert.equal(host.props["aria-pressed"],undefined,`${name}: iOS got a web-only aria-pressed`);
  });
}

test("web marks the current or pressed item with the role's own ARIA state",()=>{
  const render=loader("web");
  const drawer=render(...controls[4].slice(0,3));
  // An open drawer names each destination from its visible label on the web.
  const destination=id=>hosts(drawer).find(h=>h.type==="Pressable"&&h.key===id);
  assert.equal(destination("inbox").props["aria-current"],"page");
  assert.equal(destination("sent").props["aria-current"],undefined);
  assert.equal(find(render("List.tsx","ListItem",{children:"Union Square",selected:true}),p=>"aria-current" in p).props["aria-current"],"true");
  assert.equal(named(render(...controls[5].slice(0,3)),"Text").props["aria-pressed"],true);
  assert.equal(named(render(...controls[1].slice(0,3)),"Bold").props["aria-pressed"],true);
  const maximize=named(render(...controls[9].slice(0,3)),"Restore down");
  assert.equal(maximize.props["aria-pressed"],true);
  assert.equal(maximize.props.accessibilityState.selected,undefined);
  // An action button carries no state it did not have before.
  const remove=named(render(...controls[10].slice(0,3)),"Remove Canal St");
  assert.equal(remove.props["aria-pressed"],undefined);
  assert.equal(remove.props.accessibilityState.selected,undefined);
});

test("accessibilityStateForRole keeps every state a role allows and passes native state through",()=>{
  const {accessibilityStateForRole:forRole}=loader("web").module("web-aria-state.ts");
  const all={selected:true,checked:"mixed",expanded:false,disabled:true,busy:false};
  assert.deepEqual({...forRole("button",all,"web")},{disabled:true,busy:false,expanded:false});
  assert.deepEqual({...forRole("tab",all,"web")},{disabled:true,busy:false,selected:true,expanded:false});
  assert.deepEqual({...forRole("option",all,"web")},{disabled:true,busy:false,selected:true,checked:"mixed"});
  assert.deepEqual({...forRole("checkbox",all,"web")},{disabled:true,busy:false,checked:"mixed",expanded:false});
  assert.deepEqual({...forRole("radio",all,"web")},{disabled:true,busy:false,checked:"mixed"});
  assert.deepEqual({...forRole("adjustable",all,"web")},{disabled:true,busy:false});
  assert.deepEqual({...forRole(undefined,all,"web")},{disabled:true,busy:false});
  assert.deepEqual({...forRole("text",all,"web")},{disabled:true,busy:false});
  for(const os of ["ios","android","qnx","macos","windows"])assert.equal(forRole("button",all,os),all);
  assert.equal(forRole("button",undefined,"web"),undefined);
});

test("DataTable gives a web sort button a description, not a value ARIA forbids on buttons",()=>{
  const source=readFileSync(resolve(src,"data/DataTable.tsx"),"utf8");
  assert.doesNotMatch(source,/accessibilityValue=\{\{ text: sortValue/);
  assert.match(source,/Platform\.OS === "web"\s*\? \{ "aria-description": sortValue\(dir\) \}\s*: \{ accessibilityValue: \{ text: sortValue\(dir\) \} \}/);
  assert.equal((source.match(/sortState\(/g)??[]).length,2,"both sort buttons use sortState");
});
