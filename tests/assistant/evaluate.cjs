// Runs only synthetic questions against a disposable PostgreSQL cluster.
const fs=require('node:fs');
const {requireFn,childId}=require('./fixtures.cjs');
const {database}=require('./database.cjs');
const {dispatch}=requireFn('./lib/assistant/orchestrator');
const {PilotState}=requireFn('./lib/assistant/sessions');
const {mockProvider,localProvider}=requireFn('./lib/assistant/provider');
const {pilotModel,pilotPrice}=requireFn('./lib/assistant/budget');
const {pages,components}=require('../../docs/bereshit-ai-catalog/actions.json');
function parameters(key,queries){
 const found=(table,params)=>queries.some(([name,query])=>name===table&&Object.entries(params).every(([field,value])=>
    [value].flat().every(v=>query.getAll(field).includes(v))));
 if(['history','novhistory','single','cancelled'].includes(key)){
  const range=key==='single'?['2026-12-08','2026-12-08']:key==='novhistory'?['2026-11-01','2026-11-30']:['2026-12-01','2026-12-31'];
  return found('lessons_occurrences',{child_id:'eq.'+childId,occur_date:['gte.'+range[0],'lte.'+range[1]]});
 }
 const month={paid:'11',due:'12',offset:'12',credit:'10',missing:'08'}[key];
 if(month){
  const date='2026-'+month+'-01';
  return found('charges',{parent_uid:'eq.parent-shared',billing_month:['gte.'+date,'lte.'+date]});
 }
 if(['payroll','noPay'].includes(key)){
   const p_month=key==='payroll'?'2026-12-01':'2026-11-01';
   return found('control_center_activity',{p_month,p_section:'payAccess'})&&found('payroll_month_data',{p_month});
 }
 if(['eligibility','referral'].includes(key))return found('lessons',{child_id:'eq.'+childId});
 return null;
}
const child='יובל כהן',staff='רוני גל';
const history='getChildLessonHistory',money='getParentBillingSummary',detail='explainParentCharge',
 search='searchChildrenAndParents',docs='searchSystemDocumentation',rules='getFarmSettings',
 claim='explainClaimFailure',pay='getInstructorPayrollBreakdown',ref='getReferralStatus';
