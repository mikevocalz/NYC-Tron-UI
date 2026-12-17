import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { resolve, join, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { buildHost } from './start/static.mjs';
import { guides, resolveGuides, documentedExample } from './guides.mjs';
const here=dirname(fileURLToPath(import.meta.url)),root=resolve(here,'..');
const gen=spawnSync(process.execPath,['tooling/library-docs.mjs'],{cwd:root,stdio:'inherit'});if(gen.status)process.exit(gen.status);
const catalog=JSON.parse(readFileSync(join(here,'generated/catalog.json'),'utf8'));
const resolvedGuides=resolveGuides(catalog.ownerConfirmation);
const dist=join(here,'dist');rmSync(dist,{recursive:true,force:true});mkdirSync(join(dist,'data/components'),{recursive:true});mkdirSync(join(dist,'data/guides'),{recursive:true});mkdirSync(join(here,'generated/examples'),{recursive:true});
const shell=buildHost(dist);
// Relative URLs keep the same verified HTML usable under a project site or a custom domain.
const page=(path,title)=>{
  const assets='../'.repeat(path ? path.split(sep).length : 0);
  mkdirSync(join(dist,path),{recursive:true});
  writeFileSync(join(dist,path,'index.html'),shell(title,assets));
};
page('','Documentation');page('components','Components');
for(const c of catalog.components){writeFileSync(join(dist,'data/components',c.slug+'.json'),JSON.stringify(c));writeFileSync(join(here,'generated/examples',c.slug+'.tsx'),c.example.code);page(join('components',c.slug),c.symbol);}
for(const g of resolvedGuides){writeFileSync(join(dist,'data/guides',g.slug+'.json'),JSON.stringify(g));page(join('guides',g.slug),g.title);}
writeFileSync(join(dist,'data/index.json'),JSON.stringify({ownerConfirmation:catalog.ownerConfirmation,components:catalog.components.map(({id,slug,symbol,package:p,importPath,category,proposedStability,stability,ownerConfirmation})=>({id,slug,symbol,package:p,importPath,category,proposedStability,stability,ownerConfirmation})),guides:resolvedGuides.map(({slug,title})=>({slug,title}))}));
writeFileSync(join(dist,'App.example.tsx'),documentedExample);
const tailwind=spawnSync(process.execPath,[join(here,'node_modules/@tailwindcss/cli/dist/index.mjs'),'-i',join(here,'src/theme.css'),'-o',join(dist,'theme.css'),'--minify'],{cwd:here,stdio:'inherit'});if(tailwind.status)process.exit(tailwind.status);
const digest=path=>createHash('sha256').update(readFileSync(join(root,path))).digest('hex');
const metadata={schemaVersion:1,verification:{path:'website/generated/verification.json'},manifestSha256:createHash('sha256').update(readFileSync(join(root,'docs/library/components.json'),'utf8').replace(/\r\n/g,'\n')).digest('hex'),ownerConfirmation:catalog.ownerConfirmation,source:'website/src/App.tsx',componentCount:catalog.components.length,components:catalog.components.map(c=>({id:c.id,importPath:c.importPath,symbol:c.symbol,route:`/components/${c.slug}/`,page:`website/dist/components/${c.slug}/index.html`,pageSource:'website/src/App.tsx',data:`website/dist/data/components/${c.slug}.json`,propsSources:c.variants.map(v=>({snapshot:v.snapshot,declaration:v.declarationIdentity})),accessibilityNotes:c.accessibility.notes,stability:c.stability,proposedStability:c.proposedStability,example:`website/generated/examples/${c.slug}.tsx`,pageSha256:digest(`website/dist/components/${c.slug}/index.html`),dataSha256:digest(`website/dist/data/components/${c.slug}.json`),pageSourceSha256:digest('website/src/App.tsx'),exampleSha256:digest(`website/generated/examples/${c.slug}.tsx`),exampleStatus:c.example.status,unresolvedExampleProps:c.example.limitations.map(p=>p.prop)}))};
writeFileSync(join(root,'docs/library/documentation.json'),JSON.stringify(metadata,null,2)+'\n');
console.log(`Docs build: ${catalog.components.length} component routes and ${guides.length} guides; ${metadata.components.filter(c=>c.exampleStatus==='interactive fixture available').length} alias-aware live fixture routes.`);
const stories=spawnSync(process.execPath,['stories.mjs'],{cwd:here,stdio:'inherit'});
if(stories.status!==0)throw new Error('Storybook build failed');
writeFileSync(join(dist,'.nojekyll'),'');

// The gallery thumbnails are actual browser renders of this exact Storybook.
const previews=spawnSync(process.execPath,['tests/storybook.mjs'],{cwd:here,stdio:'inherit'});
if(previews.status!==0)throw new Error('Storybook previews failed');
const button=catalog.components.find(c=>c.importPath==='@nyc-tron/ui/components/Button'&&c.symbol==='Button');
const alias=join(dist,'components/button');
mkdirSync(alias,{recursive:true});
writeFileSync(join(alias,'index.html'),`<!doctype html><meta charset="utf-8"><title>Button | NYC-Tron UI</title><meta http-equiv="refresh" content="0;url=../${button.slug}/"><a href="../${button.slug}/">Button</a>`);
