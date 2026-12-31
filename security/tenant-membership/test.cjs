// Disposable PostgreSQL WASM. No network or real identities.
'use strict';
const {PGlite}=require('@electric-sql/pglite');
const fs=require('node:fs'), assert=require('node:assert/strict');
const {farms,id}=require('../farm-access/fixture.cjs');
const sql=name=>fs.readFileSync(__dirname+'/'+name+'.sql','utf8').replaceAll('\r','');
const install=sql('install'), rollback=sql('rollback');
const original=rollback.match(/CREATE OR REPLACE FUNCTION[^]*?\$function\$;/)[0];
const roles=['secretary','parent','instructor','admin','manager','independent','coordinator'];
const db=new PGlite();
const run=async q=>(await db.query(q)).rows;
const fixture=`
create role anon; create role authenticated; create role service_role bypassrls;
create role teammate;
create table public.farms(id uuid primary key,schema_name text);
create table public.users(uid text primary key);
grant delete,select on public.users to anon,authenticated;
grant select on public.farms to authenticated,service_role;
create type public.tenant_role as enum ('${roles.join("','")}');
create table public.farm_packages(farm_id uuid, package_id uuid,enabled boolean);
create table public.feature_packages(id uuid,is_active boolean);
create table public.features(package_id uuid,key text,is_active boolean);
${farms.map((s,i)=>`
create schema ${s};
grant usage on schema ${s} to authenticated;
create table ${s}.role(id bigint primary key,"table" text);
grant select on ${s}.role to authenticated;
insert into ${s}.role values (1,'secretaries'),(2,'parents'),(3,'instructors'),(4,'admins'),(5,'managers'),(6,'independent_riders'),(7,'coordinators');
insert into public.farms values ('${id(i)}','${s}');
insert into public.farm_packages values ('${id(i)}','${id(i)}',true);
insert into public.feature_packages values ('${id(i)}',true);
insert into public.features values ('${id(i)}','m${i}',true), ('${id(i)}','hidden',false);
`).join('')}
create table public.tenant_users(
 tenant_id uuid references public.farms on delete cascade,
 uid text references public.users on delete cascade,
 role_in_tenant public.tenant_role,role_id bigint references bereshit_farm.role(id),
 is_active boolean,created_at timestamptz default now(),updated_at timestamptz default now(),
 primary key(tenant_id,uid,role_id),unique(tenant_id,uid,role_in_tenant));
grant all on public.tenant_users to anon,authenticated,service_role;
grant select,insert,update,delete on public.tenant_users to teammate;
alter table public.tenant_users enable row level security;
create policy tenant_users_select on public.tenant_users for select using(true);
create policy tenant_users_insert_any on public.tenant_users for insert with check(true);
create policy tenant_users_update_any on public.tenant_users for update using(true) with check(true);
insert into public.users select unnest(array['${roles.join("','")}','new','inactive','other','multi']);
insert into public.tenant_users
select f.id,r::text,r,n,true from public.farms f,unnest(enum_range(null::tenant_role)) with ordinality as t(r,n);
insert into public.tenant_users values ('${id(0)}','inactive','secretary',1,false),
 ('${id(0)}','other','secretary',1,true), ('${id(0)}','multi','secretary',1,true),
 ('${id(0)}','multi','parent',2,true), ('${id(1)}','multi','instructor',3,true);
${original}
grant execute on function public.get_enabled_features_for_schema(text) to anon,authenticated,service_role;
`;
const snapshot=()=>run(`select pg_get_functiondef(p.oid) as rpc,
  (select jsonb_agg(a order by a.grantee,a.privilege_type) from aclexplode(p.proacl) a) as execute,
  (select jsonb_agg(a order by a.grantee,a.privilege_type) from aclexplode(c.relacl) a) as grants,
  (select jsonb_agg(attacl::text order by attnum) from pg_attribute where attrelid=c.oid) as columns,
  (select jsonb_agg(x order by policyname) from pg_policies x where tablename='tenant_users') as policies,
  (select count(*) from pg_trigger where tgrelid=c.oid) as triggers,
  (select count(*) from public.tenant_users) as rows
 from pg_proc p,pg_class c where p.oid='public.get_enabled_features_for_schema(text)'::regprocedure
 and c.oid='public.tenant_users'::regclass`);
const claims=(role,i=0,uid=role)=>({role:'authenticated',sub:uid,tenant_id:id(i),role_in_tenant:role});
let checks=0;
async function check(j,q,expected){
 await db.exec('begin; set local role '+j.role);
 try{
   await db.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify(j)]);
   if(expected==='denied')await assert.rejects(run(q),e=>e.code==='42501');
   else assert.deepEqual(await run(q),expected);
   checks++;
 }catch(e){console.error('Synthetic check',checks+1,j.role,j.role_in_tenant,q);throw e}
 finally{await db.exec('rollback')}
}
const add=(i,uid='new',kind='parent',rid=2,active=true)=>`insert into public.tenant_users
 (tenant_id,uid,role_in_tenant,role_id,is_active) values ('${id(i)}','${uid}','${kind}',${rid},${active})
 on conflict(tenant_id,uid,role_in_tenant) do nothing returning uid`;
