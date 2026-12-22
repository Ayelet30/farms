// Offline only. Node with @electric-sql/pglite 0.3.14. No external connection or farm data.
const { test } = require('node:test');
const { strict: assert } = require('node:assert');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { PGlite } = require('@electric-sql/pglite');

const schema = `
create role anon;
create role authenticated;
create role service_role;
create table public.farms(id text,schema_name text);
create table public.tenant_users(tenant_id text,uid text,role_in_tenant text,is_active boolean);
insert into public.farms values('farm','bereshit_farm');
insert into public.tenant_users values('farm','user','secretary',true);
create schema bereshit_farm;
set search_path=bereshit_farm,pg_catalog;
create table farm_settings(billing_mode text, farm_makeup_is_billable boolean, parent_makeup_is_billable boolean,
  farm_cancel_charge_target text);
create table special_charges(id uuid primary key default gen_random_uuid(),item text,is_active boolean,amount numeric,charge_times_per_year int default 1);
create table child_special_charge_state(child_id uuid,special_charge_id uuid,next_charge_date date,
 id uuid primary key default gen_random_uuid(),last_charge_date date,updated_at timestamptz);
create sequence special_calls;
create sequence removal_calls;
create function create_missing_lessons_charge_for_parent(text,date) returns int language sql as $$select 1$$;
create function create_lesson_billing_items_for_parent(text,uuid,date) returns int language sql as $$select 1$$;
insert into farm_settings values('month_ahead');
create table secretarial_requests(request_type text,status text,requested_by_uid text,child_id uuid,payload jsonb);
create table parents(uid text primary key,first_name text,last_name text,billing_day_of_month int);
create table children(child_uuid uuid primary key,parent_uid text,first_name text,last_name text,kupah_remaining_lessons int default 5);
create table lessons(id uuid primary key,child_id uuid,base_lesson_uid uuid,lesson_type text default 'רגיל',
 payment_source text default 'private',approval_id uuid,payment_plan_id uuid,payment_docs_url text,payment_docs_history jsonb default '[]');
create table lessons_occurrences(lesson_id uuid,child_id uuid,occur_date date,status text,lesson_price_agorot int,
 is_billable boolean,instructor_id text,start_time time,end_time time,start_datetime timestamp,end_datetime timestamp,original_occur_date date,approval_id uuid,payment_plan_id uuid);
create table farm_days_off(is_active boolean,start_date date,end_date date,day_type text,start_time time,end_time time);
create table lesson_occurrence_exceptions(id uuid primary key default gen_random_uuid(),lesson_id uuid,occur_date date,
 status text,is_billable boolean,note text,canceller_role text);
create table charges(id uuid primary key default gen_random_uuid(),parent_uid text,billing_month date,status text,
 provider_id text,currency text,amount_agorot int,charge_kind text,description text,excluded_draft_items jsonb default '[]',
 created_at timestamptz,updated_at timestamptz);
create table payments(id uuid default gen_random_uuid(),charge_id uuid,parent_uid text,amount numeric,method text,invoice_status text);
create table payment_invoices(charge_id uuid,id uuid default gen_random_uuid(),payment_id uuid,parent_uid text,
 child_id uuid,amount_agorot integer,status text);
create table parent_credits(id uuid default gen_random_uuid(),parent_uid text,child_id uuid,amount_agorot int,
 related_charge_id uuid,created_by text,reason text,created_at timestamptz);
create table charge_items(id uuid primary key default gen_random_uuid(),charge_id uuid,parent_uid text,
 item_type text,item_code text,description text,amount_agorot int,quantity int,item_date date,child_id uuid,
 unit_price_agorot int,related_lesson_id uuid,source_table text,source_id uuid,metadata jsonb);
create table lesson_billing_items(id uuid primary key default gen_random_uuid(),charge_id uuid,lesson_id uuid,
 occur_date date,child_id uuid,instructor_id text,start_datetime timestamp,end_datetime timestamp,
 unit_price_agorot int,quantity int,amount_agorot int,billing_source text,is_cancelled_billable boolean);
create view v_parent_charges as
 select t.*,charge_amount_agorot-paid_agorot-credits_agorot as remaining_agorot from (
 select c.id,c.amount_agorot as charge_amount_agorot,
 coalesce((select sum(round(amount*100)) from payments where charge_id=c.id),0) paid_agorot,
 coalesce((select sum(amount_agorot) from parent_credits where related_charge_id=c.id),0) credits_agorot
 from charges c) t;
create function recalc_charge_amount(uuid) returns int language sql set search_path=pg_catalog,bereshit_farm as $$
 select coalesce((select sum(amount_agorot) from lesson_billing_items where charge_id=$1),0)
      + coalesce((select sum(amount_agorot) from charge_items where charge_id=$1),0) $$;
create function get_default_lesson_price_agorot() returns int language sql stable as $$select 4500$$;
create function create_special_charge_items_for_parent(text,uuid,date) returns void language sql as $$
 select nextval('bereshit_farm.special_calls');
 insert into bereshit_farm.charge_items(charge_id,parent_uid,item_code,description,amount_agorot,child_id,source_table,source_id,item_date)
 select $2,$1,'special_child_charge',s.item,round(s.amount*100),t.child_id,'child_special_charge_state',t.id,t.next_charge_date
 from bereshit_farm.child_special_charge_state t join bereshit_farm.special_charges s on s.id=t.special_charge_id
 join bereshit_farm.children k on k.child_uuid=t.child_id where k.parent_uid=$1 and s.is_active and s.amount>0 and t.next_charge_date<=$3;
 update bereshit_farm.child_special_charge_state t set last_charge_date=t.next_charge_date,
   next_charge_date=t.next_charge_date+make_interval(months=>12/s.charge_times_per_year),updated_at=now()
 from bereshit_farm.special_charges s,bereshit_farm.children k
 where k.parent_uid=$1 and k.child_uuid=t.child_id and s.id=t.special_charge_id
   and s.is_active and s.amount>0 and t.next_charge_date<=$3 $$;
create function restore_draft_charge_item(uuid,uuid,text) returns int language sql as $$select 1$$;
create function remove_draft_charge_item(uuid,uuid,text) returns int language plpgsql set search_path=pg_catalog,bereshit_farm as $$
declare item jsonb;
begin
 perform nextval('bereshit_farm.removal_calls');
 delete from lesson_billing_items b where b.id=$2 and b.charge_id=$1 returning to_jsonb(b) into strict item;
 update charges set excluded_draft_items=excluded_draft_items||jsonb_build_array(item||jsonb_build_object('row_type',$3)),
 amount_agorot=recalc_charge_amount($1) where id=$1 and status='draft';
 return recalc_charge_amount($1);
end; $$;
grant insert,update,delete on charges,charge_items,lesson_billing_items,parent_credits to authenticated;
reset search_path;`;

