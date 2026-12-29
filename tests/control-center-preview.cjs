// Local visual fixture using the real Angular component, template and styles. No Firebase or network.
const { chromium }=require('playwright');
const fs=require('node:fs'), esbuild=require('esbuild'), sass=require('sass');
const base='src/app/pages/monthly-summary/control-center';
const html=fs.readFileSync(base+'.html','utf8');
const css=sass.compile(base+'.scss').css;
const source=fs.readFileSync(base+'.ts','utf8').replace(/^import (?!.*@angular\/core).*$/gm,'')
.replace("templateUrl:'./control-center.html',styleUrl:'./control-center.scss'",'template:'+JSON.stringify(html)+',styles:['+JSON.stringify(css)+']');
const mock=`
import 'zone.js';
import '@angular/compiler';
import {bootstrapApplication} from '@angular/platform-browser';
import {provideRouter,withDisabledInitialNavigation,ActivatedRoute,RouterLink} from '@angular/router';
import {Component as C} from '@angular/core';
@C({selector:'app-monthly-summary',template:''}) class MonthlySummaryComponent {}
const farmTime=()=>({date:'2026-12-29'});
class DASHBOARD_SESSION {}
class InstructorPayrollReportService {}
class PayrollApiService {}
const own=window.personal;
const example={forecast:own?792000:4290000,earned:own?721500:4075000,future:own?70500:215000,minutes:5220,
  receipts:13985000,balance:920000,active:own?27:246,done:523,occupancy:own?81:76,free:own?1200:10080,capacity:42000,
  reports:own?3:7,missing:own?2:12,cancelled:34,eligible:128,excluded:4,noSeries:14,debts:17,review:0,
  types:[{name:'פרטי',count:62},{name:'זוגי',count:37},{name:'שלישייה',count:16}],total:115,updated:'2026-12-29T08:00Z',
  rows:[{date:'2026-12-01',start:'10:00',end:'10:30',kind:'השלמה',type:'זוגי',amount:4500,rate:9000,children:2,eligible:true,reason:'שיעור מאושר'}]};
const previous={...example,receipts:12910000,forecast:own?757000:4040000,earned:own?757000:4040000,future:0,minutes:4740,done:490,balance:1240000,occupancy:72,cancelled:41,eligible:120,excluded:5};
bootstrapApplication(ControlCenterComponent,{providers:[provideRouter([],withDisabledInitialNavigation()),
 {provide:ActivatedRoute,useValue:{snapshot:{data:{personal:own},queryParamMap:{get:()=>null}}}},
 {provide:DASHBOARD_SESSION,useValue:{onTenantChange:()=>()=>{},ensureTenantContextReady:async()=>{},requireTenant:()=>({id:'test'})}},
 {provide:InstructorPayrollReportService,useValue:{}},
 {provide:PayrollApiService,useValue:{call:async(action,request)=>request.month.startsWith('2026-12')?example:previous}}]});
`;
(async()=>{
 const js=esbuild.buildSync({stdin:{contents:mock.replace('bootstrapApplication(ControlCenterComponent',source+'\nbootstrapApplication(ControlCenterComponent'),loader:'ts',resolveDir:process.cwd()},write:false,
 bundle:true,tsconfigRaw:{compilerOptions:{experimentalDecorators:true}},target:'es2022'}).outputFiles[0].text;
 let failed=false;
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 for(const personal of [false,true]){
   const page=await browser.newPage({viewport:{width:1366,height:900}});
   page.on('pageerror',e=>{failed=true; console.error(e.message.slice(0,250))});
   page.on('console',m=>{if(m.type()==='error'){failed=true;console.error(m.text().slice(0,240))}});
   await page.route('**/*',route=>route.abort());
   await page.setContent('<html lang="he" dir="rtl"><body style="margin:0;font:16px Arial,sans-serif;background:#f6f8f5"><div style="background:#214937;color:white;padding:10px 32px">בראשית　 /　 תצוגת פיתוח · נתוני הדגמה בלבד</div><app-control-center></app-control-center></body></html>');
   await page.addScriptTag({content:'window.personal='+personal+';'+js});
   await page.getByText(/בחודש הקודם/).first().waitFor({timeout:8000});
   const prefix='docs/control-center-'+(personal?'personal':'management');
   await page.screenshot({path:prefix+'.png',fullPage:true});
   await page.setViewportSize({width:390,height:844});
   if(await page.locator('body').evaluate(el=>el.scrollWidth>390))throw Error('mobile overflow');
   await page.screenshot({path:prefix+'-mobile.png',fullPage:true});
   await page.locator('.card').nth(personal?0:3).click();
   await page.getByText('שיעור מאושר',{exact:false}).waitFor({timeout:4000});
   await page.close();
 }
 if(failed)throw Error('Angular reported errors');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
