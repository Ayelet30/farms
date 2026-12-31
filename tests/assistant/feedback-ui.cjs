const {chromium}=require('@playwright/test');
const assert=require('node:assert/strict');
const origin='http://127.0.0.1:4289';
(async()=>{
 await require('./verify-demo.cjs')(origin);
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({locale:'he-IL',viewport:{width:390,height:844}});
  page.setDefaultTimeout(14000);
  await page.addInitScript(()=>{
    let value='';
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{value=text},readText:async()=>value}});
  });
  let requests=0;
  await page.route('**/*',r=>{
   if(r.request().url().endsWith('/assistant'))requests++;
   return r.request().url().startsWith(origin+'/')?r.continue():r.abort();
  });
  await page.goto(origin);
  await page.getByRole('button',{name:/Smart AI/}).click();
  await page.getByText(/Mock · מדומה/).waitFor();
  const box=page.getByLabel('שאלה לעוזר');
  await box.fill('מה סטטוס ההפניה שלו?');await box.press('Enter');
  await page.getByText('פג תוקף',{exact:true}).waitFor();
  const before=requests;
  for(const label of ['התשובה עזרה לי','התשובה לא עזרה לי','המידע אינו מדויק','ההוראות אינן מתאימות למסך']){
   await page.getByText(label,{exact:true}).click();
   await page.getByText('העתקת סיכום משוב אנונימי').click();
   await page.waitForFunction(label=>navigator.clipboard.readText().then(s=>s.includes(label)),label);
   const copied=await page.evaluate(()=>navigator.clipboard.readText());
   assert.deepEqual(JSON.parse(copied),{['children · referral · '+label]:1});
   await page.getByText('שינוי',{exact:true}).click();
  }
  assert.equal(requests,before);
  assert.ok(await page.locator('.ai-history').evaluate(el=>el.scrollWidth<=el.clientWidth));
  await page.locator('.ai-panel').screenshot({path:'docs/bereshit-ai-d-feedback.png'});
  await page.getByText('שיחה חדשה').click();
  assert.equal(await page.locator('.ai-rating').count(),0);
  console.log('PASS · anonymous feedback and mobile');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,320));process.exitCode=1});
