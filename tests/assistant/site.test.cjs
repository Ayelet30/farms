const test=require('node:test'),assert=require('node:assert/strict');
const {requireFn,fixtures,ids,childId}=require('./fixtures.cjs');
const {identity,siteClients,siteProvider,siteRequest}=requireFn('./lib/assistant/site');
const {allowed,permit,admit,hold,finish,acquire,siteAllowance}=requireFn('./lib/assistant/site-control');
const {pilotModel,reservation,pilotBudget}=requireFn('./lib/assistant/budget');
const {dispatch}=requireFn('./lib/assistant/orchestrator');
const {allocation}=require('./site-allocation.cjs');
const {samples,topics}=require('./site-payloads.cjs');
const now=Date.now(),signal=new AbortController().signal;
const flags=()=>({enabled:true,accessVerified:true,settingsVerified:true,modelEnabled:false,expiresMs:now+600000,
 testerUid:'office',farmId:ids[0],tools:Object.fromEntries(Object.keys(topics).map(name=>[name,true]))});
const meter=()=>({owner:'',used:0,held:0,review:0,minute:0,day:0,count:0,daily:0,until:0,funded:true});
const context={screen:'home',childId:null,parentUid:null,from:null,to:null};
const usage=()=>({input:0,output:0,reads:0,calls:0,tools:0});
function setup(){
 const f=fixtures(),token=f.issue(),flag=flags(),reads=[];
 const data={farms:[{id:ids[0],schema_name:'bereshit_farm'}],tenant_users:[{role_in_tenant:'secretary'}],
  get_enabled_features_for_schema:[{feature_key:'therapeutic_core'}],farm_settings:[f.settings[0]]};
 const ticket={flag,fresh:async()=>permit(flag,'office',ids[0],Date.now())};
 const db=siteClients({url:'https://synthetic.supabase.co',secret:f.secret,anon:requireFn('jsonwebtoken').sign({role:'anon',ref:'synthetic'},f.secret,{expiresIn:3600})},ticket,'office',token,async(input,init)=>{
  const url=new URL(input),name=url.pathname.split('/').pop(),headers=new Headers(init.headers);
  reads.push(name);
  assert.equal(init.method,'GET');assert.equal(init.redirect,'error');
  assert.equal(headers.get('authorization'),'Bearer '+token);
  assert.equal(headers.get('accept-profile'),name==='farm_settings'?'bereshit_farm':'public');
  assert.equal(url.searchParams.get('limit'),name==='get_enabled_features_for_schema'?'64':'2');
  return Response.json(data[name]);
 });
 const cfg={...f.cfg,db,provider:siteProvider(ticket,()=>assert.fail('provider disabled'))};
 return {f,token,ticket,db,reads,data,flag,cfg,ask:(question,tenantToken=token)=>
  dispatch(cfg,'Bearer synthetic',{tenantToken,question,context,conversationId:null},signal)};
}
test('requires signed secretary, exactly one verified UID, farm, enabled flag and unexpired configuration',()=>{
 const {f,token}=setup();
 assert.equal(identity('office',token,f.secret),ids[0]);
 assert.throws(()=>identity('other',token,f.secret));
 assert.throws(()=>identity('office',f.issue(0,'manager'),f.secret));
 assert.throws(()=>identity('office',token,'wrong'));
 for(const patch of [{testerUid:'other'},{farmId:ids[1]},{enabled:false},{accessVerified:false},{tools:{}},{expiresMs:now}]){
  assert.throws(()=>permit({...flags(),...patch},'office',ids[0],now));
 }
 assert.throws(()=>permit(undefined,'office',ids[0],now));
 permit(flags(),'office',ids[0],now);
 assert.deepEqual(Object.keys(topics).filter(t=>allowed(flags(),t)),['searchSystemDocumentation']);
});
test('direct body cannot supply an entity, oversized period, blank probe or additional authority',async()=>{
 for(const patch of [{context:{...context,childId,screen:'children'}},{context:{...context,from:'2023-01-01',to:'2026-01-01'}},
  {question:''},{testerUid:'office'}]){
  await assert.rejects(siteRequest({},'',{question:'test',tenantToken:'x',context,conversationId:null,...patch},signal),e=>e.status===400);
 }
});
test('all remote flags enabled still cannot read settings or any personal source',async()=>{
 const h=setup();h.flag.modelEnabled=true;
 const r=await h.ask('איך מבטלים שיעור?');
 assert.equal(r.status,200);
 assert.deepEqual(r.body.financialBreakdown,[]);
 assert.equal(h.f.events[0].calls,0);
 const follow=await dispatch(h.cfg,'Bearer synthetic',{tenantToken:h.token,question:'מהן הגדרות הביטול בחווה?',
  context,conversationId:r.body.conversationId},signal);
 assert.equal(follow.status,422);
 const combined=await h.ask('מה קורה כשהורה ביטל שיעור?');
 assert.equal(combined.status,200);assert.equal(combined.body.tables.length,0);
 assert.ok(h.reads.every(n=>['farms','tenant_users','get_enabled_features_for_schema'].includes(n)));
});
test('launcher requires the same active membership and modules as a question',async()=>{
 const h=setup();
 assert.equal((await h.ask('')).body.enabled,true);
 h.data.tenant_users=[];
 assert.equal((await h.ask('')).status,403);
 await assert.rejects(siteRequest({},'',{probe:true,tenantToken:'x'},signal),e=>e.status===401);
 await assert.rejects(siteRequest({},'',{probe:true,tenantToken:'x',uid:'office'},signal),e=>e.status===400);
});
test('documentation works in isolation and cannot read disabled settings or historical records',async()=>{
 const h=setup();h.flag.settingsVerified=false;
 assert.equal((await h.ask('איך מבטלים שיעור?')).status,200);
 assert.equal((await h.ask('מהן הגדרות הביטול בחווה?')).status,422);
 assert.equal((await h.ask('כמה שיעורים היו לו בדצמבר 2026?')).status,422);
 assert.ok(h.reads.every(n=>['farms','tenant_users','get_enabled_features_for_schema'].includes(n)));
});
test('direct requests from another farm, wrong schema, inactive member, missing module and disabled config fail closed',async()=>{
 const h=setup();
 assert.equal((await h.ask('איך מבטלים שיעור?',h.f.issue(1))).status,403);assert.equal(h.reads.length,0);
 for(const change of [x=>x.data.farms[0].schema_name='other',x=>x.data.tenant_users=[],x=>x.data.get_enabled_features_for_schema=[],x=>x.flag.enabled=false]){
  const x=setup();change(x);
  assert.notEqual((await x.ask('איך מבטלים שיעור?')).status,200);
  assert.ok(!x.reads.includes('farm_settings'));
 }
});
test('rejects privileged credentials in place of an anonymous key',()=>{
 const h=setup();
 for(const [role,ref,secret] of [['service_role','synthetic',h.f.secret],['anon','other',h.f.secret],['anon','synthetic','invalid']]){
  const key=requireFn('jsonwebtoken').sign({role,ref},secret,{expiresIn:3600});
  assert.throws(()=>siteClients({url:'https://synthetic.supabase.co',secret:h.f.secret,anon:key},h.ticket,'office',h.token));
 }
});
test('query transport rejects business writes, unapproved columns, routes and tenants before sending',async()=>{
 const h=setup(),a=h.db(usage(),signal),db=a.userDb('bereshit_farm',h.token);
 assert.throws(()=>a.userDb('other',h.token));
 for(const query of [db.from('farm_settings').insert({}),db.from('farm_settings').select('*'),db.from('farm_settings').select(requireFn('./lib/assistant/settings').fields.join(',')).limit(2),
  db.from('children').select('child_uuid'),a.publicDb.rpc('unapproved',{}, {get:true})]){
  assert.ok((await query).error);
 }
 assert.deepEqual(h.reads,[]);
});
test('only documentation is selectable, with no model calls or holds even with all flags true',async()=>{
 const {ticket}=setup();ticket.flag.modelEnabled=true;
 ticket.reserve=async()=>assert.fail('unexpected reservation');
 const provider=siteProvider(ticket),metrics=usage();
 assert.deepEqual(await samples(),require('../../docs/smart-ai-pilot/payloads.json'));
 for(const [name,topic] of Object.entries(topics)){
  const action=provider.plan({topic},[name],metrics,signal);
  if(name==='searchSystemDocumentation')assert.deepEqual(await action,[{name,arguments:'{}'}]);
  else await assert.rejects(action,e=>e.status===422);
 }
 assert.equal(metrics.calls,0);
});
test('meter handles overlaps, ambiguous timeouts, exhausted limits, stale owners and settlement',()=>{
 const a=admit(meter(),'a',now),b=hold(a,'a',now);
 assert.throws(()=>admit(b,'b',now+1));assert.throws(()=>hold(b,'a',now+2));
 const c=admit(b,'b',now+46000);
 assert.equal(c.review,reservation);assert.equal(c.used,reservation);
 assert.throws(()=>finish(c,'a',1));
 assert.equal(finish(b,'a',250).used,250);
 assert.equal(finish(b,'a').review,reservation);
 assert.throws(()=>hold({...a,used:siteAllowance-reservation+1},'a',now));
 assert.throws(()=>hold({...a,funded:false},'a',now));
 for(const limit of [{count:12},{daily:300}])assert.throws(()=>admit({...a,until:0,...limit},'z',now));
});
test('config revision invalidates live ticket and unpaid build blocks a model reservation',async()=>{
 let version=1,record=meter();
 const cfg={get:async()=>({data:flags,updateTime:{version,isEqual:other=>other.version===version}})};
 const row={get:async()=>({data:()=>record})};
 const store={doc:path=>path.endsWith('config')?cfg:row,runTransaction:fn=>fn({get:x=>x.get(),set:(_,m)=>{record=m}})};
 const ticket=await acquire(store,'office',ids[0]);
 await ticket.fresh();await assert.rejects(acquire(store,'office',ids[0]));
 await assert.rejects(ticket.reserve());version++;
 await assert.rejects(ticket.fresh());await ticket.close();
 assert.equal(record.used,0);assert.equal(record.owner,'');
});
test('a single site allocation consumes the same local ledger, never a new allowance',t=>{
 const fs=require('node:fs'),path=require('node:path');
 const folder=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'pilot-budget-'));
 const ledger=pilotBudget(folder);
 t.after(()=>{ledger.close();fs.unlinkSync(path.join(folder,'synthetic-budget.sqlite'));fs.rmdirSync(folder)});
 assert.throws(()=>allocation(false,folder));
 assert.equal(allocation(true,folder).allocated,siteAllowance);
 assert.equal(allocation(true,folder).localRemaining,4_000_000);
 assert.equal(ledger.remaining(),4_000_000);
});
