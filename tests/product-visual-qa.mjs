import { chromium, firefox, webkit } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const engine = process.env.QA_ENGINE || 'chromium';
const driver = {chromium, firefox, webkit}[engine];
const url = new URL(process.env.PRODUCT_URL || 'http://127.0.0.1:8765/');
const out = process.env.QA_OUTPUT || 'qa-evidence';
const fixture = 'First Name,Last Name,Position,Company,URL,Email Address\n"<img src=x onerror=alert(1)>",Example,Product Manager,"=2+2",https://example.invalid/private,synthetic@example.invalid\nSample,Example,Director,NA,,\n';
const reports = [];
await mkdir(out,{recursive:true});
const browser = await driver.launch({executablePath:process.env.QA_EXECUTABLE});
const instrumenting = new WeakSet();
async function scan(page,label) {
 instrumenting.add(page);
 try {
 const result = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
 const violations = result.violations.map(({id,nodes})=>({id,targets:nodes.map(n=>n.target)}));
 await writeFile(out+'/'+label+'-accessibility.json',JSON.stringify(violations));
 assert.deepEqual(violations,[]);
 } finally { instrumenting.delete(page); }
}
async function select(page,value) {
 if(!await page.locator('#consent').isChecked())await page.locator('#consent').check();
 const chooser=page.waitForEvent('filechooser');
 await page.locator('#choose').click();
 await (await chooser).setFiles({name:'fictional.csv',mimeType:'text/csv',buffer:Buffer.from(value)});
}
try {
 for(const width of [320,375,390,768,1024,1440,1920]){
  const context = await browser.newContext({viewport:{width,height:width<768?844:900},reducedMotion:'reduce',acceptDownloads:true});
  const page = await context.newPage();
  const errors=[],requests=[],bad=[];
  if(process.env.QA_STATIC_DIR){
   await page.route(url.origin+'/**',async route=>{
    const pathname=new URL(route.request().url()).pathname;
    const filename=pathname.split('/').pop()||'index.html';
    await route.fulfill({path:process.env.QA_STATIC_DIR+'/'+filename});
   });
  }
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',message=>{
   if(message.type()!=='error')return;
   // Axe and Playwright screenshot capture inject transient inline styles.
   // Keep strict CSP active and still fail on all product console and CSP errors.
   const toolStyle = instrumenting.has(page) && message.text().includes('Refused to apply a stylesheet because its hash') && message.text().includes('style-src');
   if(!toolStyle)errors.push(message.text());
  });
  page.on('request',r=>{if(!r.url().startsWith('blob:'))requests.push({url:r.url(),method:r.method()});});
  page.on('response',r=>{if(r.status()>=400)bad.push(r.status()+' '+r.url());});
  const shot=async label=>{if([320,390,1440].includes(width)){await page.evaluate(()=>document.fonts.ready);instrumenting.add(page);try{await page.screenshot({path:out+'/'+width+'-'+label+'.png',fullPage:true});}finally{instrumenting.delete(page);}}};
  const layout=async()=>{
   assert.equal(await page.locator('h1').count(),1);
   assert(await page.locator('h1').evaluate(e=>getComputedStyle(e).fontFamily.includes('Vazirmatn')));
   assert.equal(await page.locator('nav [aria-current=page]').count(),1);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow');
  };
  for(const name of ['method','cli','about','index']){
   await page.goto(new URL(name+'.html',url).href);
   await layout();
   if(width===320||width===1440)await scan(page,name+'-'+width);
   await shot(name);
  }
  const records = page.locator(width<=600?'.records article':'.data-table tbody tr');
  const details = records.locator('details');
  assert.equal(await records.count(),3);
  assert(await page.locator('#choose').isDisabled());
  await page.keyboard.press('Tab');
  assert(await page.evaluate(()=>document.activeElement!==document.body&&getComputedStyle(document.activeElement).outlineStyle!=='none'));
  await details.first().locator('summary').focus();
  await page.keyboard.press('Enter');
  assert(await details.first().getAttribute('open')!==null);
  assert.match(await details.first().textContent(),/۵ وزن دسته/);
  await shot('reason');
  assert.equal(await page.locator('#metric strong').textContent(),'۳');
  assert.equal(await page.locator('#ring circle').count(),4);
  assert.equal(await page.locator('#groups li strong').count(),5);
  assert(await page.locator('#download').isEnabled());
  if(width>600)assert.equal(await records.first().locator('td').first().textContent(),'۱');
  assert(await page.locator('#next').isDisabled());
  await page.locator('#q').fill('نمونه ۱');
  await page.locator('#category').selectOption('Product');
  await page.locator('#priority').selectOption('Medium');
  assert.equal(await records.count(),1);
  assert.equal(await page.locator('#metric strong').textContent(),'۱');
  assert.equal(await page.locator('#ring circle').count(),2);
  assert.match(await page.locator('#groups li').filter({hasText:'محصول'}).textContent(),/۱۰۰٪/);
  const sampleExport=page.waitForEvent('download');
  await page.locator('#download').click();
  assert.match(await readFile(await (await sampleExport).path(),'utf8'),/نمونه ۱/);
  await page.locator('nav a[href="method.html"]').click();
  await page.waitForURL('**/method.html');
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),'https://alirezabelal.ir/network-atlas/method.html');
  await page.locator('nav a[href="index.html"]').click();
  assert.equal(await page.locator('#q').inputValue(),'نمونه ۱');
  assert.equal(await page.locator('#category').inputValue(),'Product');
  await page.locator('#q').fill('NO-FIXTURE-HIT');
  assert(await page.locator('#download').isDisabled());
  assert.equal(await page.locator('#groups li').count(),5);
  assert.equal(await page.locator('#bands li').count(),3);
  assert.equal(await page.locator('#metric strong').textContent(),'۰');
  assert.equal(await page.locator('#ring circle').count(),1);
  await shot('zero');
  await page.locator('#clear').click();
  await page.evaluate(()=>{
   const original=File.prototype.arrayBuffer;
   File.prototype.arrayBuffer=async function(){
    await new Promise(resolve=>{window.qaReleaseFile=resolve;});
    return original.call(this);
   };
   window.qaRestoreFile=()=>{File.prototype.arrayBuffer=original;};
  });
  await select(page,fixture);
  assert(await page.locator('#download').isDisabled());
  assert.equal(await records.count(),3);
  await shot('processing');
  await page.evaluate(()=>{window.qaRestoreFile();window.qaReleaseFile();});
  await page.waitForFunction(()=>document.querySelector('#source').dataset.mode==='file');
  assert.equal(await records.count(),2);
  assert.equal(await records.locator('img,a').count(),0);
  assert.match(await records.first().textContent(),/<img src=x/);
  await scan(page,'import-'+width);await shot('imported');
  const pending=page.waitForEvent('download');
  await page.locator('#download').click();
  const download=await pending;
  const csv=await readFile(await download.path(),'utf8');
  assert.match(csv,/'=2\+2/);
  assert.doesNotMatch(csv,/private|synthetic@example|Email Address|URL/);
  for(const [data,message] of [
   ['Position,Position\nA,B','یکتا'],['Position,Company\nA','ساختار'],
   ['Position\n"broken','ساختار'],['Position\n'+'x'.repeat(2049),'۲٬۰۴۸'],
   [Buffer.from([255]),'UTF‑8'],['x'.repeat(2097153),'۲ MiB']
  ]){
   await select(page,data);
   await page.waitForFunction(()=>!document.querySelector('#consent').disabled);
   assert((await page.locator('#status').textContent()).includes(message), 'Expected '+message+': '+await page.locator('#status').textContent());
   assert.equal(await records.count(),2);
  }
  await shot('error');
  await page.locator('#reset').click();assert.equal(await records.count(),0);await shot('reset');
  await page.locator('#sample').click();assert.equal(await records.count(),3);
  assert(await page.locator('#choose').isDisabled());
  const roles=['Senior Product Manager','Machine Learning Engineer','Technical Recruiter','Backend Engineer','Founder','Product Manager'];
  await select(page,'First Name,Position\n'+roles.map((role,i)=>'QA '+(i+1)+','+role).join('\n'));
  await page.waitForFunction(()=>document.querySelector('#total').textContent.includes('۶'));
  assert.equal(await page.locator('#ring circle').count(),6);
  await page.locator('#next').click();
  assert.match(await page.locator('#page').textContent(),/۲/);
  assert.equal(await records.count(),1);
  await layout();await shot('pagination');
  const start=Date.now();
  await select(page,'First Name,Position,Company,URL\n'+Array.from({length:2000},()=> 'Example,Backend Engineer,'+'x'.repeat(1000)+',\n').join(''));
  await page.waitForFunction(()=>document.querySelector('#total').textContent.includes('۲٬۰۰۰'));
  const milliseconds=Date.now()-start;
  assert(milliseconds<10000,'2,000-row input performance');
  await page.locator('#next').click();assert.match(await page.locator('#page').textContent(),/۴۰۰/);
  await page.reload();assert.equal(await records.count(),3);
  assert(await page.evaluate(()=>!localStorage.length&&!sessionStorage.length));
  assert.deepEqual(await page.evaluate(()=>indexedDB.databases()),[]);
  assert.deepEqual(await context.cookies(),[]);
  assert(requests.every(r=>new URL(r.url).origin===url.origin&&r.method==='GET'));
  assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);
  reports.push({width,engine,milliseconds,rows:2000});
  await context.close();
 }
} finally {
 await writeFile(out+'/results.json',JSON.stringify(reports,null,2));
 await browser.close();
}
