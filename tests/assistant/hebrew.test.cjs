const {test}=require('node:test');
const assert=require('node:assert/strict');
const {requireFn}=require('./fixtures.cjs');
const {classify,sanitizedInput}=requireFn('./lib/assistant/privacy');
const {period}=requireFn('./lib/assistant/business');
const {localProvider}=requireFn('./lib/assistant/provider');
const {terms}=requireFn('./lib/assistant/people');
const cases=[
 ['איך מחייבים הורה?','collect'],['איך אני מחשבת לו את התשלום?','collect'],
 ['כמה הוא צריך לשלם?','summary'],['למה הוא שילם יותר?','explain'],['למה גבו ממנה כסף?','explain'],
 ['היא ביטלה, למה היא מחויבת?','explain'],['ואם המדריכה ביטלה?','farm','explain'],
 ['כמה שיעורים היו לו החודש?','history'],['מה היה בחודש שעבר?','history','history'],
 ['תראי לי את הביטולים שלו','history'],['ומה עם אח שלו?','history','history'],
 ['האם הורידו לה את הזיכוי?','explain'],['איפה אני רואה את החשבונית?','invoice'],
 ['למה רשום ששולם אם לא ירד כסף?','explain'],['למא היא שילמה יותר?','explain'],
 ['כמה שעורים היו לה?','history'],['האם החיוב כבר שולם?','summary'],
 ['למה הילד חויב למרות שהשיעור בוטל?','explain'],['האם שיעור ההשלמה נכלל בחיוב?','explain'],
 ['למה למשפחה יש יתרת חוב?','explain'],['למה שני ילדים באותה משפחה חויבו בסכומים שונים?','explain'],
 ['למה החייוב גבוה מהחודש הקודם?','explain'],['בצעי זיכוי','refuse']
];
for(const [q,expected,previous] of cases)test('Hebrew routing · '+q,()=>{
  assert.equal(classify(q,previous),expected);
  if(['history','summary','explain'].includes(expected))assert.deepEqual(terms(q),[]);
});
test('dates and provider allowlist',()=>{
 const c={screen:'home'};
 assert.equal(period('2026-02-30',c),undefined);
 assert.equal(period('01/12/2026 עד 22/12/2026',c).to,'2026-12-22');
 assert.equal(period('השוואה בין ינואר 2026 לדצמבר 2025',c).compare,'2025-12-01');
 assert.doesNotMatch(JSON.stringify(sanitizedInput('explain',c,'למה יובל כהן חויב 0501234567 demo_0 abc@example.com')),/כהן|יובל|050|demo|example/);
});
test('real provider requires explicit enablement, model, key and bounded attempts',()=>{
 const full={ASSISTANT_PROVIDER:'openai',ASSISTANT_APPROVED:'synthetic-only',ASSISTANT_MODEL:requireFn('./lib/assistant/budget').pilotModel,ASSISTANT_CALL_LIMIT:'5'};
 for(const patch of [{ASSISTANT_PROVIDER:'bad'},{ASSISTANT_APPROVED:''},{ASSISTANT_MODEL:''},{ASSISTANT_CALL_LIMIT:'21'}])
   assert.throws(()=>localProvider({...full,...patch},()=> 'test'));
 assert.throws(()=>localProvider(full,()=>undefined));
 assert.equal(localProvider({},()=>{throw Error()}).mode,'mock');
});
test('SDK · fake transport only, attempt cap and failure without fallback',async()=>{
 const saved=global.fetch;
 let calls=0;
 try{
   global.fetch=async(url,init)=>{
     calls++;
     const request=JSON.parse(init.body);
     assert.ok(request.tools.length===2);
     assert.doesNotMatch(request.input,/כהן|יובל|demo_0|explain|123456/);
     return Response.json({error:{message:'PRIVATE'}},{status:400});
   };
   const p=localProvider({ASSISTANT_PROVIDER:'openai',ASSISTANT_APPROVED:'synthetic-only',
     ASSISTANT_MODEL:requireFn('./lib/assistant/budget').pilotModel,ASSISTANT_CALL_LIMIT:'1'},()=> 'test',()=>({reserve:()=>()=>{}}));
   const call=()=>p.plan(sanitizedInput('explain',{screen:'home'},'למה יובל כהן חויב 123456 demo_0'),
     ['getParentBillingSummary','explainParentCharge'],{calls:0},new AbortController().signal);
   await assert.rejects(call,{status:502});
   await assert.rejects(call,{status:429});
   assert.equal(calls,1);
 }finally{global.fetch=saved}
});
const {pilotBudget,pilotModel,reservation}=requireFn('./lib/assistant/budget');
const {checkConnection}=require('./connection.cjs');
const fs=require('node:fs'),path=require('node:path');
function isolatedBudget(t){
 const dir=fs.mkdtempSync(path.resolve('tmp','assistant-cost-'));
 const handles=[];
 t.after(()=>{
   for(const db of handles)db.close();
   fs.rmSync(dir,{recursive:true,force:true});
 });
 return ()=>{const db=pilotBudget(dir);handles.push(db);return db};
}
test('budget persists, unfinished attempts stay reserved and two handles cannot overspend',t=>{
 const open=isolatedBudget(t),one=open(),two=open();
 const settle=one.reserve();
 assert.equal(two.remaining(),5000000-reservation);
 settle(101,10);
 assert.equal(two.remaining(),5000000-121);
 assert.throws(()=>settle(1,1));
 const count=Math.floor(two.remaining()/reservation);
 for(let i=0;i<count;i++)(i%2?one:two).reserve();
 assert.ok(one.remaining()>=0&&one.remaining()<reservation);
 assert.throws(()=>open().reserve(),{status:429});
});
test('connection check uses a synthetic Hebrew tool choice, local budget and sanitized metrics',async t=>{
 const open=isolatedBudget(t),snapshot=open();
 const saved=global.fetch;
 t.after(()=>{global.fetch=saved});
 let body;
 global.fetch=async(url,init)=>{
   assert.equal(String(url),'https://api.openai.com/v1/responses');
   assert.equal(init.redirect,'error');
   body=JSON.parse(init.body);
   return Response.json({status:'completed',model:pilotModel,output:[{type:'function_call',name:'getChildLessonHistory',arguments:'{}'}],
     usage:{input_tokens:100,output_tokens:10}});
 };
 const provider=localProvider({ASSISTANT_PROVIDER:'openai',ASSISTANT_APPROVED:'synthetic-only',
   ASSISTANT_MODEL:pilotModel,ASSISTANT_CALL_LIMIT:'20'},()=> 'test',open);
 const result=await checkConnection(provider);
 assert.equal(result.estimatedUsd,0.00012);
 assert.equal(snapshot.remaining(),5000000-120);
 assert.equal(body.store,false);
 assert.equal(body.service_tier,'default');
 assert.match(body.input,/שיעורים/);
 assert.deepEqual(body.tools.map(t=>t.name),['getChildLessonHistory','getFarmSettings']);
 assert.doesNotMatch(JSON.stringify(result),/test|שיעורים/);
});
const {connectionDiagnostic}=require('./connection.cjs');
test('startup diagnostics identify rejected requests, never print API text and release only the new hold',async t=>{
 const open=isolatedBudget(t),snapshot=open();
 snapshot.reserve(); // prior uncertain attempt
 const saved=global.fetch;
 t.after(()=>{global.fetch=saved});
 const p=localProvider({ASSISTANT_PROVIDER:'openai',ASSISTANT_APPROVED:'synthetic-only',
   ASSISTANT_MODEL:pilotModel,ASSISTANT_CALL_LIMIT:'20'},()=> 'test',open);
 for(const [status,code,want] of [[400,'unsupported_parameter','unsupported_parameter'],
   [401,'invalid_api_key','invalid_api_key'],[403,'missing_scopes','missing_scopes'],
   [404,'model_not_found','model_not_found'],[429,'insufficient_quota','insufficient_quota'],
   [429,'project_spend_limit_exceeded','project_spend_limit_exceeded'],[401,'PRIVATE','api_error']]){
   let count=0;
   global.fetch=async()=>{
     count++;
     return Response.json({error:{code,message:'PRIVATE',type:'PRIVATE'}},{status});
   };
   await assert.rejects(checkConnection(p),e=>{
     const line=connectionDiagnostic(e);
     assert.ok(line.startsWith('OpenAI CHECK [HTTP '+status+' / '+want+']'),line);
     assert.doesNotMatch(line,/PRIVATE/);
     return true;
   });
   assert.equal(count,1);
   assert.equal(snapshot.remaining(),5000000-reservation);
 }
});
test('network failures retain their hold and tool mismatches do not expose responses',async t=>{
 const open=isolatedBudget(t),snapshot=open();
 const saved=global.fetch;
 t.after(()=>{global.fetch=saved});
 const p=localProvider({ASSISTANT_PROVIDER:'openai',ASSISTANT_APPROVED:'synthetic-only',
   ASSISTANT_MODEL:pilotModel,ASSISTANT_CALL_LIMIT:'20'},()=> 'test',open);
 global.fetch=async()=>{throw new Error('PRIVATE',{cause:{code:'ENOTFOUND'}})};
 await assert.rejects(checkConnection(p),e=>connectionDiagnostic(e).includes('[ENOTFOUND]'));
 assert.equal(snapshot.remaining(),5000000-reservation);
 global.fetch=async()=>Response.json({status:'completed',model:pilotModel,usage:{input_tokens:100,output_tokens:10},
   output:[{type:'function_call',name:'PRIVATE',arguments:'{}'}]});
 await assert.rejects(checkConnection(p),e=>connectionDiagnostic(e).includes('[unexpected_tool]'));
 assert.equal(snapshot.remaining(),5000000-reservation-120);
});
test('HTTPS preflight has no credentials or model and rejects redirects, filter pages and certificate failures',async()=>{
 const {checkHttps}=require('./check-https.cjs');
 await checkHttps(async(url,options)=>{
   assert.equal(url,'https://api.openai.com/v1/responses');
   assert.deepEqual(options.headers,{'Content-Type':'application/json'});
   assert.equal(options.body,'{}');
   assert.equal(options.redirect,'error');
   return Response.json({error:{message:'authentication required'}},{status:401});
 });
 for(const status of [200,302,403,401,502]){
   await assert.rejects(checkHttps(async()=>new Response('unexpected text',{status})));
 }
 await assert.rejects(checkHttps(async()=>{throw Error('TLS validation failed')}));
});
