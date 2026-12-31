// Run in an isolated, built release. Intercept all requests in-process, even the document.
const {chromium}=require('@playwright/test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve('dist/chavat-bereshit/browser');
const origin='http://127.0.0.1:48484';
const entry=fs.readdirSync(root).find(f=>f.endsWith('.js')&&fs.readFileSync(path.join(root,f),'utf8').includes('Smart AI'));
assert.ok(entry);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  for(const viewport of [{width:1440,height:1024},{width:390,height:844}]){
   const page=await browser.newPage({viewport,locale:'he-IL',serviceWorkers:'block'});
   const requests=[],errors=[];
   page.on('pageerror',e=>errors.push(e.name));
   await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(url.origin!==origin){
     if(url.hostname==='api.openai.com')requests.push('external');
     return route.abort();
    }
    if(url.pathname==='/assistant'||url.pathname==='/'+entry)requests.push(url.pathname);
    const target=path.resolve(root,req.isNavigationRequest()?'index.html':'.'+url.pathname);
    if(!target.startsWith(root+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile())return route.abort();
    await route.fulfill({path:target});
   });
   await page.goto(origin+'/secretary',{waitUntil:'domcontentloaded'});
   await page.locator('app-root').waitFor({state:'attached'});
   await page.waitForLoadState('networkidle',{timeout:15000});
   assert.ok(await page.locator('app-root').getAttribute('ng-version'));
   assert.ok((await page.locator('app-root').innerText()).trim().length);
   assert.equal(await page.locator('app-assistant-host,.ai-launch').count(),0);
   assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
   console.log('PASS · production bundle signed out ·',viewport.width);
   await page.close();
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err.name,err.message.slice(0,200));process.exitCode=1});
