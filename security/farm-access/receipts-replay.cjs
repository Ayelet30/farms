// Local migrations and synthetic rows only. Exercise the actual read path inside the combined bundle.
'use strict';
const assert=require('node:assert/strict');
const {PGlite,december,read,id}=require('./local-definitions.cjs');
async function setup(db,call) {
  const source=new PGlite();
  let code;
  try {
    await december(source,async()=>{});
    code=(await source.query(`select pg_get_functiondef(oid) ddl from pg_proc
      where pronamespace='bereshit_billing_private'::regnamespace
      and proname in ('other_credit_day','closing_lines') order by proname desc`)).rows;
    assert.equal(code.length,2);
  } finally {await source.close();}
  await db.exec(`set search_path=bereshit_farm,public;
    create schema bereshit_billing_private;
    create table bereshit_billing_private.closing_transfer(item uuid,charge_id uuid,parent_uid text,
      child_id uuid,lesson_id uuid,occur_date date,amount_agorot int,receipt text,transferred date);
    create table bereshit_billing_private.reported_transfer(line_key text);
    alter table lessons add base_lesson_uid uuid;
    alter table charges add id uuid,add billing_month date,add status text,add currency text,
      add amount_agorot int,add charge_kind text,add description text,add excluded_draft_items jsonb;
    alter table lesson_billing_items add lesson_id uuid,add charge_id uuid,add occur_date date,
      add amount_agorot int,add quantity int,add unit_price_agorot int;
    alter table charge_items alter source_id type uuid using gen_random_uuid(),add charge_id uuid,
      add source_table text,add related_lesson_id uuid,add item_date date,add quantity int,
      add metadata jsonb,add description text;
    alter table parent_credits add related_charge_id uuid,add child_id uuid,add reason text,add amount_agorot int;
    alter table payments add charge_id uuid,add method text,add invoice_status text,add office_note text,add id uuid;
    alter table lesson_notes_simple add category text;
    create table lesson_occurrence_exceptions(id uuid,lesson_id uuid,occur_date date,status text,is_billable boolean,note text);
    create table payment_invoices(id uuid,charge_id uuid,payment_id uuid,parent_uid text,child_id uuid,amount_agorot int,status text);
    create table lesson_payroll_covers(lesson_id uuid,occur_date date);
    create table lesson_occurrence_changes(lesson_id uuid,occur_date date);
    create or replace view v_parent_charges as select distinct parent_uid,amount,'private'::text office_note,
      charge_id id,0 remaining_agorot,0 credits_agorot,amount*100 paid_agorot,amount*100 charge_amount_agorot from payments;
    create or replace view lessons_occurrences as select distinct id lesson_id,child_id,instructor_id,occur_date,
      time '10:00' start_time,time '10:30' end_time,status,is_cancellation,not is_cancellation is_billable,occur_date original_occur_date from lessons;
    insert into lessons(id,child_id,instructor_id,occur_date,status,is_cancellation)
      values('${id(3)}','${id(0)}','I','2026-11-15','בוטל',true);
    insert into charges(parent_uid,id,billing_month,status,currency,amount_agorot,charge_kind)
      values('a','${id(4)}','2026-11-01','paid','ILS',4500,'monthly');
    insert into payments(parent_uid,amount,charge_id,method,invoice_status,id)
      values('a',45,'${id(4)}','charge','ready','${id(7)}');
    insert into lesson_billing_items values('${id(5)}','${id(0)}','${id(3)}','${id(4)}','2026-11-15',4500,1,4500);
    insert into lesson_occurrence_exceptions values('${id(6)}','${id(3)}','2026-11-15','בוטל',false,'internal');
    insert into bereshit_billing_private.closing_transfer values
      ('${id(5)}','${id(4)}','a','${id(0)}','${id(3)}','2026-11-15',4500,'internal','2026-12-20');
    reset search_path;`);
  for(const {ddl} of code)await db.exec(ddl);
  await db.exec(read('sql/child-lesson-receipts.sql'));
  return async()=>{
    const sql=`select bereshit_farm.child_lesson_receipts('${id(0)}') result`;
    const [{result}]=await call(0,'a','secretary',sql);
    assert.equal(result.length,1);
    assert.equal(result[0].exception,id(6));
    assert.equal(result[0].reason,null);
    assert.equal(result[0].prior,0);
    assert.equal(result[0].bankAmount,4500);
    assert(!JSON.stringify(result).includes('internal'));
    for(const [user,role,tenant] of [['a','parent',0],['a','instructor',0],['a','secretary',1],['inactive','secretary',0]])
      await assert.rejects(call(0,user,role,sql,tenant),{code:'42501'});
    return result;
  };
}
module.exports={setup};
