const fs=require('node:fs'),assert=require('node:assert/strict'),{PGlite}=require('@electric-sql/pglite')
const db=new PGlite()
const path=require('node:path'),root=path.resolve(__dirname,'..')
const read=f=>fs.readFileSync(path.join(root,f),'utf8')
const schema=read('tests/bereshit-monthly-billing.test.cjs').split('const schema = `')[1].split('`;')[0]
const sql=read('sql/bereshit-december/01-monthly-billing.sql')
// Only in PGlite. Fix the local month independently of the host clock.
  .replace("(statement_timestamp() AT TIME ZONE 'Asia/Jerusalem')::date", "date '2026-12-10'")
const exec=q=>db.exec(q)
const rows=async(q,p)=>(await db.query(q,p)).rows
const auth=`set role authenticated;set request.jwt.claims='{"role":"authenticated","tenant_id":"farm","sub":"user","role_in_tenant":"secretary"}';`
const grant='grant usage on schema bereshit_farm to authenticated,service_role; grant select on bereshit_farm.parents to authenticated,service_role; set search_path=pg_catalog,bereshit_farm,pg_temp;'
const finish=main=>main().catch(e=>{console.error(e.message.slice(0,350),e.where,e.hint,e.position);process.exitCode=1}).finally(()=>db.close())
const {reconcileMonthlyBilling}=require(path.join(root,'functions/lib/parent-billing-run.js'))
const N=692
const firstDay=process.argv.includes('--two-months')?'2026-11-01':'2026-01-04'
const seed=`set search_path=pg_catalog,bereshit_farm;
insert into parents(uid,billing_day_of_month) select 'p'||lpad(i::text,3,'0'),10 from generate_series(1,692) i;
insert into children(child_uuid,parent_uid) select gen_random_uuid(),uid from parents;
insert into lessons(id,child_id) select gen_random_uuid(),child_uuid from children;
insert into lessons_occurrences(lesson_id,child_id,occur_date,status,is_billable,lesson_price_agorot)
 select id,child_id,d::date,case when d::date='2026-11-22' then 'בוטל' when d::date<'2026-12-01' then 'בוצע' else 'אושר' end,d::date<>'2026-11-22',4500
 from lessons cross join generate_series(date '${firstDay}',date '2026-12-27',interval '7 days') d;
insert into lesson_occurrence_exceptions(lesson_id,occur_date,status,is_billable,canceller_role) select id,'2026-11-22','בוטל',false,'instructor' from lessons;
insert into charges(parent_uid,billing_month,status,currency,amount_agorot,charge_kind) select uid,m,'paid','ILS',n*4500,'monthly' from parents cross join (select date_trunc('month',d)::date m,count(*) n from generate_series(date '${firstDay}',date '2026-11-29',interval '7 days') d group by 1) v;
insert into charges(parent_uid,billing_month,status,currency,amount_agorot,charge_kind) select uid,'2026-12-01','draft','ILS',4500,'monthly' from parents;
insert into payments(parent_uid,charge_id,amount,method) select parent_uid,id,amount_agorot/100,'card' from charges where status='paid';
insert into lesson_billing_items(charge_id,child_id,lesson_id,occur_date,quantity,amount_agorot,unit_price_agorot)
select c.id,k.child_uuid,o.lesson_id,o.occur_date,1,4500,4500 from charges c join children k on c.parent_uid=k.parent_uid join lessons_occurrences o on o.child_id=k.child_uuid and date_trunc('month',o.occur_date)=c.billing_month where o.occur_date<='2026-12-06';
insert into payment_invoices(charge_id,payment_id,parent_uid,child_id,amount_agorot,status) select p.charge_id,p.id,p.parent_uid,k.child_uuid,p.amount*100,'issued' from payments p join children k on k.parent_uid=p.parent_uid;
create index on payment_invoices(payment_id);create index on payment_invoices(parent_uid);create index on payment_invoices(charge_id);
create index on children(parent_uid);create index on lessons(child_id);create index on lessons_occurrences(lesson_id,occur_date);
create index on lessons_occurrences(child_id); create index on lesson_occurrence_exceptions(lesson_id,occur_date);
create index on charges(parent_uid,billing_month); create index on lesson_billing_items(charge_id); create index on lesson_billing_items(lesson_id,occur_date);
create index on payments(parent_uid);create index on payments(charge_id);create index on charge_items(charge_id);create index on charge_items(parent_uid); analyze;`
let times=[],tickets=new Map(),start,ages=[]
const api={
 from(name){assert.equal(name,'parents');return {select(){return this},eq(){return this},order(){return this},async range(a,b){const data=await rows('select uid from parents where billing_day_of_month=10 order by uid offset $1 limit $2',[a,b-a+1]);return {data,count:N}}}},
 async rpc(name,a){const t=performance.now()
 const data=(await rows('select bereshit_farm.reconcile_parent_month($1,$2,$3,$4,$5) r',[a.p_parent_uid,a.p_billing_date,a.p_mode,a.p_expected,a.p_approve_history]))[0].r
 let end=performance.now(); if(a.p_mode==='preview')tickets.set(a.p_parent_uid,end);else ages.push(end-tickets.get(a.p_parent_uid))
 times.push(end-t); if(times.length%100===0)console.log(a.p_mode,times.length,Math.round((end-start)/1000))
 return {data}}
}
finish(async()=>{
await exec(schema)
await exec(seed)
await exec(sql.replace(/COMMIT;\s*$/,'END;'))
await exec(grant+auth)
console.log(await rows("select count(*) n from parents"))
console.log(await rows("show lock_timeout"))
const tables=['charges','charge_items','lesson_billing_items','parent_credits','payments','payment_invoices','child_special_charge_state','special_charges','lessons','lessons_occurrences','lesson_occurrence_exceptions','children','parents','farm_settings','farm_days_off']
const snapshot=async()=>JSON.stringify(await rows(tables.map(t=>
  "select '"+t+"' as name,md5(jsonb_agg(to_jsonb(x) order by to_jsonb(x))::text) as digest from "+t+" x").join(" union all ")+" order by name"))
await exec('reset role;grant select on all tables in schema bereshit_farm to authenticated;'+auth)
const before=await snapshot()
await exec('begin')
await rows("select reconcile_parent_month('p001','2026-12-10')")
console.log(await rows("select mode,count(*) n from pg_locks where pid=pg_backend_pid() and granted group by mode"))
await exec('rollback')
console.log(await rows("select mode,count(*) n from pg_locks where pid=pg_backend_pid() and granted group by mode"))
let preview
for(const mode of ['preview','apply']){
 times=[];start=performance.now()
 const run=await reconcileMonthlyBilling(api,'2026-12-10',{mode,preview,approveHistory:mode==='apply'})
 const ms=performance.now()-start,ord=times.toSorted((a,b)=>a-b)
 console.log(JSON.stringify({mode,ms,total:run.plans.length,failed:run.failed.length,error:run.failed[0],issues:run.issues,offsets:run.offsets,remaining:run.remaining,avg:ms/N,p50:ord[345],p95:ord[657],max:ord.at(-1),firstAge:performance.now()-Math.min(...tickets.values()),maxAge:Math.max(...ages),size:JSON.stringify(run).length}))
 assert.equal(run.plans.length,N);assert.equal(run.offsets,N*4500);assert.equal(run.remaining,N*13500)
 if(mode==='preview'){assert.ok(before===await snapshot());preview=run}else assert.ok(Math.max(...ages)<1800000)
}
await exec('reset role')
const left=await rows('select count(*) as tickets_left from bereshit_billing_private.review_ticket')
console.log(left)
assert.equal(Number(left[0].tickets_left),0)
})