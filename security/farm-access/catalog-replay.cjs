// Called only by api.cjs, against its new local cluster. Never execute SQL from the CSV.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {farms}=require('./fixture.cjs');
const roles=['anon','authenticated','service_role'];
const privileges=['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'];
const asKey=x=>x.schema_name+'.'+x.object_name;
async function applyGrants(db,extra) {
 const index=new Map(extra.filter(x=>['v','r'].includes(x.kind)).map(x=>[asKey(x),JSON.parse(x.info)]));
 const objects=(await db.query(`select n.nspname as schema_name,c.relname as object_name,c.relrowsecurity as rls
   from pg_class c join pg_namespace n on n.oid=c.relnamespace
   where (n.nspname=any($1) or (n.nspname='public' and c.relname in ('tenant_users','lessons_with_children')))
   and c.relkind in ('r','v')`,[farms])).rows;
 assert.equal(objects.length,147);
 const commands=[]; let policies=0;
 for(const x of objects){
  const k=asKey(x),meta=index.get(k);
  assert.match(k,/^[a-z_]+\.[a-z_]+$/);assert(meta,k);
  assert.equal(meta.owner,'postgres');assert.equal(meta.column_acl,null);
  assert.equal(x.rls,meta.rls,k+' RLS drift');
  for(const role of roles){
   const grants=meta.roles[role].grants;
   assert(grants.every(g=>privileges.includes(g)));
   commands.push('revoke all on '+k+' from '+role);
   if(grants.length)commands.push('grant '+grants.join(',')+' on '+k+' to '+role);
  }
  // Preserve the catalog's separate operations for the two constant-policy tables.
  // Only fixed tokens are accepted. Never interpolate a policy expression.
  if(['lesson_attendance','tenant_users'].includes(x.object_name)){
   commands.push('drop policy '+(x.object_name==='tenant_users'?'members':'existing')+' on '+k);
   for(const p of meta.policies){
    assert.deepEqual(p.roles,['public']);assert.equal(p.permissive,'PERMISSIVE');
    assert(['SELECT','INSERT','UPDATE','DELETE','ALL'].includes(p.cmd));
    assert([null,'true'].includes(p.qual)&&[null,'true'].includes(p.with_check));
    commands.push('create policy from_catalog_'+(++policies)+' on '+k+' for '+p.cmd+
     (p.qual?' using(true)':'')+(p.with_check?' with check(true)':''));
   }
  }
 }
 await db.query(commands.join(';'));
 const checked=(await db.query(`select n.nspname as schema_name,c.relname as object_name,r.rolname,
   has_schema_privilege(r.oid,n.oid,'USAGE') as usage,r.rolbypassrls as bypass,
   array(select p from unnest($1::text[]) p where has_table_privilege(r.oid,c.oid,p)) grants
   from pg_class c join pg_namespace n on n.oid=c.relnamespace cross join pg_roles r
   where (n.nspname=any($2) or (n.nspname='public' and c.relname in ('tenant_users','lessons_with_children')))
   and c.relkind in ('r','v') and r.rolname=any($3)`,[privileges,farms,roles])).rows;
 assert.equal(checked.length,441);
 for(const {rolname,usage,bypass,grants,...x} of checked){
  assert.deepEqual({usage,bypass,grants},index.get(asKey(x)).roles[rolname],asKey(x)+' '+rolname);
 }
 console.log('Catalog role checks',checked.length,'constant policies',policies);
}