const rpc=s=>`select * from public.get_enabled_features_for_schema('${s}')`;
async function main(){
 await db.exec(fixture);
 const before=await snapshot();
 await db.exec("update toranto_farm.role set id=8 where id=2");
 await assert.rejects(db.exec(install),/Inconsistent role mapping/);
 await db.exec('rollback; update toranto_farm.role set id=2 where id=8');
 assert.deepEqual(await snapshot(),before);
 await db.exec(install);
 const anon={role:'anon'},service={role:'service_role'};
 const read='select uid from public.tenant_users';
 assert.deepEqual(await run(rpc(farms[0])),[{feature_key:'m0'}]);
 assert.deepEqual(await run("select provolatile from pg_proc where oid='public.get_enabled_features_for_schema(text)'::regprocedure"),[{provolatile:'s'}]);
 await check(service,read+" where uid='multi' and is_active",Array(3).fill({uid:'multi'}));
 await check(claims('secretary'),read+" where uid='admin'",[]);
 await check(claims('secretary'),read+" where uid='parent'",[{uid:'parent'}]);
 await check(claims('secretary'),read+" where uid='instructor'",[{uid:'instructor'}]);
 await check(claims('parent'),rpc('unknown_farm'),[]);
 await db.exec("update public.farm_packages set enabled=false");
 await check(claims('secretary'),rpc(farms[0]),[]);
 await db.exec("update public.farm_packages set enabled=true; update public.feature_packages set is_active=false");
 await check(claims('secretary'),rpc(farms[0]),[]);
 await db.exec("update public.feature_packages set is_active=true");
 await check(claims('secretary'),add(0,'new','independent',6),'denied');
 await check(claims('secretary'),add(0,'parent').replace('do nothing','do update set is_active=true'),'denied');
 await check(claims('secretary'),add(0,'new','admin',4),'denied');
 for(const q of [read,add(0),rpc(farms[0])]) await check(anon,q,'denied');
 for(const [i,s] of farms.entries()){
  const next=(i+1)%farms.length;
  for(const role of roles){
   const j=claims(role,i);
   await check(j,read+" where uid='"+role+"' and is_active",farms.map(()=>({uid:role})));
   await check(j,read+" where uid='other' and tenant_id='"+id(0)+"'",role==='secretary'&&i===0?[{uid:'other'}]:[]);
   await check(j,rpc(s),[{feature_key:'m'+i}]);
   await check(j,rpc(farms[next]),[]);
   await check(j,add(next),'denied');
   await check(j,add(i,role),'denied');
   await check(j,add(i,'new','secretary',1),'denied');
   await check(j,add(i),role==='secretary'?[{uid:'new'}]:'denied');
   await check(j,add(i,'new','instructor',3),role==='secretary'?[{uid:'new'}]:'denied');
   await check(j,add(i,'new','parent',1),'denied');
   await check(j,add(i,'new','parent',2,false),'denied');
  }
  await check(service,rpc(s),[{feature_key:'m'+i}]);
  await check(service,add(i,'new','independent',6),[{uid:'new'}]);
  await check(service,add(i),[{uid:'new'}]);
  await check(claims('secretary',i),add(i,'parent'),[]);
 }
 for(const j of [anon,...roles.map(r=>claims(r))]){
   for(const u of [j.sub||'parent','other']){
    for(const attr of ["uid='new'","tenant_id='"+id(1)+"'","role_in_tenant='admin'",'role_id=4','is_active=false'])
      await check(j,"update public.tenant_users set "+attr+" where uid='"+u+"'",'denied');
    await check(j,"delete from public.tenant_users where uid='"+u+"'",'denied');
    await check(j,"delete from public.users where uid='"+u+"'",'denied');
   }
   await check(j,'truncate public.tenant_users','denied');
 }
 for(const j of [claims('secretary',0,'inactive'),claims('secretary',0,'parent'),claims('secretary',2,'multi'),{role:'authenticated'}]){
   await check(j,read,[]);await check(j,rpc(farms[0]),[]);await check(j,add(0),'denied');
 }
 await check(claims('parent',0,'multi'),read+" where uid='multi'",Array(3).fill({uid:'multi'}));
 await check(claims('parent',0,'multi'),add(0),'denied');
 await check(claims('instructor',1,'multi'),rpc(farms[1]),[{feature_key:'m1'}]);
 await check(service,"update public.tenant_users set is_active=false where uid='other' returning uid",[{uid:'other'}]);
 await db.exec(rollback);
 assert.deepEqual(await snapshot(),before);
 await db.exec(install);await db.exec(rollback);
 assert.deepEqual(await snapshot(),before);
 console.log({checks,farms:farms.length,roles:roles.length,restores:2,driftRejected:true});
}
main().catch(e=>{console.error(e.message,e.code,e.where,e.stack?.split('\n').slice(-3));process.exitCode=1}).finally(()=>db.close());
