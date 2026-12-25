import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {defaults,controls} from './src/stories/controls.mjs';
import {storyId,keyFor} from './src/story-id.mjs';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const dir='generated/stories';
rmSync(dir,{force:true,recursive:true});
mkdirSync(dir,{recursive:true});
const catalog=JSON.parse(readFileSync('generated/catalog.json')).components;
const run=(cmd,args)=>execFileSync(resolve('node_modules/.bin',cmd),args,{stdio:'inherit',env:{...process.env,STORYBOOK_DISABLE_TELEMETRY:'1'}});
const data=new Map(catalog.map(c=>[storyId(c),c]));
const groups = new Map();
const gallery = [...data].sort(([,a],[,b]) =>
  Number(b.package==='@nyc-tron/ui')-Number(a.package==='@nyc-tron/ui') ||
  Number(b.stability==='stable')-Number(a.stability==='stable') ||
  a.symbol.localeCompare(b.symbol)
).map(([id,c]) => {
  const label = c.package==='@nyc-tron/ui' ? keyFor(c) : c.symbol+' · '+c.package.slice('@nyc-tron/'.length);
  const item = {id,label};
  const group = c.package==='@nyc-tron/ui'
    ? c.importPath.match(/components\/([a-z]+)(?:\/|$)/)?.[1] ?? 'controls'
    : c.package.slice('@nyc-tron/'.length);
  if (!groups.has(group)) groups.set(group,[]);
  groups.get(group).push(item);
  return item;
});
function indexStory(name,items) {
  const label = name.charAt(0).toUpperCase()+name.slice(1);
  writeFileSync(dir+'/index-'+name+'.stories.js',`
import {createElement} from 'react';
import {Gallery} from './bundle.js';
export default {title:'NeonBlade/${label}'};
export const All = {render:()=>createElement(Gallery,{title:'${name==='index'?'All components':label}',items:${JSON.stringify(items)}})};
`);
}
indexStory('index',gallery);
for(const [group,items] of groups) indexStory(group,items);
for(const [id,c] of data){
  if(id==='tron-ui-button')continue;
  const group=c.package==='@nyc-tron/ui'?'UI':c.package.split('/')[1];
  const title=group+'/'+keyFor(c);
  writeFileSync(dir+'/'+id+'.stories.js',`
import {renderExample} from './bundle.js';
export default {
  id:${JSON.stringify(id)}, title:${JSON.stringify(title)},
  args:{inset:24,...${JSON.stringify(group==="UI"?defaults[c.symbol]??{}:{})}},
  argTypes:{...${JSON.stringify(group==="UI"?controls[c.symbol]??{}:{})},inset:{name:"Preview padding",control:{type:"range",min:0,max:64}}},
  render:args=>renderExample(${JSON.stringify(c.package)},${JSON.stringify(keyFor(c))},args),
  parameters:{docs:{description:{component:${JSON.stringify(c.description)}},source:{code:${JSON.stringify(c.example.code)},language:"tsx"}}}
};
export const Default={};
`);
}
await build({
  entryPoints:['src/stories/Registry.tsx'],outfile:dir+'/bundle.js',bundle:true,jsx:'automatic',
  platform:'browser',format:'esm',target:'es2022',
  define:{'process.env':'{}',global:'globalThis','process.env.NODE_ENV':'"production"',__DEV__:'false'},
  resolveExtensions:['.web.tsx','.web.ts','.web.jsx','.web.js','.tsx','.ts','.jsx','.js','.json'],
  alias:{
    'react-native':resolve('src/native.web.tsx'),
    '@expo/ui':resolve('node_modules/@expo/ui/build/universal/index.js'),
    '@nyc-tron/core':resolve('../packages/core/src'),
    '@nyc-tron/ui/components/html':resolve('../packages/ui/src/components/html/semantic.web.tsx'),
    '@nyc-tron/ui':resolve('../packages/ui/src'),
    uniwind:resolve('src/stories/theme-bridge.tsx')
  },
  external:['react','react-dom'],
  banner:{js:'import ReactRuntime from "react"; import * as JSXRuntime from "react/jsx-runtime"; import * as DOMRuntime from "react-dom"; const require = name => ({"react": ReactRuntime,"react/jsx-runtime": JSXRuntime,"react-dom":DOMRuntime})[name];'},
  nodePaths:[resolve('node_modules')]
});
run('tailwindcss',['-i','src/stories/story-theme.css','-o','generated/story-theme.css','--minify']);
if(process.argv.includes('--dev'))run('storybook',['dev','-p','6006','--no-open']);
else if(!process.argv.includes('--bundle')){
  run('storybook',['build','--quiet','--output-dir','dist/storybook']);

  const {entries}=JSON.parse(readFileSync('dist/storybook/index.json'));
  for(const id of data.keys()) if(!entries[id+'--default']) throw Error('Missing story '+id);
  console.log(data.size+' stories cover '+catalog.length+' component routes');
}
