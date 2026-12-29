// Executed only inside the disposable local test database. Never takes an external connection string.
const assert=require('node:assert/strict');
const {exposed,privateSchemas,search,status}=require('./exposure.cjs');
async function checkProvisioning(run,query,review){
 const value=async(sql)=>(await query('select '+sql+' as value')).rows[0].value;
 assert.equal(status('unreviewed_farm'),'?');
 assert(!exposed.includes('extensions')&&search.includes('extensions'));
 for(const s of privateSchemas)assert(!exposed.includes(s));
 // No application objects or extensions are copied into this empty GraphQL schema.
 await run(`create schema graphql_public; create schema if not exists extensions;
 grant usage on schema graphql_public,extensions to authenticated;
 alter default privileges in schema good_point_farm grant all on tables to anon,authenticated,service_role;
 create schema new_farm; create schema future_farm;
 insert into public.farms(id,schema_name) values ('11111111-0000-0000-0000-000000000006','future_farm');
 grant usage on schema future_farm to authenticated,service_role;
 create role fixture_creator;
 grant usage,create on schema future_farm to fixture_creator;
 alter default privileges in schema public grant select,insert,update,delete on tables to anon,authenticated,service_role;
 alter default privileges in schema public grant usage,select on sequences to anon,authenticated,service_role;
 alter default privileges in schema future_farm grant select on tables to authenticated;
 create table public.prior_object(id int);
 -- Simulate removal of Data API default DML for this creator only.
 alter default privileges in schema public revoke select,insert,update,delete on tables from anon,authenticated,service_role;
 alter default privileges in schema public revoke usage,select on sequences from anon,authenticated,service_role;
 create table public.future_object(id int);
 create table future_farm.before_review(id int);
 set role fixture_creator;
 create table future_farm.other_creator(id int);
 reset role;
 create function public.fixture_private() returns jsonb language sql as $$select jsonb_build_object('ok',true)$$;`);
 assert.equal(await value("has_table_privilege('anon','public.prior_object','select')"),true);
 assert.equal(await value("has_table_privilege('anon','public.future_object','select')"),false);
 assert.equal(await value("has_table_privilege('authenticated','future_farm.before_review','select')"),true);
 assert.equal(await value("has_table_privilege('authenticated','future_farm.other_creator','select')"),false);
 assert.equal(await value("has_function_privilege('anon','public.fixture_private()','execute')"),true);
 const report=(await query(review)).rows;
 for(const s of exposed)assert.equal(report.find(x=>x.category==='schema'&&x.subject===s)?.details.dashboard,true);
 assert(report.some(r=>r.category==='defaults'&&r.subject.endsWith('/ future_farm / tables')&&r.details.configured));
 await run(`revoke execute on function public.fixture_private() from public;
 grant execute on function public.fixture_private() to service_role;
 alter default privileges in schema future_farm revoke select on tables from authenticated;
 revoke select on future_farm.before_review from authenticated;
 create table future_farm.activity(id serial primary key, note text);
 alter table future_farm.activity enable row level security;
 grant select,insert on future_farm.activity to service_role;
 grant usage on sequence future_farm.activity_id_seq to service_role;
 set role service_role;
 insert into future_farm.activity(note) values ('synthetic');
 reset role;`);
 assert.equal(await value("has_table_privilege('authenticated','future_farm.activity','select')"),false);
 assert.equal(await value("has_table_privilege('anon','future_farm.activity','select')"),false);
 assert.equal(await value("has_sequence_privilege('anon','future_farm.activity_id_seq','usage')"),false);
 assert.equal(await value("has_function_privilege('anon','public.fixture_private()','execute')"),false);
 assert.equal(await value("has_function_privilege('service_role','public.fixture_private()','execute')"),true);
 assert.equal(await value('(select count(*)::int from future_farm.activity)'),1);
 // Explicitly granted test view in an unlisted schema. PostgREST must reject the profile itself.
 await run(`create view new_farm.profile_probe as select 1 as id;
 grant usage on schema new_farm to authenticated;
 grant select on new_farm.profile_probe to authenticated;`);
 console.log('Provisioning defaults, roles, sequence and explicit service access OK');
}
module.exports={checkProvisioning};
if(require.main===module){
 const {PGlite}=require('@electric-sql/pglite');
 const {fixture}=require('./fixture.cjs');
 const db=new PGlite();
 const sql=n=>require('node:fs').readFileSync(__dirname+'/'+n+'.sql','utf8');
 (async()=>{
  await db.exec(fixture);
  await checkProvisioning(s=>db.exec(s),s=>db.query(s),sql('provisioning-before'));
  await db.exec(sql('install')); await db.exec(sql('install'));
  const results=(await db.query(sql('after'))).rows;
  assert.equal(results.length,147);
  assert(results.every(x=>x.verified));
  assert.equal((await db.query("select has_table_privilege('service_role','good_point_farm.booking_instructors_v1','UPDATE') as access")).rows[0].access,false);
  await db.exec("grant select on good_point_farm.booking_instructors_v1 to anon");
  assert((await db.query(sql('after'))).rows.every(x=>!x.verified));
  await assert.rejects(db.exec(sql('install')),/Review directory defaults/);
  await db.exec("rollback; revoke select on good_point_farm.booking_instructors_v1 from anon");
  await db.exec(sql('rollback'));
  console.log('PGlite reinstallation, checks and rollback OK');
 })().catch(e=>{console.error(e.message,e.where);process.exitCode=1}).finally(()=>db.close());
}