const secretary = `set local role authenticated;
  set local request.jwt.claims='{"sub":"user","tenant_id":"farm","role":"authenticated","role_in_tenant":"secretary"}';`;
const service = `set local role service_role; set local request.jwt.claims='{"role":"service_role"}';`;
const install = readFileSync(join(__dirname, '../sql/bereshit-december/01-monthly-billing.sql'), 'utf8');

async function setup(db) {
  await db.exec(schema);
  if (process.env.TEST_APPROVED_COLLECTION === '1') {
    await db.exec(`alter table bereshit_farm.charges add column profile_id uuid, add column failure_reason text;
      create type public.payment_method as enum ('credit_card','cash','bank_transfer','check');
      alter table bereshit_farm.payments add column payment_method public.payment_method,add column date date,
        add column payment_profile_id uuid,add column office_note text;`);
  }
  assert.match(install, /COMMIT;\s*$/);
  await db.exec(install.replace(/COMMIT;\s*$/, 'ROLLBACK;'));
  assert.equal((await db.query("select to_regnamespace('bereshit_billing_private') as n")).rows[0].n, null);
  // Freeze the database clock only in this in-memory test copy.
  await db.exec(install.replace(/COMMIT;\s*$/, '').replace(
    "(statement_timestamp() AT TIME ZONE 'Asia/Jerusalem')::date", "date '2026-12-10'").replace(
    "date_trunc('month',statement_timestamp() AT TIME ZONE 'Asia/Jerusalem')::date", "date '2026-12-01'"));
  if (process.env.TEST_APPROVED_COLLECTION === '1') {
    const addon = readFileSync(join(__dirname,'../sql/bereshit-december/02-approved-collection.sql'),'utf8');
    await db.exec(addon.slice(addon.indexOf('BEGIN;')+6,addon.lastIndexOf('COMMIT;')));
  }
  await db.exec(`grant usage on schema bereshit_farm to authenticated,service_role;
    set local search_path=pg_catalog,bereshit_farm,pg_temp;`);
}

