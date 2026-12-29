// Only these reviewed, read-only definitions are admitted in the transient WASM database.
// No dump is run. Changes require re-review. No network connection is used here.
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const {PGlite}=require('@electric-sql/pglite');
const {farms,fixture,id}=require('./fixture.cjs');
const {catalog,extra}=JSON.parse(fs.readFileSync(0,'utf8').replace(/^\uFEFF/,''));
const approved=new Map([
 ['my_completed_intakes()','5b39faaf86ad9aae7f16ca09a9ee1a3437a567f8e8b67a5ad49b3545157355c4'],
 ['my_instructor_intakes()','d2c47a6b78f69c959b5f95aa42facdd159a7b8480fdccf1d8f427b87c809b3af'],
 ['get_enabled_features_for_schema(p_schema_name text)','d6b06c1576f47e9ece134cf5ce882de597f3761e813584e546440c83bf489a3f']
]);
const db=new PGlite(),active=farms.slice(0,4);
const sql=name=>fs.readFileSync(__dirname+'/'+name+'.sql','utf8');
async function call(i,role,fn,tenant=i,uid='a'){
 await db.exec('begin;set local role authenticated;');
 try{
  await db.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({role:'authenticated',sub:uid,tenant_id:id(tenant),role_in_tenant:role})]);
  return (await db.query('select '+active[i]+'.'+fn+' as result')).rows[0].result;
 }finally{await db.exec('rollback')}
}
async function main(){
 await db.exec(fixture);
 await db.exec(`create table public.farm_packages(farm_id uuid,package_id uuid, enabled boolean);
 create table public.feature_packages(id uuid,is_active boolean);
 create table public.features(package_id uuid,key text,is_active boolean);
 insert into public.farm_packages select id,'00000000-0100-0000-0000-000000000001',true from public.farms;
 insert into public.feature_packages values ('00000000-0100-0000-0000-000000000001',true);
 insert into public.features values('00000000-0100-0000-0000-000000000001','local_fixture',true);`);
 for(const s of active){
  // Controlled dependency outputs deliberately include a row regardless of actor.
  // This tests the new outer guard, never certifies the missing inner bodies.
  await db.exec(`set search_path=`+s+`,public;
    alter table children add first_name text default 'Local', add last_name text default 'Fixture';
    create table child_intakes(id int,child_id int);
    insert into child_intakes values(91,1);
    create table intake_responses(intake_id int,section text,status text,draft_token text);
    create function instructor_completed_ids() returns table(id int,submitted_at date)
       language sql as $$select 91,date '2026-01-01'$$;
    create function instructor_intake_queue() returns table(id int,child_id int,created_at date)
       language sql as $$select 91,1,date '2026-01-01'$$;
    revoke execute on function instructor_completed_ids(),instructor_intake_queue() from public;
    reset search_path;`);
 }
 const seen=new Set();
 for(const x of catalog.filter(x=>x.kind==='routine'&&JSON.parse(x.execution).security_definer)){
  const s=x.schema_name,n=x.object_name,signature=s+'.'+n;
  assert(approved.has(n)&&!seen.has(signature));
  assert(n.startsWith('get_enabled')?s==='public':active.includes(s));
  const definition=x.definition.replace(/\r\n/g,'\n').trim();
  const normalized=definition.replaceAll(s+'.','s.').replaceAll("'"+s+"'","'s'");
  assert.equal(crypto.createHash('sha256').update(normalized).digest('hex'),approved.get(n),signature);
  assert(definition.startsWith('CREATE OR REPLACE FUNCTION '+signature));
  const d=JSON.parse(extra.find(m=>m.schema_name===s&&m.object_name===n).info);
  assert(d.definer&&d.owner==='postgres');
  await db.exec(definition+';');
  const f=s+'.'+(s==='public'?'get_enabled_features_for_schema(text)':n);
  await db.exec('revoke all on function '+f+' from public,anon,authenticated,service_role;');
  for(const role of ['anon','authenticated','service_role']){
   if(d.roles[role].execute)await db.exec('grant execute on function '+f+' to '+role);
  }
  seen.add(signature);
 }
 assert.equal(seen.size,9);
 const results=async()=> (await db.query("select p.oid,pg_get_functiondef(p.oid) def,p.proacl::text acl from pg_proc p where proname in ('my_completed_intakes','my_instructor_intakes','get_enabled_features_for_schema') order by 1")).rows;
 const before=await results();
 const baseline=[];
 for(const [i] of active.entries())for(const fn of [...approved.keys()].slice(0,2)){
  const x=await call(i,'instructor',fn);
  assert.equal(x[0].id,91);baseline.push({i,fn,x});
 }
 await db.exec(sql('install'));await db.exec(sql('install'));
 for(const {i,fn,x} of baseline){
  assert.deepEqual(await call(i,'instructor',fn),x);
  assert.deepEqual(await call(i,'parent',fn),[]);
  assert.deepEqual(await call(i,'instructor',fn,(i+1)%4),[]);
  assert.deepEqual(await call(i,'instructor',fn,i,'outsider'),[]);
 }
 await db.exec('set role anon');
 const features=await db.query('select * from public.get_enabled_features_for_schema($1)',[active[0]]);
 assert.equal(features.rows[0].feature_key,'local_fixture');
 await db.exec('reset role');
 assert((await db.query(sql('after'))).rows.every(x=>x.verified));
 await db.exec(sql('rollback'));assert.deepEqual(await results(),before);
 console.log('9 reviewed SQL definitions; 8 intake comparisons; 24 guard denials; feature lookup; definition and grant rollback OK');
}
main().catch(e=>{console.error(e.message,e.where);process.exitCode=1}).finally(()=>db.close());
