// Import-Csv -LiteralPath docs/control-center-catalog-production.csv | ConvertTo-Json -Compress | node.exe tests/control-center-catalog.cjs
// Reads metadata locally. Never executes the SQL text of an exported definition.
const {PGlite}=require('@electric-sql/pglite');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const source=JSON.parse(fs.readFileSync(0,'utf8').replace(/^\uFEFF/,''));
const rows=source.catalog??source;
assert.ok(Array.isArray(rows) && rows.length && rows.every(row=>
 ['schema_name','kind','object_name','definition','execution'].every(k=>typeof row[k]==='string')),'Not a catalog export');
for(const row of rows) row.acl=JSON.parse(row.execution);
const schemas=[...new Set(rows.map(r=>r.schema_name))].filter(s=>s!=='public');
const q=s=>{assert.match(s,/^[a-z_][a-z0-9_]*$/i);return '"'+s+'"'};
const allowed=new Set(['boolean','text','uuid','smallint','integer','bigint','numeric','time without time zone','date',
 'timestamp without time zone','timestamp with time zone','double precision','jsonb']);
const db=new PGlite();
const access=source.access??null;
(async()=>{
 await db.exec(`create role service_role;create role authenticated;create role anon;
  create table public.farms(id uuid,schema_name text);
  create table public.tenant_users(uid text,tenant_id uuid,role_in_tenant text,is_active boolean);
  create table public.test_features(farm text, module text); create function public.get_enabled_features_for_schema(text) returns table(feature_key text)
    language sql as $$select module from public.test_features where farm=$1$$;`);
 const checks=[];
 for (const [index,schema] of schemas.entries()){
   const objects=rows.filter(o=>o.schema_name===schema);
   const has=n=>objects.some(o=>o.object_name===n);
   const id='11111111-0000-1111-1111-'+String(index+1).padStart(12,'0');
   const ns=q(schema);
   const config=access?.find(a=>a.schema_name===schema);
   if(access)assert.ok(config);
   const modules=config?JSON.parse(config.modules):['therapeutic_core','farm_operations_advanced','billing','invoices','claims'];
   await db.query('insert into public.test_features select $1,unnest($2::text[])',[schema,modules]);
   const setup=['create schema '+ns];
   if(!config || String(config.service_usage)==='true')setup.push('grant usage on schema '+ns+' to service_role');
   for (const row of objects.filter(o=>['v','r','m','p'].includes(o.kind))){
     const columns=Object.entries(row.acl.columns).map(([n,t])=>q(n)+' '+(allowed.has(t)?t:'text'));
     setup.push('create table '+ns+'.'+q(row.object_name)+'('+columns.join(',')+')');
   }
   // These types are explicit dependencies of the weekly break view. They are not in the original export.
   if(has('instructor_break_occurrences')&&!has('riding_types'))
     setup.push('create table '+ns+'.riding_types(id uuid,name text,code text)');
   for(const [name,signature] of [['payroll_month_data','p_month date'],['payroll_reference_data','']]){
     const routine=objects.find(o=>o.object_name===name+'('+signature+')');
     if(!routine)continue;
     assert.deepEqual([routine.acl.anonymous,routine.acl.authenticated,routine.acl.service],[false,false,true]);
     const obj=ns+'.'+name+'('+signature+')';
     setup.push("create function "+obj+" returns jsonb language sql as $$select '{}'::jsonb$$",
       'revoke all on function '+obj+' from public','grant execute on function '+obj+' to service_role');
   }
   setup.push("insert into "+ns+".instructors(id_number,uid) values ('a','demo')");
   await db.exec(setup.join(';')+';');
   await db.query('insert into public.farms values($1,$2)',[id,schema]);
   await db.query("insert into public.tenant_users values ('demo',$1,'secretary',true),('demo',$1,'instructor',true)",[id]);
   checks.push({id,ns,schema,has,modules});
 }
 await db.exec(fs.readFileSync('sql/control-center.sql','utf8'));
 let pairs=0;
 for(const {id,ns,schema,has,modules} of checks){
   if(!modules.includes('therapeutic_core')&&!modules.includes('farm_operations_advanced')){
     const installed=await db.query("select to_regprocedure($1) sig",[schema+'.control_center_activity(text,text,uuid,date,text)']);
     assert.equal(installed.rows[0].sig,null);
     console.log(schema,'inactive, no API created');
     continue;
   }
   const request=async(role,section,tenant=id)=>(await db.query('select '+ns+
     ".control_center_activity('demo',$1,$2,'2025-06-01',$3) v",[role,tenant,section])).rows[0].v;
   const office=await request('secretary','main');
   const own=await request('instructor','main');
   assert.equal(office.receipts,modules.includes('invoices')?0:undefined);
   assert.equal(office.balance,has('v_parent_charges')&&modules.includes('billing')?0:undefined);
   assert.equal(office.done,has('lessons_occurrences_with_attendance')?0:undefined);
   assert.equal(office.reports,has('lesson_notes_simple')?0:undefined);
   assert.equal(own.receipts,undefined);
   assert.equal(own.balance,undefined);
   assert.equal((await request('instructor','payAccess')).allowed,has('payroll_month_data(p_month date)'));
   assert.equal((await request('instructor','billing:0')).balances,undefined);
   assert.equal((await request('secretary','billing:0')).total,has('v_parent_charges')&&modules.includes('billing')?0:undefined);
   assert.equal((await request('instructor','openings:0')).total,has('instructor_break_occurrences')?0:undefined);
   for(const other of checks.filter(x=>x.id!==id)){ await assert.rejects(request('instructor','main',other.id),{code:'42501'});pairs++; }
   console.log(schema,'metadata shape passed');
 }
 console.log('Read',rows.length,'objects. Checked',checks.length,'schema shapes and',pairs,'cross-farm requests.');
})().catch(e=>{console.error(e.message,e.where?.slice(-250));process.exitCode=1}).finally(()=>db.close());