test('preview, rollback, stale review, carry-forward, missing lessons and replay', async () => {
  const db = new PGlite();
  try {
    await setup(db);
    await db.exec(`
SET LOCAL search_path=pg_catalog,bereshit_farm,pg_temp;
DO $test$
DECLARE
  uid_test text := 'billing-test-'||gen_random_uuid();
  kid uuid := gen_random_uuid();
  closed uuid := gen_random_uuid();
  draft uuid := gen_random_uuid();
  cancel_id uuid := gen_random_uuid();
  missing uuid := gen_random_uuid();
  excluded uuid := gen_random_uuid();
  activity jsonb;
  prior jsonb;
  token text;
  run_date date := date '2026-12-10';
BEGIN
  INSERT INTO parents(uid,billing_day_of_month) VALUES(uid_test,10);
  INSERT INTO children(child_uuid,parent_uid) VALUES(kid,uid_test);
  INSERT INTO lessons(id,child_id) VALUES(cancel_id,kid),(missing,kid),(excluded,kid);
  INSERT INTO charges(id,parent_uid,billing_month,status,currency,charge_kind,amount_agorot)
  VALUES(closed,uid_test,'2026-08-01','paid','ILS','monthly',4500),
        (draft,uid_test,'2026-12-01','draft','ILS','monthly',9000);
  INSERT INTO payments(charge_id,parent_uid,amount,method) VALUES(closed,uid_test,45,'charge');
  INSERT INTO lesson_billing_items(charge_id,lesson_id,child_id,occur_date,quantity,amount_agorot,unit_price_agorot)
  VALUES(closed,cancel_id,kid,'2026-08-18',1,4500,4500);
  INSERT INTO lesson_occurrence_exceptions(lesson_id,occur_date,status,is_billable,note)
  VALUES(cancel_id,'2026-08-18','בוטל',false,'סגירת חווה');
  INSERT INTO charge_items(charge_id,parent_uid,item_type,item_code,description,amount_agorot,quantity)
  VALUES(draft,uid_test,'adjustment','discount','הנחה',-1000,1),
        (draft,uid_test,'adjustment','special_child_charge','מיוחד',10000,1);
  INSERT INTO lessons_occurrences(lesson_id,child_id,occur_date,lesson_price_agorot,status,is_billable)
  VALUES(missing,kid,'2025-03-04',5500,'בוצע',true),
        (excluded,kid,'2026-10-04',3000,'אושר',true),
        (cancel_id,kid,'2026-08-18',4500,'בוטל',false);
  UPDATE charges SET excluded_draft_items=jsonb_build_array(jsonb_build_object(
    'row_type','lesson','lesson_id',excluded,'occur_date','2026-10-04')) WHERE id=draft;

  SELECT to_jsonb(c) INTO prior FROM charges c WHERE id=closed;
  ${secretary}
  activity:=reconcile_parent_month(uid_test,run_date);
  IF activity->'changes' @> '[{"kind":"missing"}]' OR jsonb_array_length(activity->'issues')<>1
  THEN RAISE EXCEPTION 'Unverified price accepted %',activity; END IF;
  RESET ROLE;
  INSERT INTO bereshit_billing_private.lesson_evidence VALUES
    (missing,'2025-03-04',kid,uid_test,'2025-03-01','2025-03-31',5500,true,true,'price agreement','reviewer');
  ${secretary}
  activity:=reconcile_parent_month(uid_test,run_date);
  RESET ROLE;
  IF jsonb_array_length(activity->'changes')<>2 OR activity->>'remaining'<>'4500'
    OR NOT activity->'changes' @> '[{"kind":"missing","amount":5500},{"kind":"offset","amount":-4500}]'
    OR (SELECT count(*) FROM charges WHERE parent_uid=uid_test)<>2
    OR EXISTS(SELECT FROM lesson_billing_items WHERE lesson_id=missing)
  THEN RAISE EXCEPTION 'Incorrect preview %',activity; END IF;

  ${secretary}
  token:=activity->>'token';
  BEGIN
    PERFORM reconcile_parent_month(uid_test,run_date,'apply',token);
    RAISE EXCEPTION 'Implicit approval';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  RESET ROLE;
  UPDATE charge_items SET description='שינוי' WHERE charge_id=draft AND item_code='discount';
  ${secretary}
  BEGIN
    PERFORM reconcile_parent_month(uid_test,run_date,'apply',token,true);
    RAISE EXCEPTION 'Stale preview accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE 'הנתונים השתנו%' THEN RAISE; END IF;
  END;
  RESET ROLE;
  IF EXISTS(SELECT FROM lesson_billing_items WHERE lesson_id=missing)
  THEN RAISE EXCEPTION 'Stale save leaked'; END IF;
  ${secretary}
  token:=reconcile_parent_month(uid_test,run_date)->>'token';
  PERFORM reconcile_parent_month(uid_test,run_date,'apply',token,true);
  ${service}
  activity:=reconcile_parent_month(uid_test,run_date,'scheduled');
  RESET ROLE;
  IF activity->'changes'<>'[]'::jsonb
    OR (SELECT count(*) FROM lesson_billing_items WHERE lesson_id=missing)<>1
    OR EXISTS(SELECT FROM lesson_billing_items WHERE lesson_id=excluded)
    OR (SELECT count(*) FROM charge_items WHERE charge_id=draft)<>3
    OR (SELECT to_jsonb(c) FROM charges c WHERE id=closed) IS DISTINCT FROM prior
  THEN RAISE EXCEPTION 'Replay changed the ledger'; END IF;

  UPDATE charges SET status='paid' WHERE id=draft;
  INSERT INTO payments(charge_id,parent_uid,amount,method) VALUES(draft,uid_test,45,'charge');
  SELECT to_jsonb(c) INTO prior FROM charges c WHERE id=draft;
  INSERT INTO lessons_occurrences(lesson_id,child_id,occur_date,lesson_price_agorot,status,is_billable)
  VALUES(missing,kid,'2026-12-08',5500,'בוצע',true);
  ${service}
  activity:=reconcile_parent_month(uid_test,run_date,'scheduled');
  RESET ROLE;
  IF activity->>'protected'<>'true' OR (SELECT to_jsonb(c) FROM charges c WHERE id=draft) IS DISTINCT FROM prior
     OR activity->'changes'<>'[]'::jsonb
  THEN RAISE EXCEPTION 'Paid target not protected'; END IF;
  INSERT INTO bereshit_billing_private.lesson_evidence VALUES
    (missing,'2026-12-08',kid,uid_test,'2026-12-01','2026-12-31',5500,true,true,'separate unpaid visit','reviewer');
  ${secretary}
  activity:=reconcile_parent_month(uid_test,run_date);
  IF activity->>'protected'<>'true' OR activity->>'requiresApproval'<>'true'
    OR NOT activity->'changes' @> '[{"kind":"missing","amount":5500}]'
  THEN RAISE EXCEPTION 'Expected separate reviewed supplement %',activity; END IF;
  ${service}
  activity:=reconcile_parent_month(uid_test,run_date,'scheduled');
  RESET ROLE;
  IF activity->'changes'<>'[]'::jsonb OR (SELECT to_jsonb(c) FROM charges c WHERE id=draft) IS DISTINCT FROM prior
  THEN RAISE EXCEPTION 'Scheduled supplement on closed month'; END IF;

  -- זיכוי ידני ששויך לחודש אחר חוסם קיזוז על אותו ילד גם בהרצה מאוחרת.
  INSERT INTO parents(uid,billing_day_of_month) VALUES('manual',10);
  INSERT INTO children(child_uuid,parent_uid) VALUES('00000000-0000-0000-0000-000000000012','manual');
  INSERT INTO lessons(id,child_id) VALUES('00000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000012');
  INSERT INTO charges(id,parent_uid,billing_month,status,currency,charge_kind,amount_agorot)
    VALUES('00000000-0000-0000-0000-000000000014','manual','2026-11-01','paid','ILS','monthly',4500);
  INSERT INTO payments(charge_id,parent_uid,amount,method) VALUES('00000000-0000-0000-0000-000000000014','manual',45,'charge');
  INSERT INTO lesson_billing_items(charge_id,lesson_id,child_id,occur_date,quantity,amount_agorot)
    VALUES('00000000-0000-0000-0000-000000000014','00000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000012','2026-11-22',1,4500);
  INSERT INTO lesson_occurrence_exceptions(lesson_id,occur_date,status,is_billable,note)
    VALUES('00000000-0000-0000-0000-000000000011','2026-11-22','הושלם',false,'אחר');
  INSERT INTO parent_credits(parent_uid,child_id,amount_agorot,reason,related_charge_id)
    VALUES ('manual','00000000-0000-0000-0000-000000000012',4500,'22.11',gen_random_uuid());
  INSERT INTO special_charges(item,is_active,amount) VALUES('special',true,45);
  INSERT INTO child_special_charge_state SELECT '00000000-0000-0000-0000-000000000012',id,'2026-12-10' FROM special_charges;
  ${secretary}
  activity:=reconcile_parent_month('manual',run_date);
  RESET ROLE;
  IF (SELECT is_called FROM special_calls) THEN RAISE EXCEPTION 'Special generator ran in preview'; END IF;
  IF jsonb_array_length(activity->'issues')<>1 OR activity->>'remaining'<>'4500'
    OR EXISTS(SELECT FROM charges WHERE parent_uid='manual' AND status='draft')
  THEN RAISE EXCEPTION 'Manual credit not protected'; END IF;
  DELETE FROM parent_credits WHERE parent_uid='manual';
  ${secretary}
  activity:=reconcile_parent_month('manual',run_date);
  IF activity->>'remaining'<>'0' THEN RAISE EXCEPTION 'Completed cancellation not offset'; END IF;
  PERFORM reconcile_parent_month('manual',run_date,'apply',activity->>'token',true);
  IF reconcile_parent_month('manual',run_date)->'changes'<>'[]'::jsonb
  THEN RAISE EXCEPTION 'Double offset'; END IF;
  RESET ROLE;
  UPDATE charges SET status='draft' WHERE id=draft;
  DELETE FROM payments WHERE charge_id=draft;
  UPDATE lesson_occurrence_exceptions SET status='הושלם' WHERE lesson_id=missing;
  INSERT INTO lesson_occurrence_exceptions(lesson_id,occur_date,status,is_billable,note)
    VALUES(missing,'2025-03-04','הושלם',false,'ביטול מדריך');
  ${service}
  activity:=reconcile_parent_month(uid_test,run_date,'scheduled');
  IF activity->>'requiresApproval'<>'false' OR jsonb_array_length(activity->'changes')<>1
    OR NOT activity->'changes' @> '[{"kind":"lesson","day":"2026-12-08","amount":5500}]'
  THEN RAISE EXCEPTION 'Automatic historical removal %',activity; END IF;
  ${secretary}
  activity:=reconcile_parent_month(uid_test,run_date);
  RESET ROLE;
  IF (SELECT is_called FROM removal_calls) THEN RAISE EXCEPTION 'Removal ran in preview'; END IF;
  ${secretary}
  PERFORM reconcile_parent_month(uid_test,run_date,'apply',activity->>'token',true);
  RESET ROLE;
  IF NOT activity->'changes' @> '[{"kind":"remove","amount":-5500}]'
    OR EXISTS(SELECT FROM lesson_billing_items WHERE lesson_id=missing AND occur_date='2025-03-04')
  THEN RAISE EXCEPTION 'Unpaid item not removed'; END IF;
END;
$test$;
    `);
    await db.exec(secretary);
    const result = await db.query("select bereshit_farm.reconcile_parent_month('manual','2026-12-10') as preview");
    assert.equal(result.rows[0].preview.remaining, 0);
    await db.exec("set local request.jwt.claims='{\"sub\":\"user\",\"tenant_id\":\"farm\",\"role_in_tenant\":\"parent\"}';");
    await assert.rejects(db.query("select bereshit_farm.reconcile_parent_month('manual','2026-12-10')"), /access denied/);
  } finally {
    await db.exec('rollback');
    await db.close();
  }
});

