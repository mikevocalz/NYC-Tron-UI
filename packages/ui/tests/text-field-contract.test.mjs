import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import ts from '@typescript/typescript6';
import {joinClasses} from '../src/components/styles.ts';

const source=readFileSync(new URL('../src/components/TextField.tsx',import.meta.url),'utf8');
const code=ts.transpileModule(source,{
 compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX},
}).outputText;

// Exercise the native prop boundary without confusing JavaScript with an OS render.
function renderNative(OS,props){
 const node=(type,props)=>({type,props});
 const modules={
  'react/jsx-runtime':{jsx:node,jsxs:node},
  'react-native':{TextInput:'input',View:'view',Text:'text',Platform:{OS}},
  './styles.ts':{joinClasses},
 };
 const exports={};
 runInNewContext(code,{exports,require:name=>{assert.ok(modules[name],name);return modules[name];}});
 return exports.TextField({id:'profile',label:'Profile',...props});
}

test('semantic text input is app-theme neutral and RN native',()=>{
 assert.match(source,/<TextInput/);
 // The visible label is still linkable when the caller supplies no override.
 assert.match(source,/nativeID=\{id\+'-label'\}/);
 // Errors are announced, and only one border token applies at a time.
 assert.match(source,/accessibilityRole="alert"/);
 assert.match(source,/errorText\?'border-danger':'border-border'/);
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
