import { chromium } from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const entries=JSON.parse(readFileSync('dist/storybook/index.json')).entries;
const prefix='/NYC-Tron-UI';
const port=process.env.DOCS_STORY_PORT??'4286';
const host='http://127.0.0.1:'+port+prefix;
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:port,DOCS_PREFIX:prefix}});
const axeSource=readFileSync('node_modules/axe-core/axe.min.js','utf8');
const failed=[];
let browser;
try{
 await once(server.stdout,'data');
 browser=await chromium.launch({executablePath:process.env.DOCS_BROWSER_EXECUTABLE});
 const queue=Object.keys(entries).filter(id=>entries[id].type==='story' && !id.startsWith('neonblade-'));
 const total=queue.length;
 if(!total)throw Error("No CSF stories found");
 mkdirSync('dist/previews',{recursive:true});
 async function worker(){
   const page=await browser.newPage({viewport:{width:560,height:340}});
   const errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   while(queue.length){
     const id=queue.shift();
     errors.length=0;
     try{
       await page.goto(host+'/storybook/iframe.html?viewMode=story&id='+id,{waitUntil:'domcontentloaded'});
       await page.locator('.tron-sample > *,.sb-show-errordisplay #error-message,.sb-show-errordisplay .sb-errordisplay').first().waitFor({timeout:9000,state:'attached'});
       if(!await page.locator('.tron-sample > *').count())throw Error((await page.locator('body').innerText()).slice(0,400));
       await page.evaluate(async()=>Promise.all(Array.from(document.images).map(i=>i.decode())));
       const sample=page.locator('.tron-sample');
       await sample.waitFor({state:'visible',timeout:3000});
       const box=await sample.boundingBox();
       if(!box || box.width < 1 || box.height < 1)throw Error('Empty preview: '+id);
       if(id==='tron-ui-adaptivedock--default'||id==='tron-ui-panesplitter--default'){
         const content=sample.getByText(id.includes('dock')?'Cover page':'Notes',{exact:true});
         await content.waitFor({state:'visible',timeout:3000});
       }
       if(/^tron-ui-(image|photo)--/.test(id)){
         const frame=sample.getByRole('img',{name:'The evening sun behind the Manhattan skyline'});
         const bounds=await frame.boundingBox();
         const decoded=await frame.locator('img[data-nimg]').evaluate(img=>img.complete && img.naturalWidth>0);
         if(!decoded || !bounds || bounds.width<200 || Math.abs(bounds.width/bounds.height-2.1)>0.05)throw Error('Skyline missing or incorrectly sized');
         // Publish the rendered artwork for the native and web copy examples.
         if(id==='tron-ui-image--default')await frame.screenshot({path:'dist/skyline.png',animations:'disabled'});
       }
       const title={'tron-expo-controls-findreplacepopover':'Find and replace','tron-expo-controls-nativepopover':'Route details','tron-expo-controls-tooltip':'Save','tron-native-controls-nativevideoplayer':'Play'}[id.split('--')[0]];
       if(title)await sample.getByRole('button',{name:title,exact:true}).getByText(title,{exact:true}).waitFor({timeout:3000});
       if(id.endsWith('--default')){
         await page.addScriptTag({content:axeSource});
         const violations=await page.evaluate(async()=>{
           const report=await window.axe.run('.tron-sample',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});
           return report.violations.map(rule=>rule.id+' '+rule.nodes[0].target.join(' '));
         });
         if(violations.length)throw Error('Preview accessibility: '+violations.join(', '));
       }
       if(errors.length)throw Error(errors.join(','));
       if(id.endsWith('--default'))await page.screenshot({path:'dist/previews/'+id.slice(0,-9)+'.jpg',quality:85,animations:'disabled',fullPage:true});
       if(id==='tron-ui-form--default'){
         const input=sample.getByRole('textbox',{name:'Name'});
         const save=sample.getByRole('button',{name:'Save'});
         for(const width of [560,320]){
           await page.setViewportSize({width,height:340});
           const label=await sample.getByText('Name',{exact:true}).boundingBox();
           const field=await input.boundingBox();
           const button=await save.boundingBox();
           if(field.y<label.y+label.height+4 || field.height<44 || button.height<44 ||
             button.y<field.y+field.height+8 || field.x+field.width>width ||
             Math.abs(field.width-button.width)>1)throw Error('Collection form spacing or target size regressed');
         }
         await input.fill('  ');
         if(!await save.isDisabled())throw Error('Empty collection names must disable Save');
         await input.fill('Photos');
         await input.press('Enter');
         await sample.getByText('Saved “Photos”',{exact:true}).waitFor({timeout:3000});
         await input.fill('Portfolio');
         await save.click();
         await sample.getByText('Saved “Portfolio”',{exact:true}).waitFor({timeout:3000});
         await page.setViewportSize({width:560,height:340});
       }
     }catch(e){
       const reason=[id,errors[0],e.message.slice(0,220),(await page.locator('body').innerText().catch(()=>'')).slice(0,180)];
       console.error(reason);failed.push(reason);
       if(failed.length>12)throw Error('Stopping after repeated story failures');
     }
   }
 }
 await Promise.all(Array.from({length:6},worker));
 if(failed.length)throw Error(failed.length+' stories failed');
 const gallery=await browser.newPage();
 const indexes=Object.keys(entries).filter(id=>id.startsWith('neonblade-'));
 if(!indexes.includes('neonblade-index--all'))throw Error('Storybook index missing');
 for(const id of indexes){
   await gallery.goto(host+'/storybook/iframe.html?viewMode=story&id='+id);
   await gallery.locator('.tron-gallery-grid a').first().waitFor({timeout:10000});
   const links=await gallery.locator('.tron-gallery-grid a').evaluateAll(nodes=>nodes.map(n=>new URL(n.href).searchParams.get('path').split('/').pop()));
   if(links.some(key=>!entries[key]))throw Error('Broken story link in '+id);
   if(id==='neonblade-index--all' && links.length!==Object.keys(entries).filter(k=>k.endsWith('--default')).length)throw Error('Incomplete gallery');
   await gallery.evaluate(()=>Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode()})));
 }
 console.log('Verified '+indexes.length+' linked galleries');
 console.log('Rendered '+total+' Storybook examples under '+prefix);
}finally{
 await browser?.close();
 server.kill();
}