test('approval boundary, historical evidence and reconciliation safeguards', async t => {
  const db = new PGlite();
  const exec = sql => db.exec(sql);
  const owner = sql => exec('reset role; ' + sql);
  const plan = async (mode = 'preview', token = null, approve = false, date = '2026-12-10') =>
    (await db.query("select reconcile_parent_month('p',$1,$2,$3,$4) as plan", [date, mode, token, approve])).rows[0].plan;
  const preview = async () => { await exec(secretary); return plan(); };
  const rejected = async (fn, message) => {
    await exec('savepoint denial');
    try { await assert.rejects(fn, message); }
    finally { await exec('rollback to denial; release savepoint denial'); }
  };
  const check = async (title, fn) => t.test(title, async () => {
    await exec('savepoint scenario');
    try { await fn(); }
    finally { await exec('rollback to scenario; release savepoint scenario'); }
  });
  const evidence = `insert into bereshit_billing_private.lesson_evidence
    select lesson_id,occur_date,child_id,'p','2026-05-01','2026-05-31',4700,true,true,'agreement','staff',now()
    from lessons_occurrences where occur_date='2026-05-14';`;
  const credit = `insert into charge_items(charge_id,parent_uid,item_code,source_table,source_id,metadata,
      related_lesson_id,item_date,child_id,amount_agorot,quantity)
    select c.id,'p','prior_month_lesson_credit','lesson_billing_items',b.id,jsonb_build_object('exception_id',e.id),
      b.lesson_id,b.occur_date,b.child_id,-4500,1
    from lesson_billing_items b join lesson_occurrence_exceptions e on b.lesson_id=e.lesson_id
    cross join charges c where c.description='credit';`;
  try {
    await setup(db);
    await exec(`insert into public.tenant_users values ('farm','user','parent',true),('farm','other','secretary',true);
      insert into parents(uid,billing_day_of_month) values('p',10);
      insert into children(child_uuid,parent_uid) values(gen_random_uuid(),'p');
      insert into charges(parent_uid,billing_month,status,currency,charge_kind,amount_agorot,description)
        values('p','2026-11-01','paid','ILS','monthly',4500,'source'),
              ('p','2026-12-01','draft','ILS','monthly',9000,'target'),
              ('p','2026-11-01','draft','ILS','extra',0,'credit');
      insert into charge_items(charge_id,parent_uid,amount_agorot,item_code)
        select id,'p',9000,'special_child_charge' from charges where description='target';
      insert into payments(charge_id,parent_uid,amount,method) select id,'p',45,'card' from charges where description='source';
      insert into lessons(id,child_id,lesson_type) select gen_random_uuid(),child_uuid,k from children
        cross join (values ('original'),('history')) kinds(k);
      insert into lesson_occurrence_exceptions(lesson_id,occur_date,status,is_billable,canceller_role)
        select id,'2026-11-22','הושלם',false,'instructor' from lessons where lesson_type='original';
      insert into lesson_billing_items(charge_id,lesson_id,child_id,occur_date,quantity,amount_agorot)
        select c.id,l.id,l.child_id,'2026-11-22',1,4500 from charges c cross join lessons l
        where c.description='source' and l.lesson_type='original';
      insert into lessons_occurrences(lesson_id,child_id,occur_date,lesson_price_agorot,status,is_billable)
        select id,child_id,'2026-05-14',4700,'בוצע',true from lessons where lesson_type='history';`);
    const { id: target } = (await db.query(`select id from charges where description='target'`)).rows[0];

    await check('preflight returns only read-only diagnostics on the test schema', async () => {
      const sql=readFileSync(join(__dirname,'../sql/bereshit-monthly-billing.preflight.select.sql'),'utf8');
      const data=(await db.query(sql)).rows;
      const snapshot=readFileSync(join(__dirname,'../sql/bereshit-monthly-billing.snapshot.select.sql'),'utf8');
      const before=(await db.query(snapshot)).rows;
      await preview();
      await owner('');
      assert.deepEqual((await db.query(snapshot)).rows,before);
      assert.equal(data.find(x=>x.section==='population').detail.day10,1);
      assert.ok(data.filter(x=>x.section==='isolation').every(x=>!x.detail.private_usage));
    });

    await check('service reservation, stale amounts and pending requests block financial writes', async () => {
      const p=await preview();
      await rejected(() => db.query("select guard_parent_payment('p',$1,9000)",[target]), /permission denied/);
      await exec(service);
      await rejected(() => db.query("select guard_parent_payment('p',$1,8900)",[target]), /changed/);
      const { request }=(await db.query("select guard_parent_payment('p',$1,9000) request",[target])).rows[0];
      await rejected(() => db.query("select guard_parent_payment('p',$1,9000)",[target]), /תשלום פתוחה/);
      await exec(secretary);
      await rejected(() => plan('apply', p.token,true), /תשלום פתוחה/);
      await rejected(() => db.query("select edit_parent_billing('credit','p',$1,null,100,'test')",[target]), /תשלום פתוחה/);
      await exec(service);
      await db.query("select guard_parent_payment('p',$1,9000,$2)",[target,request]);
      await owner("insert into secretarial_requests(request_type,status,requested_by_uid) values('PAYMENT_REQUEST','PENDING','p')");
      await exec(secretary);
      await rejected(() => plan('apply',p.token,true), /תשלום פתוחה/);
      await owner("delete from secretarial_requests;update charges set status='pending' where description='credit'");
      await exec(secretary);
      await rejected(() => plan('apply',p.token,true), /תשלום פתוחה/);
    });

    await check('no direct ledger writes, manual current edits are atomic and old drafts are protected', async () => {
      const kid=(await db.query('select child_uuid from children')).rows[0].child_uuid;
      await exec(secretary);
      for (const table of ['charges','lesson_billing_items','charge_items','parent_credits']) {
        await rejected(() => exec('delete from '+table), /permission denied/);
        await rejected(() => exec('insert into '+table+' default values'), /permission denied/);
        await rejected(() => exec('update '+table+' set amount_agorot=0'), /permission denied/);
      }
      await db.query('select recalculate_draft_charge($1)',[target]);
      await db.query("select edit_parent_billing('extra','p',null,$1,1000,'extra')",[kid]);
      const { c }=(await db.query("select edit_parent_billing('credit','p',$1,$2,500,'test') c",[target,kid])).rows[0];
      assert.equal(c.amount_agorot,500);
      await rejected(() => db.query("select edit_parent_billing('credit','p',$1,$2,9600,'test')",[target,kid]),/גדול/);
      await db.query("select edit_parent_billing('delete_credit','p',$1,p_credit_id=>$2)",[target,c.id]);
      await owner("update charges set billing_month='2026-10-01' where description='target'");
      assert.equal((await db.query("select amount_agorot from charges where description='target'")).rows[0].amount_agorot,10000);
      await exec(secretary);
      await rejected(() => db.query("select edit_parent_billing('credit','p',$1,$2,100,'test')",[target,kid]),/שוטפת/);
    });

    await check('reprice only current lesson, keep exclusions, discount, special and existing offset', async () => {
      await exec(`insert into lessons_occurrences(lesson_id,child_id,occur_date,lesson_price_agorot,status,is_billable)
        select id,child_id,'2026-12-08',6100,'אושר',true from lessons where lesson_type='history';
        insert into lesson_billing_items(charge_id,lesson_id,child_id,occur_date,quantity,amount_agorot,unit_price_agorot,billing_source)
        select c.id,l.id,l.child_id,'2026-12-08',1,4000,4000,'שיעור שאושר' from charges c cross join lessons l
        where c.description='target' and l.lesson_type='history';
        insert into charge_items(charge_id,parent_uid,amount_agorot,item_code)
        select id,'p',-500,'discount' from charges where description='target';
        update charges set amount_agorot=12500,excluded_draft_items='[{"manual":true}]' where description='target';`);
      const first=await preview();
      assert.deepEqual(first.changes.map(i=>[i.kind,i.amount]),[['reprice',2100],['offset',-4500]]);
      await plan('apply',first.token,true);
      await owner("update lessons_occurrences set lesson_price_agorot=5800 where occur_date='2026-12-08'");
      const again=await preview();
      assert.deepEqual(again.changes.map(i=>[i.kind,i.amount]),[['reprice',-300]]);
      await plan('apply',again.token);
      assert.deepEqual((await preview()).changes,[]);
      await owner('');
      const saved=(await db.query("select amount_agorot,excluded_draft_items from charges where id=$1",[target])).rows[0];
      assert.deepEqual(saved,{amount_agorot:9800,excluded_draft_items:[{manual:true}]});
      assert.equal((await db.query('select count(*)::int n from charge_items where charge_id=$1',[target])).rows[0].n,3);
    });

    await check('specials use state id, due day, positive active amounts and advance only on apply', async () => {
      await exec(`delete from charge_items; delete from charges where description='target';
        insert into special_charges(item,is_active,amount,charge_times_per_year)
        values('due',true,54.555,4),('future',true,15,1),('off',false,50,1),('zero',true,0,1),('minus',true,-5,1);
        insert into child_special_charge_state(child_id,special_charge_id,next_charge_date)
        select child_uuid,id,case when item='future' then date '2026-12-11' else date '2026-12-02' end from children cross join special_charges;`);
      const state=async()=> (await db.query('select * from child_special_charge_state order by id')).rows;
      const old=await state();
      const p=await preview();
      const sp=p.changes.filter(i=>i.kind==='special');
      assert.deepEqual(sp.map(i=>[i.day,i.amount,i.nextDate]),[['2026-12-02',5456,'2027-03-02']]);
      assert.ok(old.some(s=>s.id===sp[0].source));
      await owner('');
      assert.deepEqual(await state(),old);
      await exec(secretary);
      await plan('apply',p.token,true);
      assert.deepEqual((await preview()).changes,[]);
      await owner('');
      assert.equal((await state()).filter(s=>s.updated_at).length,1);
    });

    await check('blocks unreviewed pricing dependencies and ledger triggers before preview', async () => {
      await exec("alter function get_default_lesson_price_agorot() volatile");
      await exec(secretary);
      await rejected(() => plan(), /pricing dependencies/);
      await owner(`alter function get_default_lesson_price_agorot() stable;
        create function bereshit_farm.trap() returns trigger language plpgsql as $f$
        begin raise exception 'unexpected trigger execution'; end; $f$;
        create trigger trap before update on charges for each row execute function bereshit_farm.trap();`);
      await exec(secretary);
      await rejected(() => plan(), /Review billing triggers/);
    });

    await check('direct RPC, active membership and multiple roles', async () => {
      const p = await preview();
      assert.equal(p.requiresApproval, true);
      await rejected(() => plan('apply', null, true), /הנתונים השתנו/);
      await rejected(() => plan('apply', p.token), /אישור מפורש/);
      await rejected(() => plan('scheduled'), /access denied/);
      await rejected(() => plan('single', null, false, '2026-11-10'), /חודש היעד/);
      await rejected(() => exec("select create_missing_lessons_charge_for_parent('p','2026-11-01')"), /permission denied/);
      await rejected(() => exec("select create_lesson_billing_items_for_parent('p',null,'2026-11-01')"), /permission denied/);
      await rejected(() => exec('select * from bereshit_billing_private.review_ticket'), /permission denied/);
      await rejected(() => exec("select create_special_charge_items_for_parent('p',null,'2026-12-10')"), /permission denied/);
      await exec(secretary.replace('secretary','parent'));
      await rejected(() => plan(), /access denied/);
      await rejected(() => plan('apply', p.token, true), /access denied/);
      await exec(secretary.replace('"farm"','"other"'));
      await rejected(() => plan(), /access denied/);
      await exec(secretary.replace('"user"','"other"'));
      await rejected(() => plan('apply', p.token, true), /הנתונים השתנו/);
      await owner("update public.tenant_users set is_active=false where uid='user' and role_in_tenant='secretary'");
      await exec(secretary);
      await rejected(() => plan('apply', p.token, true), /access denied/);
      await exec(service);
      await rejected(() => plan('apply', p.token, true), /access denied/);
      await rejected(() => plan('scheduled',null,false,'2026-12-09'), /access denied/);
    });

    await check('single and scheduler leave even verified history for explicit review', async () => {
      await exec(evidence);
      const p = await preview();
      assert.deepEqual(p.changes.map(c => c.kind), ['missing','offset']);
      assert.deepEqual((await plan('single')).changes, []);
      await exec("select create_monthly_charge_for_parent('p','2026-12-01')");
      await exec(service);
      assert.deepEqual((await plan('scheduled')).changes, []);
      assert.deepEqual((await preview()).changes, p.changes);
      await plan('apply', p.token, true);
      assert.deepEqual((await preview()).changes, []);
      await rejected(() => plan('apply',p.token,true), /הנתונים השתנו/);
    });

    await check('single-use ticket even on no-op, expiry and old four-argument signature', async () => {
      await exec("update lesson_occurrence_exceptions set is_billable=true");
      const p = await preview();
      assert.deepEqual(p.changes, []);
      await plan('apply', p.token);
      await rejected(() => plan('apply',p.token), /הנתונים השתנו/);
      const second = await preview();
      await owner("update bereshit_billing_private.review_ticket set expires_at=now()-interval '1 second'");
      await exec(secretary);
      await rejected(() => plan('apply',second.token), /הנתונים השתנו/);
      assert.equal((await db.query("select to_regprocedure('bereshit_farm.reconcile_parent_month(text,date,text,text)') as old")).rows[0].old, null);
    });

    await check('current manual edit allowed, historical remove and restore denied', async () => {
      const { id: item } = (await db.query(`insert into lesson_billing_items(charge_id,lesson_id,child_id,occur_date,quantity,amount_agorot)
        select $1,gen_random_uuid(),child_uuid,'2026-12-12',1,4500 from children returning id`, [target])).rows[0];
      await exec(secretary);
      await db.query("select remove_draft_charge_item($1,$2,'lesson')",[target,item]);
      await owner("update charges set billing_month='2026-10-01' where description='target'");
      await exec(secretary);
      for (const name of ['remove','restore']) {
        await rejected(() => db.query('select '+name+"_draft_charge_item($1,$2,'lesson')",[target,item]), /תצוגה ואישור/);
      }
    });

    for (const [label, change] of Object.entries({
      settings: 'update farm_settings set parent_makeup_is_billable=false',
      price: 'update lessons_occurrences set lesson_price_agorot=4800',
      evidence: evidence,
      cancellation: "update lesson_occurrence_exceptions set note='updated'",
      invoice: "insert into payment_invoices(charge_id,amount_agorot,status) select id,4500,'ok' from charges where description='source'",
      exclusion: "update charges set excluded_draft_items='[{}]' where description='target'",
      payment: "update payments set method='cash'",
      special: "insert into special_charges(item,amount) values('x',9)",
      dayOff: "insert into farm_days_off(is_active,start_date) values(false,'2026-11-15')",
    })) await check('invalidates preview after change to '+label, async () => {
      const p = await preview();
      await owner(change);
      await exec(secretary);
      await rejected(() => plan('apply',p.token,true), /הנתונים השתנו/);
    });

    for (const [label, change] of Object.entries({
      cancelled: credit+"update charges set status='cancelled' where description='credit'",
      partial: credit+"update charge_items set amount_agorot=-1800 where amount_agorot<0",
      replaced: credit+"update lesson_billing_items set id=gen_random_uuid()",
      lostIds: credit+"update charge_items set metadata='{}',source_id=gen_random_uuid() where amount_agorot<0",
      manual: "insert into parent_credits(parent_uid,child_id,amount_agorot,related_charge_id,created_at) select 'p',child_uuid,4500,gen_random_uuid(),'2026-01-01' from children",
      refund: "insert into payments(parent_uid,amount,method,charge_id) select 'p',45,'refund',id from charges where description='credit'",
      refundLine: "insert into charge_items(parent_uid,charge_id,item_code,amount_agorot) select 'p',id,'refund',4500 from charges where description='credit'",
      negative: "insert into payments(parent_uid,amount) values('p',-10)",
      invoice: "insert into payment_invoices(charge_id,amount_agorot,status) select id,4500,'credit' from charges where description='source'",
      exclusion: "update charges set excluded_draft_items=(select jsonb_build_array(jsonb_build_object('metadata',jsonb_build_object('exception_id',id))) from lesson_occurrence_exceptions) where description='target'",
    })) await check('review without another offset for '+label, async () => {
      await exec(change);
      const result = await preview();
      assert.deepEqual(result.changes, []);
      assert.ok(result.issues.some(i => i.source.day === '2026-11-22'));
    });

    for (const [label, change] of Object.entries({
      mismatch: "update bereshit_billing_private.lesson_evidence set price_agorot=4100",
      exemption: "update lessons_occurrences set is_billable=false",
      manualExemption: "insert into lesson_occurrence_exceptions(lesson_id,occur_date,status,is_billable) select lesson_id,occur_date,'בוצע',false from lessons_occurrences",
      funded: "update lessons set payment_source='health_fund'",
      approval: 'update lessons set approval_id=gen_random_uuid()',
      documents: "update lessons set payment_docs_history='[{}]'",
      external: 'update bereshit_billing_private.lesson_evidence set private_unpaid=false',
      unallocated: "insert into payments(parent_uid,amount,method) values('p',47,'cash')",
      otherLine: "insert into charge_items(parent_uid,charge_id,related_lesson_id,amount_agorot) select 'p',c.id,l.id,4700 from charges c cross join lessons l where c.description='credit' and l.lesson_type='history'",
    })) await check('no historical debt for '+label, async () => {
      await exec(evidence+change);
      assert.deepEqual((await preview()).changes.map(c => c.kind), ['offset']);
    });

    await check('existing parent makeup is priced at zero while an explicitly exempt current line needs approval', async () => {
      await exec(`update farm_settings set parent_makeup_is_billable=false;
        update lesson_occurrence_exceptions set canceller_role='parent';
        insert into lessons(id,child_id,base_lesson_uid,lesson_type)
          select gen_random_uuid(),child_uuid,id,'השלמה' from children cross join lesson_occurrence_exceptions;
        insert into lessons_occurrences(lesson_id,child_id,occur_date,status,is_billable,lesson_price_agorot)
          select id,child_id,'2026-12-15','אושר',true,4800 from lessons where lesson_type='השלמה';
        insert into lesson_billing_items(charge_id,lesson_id,child_id,occur_date,quantity,unit_price_agorot,amount_agorot)
          select c.id,l.id,l.child_id,'2026-12-15',1,4800,4800 from lessons l cross join charges c
          where c.description='target' and l.lesson_type='השלמה';
        update charges set amount_agorot=13800 where description='target';`);
      const p=await preview();
      assert.equal(p.changes.find(x=>x.kind==='reprice').newPrice,0);
      await owner(`insert into lesson_occurrence_exceptions(lesson_id,occur_date,status,is_billable)
        select id,'2026-12-15','אושר',false from lessons where lesson_type='השלמה'`);
      const reviewed=await preview();
      assert.ok(reviewed.changes.some(x=>x.kind==='remove'));
      await rejected(() => plan('apply',reviewed.token),/אישור מפורש/);
      await plan('apply',reviewed.token,true);
    });

    await check('unclassified makeup goes to review even with a default for farm cancellations', async () => {
      await exec(`update lesson_occurrence_exceptions set canceller_role='secretary',note='other';
        insert into lessons(id,child_id,base_lesson_uid,lesson_type)
          select gen_random_uuid(),child_uuid,id,'השלמה' from children cross join lesson_occurrence_exceptions;
        insert into lessons_occurrences(lesson_id,child_id,occur_date,status,is_billable,lesson_price_agorot)
          select id,child_id,'2026-12-15','אושר',true,4800 from lessons where lesson_type='השלמה';
        update farm_settings set farm_makeup_is_billable=true,parent_makeup_is_billable=false;`);
      const p = await preview();
      assert.deepEqual(p.changes.map(c => c.kind), ['offset']);
      assert.ok(p.issues.some(i => i.source.day==='2026-12-15'));
    });

    for (const actor of ['parent','instructor','secretary','holiday']) {
      await check('makeup policy and independent manual decisions for '+actor, async () => {
        await exec(`update lesson_occurrence_exceptions set canceller_role='${actor==='holiday'?'secretary':actor}',note='${actor==='holiday'?'בוטל עקב יום השבתה בחווה: חג':'בוטל עקב היעדרות מדריך'}';
          insert into lessons(id,child_id,base_lesson_uid,lesson_type)
            select gen_random_uuid(),child_uuid,id,'השלמה' from children cross join lesson_occurrence_exceptions;
          insert into lessons_occurrences(lesson_id,child_id,occur_date,status,is_billable,lesson_price_agorot)
            select id,child_id,'2026-12-15','אושר',true,4800 from lessons where lesson_type='השלמה';
          update farm_settings set farm_makeup_is_billable=${actor!=='parent'},parent_makeup_is_billable=${actor==='parent'};`);
        const kinds = async () => (await preview()).changes.map(c => c.kind);
        assert.deepEqual(await kinds(), ['lesson','offset']);
        await owner("update lesson_occurrence_exceptions set is_billable=true");
        assert.deepEqual(await kinds(), ['lesson']);
        await owner("update farm_settings set farm_makeup_is_billable=false,parent_makeup_is_billable=false");
        assert.deepEqual(await kinds(), []);
        await owner(`insert into lesson_occurrence_exceptions(lesson_id,occur_date,status,is_billable)
          select lesson_id,occur_date,status,true from lessons_occurrences where occur_date='2026-12-15'`);
        assert.deepEqual(await kinds(), ['lesson']);
        await owner(`update farm_settings set farm_makeup_is_billable=true,parent_makeup_is_billable=true;
          update lesson_occurrence_exceptions set is_billable=false where occur_date='2026-12-15'`);
        assert.deepEqual(await kinds(), []);
      });
    }
  } finally {
    await exec('rollback');
    await db.close();
  }
});
