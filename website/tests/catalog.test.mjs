import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync,existsSync}from'node:fs';import{join,dirname,resolve}from'node:path';import{fileURLToPath}from'node:url';import{guides}from'../guides.mjs';
const here=resolve(dirname(fileURLToPath(import.meta.url)),'..'),root=resolve(here,'..');const catalog=JSON.parse(readFileSync(join(here,'generated/catalog.json')));const manifest=JSON.parse(readFileSync(join(root,'docs/library/components.json')));const metadata=JSON.parse(readFileSync(join(root,'docs/library/documentation.json')));
test('every public component has a unique built route bound to its manifest id and declaration props',()=>{assert.equal(catalog.components.length,manifest.components.length);assert.equal(new Set(catalog.components.map(c=>c.slug)).size,manifest.components.length);assert.deepEqual(new Set(metadata.components.map(c=>c.id)),new Set(manifest.components.map(c=>c.id)));for(const c of metadata.components){assert.ok(existsSync(join(root,c.page)),c.id);assert.ok(existsSync(join(root,c.example)),c.id);assert.ok(c.accessibilityNotes.length);assert.ok(c.propsSources.length);assert.equal(c.stability,manifest.components.find(m=>m.id===c.id).stability);}});
test('props are derived from callable compound and inherited declaration contracts',()=>{const button=catalog.components.find(c=>c.symbol==='Button'&&c.importPath==='@nyc-tron/ui/components/Button');assert.ok(button.documentation[0].props.some(p=>p.name==='title'&&p.required));assert.ok(button.documentation[0].props.some(p=>p.name==='onPress'));assert.ok(button.documentation[0].props.length>40);const group=catalog.components.find(c=>c.symbol==='FieldGroup');assert.ok(group.documentation[0].props.some(p=>p.name==='children'));});
test('proposal and measurement claims stay separate, and guides are built',()=>{assert.equal(metadata.ownerConfirmation,manifest.ownerConfirmation);assert.ok(catalog.components.every(c=>c.stability===manifest.components.find(m=>m.id===c.id).stability));for(const g of catalog.guides)assert.ok(existsSync(join(here,'dist/guides',g,'index.html')),g);assert.deepEqual(catalog.guides,guides.map(g=>g.slug));assert.ok(catalog.guides.includes('openui'));});

test('guide copy derives confirmed labels without mutating owner records',async()=>{const {resolveGuides}=await import('../guides.mjs');const pending=resolveGuides('pending'),confirmed=resolveGuides('confirmed');assert.match(pending.find(g=>g.slug==='getting-started').sections[0].paragraphs.join(' '),/awaiting owner confirmation/);assert.doesNotMatch(confirmed.find(g=>g.slug==='getting-started').sections[0].paragraphs.join(' '),/awaiting owner confirmation/);assert.equal(JSON.parse(readFileSync(join(root,'docs/library/components.json'))).ownerConfirmation,manifest.ownerConfirmation);});

test('the Dialog usage shows a named titleless panel with a working close path',()=>{
  const dialog=catalog.components.find(c=>c.id==='@nyc-tron/ui/components/overlays/Dialog#Dialog');
  assert.ok(dialog);
  assert.match(dialog.example.code,/<Dialog open=\{open\} onOpenChange=\{setOpen\} accessibilityLabel="Export settings"/);
  assert.match(dialog.example.code,/showCloseButton closeButtonLabel="Close export settings"/);
  assert.match(dialog.example.code,/onPress=\{\(\) => setOpen\(true\)\}/);
});

test('OpenUI guide is explicit about preview status, entrypoints and separate qualification',async()=>{const {resolveGuides}=await import('../guides.mjs');const guide=resolveGuides('pending').find(g=>g.slug==='openui');assert.ok(guide);const copy=guide.sections.flatMap(s=>[...s.paragraphs,s.code??'']).join(' ');assert.match(copy,/not published/);assert.match(copy,/not counted among the 21/);assert.match(copy,/@nyc-tron\/openui\/schema/);assert.match(copy,/@nyc-tron\/openui\/StreamingResponse/);assert.match(copy,/allowlisted/);assert.match(copy,/Tron UI 2\.x/);});
test('the installation guide selects the SDK 59 blank app template', async () => {
  const { guides } = await import('../guides.mjs');
  const install = guides.find(page => page.slug === 'installation');
  assert.equal(install.sections.find(s=>s.id==='release-install').code.match(/https:\/\/[^\s\\]+\.tgz/g)?.length,2);
  assert.match(install.sections.find(s=>s.id==='create-app').code, /--template blank-typescript@59\.0\.5\n/);
});
