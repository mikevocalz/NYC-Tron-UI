import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import ts from '@typescript/typescript6';

const source=readFileSync(new URL('../src/components/TextField.tsx',import.meta.url),'utf8');

// Exercise the native prop boundary without confusing JavaScript with an OS render.
function renderNative(OS,props){
 const node=(type,props)=>({type,props});
 const modules={
  'react/jsx-runtime':{jsx:node,jsxs:node,Fragment:'fragment'},
  // useContext serves theme-context.ts; no provider, so the theme target is 44.
  'react':{createContext:()=>({}),use:()=>null,useContext:()=>null,useId:()=>':r0:',useMemo:fn=>fn()},
  'react-native':{TextInput:'input',View:'view',Text:'text',Platform:{OS}},
 };
 const loaded=new Map();
 // TextField builds on Field's Label and HelperText, so relative modules load too.
 const load=url=>{
  if(loaded.has(url.href))return loaded.get(url.href);
  const exports={};loaded.set(url.href,exports);
  const out=ts.transpileModule(readFileSync(url,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  runInNewContext(out,{exports,require:name=>{
   if(name.startsWith('.'))return load(new URL(name,url));
   assert.ok(modules[name],name);return modules[name];
  }});
  return exports;
 };
 return load(new URL('../src/components/TextField.tsx',import.meta.url)).TextField({id:'profile',label:'Profile',...props});
}

test('semantic text input is app-theme neutral and RN native',()=>{
 assert.match(source,/<TextInput/);
 // The visible label is still linkable when the caller supplies no override.
 assert.match(source,/nativeID=\{id\+'-label'\}/);
 // Errors are announced, and only one border token applies at a time.
 assert.match(source,/accessibilityRole="alert"/);
 assert.match(source,/error\?'border-danger':'border-border'/);
 assert.doesNotMatch(source,/<input\b|from ['"]react-dom/);
});

test('the native input receives caller accessibility, styling and identity props',()=>{
 for(const OS of ['ios','android']){
  const ref={current:null},style={paddingTop:2};
  const field=renderNative(OS,{
   accessibilityLabel:'Profile display name',accessibilityHint:'Shown to friends.',
   helperText:'Use a short name.',errorText:'Enter your name.',editable:false,
   ref,style,testID:'profile-input',className:'tracking-wide',inputClassName:'font-mono',
  });
  const [,frame,error,webHint]=field.props.children;
  const input=frame.props.children[1];
  assert.equal(input.type,'input');
  assert.equal(input.props.accessibilityLabel,'Profile display name');
  assert.equal(input.props.accessibilityLabelledBy,undefined);
  assert.equal(input.props.accessibilityHint,'Shown to friends.');
  assert.equal(input.props.accessibilityState.disabled,true);
  assert.equal(input.props.ref,ref);
  assert.equal(input.props.style,style);
  assert.equal(input.props.testID,'profile-input');
  assert.match(input.props.className,/tracking-wide font-mono$/);
  assert.doesNotMatch(field.props.className,/tracking-wide/);
  assert.equal(error.props.accessibilityRole,'alert');
  assert.equal(webHint,null);
 }
});

test('native label and helper defaults remain available',()=>{
 for(const OS of ['ios','android']){
  const field=renderNative(OS,{helperText:'Use a short name.'});
  const input=field.props.children[1].props.children[1];
  assert.equal(input.props.accessibilityLabel,'Profile');
  assert.equal(input.props.accessibilityLabelledBy,'profile-label');
  assert.equal(input.props.accessibilityHint,'Use a short name.');
 }
});

test('description and error are the canonical names; helperText and errorText still work',()=>{
 for(const OS of ['ios','android']){
  for(const [props,hint] of [[{description:'Use a short name.'},'Use a short name.'],[{helperText:'Use a short name.'},'Use a short name.'],
    [{error:'Enter your name.'},'Enter your name.'],[{errorText:'Enter your name.'},'Enter your name.'],
    [{description:'New.',helperText:'Old.'},'New.'],[{error:'New.',errorText:'Old.'},'New.']]){
   const field=renderNative(OS,props);
   const [label,frame,message]=field.props.children;
   assert.equal(label.props.nativeID,'profile-label');
   assert.equal(frame.props.children[1].props.accessibilityHint,hint,JSON.stringify(props));
   assert.equal(message.props.nativeID,'profile-description');
   assert.equal(message.props.children,hint);
  }
  const failed=renderNative(OS,{error:'Enter your name.'});
  assert.equal(failed.props.children[2].props.accessibilityRole,'alert');
  assert.match(failed.props.children[1].props.className,/border-danger/);
 }
 assert.match(source,/@deprecated Use `description`/);
 assert.match(source,/@deprecated Use `error`/);
});

test('web output keeps the same label, description ids and classes',()=>{
 const field=renderNative('web',{description:'Use a short name.','aria-describedby':'extra'});
 const [label,frame,help]=field.props.children;
 const input=frame.props.children[1];
 assert.equal(input.props['aria-describedby'],'extra profile-description');
 assert.equal(input.props['aria-invalid'],false);
 // Label and HelperText render the exact Text the old inline markup drew.
 const text=label.type(label.props);
 assert.equal(text.type,'text');
 assert.equal(text.props.nativeID,'profile-label');
 assert.equal(text.props.className,'text-sm font-semibold text-text');
 assert.equal(text.props.accessibilityLabel,undefined);
 const helper=help.type(help.props);
 assert.equal(helper.type,'text');
 assert.equal(helper.props.nativeID,'profile-description');
 assert.equal(helper.props.className,'text-sm text-text-muted');
});