async function signup(db,port,token,meta){
 const ts=require('typescript');
 const actual=require('node:module').createRequire(path.resolve('functions/package.json'))('@supabase/supabase-js');
 const base='http://127.0.0.1:'+port;
 const values={SUPABASE_URL:base,SUPABASE_SERVICE_KEY:token('service_role',0,'local')};
 const modules={
  'firebase-functions/v2/https':{onRequest:(_options,fn)=>fn},
  'firebase-functions/params':{defineSecret:key=>({value:()=>values[key]})},
  'firebase-admin':{apps:[{}]},
  '@supabase/supabase-js':{createClient:(url,key,opts)=>{
   assert.equal(url,base);assert.equal(key,values.SUPABASE_SERVICE_KEY);
   return actual.createClient(url,key,{...opts,global:{fetch:(input,options)=>{
    const u=new URL(String(input));
    assert.equal(u.origin,base);assert.equal(u.pathname,'/rest/v1/secretarial_requests');
    assert.equal(options.method,'POST');
    return fetch(base+'/secretarial_requests'+u.search,{...options,redirect:'error'});
   }}});
  }},
  'node-fetch':()=>{throw Error('external fetch forbidden')},
  './tenant-access':{},crypto:require('node:crypto'),nodemailer:{}
 };
 const source=fs.readFileSync('functions/src/publicSignup.ts','utf8');
 const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
 const api={};
 Function('exports','require','console','fetch','process',js)(api,k=>{assert(Object.hasOwn(modules,k),k);return modules[k]},
 {log(){},warn(){},error(){}},modules['node-fetch'],{env:{}});
 const codes=['bereshit','good_point','moach','raanana'];
 let calls=0;
 for(const [role,fn] of [['parent',api.publicCreateParentSignupRequest],['independent',api.publicCreateIndependentSignupRequest]]){
  for(const [i,farmCode] of [...codes,'invalid-farm-code'].entries()){
   let status,result;
   const body={farmCode,first_name:'Local',last_name:'Test',email:'fixture@example.invalid',phone:'0500000000',id_number:'000000000',address:'test'};
   await fn({method:'POST',body,headers:{}},{setHeader(){},status(s){status=s;return this},json(v){result=v}});
   assert.equal(status,i<4?200:400,role+' '+farmCode+' '+(result?.code??''));calls++;
   if(i>=4)continue;
   const s=farms[i];
   const m=meta.find(x=>x.schema_name===s&&x.object_name==='secretarial_requests');
   const table=JSON.parse(m.info);
   assert.equal(table.rls,false);assert(!table.policies?.length);
   for(const col of ['id','status','request_type','payload','requested_by_uid','requested_by_role','child_id','instructor_id','lesson_occ_id','from_date','to_date'])assert(Object.hasOwn(table.columns,col));
   const rows=(await db.query('select status,requested_by_uid,requested_by_role,request_type from '+s+'.secretarial_requests where id=$1',[result.id])).rows;
   assert.deepEqual(rows,[{status:'PENDING',requested_by_uid:'PUBLIC',requested_by_role:role,request_type:role.toUpperCase()+'_SIGNUP'}]);
   for(const other of farms.slice(0,4).filter(n=>n!==s))
    assert.equal((await db.query('select id from '+other+'.secretarial_requests where id=$1',[result.id])).rowCount,0);
  }
 }
 console.log('Local registration handler checks',calls);
}
// Compare the caller's dependency visibility before/after. This does not stand in for a missing RPC body.
async function instructorAccess(db,extra,token,after){
 for(const [i,s] of farms.slice(0,4).entries()){
  const meta=extra.find(x=>x.schema_name===s&&x.object_name==='instructors');
  const info=JSON.parse(meta.info);
  assert(!info.rls&&info.roles.authenticated.grants.includes('SELECT'));
  await db.query('begin');
  try{
   const claims=Buffer.from(token('parent',i,'a').split('.')[1],'base64url').toString();
   await db.query("select set_config('request.jwt.claims',$1,true)",[claims]);
   await db.query('set local role authenticated');
   const direct=(await db.query('select id_number from '+s+'.instructors')).rowCount;
   assert.equal(direct,after?0:2);
   if(after)assert.equal((await db.query('select id_number from '+s+'.booking_instructors_v1')).rowCount,2);
  }finally{await db.query('rollback')}
 }
 console.log('Parent instructor scope',after?'after: private 0, directory 2':'before: direct 2','across 4 schemas');
}
module.exports={applyGrants,signup,instructorAccess};
