// Offline integration test of the real HTTP handler with a signed local tenant token.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createRequire}=require('node:module');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const file=resolve(__dirname,'../functions/lib/bereshit-payroll.js');
const local=createRequire(file);
const jwt=local('jsonwebtoken');
const secret='unit-test-only-secret';
const tenantId='11111111-1111-1111-1111-111111111111';
const secondTenant='22222222-2222-2222-2222-222222222222';
const memberships=[
 {tenant_id:tenantId,role_in_tenant:'instructor'},
 {tenant_id:tenantId,role_in_tenant:'secretary'},
 {tenant_id:secondTenant,role_in_tenant:'instructor'}
];
const lesson={instructor_uid:'u',lesson_id:'a',child_id:'1',instructor_id:'1',lesson_date:'2026-11-02',status:'אושר',start_time:'09:00',end_time:'09:45'};
const data={lessons:[lesson,{...lesson,lesson_id:'z',instructor_id:'2'}],covers:[],absences:[],breaks:[],
 reference:{paymentRules:[],paymentTypes:[{id:'p',name:'פרטי'}],instructors:[{id:'1',name:'self'},{id:'2',name:'private-name'}],
 rates:[{id:'r',instructor_id:'1',effective_from:'2026-01-01',payment_type_id:'p',hourly_agorot:9000}]}};
function handler(){
 const fakeDb={
  from(table){
    const filters={};
    const q={
      select:()=>q,eq(k,v){filters[k]=v;return q},
      maybeSingle:async()=>({data:{schema_name:filters.id===tenantId?'demo':'other'}}),
      then(ok){assert.equal(table,'tenant_users');assert.equal(filters.uid,'u');assert.equal(filters.is_active,true);
        ok({data:memberships.filter(m=>m.tenant_id===filters.tenant_id && m.role_in_tenant===filters.role_in_tenant)})}
    };return q;
  },
  async rpc(name,args){
    if(name==='control_center_activity'){
      assert.equal(args.p_tenant,this.schema==='demo'?tenantId:secondTenant);
      return {data:{allowed:true,teacher:args.p_role==='instructor'?(this.schema==='demo'?'1':'2'):null}};
    }
    assert.equal(name,'payroll_month_data');
    return {data};
  }
 };
 const mocks={
   'firebase-functions/v2/https':{onRequest:(_,fn)=>fn},
   'firebase-functions/params':{defineSecret:()=>({value:()=>secret})},
   'firebase-admin':{apps:[{}],auth:()=>({verifyIdToken:async()=>({uid:'u'})})},
   '@supabase/supabase-js':{createClient:(_url,_key,opt)=>({...fakeDb,schema:opt.db.schema})},
   './gmail/email-core':{SUPABASE_URL_S:{value:()=>''},SUPABASE_KEY_S:{value:()=>''}}
 };
 const out={};
 new Function('exports','require','console',readFileSync(file,'utf8'))(out,k=>mocks[k]??local(k),{error:()=>{}});
 return out.bereshitPayrollApi;
}
async function call(action,role='instructor',patch={},claims={}){
 const token=jwt.sign({sub:'u',role:'authenticated',tenant_id:tenantId,role_in_tenant:role,...claims},secret,{expiresIn:30});
 const res={setHeader(){},status(n){this.code=n;return this},json(v){this.body=v}};
 await handler()({method:'POST',headers:{authorization:'Bearer fixture'},body:{tenantId,tenantSchema:'demo',activeRole:role,
  tenantToken:token,month:'2026-11-01',action,...patch}},res);
 return res;
}
test('personal tile, detail, Excel and office summary reconcile',async()=>{
 const tile=await call('ownSummary');
 assert.equal(tile.code,200);assert.equal(tile.body.result.forecast,6750);
 const exportData=(await call('ownReport')).body.result;
 assert.equal(exportData.salary[0]['סה״כ שכר'],67.5);
 const detail=(await call('ownDetail','instructor',{teacher:'2'})).body.result;
 assert.equal(detail.rows[0].amount,6750);
 assert.equal(detail.total,1);
 assert.doesNotMatch(JSON.stringify([tile.body,exportData,detail]),/private-name|hourly_agorot|paymentRules/);
 const manager=(await call('monthSummary','secretary')).body.result;
 assert.equal(manager.forecast,6750);
 assert.equal(manager.review,1);
});
test('refuses a different signed role, inactive route, wrong farm, user, and missing session',async()=>{
 for(const args of [
  ['monthReport'],['farmActivity'],['reference'],['monthSummary','instructor',{activeRole:'secretary'}],
  ['ownReport','secretary'],['ownDetail','instructor',{tenantSchema:'other'}],
  ['ownDetail','instructor',{}, {sub:'someone'}],['ownDetail','instructor',{}, {tenant_id:'other'}],
  ['ownDetail','instructor',{tenantToken:''}],['ownDetail','parent']
 ]){
   const r=await call(...args);assert.ok([401,403,409].includes(r.code),String(args));assert.ok(!r.body.result);
 }
});

test('same Firebase user in two farms, office privileges apply only to one active membership',async()=>{
  const ctx={tenantId:secondTenant,tenantSchema:'other'}, claims={tenant_id:secondTenant};
  const own=await call('ownDetail','instructor',ctx,claims);
  assert.equal(own.code,200);
  assert.equal(own.body.result.rows[0].person,'private-name');
  assert.equal(own.body.result.rows.length,1);
  assert.equal((await call('monthSummary','secretary',ctx,claims)).code,403);
  assert.equal((await call('ownDetail','instructor',ctx)).code,403);
  assert.equal((await call('monthReport','secretary')).code,200);
  assert.equal((await call('monthReport','instructor')).code,403);
});
test('filter before paging, reject invalid offsets, keep farm and personal totals identical',async()=>{
  assert.equal((await call('ownDetail','instructor',{metric:'excluded'})).body.result.total,0);
  assert.equal((await call('ownDetail','instructor',{metric:'eligible'})).body.result.total,1);
  assert.equal((await call('monthDetail','secretary',{metric:'review'})).body.result.total,1);
  assert.equal((await call('ownDetail','instructor',{offset:-50})).code,400);
});

test('personal report and workbook reject a mismatched instructor uid or non-unique id',async()=>{
 const first=data.lessons[0];
 try{
   first.instructor_uid='unrelated';
   for(const action of ['ownSummary','ownReport','ownDetail'])assert.equal((await call(action)).code,403);
   first.instructor_uid='u';
   data.reference.instructors.push({id:'1',name:'ambiguous'});
   assert.equal((await call('ownReport')).code,403);
 }finally{
   first.instructor_uid='u';
   data.reference.instructors.length=2;
 }
});