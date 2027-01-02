import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync,existsSync}from'node:fs';import{join,dirname,resolve}from'node:path';import{fileURLToPath}from'node:url';
const here=resolve(dirname(fileURLToPath(import.meta.url)),'..'),root=resolve(here,'..');const catalog=JSON.parse(readFileSync(join(here,'generated/catalog.json')));const manifest=JSON.parse(readFileSync(join(root,'docs/library/components.json')));const metadata=JSON.parse(readFileSync(join(root,'docs/library/documentation.json')));
test('every public component has a unique built route bound to its manifest id and declaration props',()=>{assert.equal(catalog.components.length,manifest.components.length);assert.equal(new Set(catalog.components.map(c=>c.slug)).size,manifest.components.length);assert.deepEqual(new Set(metadata.components.map(c=>c.id)),new Set(manifest.components.map(c=>c.id)));for(const c of metadata.components){assert.ok(existsSync(join(root,c.page)),c.id);assert.ok(existsSync(join(root,c.example)),c.id);assert.ok(c.accessibilityNotes.length);assert.ok(c.propsSources.length);assert.equal(c.stability,manifest.components.find(m=>m.id===c.id).stability);}});
test('props are derived from callable compound and inherited declaration contracts',()=>{const button=catalog.components.find(c=>c.symbol==='Button'&&c.importPath==='@nyc-tron/ui/components/Button');assert.ok(button.documentation[0].props.some(p=>p.name==='title'&&p.required));assert.ok(button.documentation[0].props.some(p=>p.name==='onPress'));assert.ok(button.documentation[0].props.length>40);const group=catalog.components.find(c=>c.symbol==='FieldGroup');assert.ok(group.documentation[0].props.some(p=>p.name==='children'));});
test('proposal and measurement claims stay separate, and guides are built',()=>{assert.equal(metadata.ownerConfirmation,manifest.ownerConfirmation);assert.ok(catalog.components.every(c=>c.stability===manifest.components.find(m=>m.id===c.id).stability));for(const g of catalog.guides)assert.ok(existsSync(join(here,'dist/guides',g,'index.html')),g);assert.equal(catalog.guides.length,10);assert.ok(catalog.guides.includes("openui"));});

test('guide copy derives confirmed labels without mutating owner records',async()=>{const {resolveGuides}=await import('../guides.mjs');const pending=resolveGuides('pending'),confirmed=resolveGuides('confirmed');assert.match(pending.find(g=>g.slug==='getting-started').sections[0].paragraphs.join(' '),/awaiting owner confirmation/);assert.doesNotMatch(confirmed.find(g=>g.slug==='getting-started').sections[0].paragraphs.join(' '),/awaiting owner confirmation/);assert.equal(JSON.parse(readFileSync(join(root,'docs/library/components.json'))).ownerConfirmation,manifest.ownerConfirmation);});

test('the Dialog usage shows a named titleless panel with a working close path',()=>{
  const dialog=catalog.components.find(c=>c.id==='@nyc-tron/ui/components/overlays/Dialog#Dialog');
  assert.ok(dialog);
  assert.match(dialog.example.code,/<Dialog open=\{open\} onOpenChange=\{setOpen\} accessibilityLabel="Export settings"/);
  assert.match(dialog.example.code,/showCloseButton closeButtonLabel="Close export settings"/);
  assert.match(dialog.example.code,/onPress=\{\(\) => setOpen\(true\)\}/);
});

test('the installation guide selects the SDK 59 blank app template', async () => {
  const { guides } = await import('../guides.mjs');
  const install = guides.find(page => page.slug === 'installation');
  assert.match(install.sections[0].code, /--template blank-typescript@59\.0\.5\n/);
});

test('Image and Photo examples use the published skyline with an explicit aspect ratio',()=>{
  for(const symbol of ['Image','Photo']){
    const example=catalog.components.find(c=>c.package==='@nyc-tron/ui' && c.symbol===symbol).example;
    assert.ok(example.code.includes('https://mikevocalz.github.io/NYC-Tron-UI/skyline.png'));
    assert.ok(example.code.includes('aspectRatio={2.1}'));
  }
  const png=readFileSync(join(here,'dist/skyline.png'));
  assert.ok(png.readUInt32BE(16)>200 && png.readUInt32BE(20)>100);
});

import {coverage,summarize,checks,targets} from '../coverage.mjs';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';

test('current results are isolated by exact import, target and check',()=>{
  const revision='1'.repeat(40);
  const runUrl='https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/123';
  const id='@nyc-tron/ui#Button',alias='@nyc-tron/ui/components/Button#Button';
  const inventory={components:manifest.components.filter(c=>[id,alias].includes(c.id))};
  const audit={components:inventory.components.map(c=>({id:c.id,checks:{}}))};
  const row={id,target:'ios',check:'render',device:'iPhone',runUrl};
  const build=(results,rev=revision)=>summarize(inventory,audit,revision,[{file:'ios.json',packet:{revision:rev,results}}]);
  assert.equal(build([row]).rows[id].label,'Partially tested');
  assert.equal(build([row]).rows[alias].label,'Unverified');
  assert.equal(build([{...row,status:'failed'}]).rows[id].label,'Regression');
  for(const change of [{target:'android'},{check:'compile'},{id:'Button'},{runUrl:'https://example.com'},{device:''},{status:'skipped'}])
    assert.throws(()=>build([{...row,...change}]));
  assert.throws(()=>build([row,row]));
  assert.throws(()=>build([row],'2'.repeat(40)));
  const all=Object.keys(targets).map(target=>({file:target+'.json',packet:{revision,
    results:checks.map(check=>({...row,target,check}))}}));
  assert.equal(summarize(inventory,audit,revision,all).rows[id].label,'Fully tested');
  audit.components.find(c=>c.id===id).checks.tests={status:'open'};
  assert.equal(summarize(inventory,audit,revision,all).rows[id].label,'Partially tested');
});

test('absolute runner paths preserve workflow failures without component passes',t=>{
  const dir=mkdtempSync(join(tmpdir(),'tron-report-'));
  const old=process.env.TRON_RESULTS;
  t.after(()=>{rmSync(dir,{recursive:true});if(old===undefined)delete process.env.TRON_RESULTS;else process.env.TRON_RESULTS=old;});
  process.env.TRON_RESULTS=dir;
  const {revision}=coverage(root);
  writeFileSync(join(dir,'ios.json'),JSON.stringify({revision,unavailable:true,reason:'failure',
    runUrl:'https://github.com/mikevocalz/NYC-Tron-UI/actions/runs/123'}));
  const report=coverage(root);
  assert.equal(report.counts.ios,0);
  assert.equal(report.unavailable.ios.reason,'failure');
});
