// Disposable PostgreSQL only. No production rows, credentials, external services or timers.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const fs=require('node:fs'), path=require('node:path')
const {PGlite}=require('@electric-sql/pglite')
const folder=path.resolve(__dirname,'../sql/bereshit-december')
const read=f=>fs.readFileSync(f,'utf8').replaceAll('\r','')
const sql=n=>read(path.join(folder,fs.readdirSync(folder).find(f=>f.startsWith(String(n).padStart(2,'0')+'-'))))
const fixture=(name,tag)=>read(path.join(__dirname,'bereshit-'+name+'.cjs')).split(tag+'`')[1].split('`')[0]
const sha=s=>createHash('sha256').update(s).digest('hex')
const audit=read(path.join(folder,'december-final.select.sql'))
const migration=sql(18)
const operation=(op,s=migration)=>s.replace(":= 'preflight';",":= '"+op+"';")

async function setup(db){
  await db.exec(fixture('monthly-billing.test','const schema = ')+fixture('approved-collection.test','const extra=')+
    'set search_path=bereshit_farm,pg_catalog;'+read(path.join(__dirname,'bereshit-retro-plans.test.cjs'))
      .split('-- Baseline indexes.')[1].split('`')[0].replace(/^[^\n]+/,''))
  for(const n of [1,2,3,4,5,6,7,8,10,11,12,13,14,15,16,17]){
    await db.exec('set search_path=bereshit_farm,pg_catalog')
    if(n===8)await db.exec(read(path.join(__dirname,'bereshit-retro-plans.fixture.sql')))
    if(n===14)await db.exec('create table lesson_notes_simple'+read(path.join(__dirname,'bereshit-invoice-safety.cjs')).split('await query(`create table lesson_notes_simple')[1].split('`')[0]+fixture('invoice-safety','const columns='))
    await db.exec(sql(n))
  }
  await db.exec(`set search_path=bereshit_farm,pg_catalog;
    create table instructors(uid text,id_number text,first_name text,last_name text);
    create temp table sample as select p,n,d,old_day,gen_random_uuid() kid,gen_random_uuid() lid,
      gen_random_uuid() bill,gen_random_uuid() old_bill,gen_random_uuid() old_lid,gen_random_uuid() old_item,
      gen_random_uuid() item,gen_random_uuid() credit,gen_random_uuid() eid,memo
      from (values ('a18',5,date '2026-12-24',date '2026-06-30','לא נקבע שיעור לתאריך זה 30.06'),
        ('b18',3,date '2026-12-02',date '2026-06-07','לא נקבע שיעור כלל בתאריך זה 07.06')) x(p,n,d,old_day,memo);
    insert into parents(uid,first_name,billing_day_of_month) select p,p,30 from sample;
    insert into children(child_uuid,parent_uid,first_name) select kid,p,p from sample;
    insert into lessons(id,child_id) select lid,kid from sample;
    insert into charges(id,parent_uid,billing_month,status,currency,amount_agorot,charge_kind)
      select bill,p,date '2026-12-01','draft','ILS',4500*n,'monthly' from sample union all
      select old_bill,p,date '2026-06-01','draft','ILS',9000,'monthly' from sample;
    insert into charge_items(charge_id,parent_uid,item_code,amount_agorot,quantity)
      select bill,p,'special_child_charge',4500*(n-1),1 from sample;
    insert into lesson_billing_items(id,charge_id,lesson_id,child_id,occur_date,amount_agorot,unit_price_agorot,
      quantity,is_cancelled_billable,billing_source)
      select item,bill,lid,kid,d,4500,4500,1,false,'שיעור שאושר' from sample union all
      select old_item,old_bill,old_lid,kid,old_day,4500,4500,1,false,'שיעור שאושר' from sample union all
      select gen_random_uuid(),old_bill,old_lid,kid,date '2026-06-14',4500,4500,1,false,'שיעור שאושר' from sample;
    insert into raw_occurrences(lesson_id,child_id,occur_date,status,is_billable,is_cancellation,lesson_price_agorot)
      select lid,kid,d,'בוטל',false,true,4500 from sample;
    insert into lesson_occurrence_exceptions(id,lesson_id,occur_date,status,is_billable,canceller_role)
      select eid,lid,d,'בוטל',false,'farm' from sample;
    insert into parent_credits(id,parent_uid,child_id,amount_agorot,reason,related_charge_id,created_at)
      select credit,p,kid,4500,memo,old_bill,'2026-06-21' from sample;`)
}
test('18 preserves the catalog, restricts the credit match and leaves financial rows unchanged',async t=>{
  const db=new PGlite()
  t.after(()=>db.close())
  const rows=async(s,p)=>(await db.query(s,p)).rows
  const plan=async uid=>(await rows("select bereshit_billing_private.plan($1,'2026-12-30',false,true)->'report' r",[uid]))[0].r
  const ddl=async()=>(await rows("select pg_get_functiondef('bereshit_billing_private.plan(text,date,boolean,boolean)'::regprocedure) ddl"))[0].ddl
  const ledger=async()=>Promise.all(['charges','parent_credits','payments','payment_invoices','charge_items','lesson_billing_items'].map(
    table=>rows('select * from '+table+' order by id')))
  await setup(db)
  // Paid November sources with open, exhausted, split and bank-protected destinations.
  await db.exec(`
    create temp table offsets18 as select p,capacity,gen_random_uuid() kid,gen_random_uuid() lid,
      gen_random_uuid() paid,gen_random_uuid() bill,gen_random_uuid() item
      from (values('offset',4500),('exhausted',0),('split18',2000),('bank18',4500)) x(p,capacity);
    insert into parents(uid,first_name,billing_day_of_month) select p,p,30 from offsets18;
    insert into children(child_uuid,parent_uid,first_name) select kid,p,p from offsets18;
    insert into lessons(id,child_id) select lid,kid from offsets18;
    insert into charges(id,parent_uid,billing_month,status,currency,amount_agorot,charge_kind)
      select paid,p,date '2026-11-01','paid','ILS',4500,'monthly' from offsets18 union all
      select bill,p,date '2026-12-01','draft','ILS',capacity,'monthly' from offsets18;
    insert into charge_items(charge_id,parent_uid,item_code,quantity,amount_agorot)
      select bill,p,'special_child_charge',1,capacity from offsets18 where capacity>0;
    insert into payments(charge_id,parent_uid,amount,method,invoice_status)
      select paid,p,45,'charge','ready' from offsets18;
    insert into payment_invoices(charge_id,parent_uid,payment_id,amount_agorot,status)
      select paid,p,id,4500,'ready' from offsets18 join payments on charge_id=paid;
    insert into lesson_billing_items(id,charge_id,lesson_id,child_id,occur_date,quantity,amount_agorot,unit_price_agorot)
      select item,paid,lid,kid,'2026-11-24',1,4500,4500 from offsets18;
    insert into raw_occurrences(lesson_id,child_id,occur_date,status,is_billable,is_cancellation)
      select lid,kid,'2026-11-24','בוטל',false,true from offsets18;
    insert into lesson_occurrence_exceptions(lesson_id,occur_date,status,is_billable)
      select lid,'2026-11-24','בוטל',false from offsets18;
    insert into bereshit_billing_private.reported_transfer
      select encode(sha256(convert_to(item::text,'UTF8')),'hex'),repeat('a',64) from offsets18 where p='bank18';`)
  const baseline=await ledger(),old=await ddl()
  await db.exec(migration)
  assert.equal(await ddl(),old)
  await db.exec(operation('install').replaceAll('\n','\r\n'))
  const exact=await ddl()
  assert.notEqual(exact,old)
  await db.exec(operation('install'))
  await db.exec(operation('verify'))
  assert.equal(await ddl(),exact)
  assert.match((await plan('a18')).blockedCancellation,/מקור הזיכוי/)
  await db.exec('begin read only')
  const report=await rows(audit)
  assert.equal(report[0].release,18)
  const finding=(uid,kind)=>report.find(r=>r.parent_uid===uid&&r.finding===kind)
  assert.equal(Number(finding('offset','APPROVE_OFFSET').offset_for_approval_ils),45)
  assert.equal(Number(finding('exhausted','MANUAL_REFUND').manual_review_ils),45)
  assert.equal(Number(finding('split18','APPROVE_OFFSET').offset_for_approval_ils),20)
  assert.equal(Number(finding('split18','APPROVE_OFFSET').manual_review_ils),25)
  assert.ok(finding('bank18','VERIFY_BANK'))
  assert.equal(finding('bank18','APPROVE_OFFSET'),undefined)
  assert.equal(report.filter(r=>r.finding==='BLOCKED'&&r.parent_uid.endsWith('18')).length,2)
  assert.equal(report.filter(r=>r.finding==='FARM_CANCEL+NON_BILLABLE').length,2)
  await db.exec('rollback')
  await db.exec(operation('rollback'))
  await db.exec(operation('rollback'))
  assert.equal(await ddl(),old)

  // Substitute only synthetic linkage digests in memory. Untouched release tested above.
  const sample=await rows('select *,d::text AS curr,old_day::text AS prev from sample order by p')
  const pins=migration.split('$branch$')[1].match(/[0-9a-f]{64}/g)
  let variant=migration
  sample.forEach((x,i)=>{
    const digest=sha([x.p,x.kid,x.credit,x.old_bill,x.old_item,x.old_lid,x.prev,4500,x.memo,x.bill,x.item,x.lid,x.curr,x.eid].join('|'))
    variant=variant.replace(pins[i],digest)
  })
  const anchor=variant.split('$anchor$')[1]
  variant=variant.replace(sha(exact),sha(old.replace(anchor,variant.split('$branch$')[1]+anchor)))
  await db.exec(operation('install',variant))
  for(const x of sample){
    const r=await plan(x.p)
    assert.equal(r.after,(x.n-1)*4500,JSON.stringify(r.issues))
    assert.deepEqual(r.changes.map(j=>[j.source,j.amount]),[[x.item,-4500]])
    await assert.rejects(rows("select bereshit_billing_private.plan($1,'2026-12-30',true,true)",[x.p]),/זיכוי/)
    for(const conflict of [
      "update parent_credits set reason=reason||' ?' where parent_uid=$1",
      "update parent_credits set amount_agorot=4499 where parent_uid=$1",
      "update parent_credits set child_id=null where parent_uid=$1",
      "insert into payments(parent_uid,charge_id,amount) select p,old_bill,45 from sample where p=$1",
      "insert into parent_credits(parent_uid,child_id,amount_agorot,reason) select p,kid,4500,item::text from sample where p=$1",
      "insert into lesson_billing_items(child_id,occur_date) select kid,old_day from sample where p=$1"
    ]){
      await db.exec('begin')
      await rows(conflict,[x.p])
      assert.ok((await plan(x.p)).blockedCancellation,conflict)
      await db.exec('rollback')
    }
  }
  await db.exec(operation('rollback',variant))
  assert.equal(await ddl(),old)
  assert.deepEqual(await ledger(),baseline)
  await db.exec(`insert into bereshit_billing_private.collection_attempt
    (approval_id,subject,tenant,parent_uid,charge_id,expected,source_status,view_status,method,state)
    select gen_random_uuid(),'user','farm',p,bill,4500,'draft','draft','credit_card','uncertain' from sample where p='a18';
    insert into parent_credits(parent_uid,amount_agorot) values ('b18',4500);
    insert into payments(charge_id,parent_uid,amount) select bill,p,45 from sample where p='b18';`)
  const flags=(await rows(audit)).map(r=>r.finding)
  for(const flag of ['UNCERTAIN_PAYMENT','UNUSED_CREDIT','INVOICE_GAP'])assert.ok(flags.includes(flag),flag)
  await assert.rejects(db.exec(operation('install')),/uncertain collection/)
  await db.exec('rollback')
  assert.equal(await ddl(),old)
})
