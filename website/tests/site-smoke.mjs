import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const prefix='/NYC-Tron-UI';
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'4291',DOCS_PREFIX:prefix}});
let browser;
try{
  await once(server.stdout,'data');
  browser=await chromium.launch({executablePath:process.env.DOCS_BROWSER_EXECUTABLE});
  const page=await browser.newPage();
  page.setDefaultTimeout(30000);
  page.on('pageerror',e=>console.error(e.message));
  const base='http://127.0.0.1:4291'+prefix;
  await page.goto(base+'/');
  await page.getByText('Browse components',{exact:true}).click();
  await page.locator('.preview-tile').first().waitFor();
  const card=page.locator('.catalog-grid section').filter({hasText:'@nyc-tron/ui/components/Button'}).first();
  await card.locator('.preview-tile').evaluate(img=>img.decode());
  await card.locator('h2 a').click();
  await page.reload();
  const frame=page.frameLocator('iframe');
  await frame.getByText('Save changes',{exact:true}).waitFor();
  await page.getByRole('button',{name:/^danger$/i}).click();
  await frame.getByText('Delete',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Dark',exact:true}).click();
  await frame.locator('[data-theme=dark]').waitFor();
  await page.getByRole('button',{name:'Code',exact:true}).click();
  assert.match(await page.locator('.source').innerText(),/Button/);
  const managerLink=await page.getByText('Open in Storybook →').getAttribute('href');
  await page.goto(new URL(managerLink,base).href);
  await page.frameLocator('#storybook-preview-iframe').getByText('Delete',{exact:true}).waitFor();
  console.log('Verified gallery, deep link, variant, theme, code and Storybook manager under '+prefix);
}finally{
 await browser?.close();
 server.kill();
}
