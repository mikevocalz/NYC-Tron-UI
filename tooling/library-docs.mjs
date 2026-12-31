import { samples } from '../website/src/samples.mjs';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createPropsReader } from '../website/props.mjs';
import {isMainModule} from './library-components.mjs';
import { createRequire } from 'node:module';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const require=createRequire(join(root,'website/package.json'));
const ts=require('@typescript/typescript6');
const json=p=>JSON.parse(readFileSync(join(root,p),'utf8'));
const snapshots=new Map(['docs/api-signatures.json','docs/api-signatures-windows.json','docs/api-signatures-macos.json'].map(p=>[p,json(p)]));
const parsed=new Map();
const propsReaders=new Map([...snapshots].map(([path,snapshot])=>[path,createPropsReader(snapshot)]));
function record(snapshot,id){return snapshot.declarations[id]??snapshot.externalTypes[id];}
function nodes(snapshot,id){const key=id; if(!parsed.has(key)){const r=record(snapshot,id); parsed.set(key,r?ts.createSourceFile(id,r.signatures.join('\n'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TS):undefined);}return parsed.get(key);}
function reference(snapshot,name,from){name=name.replace(/^typeof /,'').split('.').at(-1);const r=record(snapshot,from);const refs=(r?.references??[]).filter(k=>k.endsWith('#'+name));if(refs.length===1)return refs[0];const same=from.slice(0,from.lastIndexOf('#')+1)+name;if(record(snapshot,same))return same;let matches=Object.keys({...snapshot.declarations,...snapshot.externalTypes}).filter(k=>k.endsWith('#'+name));const prefix=from.slice(0,from.indexOf('/'));const scoped=matches.filter(k=>k.startsWith(prefix+'/'));if(scoped.length)matches=scoped;if(matches.length===1)return matches[0];if(matches.length&&matches.every(k=>JSON.stringify(record(snapshot,k)?.signatures)===JSON.stringify(record(snapshot,matches[0])?.signatures)))return matches[0];return undefined;}
function members(snapshot,node,from,seen=new Set(), substitutions={}){
 if(!node)return{props:[],inherited:[]};const source=node.getSourceFile();const text=n=>n.getText(source);const typeText=n=>{let s=text(n);for(const[k,v]of Object.entries(substitutions))s=s.replace(new RegExp('\\b'+k+'\\b','g'),v);return s;};
 if(ts.isParenthesizedTypeNode(node))return members(snapshot,node.type,from,seen,substitutions);
 if(ts.isTypeLiteralNode(node)||ts.isInterfaceDeclaration(node)){
  let result={props:[],inherited:[]};for(const heritage of node.heritageClauses??[])for(const parent of heritage.types){const sf=ts.createSourceFile('heritage.ts','type P = '+text(parent)+';',ts.ScriptTarget.Latest,true);const a=members(snapshot,sf.statements[0].type,from,seen,substitutions);result.props.push(...a.props);result.inherited.push(...a.inherited);}
  for(const p of node.members){if(!p.name||!(ts.isPropertySignature(p)||ts.isMethodSignature(p)))continue;result.props.push({name:p.name.getText(source).replace(/^['"]|['"]$/g,''),type:ts.isMethodSignature(p)?'('+p.parameters.map(a=>a.getText(source)).join(', ')+') => '+(p.type?typeText(p.type):'void'):p.type?typeText(p.type):'unknown',required:!p.questionToken,source:from,default:null});}return result;
 }
 if(ts.isIntersectionTypeNode(node)||ts.isUnionTypeNode(node)){const items=node.types.map(n=>members(snapshot,n,from,new Set(seen),substitutions));const props=items.flatMap(r=>r.props);if(ts.isUnionTypeNode(node))for(const p of props)p.variant=true;return{props,inherited:items.flatMap(r=>r.inherited)};}
 if(ts.isTypeReferenceNode(node)||ts.isExpressionWithTypeArguments(node)){
  const name=(node.typeName??node.expression).getText(source);const short=name.split('.').at(-1);const args=node.typeArguments??[];
  if(['Readonly','Partial','Required','Omit','Pick'].includes(short)&&args[0]){const a=members(snapshot,args[0],from,seen,substitutions);const keys=args[1]?typeText(args[1]).split('|').map(k=>k.trim().replace(/^['"]|['"]$/g,'')):[];if(short==='Omit')a.props=a.props.filter(p=>!keys.includes(p.name));if(short==='Pick')a.props=a.props.filter(p=>keys.includes(p.name));if(short==='Partial')a.props=a.props.map(p=>({...p,required:false}));if(short==='Required')a.props=a.props.map(p=>({...p,required:true}));return a;}
  const target=reference(snapshot,name,from);if(!target||seen.has(target))return{props:[],inherited:[{type:typeText(node),source:target??from,reason:target?'recursive contract':'external or generic contract retained verbatim'}]};
  const sf=nodes(snapshot,target);const statement=sf?.statements.find(n=>ts.isInterfaceDeclaration(n)||ts.isTypeAliasDeclaration(n));if(!statement)return{props:[],inherited:[{type:typeText(node),source:target,reason:'see linked declaration'}]};const next=new Set(seen);next.add(target);const substitutions2={...substitutions};for(const[p,i]of(statement.typeParameters??[]).map((p,i)=>[p,i]))if(args[i])substitutions2[p.name.text]=typeText(args[i]);return members(snapshot,ts.isTypeAliasDeclaration(statement)?statement.type:statement,target,next,substitutions2);
 }return{props:[],inherited:[{type:typeText(node),source:from,reason:'conditional/indexed contract retained verbatim'}]};
}
function parameterType(snapshot,id,seen=new Set()){
 if(seen.has(id))return undefined;seen.add(id);const sf=nodes(snapshot,id);if(!sf)return undefined;
 for(const st of sf.statements){if(ts.isFunctionDeclaration(st)&&st.parameters[0]?.type)return{node:st.parameters[0].type,id};if(ts.isVariableStatement(st))for(const v of st.declarationList.declarations){if(v.type){const found=callType(v.type);if(found)return found;}}}
 function callType(n){if(ts.isFunctionTypeNode(n)&&n.parameters[0]?.type)return{node:n.parameters[0].type,id};if(ts.isTypeQueryNode(n)){const target=reference(snapshot,n.exprName.getText(sf),id);if(target)return parameterType(snapshot,target,seen);}if(ts.isIntersectionTypeNode(n)){for(const part of n.types){const p=callType(part);if(p)return p;}}if(ts.isTypeReferenceNode(n)){const name=n.typeName.getText(sf).split('.').at(-1);if(['FC','FunctionComponent','ComponentType','ForwardRefExoticComponent','Provider'].includes(name)&&n.typeArguments?.[0])return{node:n.typeArguments[0],id};if(name==='Context'&&n.typeArguments?.[0]){const s=ts.createSourceFile('provider.ts',`type P = { value: ${n.typeArguments[0].getText(sf)}; children?: React.ReactNode };`,ts.ScriptTarget.Latest,true);return{node:s.statements[0].type,id};}}return undefined;}
 return undefined;
}
function docsFor(c){const variants=c.variants.map(v=>{const snapshot=snapshots.get(v.snapshot);const p=parameterType(snapshot,v.declarationIdentity);const result=p?members(snapshot,p.node,p.id):{props:[],inherited:[{type:'See declaration',source:v.declarationIdentity,reason:'component has a construct or generic signature'}]};const semantic=propsReaders.get(v.snapshot)(v.declarationIdentity);const combined=semantic.length?[...result.props,...semantic]:result.props;const map=new Map();for(const row of combined){const old=map.get(row.name);if(!old)map.set(row.name,row);else if(semantic.length)map.set(row.name,{...row,source:old.source});else if(old.type!==row.type)map.set(row.name,{...old,type:old.type+' | '+row.type,variant:true,required:old.required&&row.required});}return{...v,props:[...map.values()].sort((a,b)=>a.name.localeCompare(b.name,'en')),inherited:result.inherited,signatures:record(snapshot,v.declarationIdentity)?.signatures??[]};});return{...c,slug:c.package.replace('@nyc-tron/','')+'-'+c.symbol.toLowerCase()+'-'+createHash('sha256').update(c.id).digest('hex').slice(0,10),description:`${c.symbol} is a general component exported by ${c.package}. Its public contract is shown below; the consuming app owns its appearance and state.`,documentation:variants,accessibility:{notes:accessibilityNotes(c)},example:example(c,variants[0])};}
function accessibilityNotes(c){const rows=c.variants.flatMap(v=>record(snapshots.get(v.snapshot),v.declarationIdentity)?.signatures??[]);const names=c.symbol.toLowerCase();const notes=['Provide a meaningful accessible name for interactive content. Preserve focus order, text scaling and reduced-motion preferences.','The platform table records measured support, not screen-reader speech or physical input acceptance.'];const packageDir=c.package==='@nyc-tron/windows-fluent-fabric'?'packages/windows-fluent/rnw-fabric':c.package==='@nyc-tron/macos-appkit'?'packages/macos-appkit/spark':'packages/'+c.package.replace('@nyc-tron/','');const roles=new Set();for(const id of c.declarationIdentities){const fragment=id.split('/dist/')[1]?.split('#')[0]?.replace(/\.d\.ts$/,'');if(!fragment)continue;for(const ext of['.tsx','.ts','.web.tsx','.native.tsx']){const file=join(root,packageDir,'src',fragment+ext);if(existsSync(file)){const source=readFileSync(file,'utf8');for(const m of source.matchAll(/(?:accessibilityRole|role)=["']([^"']+)["']/g))roles.add(m[1]);}}}if(roles.size)notes.push('Source-declared roles: '+[...roles].sort().join(', ')+'. Verify the active role, name and value in the mounted host; source inspection is not assistive-technology output.');if(/button|tab|rail|menu|select|toolbar/.test(names))notes.push('Exercise keyboard focus, activation, disabled state and Escape/dismissal in the consuming app.');if(/field|input|picker|slider|knob|scrub|fader/.test(names))notes.push('Keep the visible label associated with the control. Announce value and validation changes; offer a keyboard or non-drag alternative.');if(/image|icon|glyph/.test(names))notes.push('Mark decorative graphics hidden; give meaningful graphics an accessible text alternative.');return notes;}
function sampleKeys(snapshot,node,from,seen=new Set()){
 if(!node)return[];const source=node.getSourceFile();if(ts.isLiteralTypeNode(node)&&ts.isStringLiteral(node.literal))return[JSON.stringify(node.literal.text)];if(ts.isUnionTypeNode(node)||ts.isTupleTypeNode(node))return(node.types??node.elements).flatMap(n=>sampleKeys(snapshot,n,from,seen));if(ts.isTypeOperatorNode(node))return sampleKeys(snapshot,node.type,from,seen);if(ts.isIndexedAccessTypeNode(node))return sampleKeys(snapshot,node.objectType,from,seen);let name=ts.isTypeReferenceNode(node)?node.typeName.getText(source):ts.isTypeQueryNode(node)?node.exprName.getText(source):undefined;if(!name)return[];const id=reference(snapshot,name,from);if(!id||seen.has(id))return[];const next=new Set(seen);next.add(id);const sf=nodes(snapshot,id);for(const st of sf?.statements??[]){if(ts.isTypeAliasDeclaration(st))return sampleKeys(snapshot,st.type,id,next);if(ts.isVariableStatement(st))for(const d of st.declarationList.declarations)if(d.type)return sampleKeys(snapshot,d.type,id,next);}return[];
}
function sampleValue(snapshot,type,name,from,depth=0,stack=new Set()){
 const sf=ts.createSourceFile('sample.ts','type P = '+type+';',ts.ScriptTarget.Latest,true);const n=sf.statements[0]?.type;
 const unknown=why=>({code:'null',limitations:[{prop:name,type,note:why}]});
 const render=node=>{if(!node)return unknown('Supply this application-specific value.');const text=node.getText(sf);if(ts.isParenthesizedTypeNode(node)||ts.isTypeOperatorNode(node))return render(node.type);
 if(ts.isNamedTupleMember(node))return render(node.type);
 if(ts.isImportTypeNode(node)&&node.qualifier)return sampleValue(snapshot,node.qualifier.getText(sf),name,from,depth+1,stack);
 if(ts.isIndexedAccessTypeNode(node)){const object=members(snapshot,node.objectType,from);const key=node.indexType.getText(sf).replace(/^['"]|['"]$/g,'');const prop=object.props.find(p=>p.name===key);if(prop)return sampleValue(snapshot,prop.type,name,prop.source,depth+1,stack);return unknown('Supply the indexed application value '+text);}
 if(ts.isLiteralTypeNode(node))return{code:node.literal.getText(sf),limitations:[]};
 if(ts.isUnionTypeNode(node)){if(node.types.some(t=>t.kind===ts.SyntaxKind.NullKeyword||ts.isLiteralTypeNode(t)&&t.literal.kind===ts.SyntaxKind.NullKeyword))return{code:'null',limitations:[]};const first=node.types.find(t=>![ts.SyntaxKind.UndefinedKeyword,ts.SyntaxKind.NeverKeyword].includes(t.kind));return render(first);}
 if(node.kind===ts.SyntaxKind.StringKeyword)return{code:JSON.stringify(/label|title|name/i.test(name)?'Example':/id|key/i.test(name)?'example':'sample'),limitations:[]};
 if(node.kind===ts.SyntaxKind.NumberKeyword)return{code:/width/i.test(name)?'240':/height/i.test(name)?'160':/max|duration|total|count|length/i.test(name)?'100':/min|offset|start|index/i.test(name)?'0':'1',limitations:[]};
 if(node.kind===ts.SyntaxKind.BooleanKeyword)return{code:'false',limitations:[]};if(node.kind===ts.SyntaxKind.VoidKeyword||node.kind===ts.SyntaxKind.UndefinedKeyword)return{code:'undefined',limitations:[]};if(node.kind===ts.SyntaxKind.UnknownKeyword||node.kind===ts.SyntaxKind.AnyKeyword)return{code:'null',limitations:[]};
 if(ts.isArrayTypeNode(node))return{code:'[]',limitations:[]};if(ts.isTupleTypeNode(node)){const rows=node.elements.map((t,i)=>sampleValue(snapshot,(ts.isNamedTupleMember(t)?t.type:t).getText(sf),name+'['+i+']',from,depth+1,stack));return{code:'['+rows.map(r=>r.code).join(', ')+']',limitations:rows.flatMap(r=>r.limitations)};}
 if(ts.isFunctionTypeNode(node)){const result=sampleValue(snapshot,node.type.getText(sf),name+' result',from,depth+1,stack);return{code:'() => '+(result.code==='undefined'?'{}':result.code.startsWith('{')?'('+result.code+')':result.code),limitations:result.limitations};}
 if(ts.isIntersectionTypeNode(node)){const rows=node.types.map(n=>sampleValue(snapshot,n.getText(sf),name,from,depth+1,stack));return{code:'{ '+rows.map(v=>'...('+v.code+')').join(', ')+' }',limitations:rows.flatMap(v=>v.limitations)};}
 if(ts.isTypeLiteralNode(node)){if(depth>8)return unknown('A recursive application model must be supplied.');const result=members(snapshot,node,from);const rows=[...new Map(result.props.map(p=>[p.name,p])).values()].filter(p=>p.required&&!p.variant).map(p=>[p.name,sampleValue(snapshot,p.type,p.name,p.source,depth+1,stack)]);return{code:'{ '+rows.map(([key,v])=>JSON.stringify(key)+': '+v.code).join(', ')+' }',limitations:rows.flatMap(([,v])=>v.limitations)};}
 if(ts.isTypeReferenceNode(node)){const base=node.typeName.getText(sf),name2=base.split('.').at(-1),args=node.typeArguments??[];
  if(name2==='Record'&&args[0]&&args[1]){const keys=sampleKeys(snapshot,args[0],from);if(keys.length){const rows=keys.map(k=>[k,sampleValue(snapshot,args[1].getText(sf),name,from,depth+1,stack)]);return{code:'{ '+rows.map(([k,v])=>k+': '+v.code).join(', ')+' }',limitations:rows.flatMap(([,v])=>v.limitations)};}}
  if(['Array','ReadonlyArray','Set','ReadonlySet','Map','ReadonlyMap','Record'].includes(name2))return{code:/Set/.test(name2)?'new Set()':/Map/.test(name2)?'new Map()':name2==='Record'?'{}':'[]',limitations:[]};
  if(name2==='Promise'){const result=args[0]?sampleValue(snapshot,args[0].getText(sf),name,from,depth+1,stack):{code:'undefined',limitations:[]};return{code:'Promise.resolve('+result.code+')',limitations:result.limitations};}
  if(['ReactNode','ReactElement','Element','ReactPortal'].includes(name2))return{code:'<Text>Example content</Text>',limitations:[]};
  if(/^(?:Uint|Int|Float|BigInt|BigUint)(?:8|16|32|64)(?:Clamped)?Array$/.test(name2))return{code:'new '+name2+'(16)',limitations:[]};
  if(name2==='Date')return{code:'new Date(0)',limitations:[]};if(name2==='AbortSignal')return{code:'new AbortController().signal',limitations:[]};if(['RefObject','Ref','MutableRefObject'].includes(name2))return{code:'React.createRef()',limitations:[]};
  if(['Readonly','Partial','Required'].includes(name2)&&args[0])return sampleValue(snapshot,args[0].getText(sf),name,from,depth+1,stack);
  if(['Pick','Omit'].includes(name2)){const ms=members(snapshot,node,from);const rs=ms.props.filter(p=>p.required).map(p=>[p.name,sampleValue(snapshot,p.type,p.name,p.source,depth+1,stack)]);return{code:'{ '+rs.map(([k,v])=>JSON.stringify(k)+': '+v.code).join(', ')+' }',limitations:rs.flatMap(([,v])=>v.limitations)};}
  const target=reference(snapshot,base,from);if(target&&!stack.has(target)){const src=nodes(snapshot,target),st=src?.statements.find(v=>ts.isTypeAliasDeclaration(v)||ts.isInterfaceDeclaration(v));if(st){const next=new Set(stack);next.add(target);if(ts.isInterfaceDeclaration(st)){const ms=members(snapshot,st,target);const rows=[...new Map(ms.props.map(p=>[p.name,p])).values()].filter(p=>p.required&&!p.variant).map(p=>[p.name,sampleValue(snapshot,p.type,p.name,p.source,depth+1,next)]);return{code:'{ '+rows.map(([k,v])=>JSON.stringify(k)+': '+v.code).join(', ')+' }',limitations:rows.flatMap(([,v])=>v.limitations)};}let value=st.type.getText(src);for(const[p,i]of(st.typeParameters??[]).map((p,i)=>[p,i]))if(args[i])value=value.replace(new RegExp('\\b'+p.name.text+'\\b','g'),args[i].getText(sf));return sampleValue(snapshot,value,name,target,depth+1,next);}}
  if(/^[A-Z]$/.test(name2))return{code:'"sample"',limitations:[]};return unknown('Supply a '+base+' model from the consuming app; no runtime handle is fabricated.');
 }return unknown('Supply a value satisfying the declared conditional contract.');};return render(n);
}
function example(c,v){const snapshot=snapshots.get(v?.snapshot);const required=(v?.props??[]).filter(p=>p.required&&!p.variant&&p.name!=='ref');const rows=required.map(p=>[p.name,sampleValue(snapshot,p.type,p.name,p.source)]);if(['FindReplacePopover','NativePopover','AnchoredPopover'].includes(c.symbol))rows.push(['trigger',{code:'<Text>Open example</Text>',limitations:[]}]);if(['Select','NativeDropdown'].includes(c.symbol))rows.push(['options',{code:'[{ value: "sample", label: "Sample" }]',limitations:[]}]);if(['CalendarDatePicker','CalendarTimePicker'].includes(c.symbol)){const row=rows.find(r=>r[0]==='value');if(row)row[1]={code:JSON.stringify(c.symbol==='CalendarDatePicker'?'2026-12-08':'09:30'),limitations:[]};}if(c.symbol==='NativeSeekBar'&&!rows.some(r=>r[0]==='onSeek'))rows.push(['onSeek',{code:'() => {}',limitations:[]}]);if(c.symbol==='InspectorSection')rows.push(['label',{code:'"Layout"',limitations:[]}],['open',{code:'true',limitations:[]}],['onOpenChange',{code:'() => {}',limitations:[]}]);if(c.symbol==='AudioInterruptionRecoveryDialog')rows.push(['onResume',{code:'() => {}',limitations:[]}],['onStop',{code:'() => {}',limitations:[]}]);if(c.symbol==='SafeAreaFoldableLayout'){const row=rows.find(r=>r[0]==='container');if(row)row[1]={code:'{x:0,y:0,width:800,height:600}',limitations:[]};}const parameter=parameterType(snapshot,c.variants[0].declarationIdentity);let rootSample=parameter?sampleValue(snapshot,parameter.node.getText(parameter.node.getSourceFile()),'props',parameter.id):null;let props=rows.map(([name,value])=>`    ${JSON.stringify(name)}: ${value.code},`).join('\n');if(required.length===0&&rootSample&&!rootSample.limitations.length&&rootSample.code.startsWith('{')){props='    ...('+rootSample.code+'),';for(const[name,value]of rows.filter(([name])=>['trigger','options','onSeek'].includes(name)))props+='\n    '+JSON.stringify(name)+': '+value.code+',';}let code=`import * as React from "react";\nimport { Text } from "react-native";\nimport { ${c.symbol} as Component } from ${JSON.stringify(c.importPath)};\n\n// Minimal controlled data. Connect callbacks to your app's Zustand store.\nconst props = {\n${props}\n} satisfies React.ComponentProps<typeof Component>;\n\nexport default function Example() {\n  return <Component {...props} />;\n}\n`;
 if(c.package==='@nyc-tron/ui'&&c.symbol==='Button')code=`import { Button } from ${JSON.stringify(c.importPath)};\n\nexport default function Example() {\n  return <Button title="Hello" onPress={() => {}} />;\n}\n`;
 if(c.package==='@nyc-tron/ui'&&c.symbol==='Card')code=`import { Text } from "react-native";\nimport { Card } from ${JSON.stringify(c.importPath)};\n\nexport default function Example() {\n  return <Card><Text>App-owned content</Text></Card>;\n}\n`;
 if(c.package==='@nyc-tron/ui'&&c.symbol==='TextField')code=`import { create } from "zustand";\nimport { TextField } from ${JSON.stringify(c.importPath)};\n\nconst useDraft = create<{ value: string; setValue: (value: string) => void }>((set) => ({ value: "", setValue: (value) => set({value}) }));\nexport default function Example() {\n  const value = useDraft(s => s.value);\n  const setValue = useDraft(s => s.setValue);\n  return <TextField id="name" label="Project name" value={value} onChangeText={setValue} />;\n}\n`;
 if(c.package==='@nyc-tron/ui'&&['Image','Photo'].includes(c.symbol))code=`// Install solito@5 with expo-image@59 on native or next@16.5.3 on web.
// QNX and Marathon builds use React Native Image and need neither.
import { ${c.symbol} } from ${JSON.stringify(c.importPath)};

const skyline = "https://mikevocalz.github.io/NYC-Tron-UI/skyline.png";

export default function Example() {
  return (
    <${c.symbol}
      ${c.symbol==='Image'?'source={skyline}':'image={{ src: skyline }}'}
      alt="The evening sun behind the Manhattan skyline"
      aspectRatio={2.1}
      style={{ width: "100%", maxWidth: 640, alignSelf: "center" }}
    />
  );
}
`;
 if(c.package==='@nyc-tron/panes'&&c.symbol==='SplitView')code=`import { Text } from "react-native";
import { SplitView } from ${JSON.stringify(c.importPath)};

// Use in an Expo Router SDK 59 layout. Content renders the active child route.
export default function Layout() {
  return (
    <SplitView showInspector>
      <SplitView.Column>
        <Text>Projects</Text>
      </SplitView.Column>
      <SplitView.Content />
      <SplitView.Inspector>
        <Text>Project settings</Text>
      </SplitView.Inspector>
    </SplitView>
  );
}
`;
 if(c.package==='@nyc-tron/panes'&&c.symbol==='AdaptiveSplitView')code=`import { Text } from "react-native";
import { AdaptiveSplitView } from ${JSON.stringify(c.importPath)};

export default function Example() {
  return (
    <AdaptiveSplitView topColumnForCollapsing="secondary">
      <AdaptiveSplitView.Column minWidth={240} preferredWidth={320}>
        <Text>Projects</Text>
      </AdaptiveSplitView.Column>
      <AdaptiveSplitView.Content>
        <Text>Project details</Text>
      </AdaptiveSplitView.Content>
    </AdaptiveSplitView>
  );
}
`;
 if(c.package==='@nyc-tron/ui'&&c.symbol==='Dialog')code=`import { Text } from "react-native";
import { create } from "zustand";
import { Button } from "@nyc-tron/ui/components/Button";
import { Dialog } from ${JSON.stringify(c.importPath)};

const useReview = create<{ open: boolean; setOpen: (open: boolean) => void }>(set => ({
  open: false,
  setOpen: open => set({open}),
}));

export default function Example() {
  const open = useReview(state => state.open);
  const setOpen = useReview(state => state.setOpen);
  return <>
    <Button title="Review export settings" onPress={() => setOpen(true)} />
    <Dialog open={open} onOpenChange={setOpen} accessibilityLabel="Export settings"
      showCloseButton closeButtonLabel="Close export settings">
      <Text>Exports include visible layers only.</Text>
    </Dialog>
  </>;
}
`;
 if(c.package==='@nyc-tron/ui'&&['NavigationRail','NavigationShell'].includes(c.symbol))code=`import { Text } from "react-native";\nimport { create } from "zustand";\nimport { NavigationRail${c.symbol==='NavigationShell'?', NavigationShell':''} } from ${JSON.stringify(c.importPath)};\n\nconst useSelection = create<{selected: string; select: (id:string) => void}>(set => ({selected: "overview", select: selected => set({selected})}));\nexport default function Example() {\n  const selected = useSelection(s => s.selected);\n  const select = useSelection(s => s.select);\n  const rail = <NavigationRail edge="left" items={[{id:"overview",label:"Overview"},{id:"details",label:"Details"}]} selectedId={selected} onSelectionChange={select} />;\n  return ${c.symbol==='NavigationShell'?'<NavigationShell edge="left" rail={rail}><Text>{selected}</Text></NavigationShell>':'rail'};\n}\n`;

 if(c.symbol==='WindowsNavigationHost')code=`import * as React from "react";\nimport { WindowsNavigationHost } from ${JSON.stringify(c.importPath)};\nimport { createWindowsNavigationBinding } from "@nyc-tron/windows-fluent-fabric/navigation-binding";\n\n// Requires the real RNW 0.85 Fabric native host.\nexport default function Example() {\n  const binding = React.useRef<ReturnType<typeof createWindowsNavigationBinding> | null>(null);\n  if (!binding.current) {\n    binding.current = createWindowsNavigationBinding();\n    binding.current.transport.setDestinations([{id:"overview",label:"Overview"}], []);\n    binding.current.transport.setSelectedId("overview");\n  }\n  React.useEffect(() => () => binding.current?.dispose(), []);\n  return <WindowsNavigationHost binding={binding.current} style={{width:300,height:420}} />;\n}\n`;
 if(c.symbol==='WindowTitleBar')code=`import * as React from "react";\nimport { createPageWindowHost } from "@nyc-tron/core/window-chrome";\nimport { WindowTitleBar, useWindowChrome } from ${JSON.stringify(c.importPath)};\n\n// In-page geometry only; this does not resize the app's system window.\nexport default function Example() {\n  const host = React.useRef<ReturnType<typeof createPageWindowHost> | null>(null);\n  if (!host.current) {\n    host.current = createPageWindowHost();\n    host.current.open({id:"example",displayId:"page",rect:{x:0,y:0,width:640,height:480}});\n  }\n  const chrome = useWindowChrome(host.current,"example");\n  return <WindowTitleBar chrome={chrome} title="Example document" controls={{kind:"drawn",layout:"windows"}} />;\n}\n`;
 if(['WindowsDragSource','WindowsDropTarget'].includes(c.symbol))code=`import * as React from "react";\nimport { AppRegistry, Text } from "react-native";\nimport { useStore } from "zustand";\nimport { createStore } from "zustand/vanilla";\nimport { createWindowRegistry } from "@nyc-tron/core/window-lifecycle";\nimport { createWindowsWindowHost, type WindowsWindowHost } from "@nyc-tron/windows-fluent-fabric/windows";\nimport { ${c.symbol} } from ${JSON.stringify(c.importPath)};\n\nconst model = createStore(() => ({registry:createWindowRegistry(),ready:false,error:""}));\n// Requires a real RNW 0.85 Fabric host with the desktop native module.\nexport default function Example() {\n  const host = React.useRef<WindowsWindowHost | null>(null);\n  const ready = useStore(model,s=>s.ready);\n  const error = useStore(model,s=>s.error);\n  React.useEffect(() => {\n    let live = true;\n    void createWindowsWindowHost({primaryWindowId:"main",componentName:"TronDocsExample",\n      owner:{getState:()=>model.getState().registry,commit:registry=>model.setState({registry})},\n      onCloseRequested:request=>{void host.current?.resolveClose(request,false)}\n    }).then(value=>{if(!live){void value.dispose();return}host.current=value;model.setState({ready:true})}).catch(error=>model.setState({error:String(error)}));\n    return () => {live=false;void host.current?.dispose();host.current=null;};\n  },[]);\n  if (!ready || !host.current) return <Text>{error || "Connecting to the native host…"}</Text>;\n  return <${c.symbol} host={host.current} windowId="main" scopeId="example-document" label="Example ${c.symbol==='WindowsDragSource'?'drag source':'drop target'}" ${c.symbol==='WindowsDragSource'?'payload={{id:"document-1"}} onCompleted={result=>console.log(result.effect)}':'approve={() => false}'} />;\n}\nAppRegistry.registerComponent("TronDocsExample",()=>Example);\n`;
 if(['WindowsDragSource','WindowsDropTarget','WindowsNavigationHost','WindowTitleBar','InspectorPanelContext'].includes(c.symbol))for(const row of rows)row[1].limitations=[];
 if(c.symbol==='InspectorPanelContext')code=`import * as React from "react";\nimport { Text } from "react-native";\nimport { createStore, type StoreApi } from "zustand/vanilla";\nimport { InspectorPanelContext } from ${JSON.stringify(c.importPath)};\nimport type { InspectorRegistryState } from "@nyc-tron/ui/components/shell/inspector-model";\n\nexport default function Example() {\n  const registry = React.useRef<StoreApi<InspectorRegistryState> | null>(null);\n  if (!registry.current) registry.current = createStore<InspectorRegistryState>(()=>({rows:{}}));\n  return <InspectorPanelContext value={{query:"",registry:registry.current}}><Text>Inspector content</Text></InspectorPanelContext>;\n}\n`;
 if(c.package==='@nyc-tron/ui'&&Object.hasOwn(samples,c.symbol)){
   return {status:'interactive fixture available',code:samples[c.symbol],limitations:[]};
 }
 return{status:['Button','Card','TextField','NavigationRail','NavigationShell'].includes(c.symbol)&&c.package==='@nyc-tron/ui'?'interactive fixture available':'platform example; runtime verification pending',code,limitations:rows.flatMap(([,v])=>v.limitations)};
}
export function generateDocs(){const manifest=json('docs/library/components.json');return{schemaVersion:1,manifestCount:manifest.components.length,ownerConfirmation:manifest.ownerConfirmation,components:manifest.components.map(docsFor),guides:['getting-started','installation','theming','platform-support','migration','changelog','versioning','contributing','distribution']};}
if(isMainModule(import.meta.url)){const docs=generateDocs();mkdirSync(join(root,'website/generated'),{recursive:true});writeFileSync(join(root,'website/generated/catalog.json'),JSON.stringify(docs,null,2)+'\n');if(process.argv.includes('--check-examples')){const errors=[...snapshots.keys()].flatMap(path=>propsReaders.get(path).checkExamples(docs.components.filter(c=>c.variants[0].snapshot===path)));writeFileSync(join(root,'website/generated/example-validation.json'),JSON.stringify({checked:docs.components.length,errors},null,2)+'\n');console.log('Example declaration checks: '+docs.components.length+' examples; '+errors.length+' errors.');if(errors.length)process.exitCode=1;}console.log(`Docs catalog: ${docs.components.length} component pages; ${docs.components.reduce((n,c)=>n+c.documentation.reduce((m,v)=>m+v.props.length,0),0)} declared/inherited property rows; ${docs.guides.length} guides; owner labels remain ${docs.ownerConfirmation}.`);}