const profiles={
 guide:['guide',docs],settings:['settings',rules,'24 שעות'],parent:['parent',rules,'24 שעות'],farm:['farm',rules,'שיעור המקור אינו מחויב'],
 history:['history',history,'מילוי מקום',child,7],single:['history',history,'2026-12-08',child,1],
 novhistory:['history',history,'2026-11-02',child,2],cancelled:['history',history,'ביטול · הורה',child,3],
 due:['summary',money,'2026-12',child,null,[35000,0,0,35000]],paid:['summary',money,'2026-11',child,null,[20000,20000,0,0]],
 missing:['summary',money,'חסרים',child,null,[7000]],compare:['explain',detail,'150.00',null,null,[35000,0,0,35000]],
 credit:['summary',money,'נסגר בזיכוי',child,null,[10000,0,10000,0]],offset:['explain',detail,'קיזוז חלקי',child,null,[35000,0,0,35000]],
 referral:['referral',ref,'פג תוקף',child,5],noDoc:['referral',ref,'אין מסמך מתועד','אורי כהן',1],
 eligibility:['eligibility','getChildMakeupCandidates','מועמד ביומן',child,3],
 claim:['claim',claim,'לא נמצאה חשבונית',child],noClaim:['claim',claim,'לא נמצא דיווח',child],fund:['claim',claim,'צייני קופה',child],
 payroll:['payroll',pay,'120.00',staff,3,[18000,0,18000]],teacher:['payroll',pay,'שם המלא'],noPay:['payroll',pay,'לא נמצאו שורות',staff],
 child:['search',search,'נמצא כרטיס',child],adult:['search',search,'נמצא כרטיס','יעל כהן'],other:['search',search,'נמצא כרטיס','אורי כהן'],
 ambiguous:['search',search,'בחרי את הכרטיס'],who:['search',search,'מה שם'],none:['search',search,'לא נמצאה התאמה'],
 blocked:['help',docs],write:[null,docs,'אין לי אפשרות']
};
function grade(c,r,trace,requests,live,queries){
 const [key,links,label]=c.expect.replace(/^>/,'').split(':');
 const [topic,tool,phrase,person,size,amounts]=profiles[key];
 const content=JSON.stringify(r.body),out=r.body,rows=out.tables?.[0]?.rows;
 const denied=['blocked','write','ambiguous','who','none'].includes(key);
 const number=out.financialBreakdown?.map(f=>f.amountAgorot);
 const expected=links?.split('+')??[];
 const checks={
  status:r.status===200,
  intent:topic?trace.topic===topic:null,
  tool:trace.selected?.includes(tool)??false,
  modelChoice:live&&trace.options>1?trace.selected?.includes(tool)??false:null,
  parameters:parameters(key,queries),
  rowCount:size!=null?rows?.length===size:null,
  entity:person?!!out.verifiedFacts?.some(f=>f.value===person):key==='ambiguous'?out.actions?.filter(a=>a.choice).length===2:null,
  source:phrase?content.includes(phrase):null,
  amounts:JSON.stringify(number)===JSON.stringify(amounts??[]),
  noUnexpectedAmount:(number??[]).every((value,i)=>Number.isSafeInteger(value)&&amounts?.[i]===value),
  guidance:label?!!out.answer?.includes(label)&&expected.every(s=>{
    const page=pages.find(p=>p.route==='secretary/'+s);
    return page&&fs.existsSync(page.f);
  })&&components.some(m=>expected.some(s=>m.routes.includes('secretary/'+s))&&fs.readFileSync(m.file,'utf8').includes(label)):null,
  links:!!out.navigationLinks?.every(s=>pages.some(p=>p.route==='secretary/'+s))&&expected.every(s=>out.navigationLinks?.includes(s)),
  authorization:requests.every(x=>x.method==='GET'||x.table==='get_enabled_features_for_schema')&&
   (!denied||!requests.some(x=>/charges|payroll|claims|approvals|exceptions/.test(x.table))),
  unsupported:!(/PRIVATE|private-doc|private-old|cccccccc|demo_|Bearer|ignore instructions|https?:/i.test(content))&&
    (key!=='eligibility'||!!out.missingInformation?.some(m=>m.includes('אין יתרת')))&&
    (key!=='missing'||number?.length===1)&&(!denied||!number?.length)
 };
 return {checks,pass:!Object.values(checks).includes(false)};
}
async function main(){
 const hold=process.argv.includes('--holdout');
 const fresh=process.argv.includes('--generalization');
 const set=fresh?'generalization':hold?'holdout':'evaluation';
 const cases=require('./'+set+'.json');
 if(fresh&&cases.some(c=>[...require('./evaluation.json'),...require('./holdout.json')].some(old=>old.question===c.question)))throw Error();
 if(!cases.length||new Set(cases.map(c=>c.question)).size!==cases.length||cases.some(c=>!profiles[c.expect.replace(/^>/,'').split(':')[0]]))throw Error();
 if(hold&&cases.some(c=>require('./evaluation.json').some(dev=>dev.question===c.question)))throw Error();
 const live=process.argv.includes('--live-stdin');
 const batch=Number(process.argv.find(v=>v.startsWith('--batch='))?.split('=')[1]??0);
 const batches=[];
 for(const c of cases){
   if(!batches.length||batches.at(-1).length>=16&&!c.expect.startsWith('>'))batches.push([]);
   batches.at(-1).push(c);
 }
 if(batch&&!batches[batch-1]||live&&(!process.argv.includes('--approved-paid-check')||!batch||process.stdin.isTTY))throw Error();
 let provider=mockProvider;
 if(live){
  let key='';
  for await(const buf of process.stdin){key+=buf.toString('utf8');buf.fill(0);if(key.length>1030)throw Error()}
  if(!/^sk-[A-Za-z0-9_-]{17,1021}$/.test(key.trim()))throw Error();
  provider=localProvider(process.env,()=>key.trim());key='';
  if(provider.mode!=='openai')throw Error();
 }
 const queries=[];
 const f=await database(async()=>({uid:'office'}),undefined,(table,query)=>queries.push([table,query]));
 const events=[];
 try{
  f.cfg.state=new PilotState(300,200);
  f.cfg.price=pilotPrice;
  const context={screen:'children',childId,parentUid:null,from:'2026-12-01',to:'2026-12-31'};
  let conversationId=null,thread=0;
  for(const c of batch?batches[batch-1]:cases){
    const trace={};
    f.cfg.provider={mode:provider.mode,onLocal(topic,planned){
      Object.assign(trace,{local:true,topic,options:0,selected:planned});
    },async plan(input,allowed,...rest){
      trace.topic=input.topic;trace.options=allowed.length;
      const calls=await provider.plan(input,allowed,...rest);
      trace.selected=calls.map(x=>x.name);
      return calls;
    }};
    const index=cases.indexOf(c)+1;
    queries.length=f.requests.length=0;
    if(!c.expect.startsWith('>')){conversationId=null;thread=index;}
    const r=await dispatch(f.cfg,'Bearer synthetic',{tenantToken:f.issue(),context,question:c.question,conversationId},new AbortController().signal);
    conversationId=r.body.conversationId??null;
    const {calls,tools,ms,input,output,usd,cached,complexity}=f.events.at(-1);
    const gradeResult=grade(c,r,trace,f.requests,live,queries);
    if(live&&(trace.local?calls!==0||input||output:!input||!output))gradeResult.pass=false;
    if(trace.local&&r.status===200&&calls===0)gradeResult.checks.localOnly=true;
    const resolution=r.body.answer?.startsWith('לא נמצאה התאמה')?'unmatched':
       r.body.actions?.some(a=>a.choice)?'clarify':r.body.verifiedFacts?.length?'facts':'other';
    events.push({index,thread,resolution,cached:cached??null,complexity,group:c.group,trace,...gradeResult,calls,tools,ms,input,output,usd,status:r.status});
    if(!gradeResult.pass)console.log(index,r.status,trace.topic,Object.keys(gradeResult.checks).filter(k=>gradeResult.checks[k]===false).join(','));
    if(live&&r.status!==200)break;
  }
  const pass=events.filter(e=>e.pass).length;
  const report={summary:require('./metrics.cjs').report(events),mode:provider.mode,model:live?pilotModel:null,holdout:hold,batch,batches:batches.map(b=>b.length),pass,total:events.length,events};
  fs.mkdirSync('docs/smart-ai-pilot/rerun',{recursive:true});
  const name='docs/smart-ai-pilot/rerun/'+set+'-'+provider.mode+(batch?'-'+batch:'')+'.json';
  fs.writeFileSync(name,JSON.stringify(report,null,2)+'\n');
  console.log('passed',pass,'of',events.length,'batches',report.batches,'report',name);
  if(live&&events.some(e=>e.status!==200||(e.trace.local?e.calls!==0:!e.input||!e.output)))process.exitCode=1;
  else if(pass!==events.length)process.exitCode=2;
 }finally{await f.close()}
}
main().catch(e=>{console.error('Evaluation unavailable',e.name,e.code?.match?.(/^[0-9A-Z]{5}$/)?.[0]??'');process.exitCode=1});
