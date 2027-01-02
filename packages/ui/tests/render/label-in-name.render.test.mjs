import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname,resolve} from "node:path";
import {runInNewContext} from "node:vm";
import ts from "@typescript/typescript6";

// WCAG 2.5.3 Label in Name. A row or tab that shows its label as text is named
// by that text on the web: an aria-label beside a decorative initial, or a
// comma-joined label over two lines of text, does not contain the visible text
// as axe (label-content-name-mismatch) and speech input read it. Native screen
// readers keep the explicit accessibilityLabel, and a control that shows no
// label text (a collapsed rail or drawer) keeps it on every platform.
const src=resolve(dirname(fileURLToPath(import.meta.url)),"../../src/components");

function loader(os){
  let cursor=0;
  const slots=[];
  const element=(type,props,key)=>({type,props,key});
  const mocks={
    react:{
      useRef:v=>{const i=cursor++;return slots[i]??(slots[i]={current:v});},
      useEffect:()=>{cursor++;},useLayoutEffect:()=>{cursor++;},
      useCallback:fn=>{cursor++;return fn;},useMemo:fn=>{cursor++;return fn();},
      useSyncExternalStore:(_sub,get)=>{cursor++;return get();},useContext:ctx=>ctx?._value,
      createContext:v=>({_value:v,Provider:"Provider"}),
      Children:{toArray:c=>[c].flat().filter(x=>x!=null&&x!==false)},isValidElement:e=>!!e&&typeof e==="object"&&"props" in e,
    },
    "react/jsx-runtime":{jsx:element,jsxs:element,Fragment:"Fragment"},
    "react-native":{View:"View",Text:"Text",Pressable:"Pressable",ScrollView:"ScrollView",
      I18nManager:{isRTL:false},Platform:{OS:os,select:o=>o[os]??o.default},
      BackHandler:{addEventListener:()=>({remove(){}})},
      StyleSheet:{create:s=>s,hairlineWidth:1,flatten:s=>Array.isArray(s)?Object.assign({},...s.flat().filter(Boolean)):s}},
  };
  const cache=new Map();
  function load(path){
    if(cache.has(path))return cache.get(path);
    const exports={};
    cache.set(path,exports);
    const code=ts.transpileModule(readFileSync(path,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,
      target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,verbatimModuleSyntax:false}}).outputText;
    runInNewContext(code,{exports,globalThis,require:name=>mocks[name]??load(resolve(dirname(path),name))},{filename:path});
    return exports;
  }
  const expand=(node,depth=0)=>{
    if(Array.isArray(node))return node.map(n=>expand(n,depth));
    if(!node||typeof node!=="object"||!node.props)return node;
    if(typeof node.type==="function"&&depth<20)return expand(node.type(node.props),depth+1);
    return {...node,props:{...node.props,children:expand(node.props.children,depth)}};
  };
  return (file,name,props)=>{cursor=0;return expand(load(resolve(src,file))[name](props));};
}
// Host Pressables with the given role, in render order.
function pressables(node,role,out=[]){
  if(Array.isArray(node)){for(const n of node)pressables(n,role,out);return out;}
  if(!node||typeof node!=="object"||!node.props)return out;
  if(node.type==="Pressable"&&node.props.accessibilityRole===role)out.push(node);
  pressables(node.props.children,role,out);
  return out;
}
const text=node=>{
  if(Array.isArray(node))return node.map(text).join("");
  if(node==null||node===false)return "";
  if(typeof node!=="object")return String(node);
  if(node.props?.["aria-hidden"])return "";
  return text(node.props?.children);
};
const noop=()=>{};
const rows=["Heading","Quarterly infrastructure review"];

for(const os of ["ios","android","web"]){
  test(`${os}: a pressable ListItem is named by its title and supporting text`,()=>{
    const [row]=pressables(loader(os)("List.tsx","ListItem",{children:rows[0],supportingText:rows[1],onPress:noop,selected:true}),"button");
    if(os==="web"){
      assert.equal(row.props.accessibilityLabel,undefined);
      assert.equal(text(row),rows.join(""),"the row's own text names it");
      assert.equal(row.props["aria-current"],"true");
    }else assert.equal(row.props.accessibilityLabel,"Heading, Quarterly infrastructure review");
  });

  test(`${os}: an expanded NavigationRail tab is named by its visible label`,()=>{
    const render=loader(os);
    const items=[{id:"alpha",label:"Alpha",icon:"A"},{id:"help",label:"Help"}];
    const tabRole=os==="ios"?"button":"tab";
    const expanded=pressables(render("NavigationRail.tsx","NavigationRail",{items,selectedId:"alpha",onSelectionChange:noop,edge:"left"}),tabRole);
    assert.equal(expanded.length,2);
    for(const [i,tab] of expanded.entries()){
      assert.equal(tab.props.accessibilityLabel,os==="web"?undefined:items[i].label);
      assert.equal(text(tab),items[i].label,"the decorative icon stays hidden");
    }
    const collapsed=pressables(render("NavigationRail.tsx","NavigationRail",{items,selectedId:"alpha",onSelectionChange:noop,edge:"left",collapsed:true}),tabRole);
    assert.deepEqual(collapsed.map(tab=>tab.props.accessibilityLabel),["Alpha","Help"],"a collapsed rail shows no label text, so it keeps one");
  });

  test(`${os}: an expanded CollapsibleDrawer destination is named by its visible label`,()=>{
    const render=loader(os);
    const props={children:null,open:true,onOpenChange:noop,items:[{id:"inbox",label:"Inbox"},{id:"sent",label:"Sent"}],
      selectedId:"inbox",onSelectionChange:noop};
    const expanded=pressables(render("navigation/CollapsibleDrawer.tsx","CollapsibleDrawer",{...props,mode:"expanded"}),"button");
    const destinations=expanded.filter(p=>p.key==="inbox"||p.key==="sent");
    assert.equal(destinations.length,2);
    for(const [i,row] of destinations.entries()){
      assert.equal(row.props.accessibilityLabel,os==="web"?undefined:props.items[i].label);
      assert.equal(text(row),props.items[i].label,"the initial glyph is hidden from the name");
    }
    const compact=pressables(render("navigation/CollapsibleDrawer.tsx","CollapsibleDrawer",{...props,mode:"compact",open:false}),"button")
      .filter(p=>p.key==="inbox"||p.key==="sent");
    assert.deepEqual(compact.map(row=>row.props.accessibilityLabel),["Inbox","Sent"],"a compact pane shows only initials, so it keeps the label");
  });
}
