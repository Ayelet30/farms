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
finish(async()=>{
await exec(schema)
await exec(`set search_path=pg_catalog,bereshit_farm;
alter table farm_settings add column updated_at timestamptz default now();
update farm_settings set farm_makeup_is_billable=true,parent_makeup_is_billable=false;
alter table lesson_billing_items add unique(charge_id,lesson_id,occur_date);
drop function bereshit_farm.create_lesson_billing_items_for_parent(text,uuid,date);
`+read('tests/bereshit-legacy-pricing.fixture')+';')
const samples=[
['plan',3,6100],['no_quote',3,null],['zero_balance',0,6100],['no_balance',null,6100],['negative_balance',-1,6100],['free',2,0],['performed',1,6100,'בוצע'],['completed_bill',1,6100,'הושלם',true],['cancel_bill',1,6100,'בוטל',true],['cancel_free',1,6100,'בוטל',false],['explicit_free',1,6100,'בוצע',false],['completed_free',1,6100,'הושלם',false],['makeup_farm1',3,6100,'אושר',null,'instructor',true],['makeup_farm0',3,6100,'אושר',null,'instructor',false],['makeup_parent1',3,6100,'אושר',null,'parent',true],['makeup_parent0',3,6100,'אושר',null,'parent',false],['makeup_override',3,6100,'אושר',true,'parent',true],['moved',3,6100],['repriced',3,6100],['negative_quote',3,-1],['health',3,2700]]
const days='2026-12-10'
for (const [uid,quota,price,status='אושר',explicit=null,actor=null,base=null] of samples){
 await db.query('insert into parents(uid,billing_day_of_month) values($1,10)',[uid])
 const k=(await rows('insert into children(child_uuid,parent_uid,kupah_remaining_lessons) values(gen_random_uuid(),$1,$2) returning child_uuid',[uid,quota]))[0].child_uuid
 const c=(await rows("insert into charges(parent_uid,billing_month,status,charge_kind,currency,amount_agorot) values($1,'2026-12-01','draft','monthly','ILS',0) returning id",[uid]))[0].id
 let eid=null
 if(actor){
 const l=(await rows("insert into lessons(id,child_id) values(gen_random_uuid(),$1) returning id",[k]))[0].id
 eid=(await rows("insert into lesson_occurrence_exceptions(lesson_id,occur_date,status,is_billable,canceller_role) values($1,'2026-11-20','הושלם',$2,$3) returning id",[l,base,actor]))[0].id
 }
 const l=(await rows("insert into lessons(id,child_id,lesson_type,base_lesson_uid,payment_source) values(gen_random_uuid(),$1,$2,$3,$4) returning id",[k,actor?'השלמה':'רגיל',eid,uid==='health'?'health_fund':'private']))[0].id
 await db.query("insert into lessons_occurrences(lesson_id,child_id,occur_date,status,is_billable,lesson_price_agorot,original_occur_date) values($1,$2,$3,$4,$5,$6,$7)",[l,k,days,status,explicit??true,price,uid==='moved'?'2026-12-07':null])
 if(explicit!=null)await db.query("insert into lesson_occurrence_exceptions(lesson_id,occur_date,status,is_billable) values($1,$2,$3,$4)",[l,days,status,explicit])
 if(uid==='repriced'){
 await db.query("insert into lesson_billing_items(charge_id,lesson_id,occur_date,child_id,quantity,unit_price_agorot,amount_agorot) values($1,$2,$3,$4,1,4000,4000)",[c,l,days,k])
 await db.query('update charges set amount_agorot=4000 where id=$1',[c])
 }
}
const get=async()=>await rows('select c.parent_uid uid,b.unit_price_agorot u,b.amount_agorot a,b.quantity q,b.is_cancelled_billable cb,b.billing_source src from charges c left join lesson_billing_items b on b.charge_id=c.id order by 1')
await exec('begin;delete from lesson_billing_items;')
await rows("select create_lesson_billing_items_for_parent(parent_uid,id,'2026-12-10') from charges")
const old=await get()
await exec('rollback;')
await exec(sql.replace(/COMMIT;\s*$/,''))
await exec(grant+auth)
const issues={}
for(const [uid] of samples){
 const plan=(await rows("select reconcile_parent_month($1,$2) as p",[uid,days]))[0].p
 issues[uid]=plan.issues.length
 await rows("select reconcile_parent_month($1,$2,'apply',$3,true)",[uid,days,plan.token])
}
await exec('reset role')
const curr=await get()
let matched=0
for(const [i,row] of old.entries()){
 const b=curr[i]
 assert.equal(row.uid,b.uid)
 const eq=['u','a','q','cb'].every(k=>row[k]===b[k])
 matched+=eq?1:0
 console.log(row.uid,row.a,'->',b.a,eq?'same':'DIFF','review',issues[row.uid])
}
assert.equal(old.length,21)
assert.equal(matched,13)
assert.equal(curr.find(x=>x.uid==='repriced').a,6100)
console.log('pricing matches',matched,'of',old.length)
await exec('rollback')
})