import { test, expect } from 'playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const index=JSON.parse(readFileSync(new URL('../../dist/data/index.json',import.meta.url),'utf8'));
const axe=readFileSync(new URL('../../node_modules/axe-core/axe.min.js',import.meta.url),'utf8');
test('all manifest component routes render their exact import, generated props, labels and accessibility notes',async({page})=>{
 const routeProof=[];const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/');await expect(page.getByRole('heading',{level:1})).toContainText('Build with');
 for(const c of index.components){await page.evaluate(route=>{history.pushState({},'',route);dispatchEvent(new PopStateEvent('popstate'));},`/components/${c.slug}/`);await expect(page.getByRole('heading',{level:1})).toHaveText(c.symbol);await expect(page.locator('main')).toHaveAttribute('data-component-id',c.id);await expect(page.locator('main .code').first()).toHaveText(`import { ${c.symbol} } from ${JSON.stringify(c.importPath)};`);await expect(page.getByRole('heading',{level:2,name:'Accessibility',exact:true})).toBeVisible();await expect(page.locator('main')).toContainText(c.ownerConfirmation==='pending'?'Owner confirmation pending':'API contract');await expect(page.locator('main .badge').first()).toHaveText(c.stability??`Proposed ${c.proposedStability}`);await expect(page.locator('main')).toContainText(index.coverage.rows[c.id].label);routeProof.push({id:c.id,route:`/components/${c.slug}/`,importPath:c.importPath,symbol:c.symbol,label:c.stability??`Proposed ${c.proposedStability}`,ownerConfirmation:c.ownerConfirmation,status:'passed'});}
 await test.step('narrow phones can read each export without scrolling sideways', async () => {
   await page.setViewportSize({width:320,height:720});
   const directory = page.locator('.directory');
   const labels = directory.locator('.import-label');
   await expect(labels.first()).toBeVisible();
   await expect(labels).toHaveCount(index.components.length);
   const names = await labels.evaluateAll(items => items.map(item =>
     item.parentElement.firstChild.textContent + ' / ' + item.textContent));
   expect(new Set(names).size).toBe(index.components.length);
   const clipped = await labels.evaluateAll(items => items
     .filter(item => item.scrollWidth > item.clientWidth + 1).map(item => item.textContent));
   expect(clipped).toEqual([]);
   expect(await directory.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
   for (const c of index.components) {
     await page.evaluate(slug => {
       history.pushState({}, '', '/components/' + slug + '/');
       dispatchEvent(new PopStateEvent('popstate'));
     }, c.slug);
     await expect(page.locator('main')).toHaveAttribute('data-component-id', c.id);
     const title = page.getByRole('heading', {level:1});
     await expect(title).toHaveAccessibleName(c.symbol);
     expect(await title.textContent()).toBe(c.symbol);
     const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
     expect(overflow, c.id).toBeLessThanOrEqual(1);
   }
 });
 await page.goto('/testing/');
 await expect(page.getByRole('heading',{name:'Test coverage'})).toBeVisible();
 await expect(page.locator('main .catalog-grid section')).toHaveCount(index.components.length);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
 await page.getByRole('textbox',{name:'Search components'}).fill('TextField');
 await expect(page.locator('main .catalog-grid section')).toHaveCount(index.components.filter(c=>(c.symbol+' '+c.importPath).toLowerCase().includes('textfield')).length);
 expect(errors).toEqual([]);writeFileSync(new URL('../../generated/route-results.json',import.meta.url),JSON.stringify({schemaVersion:1,status:'passed',routes:routeProof},null,2)+'\n');console.log(`PASS: ${index.components.length} component pages rendered in Chromium with exact import bindings.`);
});
test('documented example works, search has an empty state, and state survives responsive resizing',async({page})=>{
 await page.goto('/');
 await page.locator('.choices').getByText('ProgressBar').click();
 await page.getByRole('button',{name:'Advance'}).click();
 await expect(page.locator('.stage')).toContainText('80%');
 await expect(page.locator('.source')).toContainText('feedback/ProgressBar');
 await page.context().grantPermissions(['clipboard-write','clipboard-read']);
 await page.getByRole('button',{name:'Copy',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toEqual(await page.locator('.source').textContent());
 await page.locator('.choices').getByText('Button',{exact:true}).click();
 await page.getByRole('button',{name:'Try Button',exact:true}).click();await expect(page.getByTestId('press-result')).toHaveText('Pressed 1 time');await page.setViewportSize({width:390,height:844});await expect(page.getByTestId('press-result')).toHaveText('Pressed 1 time');await page.getByRole('button',{name:'Try Button',exact:true}).click();await expect(page.getByTestId('press-result')).toHaveText('Pressed 2 times');await page.getByRole('textbox',{name:'Search components'}).fill('not-a-component-xyz');await expect(page.getByRole('navigation',{name:'Component directory'})).toContainText('No components match');await page.getByRole('textbox',{name:'Search components'}).fill('TextField');await page.getByRole('navigation',{name:'Component directory'}).getByRole('link').first().click();await expect(page.getByRole('heading',{level:1})).toHaveText('TextField');await page.frameLocator('iframe').getByRole('textbox',{name:'Project name',exact:true}).fill('Retained draft');await page.setViewportSize({width:1440,height:1000});await expect(page.frameLocator('iframe').getByRole('textbox',{name:'Project name',exact:true})).toHaveValue('Retained draft');
 await test.step('the live navigation rail receives keyboard focus and requests selection',async()=>{
  const rail=index.components.find(c=>c.id==='@nyc-tron/ui/components/NavigationRail#NavigationRail');
  await page.goto(`/components/${rail.slug}/`);
  const overview=page.frameLocator('iframe').getByRole('tab',{name:'Overview',exact:true});
  const details=page.frameLocator('iframe').getByRole('tab',{name:'Details',exact:true});
  await expect(overview).toHaveAttribute('aria-selected','true');
  await overview.focus();
  await overview.press('ArrowDown');
  await expect(details).toBeFocused();
  await expect(overview).toHaveAttribute('aria-selected','true');
  await details.press('Space');
  await expect(details).toHaveAttribute('aria-selected','true');
  await expect(page.frameLocator('iframe').getByTestId('component-demo')).toContainText('Selected: details');
 });
});
test('all nine guides render and the copyable install example is exact',async({page,request})=>{
 for(const g of index.guides){await page.goto(`/guides/${g.slug}/`);await expect(page.getByRole('heading',{level:1})).toHaveText(g.title);}
 const example=await request.get('/App.example.tsx');expect(example.ok()).toBeTruthy();expect(await example.text()).toContain('return <Button title="Hello" onPress={() => {}} />');await page.goto('/guides/installation/');await expect(page.locator('main')).toContainText('--allow-remote=all');await expect(page.locator('main')).toContainText('/releases/download/v'+JSON.parse(readFileSync(new URL('../../../packages/ui/package.json',import.meta.url),'utf8')).version+'/');await expect(page.locator('header .release')).toHaveText(JSON.parse(readFileSync(new URL('../../../packages/ui/package.json',import.meta.url),'utf8')).version);
 const button=index.components.find(c=>c.symbol==='Button'&&c.package==='@nyc-tron/ui');await page.route('**/data/index.json',async route=>{const r=await route.fetch(),j=await r.json();j.ownerConfirmation='confirmed';j.components=j.components.map(c=>({...c,ownerConfirmation:'confirmed',stability:c.proposedStability}));await route.fulfill({response:r,json:j})});await page.route('**/data/components/'+button.slug+'.json',async route=>{const r=await route.fetch(),j=await r.json();j.ownerConfirmation='confirmed';j.stability='stable';await route.fulfill({response:r,json:j})});await page.goto('/components/'+button.slug+'/');await expect(page.locator('main')).toContainText('API contract');await expect(page.locator('main .badge').first()).toHaveText('stable');await expect(page.locator('main')).not.toContainText('Owner confirmation pending');

});
test('automated WCAG AA checks pass on docs templates at desktop and phone widths',async({page})=>{
 const routes=['/','/components/',`/components/${index.components.find(c=>c.symbol==='Button'&&c.package==='@nyc-tron/ui').slug}/`,'/guides/installation/'];
 for(const width of[1440,390])for(const route of routes){await page.setViewportSize({width,height:1000});await page.goto(route);await expect(page.getByRole('heading',{level:1})).toBeVisible();await expect(page.getByRole('textbox',{name:'Search components'})).toHaveCSS('border-top-color','rgb(119, 134, 156)');await page.addScriptTag({content:axe});const violations=await page.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}));});expect(violations,`${route} at ${width}px`).toEqual([]);}
});

test('real library Button renders app-owned primary, disabled and loading styles',async({page})=>{await page.goto('/');const primary=page.getByRole('button',{name:'Try Button',exact:true});await expect(primary).toHaveCSS('background-color','rgb(49, 86, 163)');await expect(primary).toHaveCSS('flex-direction','row');await expect(page.getByRole('button',{name:'Disabled',exact:true})).toBeDisabled();await expect(page.getByRole('button',{name:'Loading',exact:true})).toHaveAttribute('aria-busy','true');});
