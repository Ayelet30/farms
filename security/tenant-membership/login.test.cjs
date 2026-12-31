// Exercise the actual Angular session service with in-memory Firebase and Supabase transports.
const test=require('node:test'), assert=require('node:assert/strict'), vm=require('node:vm');
const ts=require('typescript'),fs=require('node:fs');
const path=require('node:path'), {execFileSync}=require('node:child_process');
function candidate(){
 const root=path.resolve(__dirname,'../..'), file='src/app/services/supabaseClient.service.ts';
 const folder=fs.mkdtempSync(path.join(root,'tmp','membership-login-'));
 const dest=path.join(folder,file);
 fs.mkdirSync(path.dirname(dest),{recursive:true});
 fs.copyFileSync(path.join(root,file),dest);
 const prefix=path.relative(root,folder).split(path.sep).join('/');
 if(!fs.readFileSync(dest,'utf8').includes('async function requestBootstrap(')){
   execFileSync('git',['apply','--directory='+prefix,'--include='+prefix+'/'+file,
     'security/tenant-membership/login.patch'],{cwd:root});
 }
 const result=fs.readFileSync(dest,'utf8');
 assert.match(result,/async function requestBootstrap\(/);
 return result;
}
const source=candidate();
const js=ts.transpileModule(source.replaceAll('import.meta','({})'),{compilerOptions:{
  target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
function setup(){
 const actor=uid=>({uid,getIdToken:async()=>uid});
 const auth={currentUser:actor('a')}, events=[],api={};
 const rows={a:[['first','parent'],['second','secretary'],['second','instructor']],b:[['third','manager']]};
 const farm=id=>({id,name:id,schema_name:id+'_farm'});
 const createClient=(_url,_key,opts)=>{
   const bearer=opts.global.headers.Authorization;
   return {schema(name){assert.equal(name,'public');return this},from(table){
    const uid=auth.currentUser.uid;
    assert.equal(bearer,'Bearer '+uid+'.e30=.demo');
    events.push(table);
    const query={select(){return this},eq(key,value){
      if(table==='farms')return {maybeSingle:()=>({data:farm(value)})};
      assert.equal(table,'tenant_users');
      if(key==='uid'){assert.equal(value,uid);return this}
      assert.equal(key,'is_active');assert.equal(value,true);
      return {data:rows[uid].map(([tenant_id,role_in_tenant])=>({tenant_id,role_in_tenant}))};
    }};
    return query;
   }};
 };
 const fetch=async(url,init)=>{
   const uid=auth.currentUser.uid;
   assert.equal(init.headers.Authorization,'Bearer '+uid);
   const params=new URL(url,'https://example.invalid').searchParams;
   const picked=rows[uid]?.find(([id,r])=>!params.has('tenantId')||
     (params.get('tenantId')===id && params.get('role')===r));
   events.push('bootstrap');
   return picked?Response.json({access_token:uid+'.e30=.demo',farm:farm(picked[0]),role_in_tenant:picked[1]})
      :Response.json({error:'no membership'},{status:403});
 };
 vm.runInNewContext(js,{exports:api,console,URLSearchParams,atob,fetch,clearTimeout,setTimeout,
   localStorage:{setItem(){},removeItem(){},getItem(){return null}},
   window:{__RUNTIME__:{SUPABASE_URL:'https://example.invalid',SUPABASE_ANON_KEY:'fixture'}},
   require(name){if(name==='firebase/auth')return {getAuth:()=>auth,signOut:async()=>{}};
     assert.equal(name,'@supabase/supabase-js');return {createClient}}});
 return {api,auth,actor,events};
}
test('cold login authenticates before first read and does not activate an arbitrary farm',async()=>{
 const {api,events}=setup();
 const rows=await api.listMembershipsForCurrentUser(true);
 assert.deepEqual(events.slice(0,2),['bootstrap','tenant_users']);
 assert.equal(rows.length,3);assert.equal(rows[1].farm.id,'second');
 assert.throws(()=>api.requireTenant());
 await api.selectMembership('second','instructor');
 assert.equal(api.requireTenant().id,'second');assert.equal(api.getCurrentRoleInTenantSync(),'instructor');
 await api.selectMembership('second','secretary');assert.equal(api.getCurrentRoleInTenantSync(),'secretary');
 await assert.rejects(api.selectMembership('first','secretary'));
 await api.selectMembership('first','parent');assert.equal(api.requireTenant().id,'first');
});
test('UID switch never serves previous cache or reuses its bearer',async()=>{
 const {api,auth,actor}=setup();
 await api.selectMembership('first','parent');
 auth.currentUser=actor('b');
 assert.equal((await api.listMembershipsForCurrentUser())[0].tenant_id,'third');
 await api.selectMembership('third','manager');assert.equal(api.requireTenant().id,'third');
});
test('denied bootstrap never falls back to an anonymous query',async()=>{
 const {api,auth,actor,events}=setup();
 auth.currentUser=actor('inactive');
 await assert.rejects(api.listMembershipsForCurrentUser(),/no membership/);
 assert.deepEqual(events,['bootstrap']);
});
