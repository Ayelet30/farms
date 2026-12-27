// Offline PG17 with CREATEDB and existing anon/authenticated/service_role roles.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {randomUUID} = require('node:crypto');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {Client} = require('pg');
const read = name => readFileSync(join(__dirname,name),'utf8').replaceAll('\r','');
const migration = name => read('../sql/bereshit-december/'+name+'.sql');
const auth = `set role authenticated;set request.jwt.claims='{"role":"authenticated","tenant_id":"farm","sub":"user","role_in_tenant":"secretary"}';`;
for(const ended of [false,true]) test('December migration chain '+(ended?'with':'without')+' series-end update',async()=>{
  const database='test_retro_'+randomUUID().replaceAll('-','');
  const client = database=>new Client({host:'127.0.0.1',database,ssl:false});
  const admin=client('postgres'),db=client(database);
  let created=false,connected=false;
  await admin.connect();
  const query=async(sql,args)=>(await db.query(sql,args)).rows;
  try {
    await admin.query('create database '+database+' template template0');
    created=true;
    await db.connect();
    connected=true;
    const schema=read('bereshit-monthly-billing.test.cjs').split('const schema = `')[1].split('`;')[0];
    const extra=read('bereshit-approved-collection.test.cjs').split('const extra=`')[1].split('`;')[0];
    await query(schema.replace(/^create role [a-z_]+;$/gm,'')+extra);
    await query(`set search_path=bereshit_farm,pg_catalog;
      -- Baseline indexes. 04 verifies all 17 prefixes and creates at most seven.
      create index on payment_invoices(parent_uid);
      create index on payment_invoices(charge_id);
      create index on children(parent_uid);
      create index on lessons(child_id);
      create index on lesson_occurrence_exceptions(lesson_id,occur_date);
      create index on charges(parent_uid,billing_month);
      create index on lesson_billing_items(charge_id);
      create index on lesson_billing_items(lesson_id,occur_date);
      create index on payments(charge_id);
      create index on charge_items(parent_uid);
      alter table lessons_occurrences rename to raw_occurrences;
      alter table raw_occurrences add column occurrence_change_id uuid;
      create view lessons_occurrences as select * from raw_occurrences;
      alter table lesson_occurrence_exceptions add column is_makeup_allowed boolean,add column created_at timestamptz;
      create table lesson_occurrence_changes(id uuid primary key default gen_random_uuid(),lesson_id uuid,
        occur_date date,change_type text,new_start_datetime timestamptz);
      alter table lessons add column series_end_date date,add column is_open_ended boolean default true,
        add column appointment_kind text default 'therapy_series',add column anchor_week_start date,
        add column day_of_week text,add column repeat_weeks int default 1,add column series_id uuid;
      create function day_name_to_offset(text) returns int language sql immutable as $$select 0$$;`);
    for (const name of ['01-monthly-billing','02-approved-collection','03-billing-timeout','04-december-full',
      '05-draft-sync','06-moved-occurrences',...(ended?['07-ended-series']:[])]) await query(migration(name));
    await query('set search_path=bereshit_farm,pg_catalog');
    await query(read('bereshit-retro-plans.fixture.sql'));
    const scope=migration('bereshit-retro-plans.scope.select');
    const report=await query(scope);
    assert.ok(report.some(x=>x.child_name==='model' && +x.child_delta_ils===90 && x.computed_paid_zero));
    const script=migration('08-retro-plans');
    const rpcStatus=async()=> (await query(migration('verify-billing-rpc.select')))
      .find(row=>row.proname==='reconcile_parent_month');
    const rpcDdl=async()=> (await query("select pg_get_functiondef('reconcile_parent_month(text,date,text,text,boolean)'::regprocedure) ddl"))[0].ddl;
    const oldRpc=await rpcDdl();
    // Exact three named arguments sent by the button, off the monthly billing day.
    const singlePreview=async()=> (await query(`select reconcile_parent_month(
      p_parent_uid=>'model',p_billing_date=>'2026-12-22',p_mode=>'single_preview') r`))[0].r;
    assert.equal((await rpcStatus()).single_history,false);
    await query(auth);
    await assert.rejects(singlePreview,/Invalid billing request/);
    await query('reset role');
    assert.match(script,/COMMIT;\s*$/);
    const dryRun=script.replace(/COMMIT;\s*$/,'ROLLBACK;');
    const windows=dryRun.replaceAll('\n','\r\n');
    for (const sql of [dryRun,windows,dryRun.replace('ELSE\n        amount:=CASE','ELSE\r\n        amount:=CASE')]) {
      await query(sql);
      assert.equal((await query("select to_regprocedure('bereshit_billing_private.retro_review(text,date)') as fn"))[0].fn,null);
    }
    await assert.rejects(()=>query(windows.replace('WHEN coalesce(entry.kupah_remaining_lessons,0)>0','WHEN false')),
      /expected exactly one default price branch/);
    await query('rollback');
    await assert.rejects(()=>query(script.replace('  retro jsonb;', '  retro jsonb; -- incorrect patch')),
      /unexpected resulting definition/);
    await query('rollback');
    await query(script);
    assert.equal((await rpcStatus()).single_history,true);
    const upgradedRpc=await rpcDdl();
    // Reproduce an RPC restored independently after 08. Repair only the entry
    // point. The planner, pricing helpers and their grants must not be rewritten.
    const privateVersions=async()=>query(`select oid,xmin::text,proacl from pg_proc
      where pronamespace='bereshit_billing_private'::regnamespace order by oid`);
    const versions=await privateVersions();
    await query(oldRpc);
    await query("grant execute on function bereshit_billing_private.save_retro(text,date,jsonb) to authenticated");
    await assert.rejects(()=>query(script),/unexpected history helpers or grants/);
    await query('rollback');
    await query("revoke execute on function bereshit_billing_private.save_retro(text,date,jsonb) from authenticated");
    const repairVersions=await privateVersions();
    await query(script);
    assert.deepEqual(await privateVersions(),repairVersions);
    assert.deepEqual(repairVersions.map(({xmin,...p})=>p),versions.map(({xmin,...p})=>p));
    assert.equal(await rpcDdl(),upgradedRpc);
    await assert.rejects(()=>query(script),/release mismatch/);
    await query('rollback');
    const [inventory]=await query(migration('verify-release.select'));
    assert.equal(inventory.planner_version,ended?'08 from 07':'08 from 06');
    assert.equal(inventory.collection_guard_table,true);
    // Freeze the date in this disposable database only, after all version checks.
    await query(upgradedRpc.replace("(statement_timestamp() AT TIME ZONE 'Asia/Jerusalem')::date","date '2026-12-22'"));
    await query('begin');
    const reject=async(fn,re)=>{
      await query('savepoint bad');
      await assert.rejects(fn,re);
      await query('rollback to bad');
    };
    const invoke = async (parent, mode='preview', token=null, approve=false) => {
      await query(auth);
      const [{r}] = await query("select reconcile_parent_month($1,'2026-12-10',$2,$3,$4) r", [parent,mode,token,approve]);
      await query('reset role');
      return r;
    };
    const snapshot = async () => (await query(`select jsonb_build_array(
      (select jsonb_agg(to_jsonb(c) order by id) from charges c where status<>'draft'),
      (select jsonb_agg(to_jsonb(p) order by id) from payments p),
      (select jsonb_agg(to_jsonb(p) order by id) from payment_invoices p),
      (select jsonb_agg(to_jsonb(p) order by id) from parent_credits p),
      (select jsonb_agg(to_jsonb(p) order by id) from charge_items p),
      (select jsonb_agg(to_jsonb(p) order by id) from lesson_occurrence_changes p),
      (select jsonb_agg(to_jsonb(p) order by id) from lesson_occurrence_exceptions p),
      (select jsonb_agg(excluded_draft_items order by id) from charges where excluded_draft_items<>'[]')
    ) s`))[0].s;
    const billing = async tag => (await query(`select c.id,c.billing_month::text as month,c.amount_agorot as amount,
      v.status,c.status as raw,jsonb_agg(jsonb_build_array(b.id,b.occur_date,b.amount_agorot) order by b.occur_date) as items
      from charges c join v_parent_charges v on v.id=c.id left join lesson_billing_items b on b.charge_id=c.id
      where c.parent_uid=$1 group by c.id,v.status order by c.billing_month`, [tag]));
    const beforeProtected=await snapshot();
    const model=await billing('model');
    assert.equal(model[5].raw,'draft');
    assert.equal(model[5].status,'paid');
    const m=await invoke('model');
    assert.equal(m.history[0].after,9000);
    assert.equal(m.after,18000);
    assert.deepEqual(m.history[0].lines.map(l=>l.day),['2026-11-10','2026-11-17']);
    assert.deepEqual(await billing('model'),model);
    await query('savepoint button');
    await query(auth);
    const button=await singlePreview();
    assert.deepEqual(button.history,m.history);
    assert.deepEqual([button.chargeId,button.date,button.before,button.after,button.requiresApproval],
      [model[6].id,'2026-12-22',18000,18000,true]);
    const saveButton=approve=>query(`select reconcile_parent_month(
      p_parent_uid=>'model',p_billing_date=>'2026-12-22',p_mode=>'single_apply',
      p_expected=>$1,p_approve_history=>$2)`,[button.token,approve]);
    await reject(()=>saveButton(false),/אישור מפורש/);
    await saveButton(true);
    await reject(()=>saveButton(true),/הנתונים השתנו/);
    await query('reset role');
    assert.deepEqual((await billing('model')).map(c=>c.amount),[0,0,0,0,0,9000,18000]);
    assert.deepEqual(await snapshot(),beforeProtected);
    await query('rollback to button');
    await reject(()=>invoke('model','apply',m.token),/אישור מפורש/);
    await reject(()=>invoke('model','single_apply',m.token,true),/הנתונים השתנו/);
    await query(auth);
    await query("select recalculate_draft_charge($1)",[model[6].id]);
    await query('reset role');
    assert.deepEqual(await billing('model'),model);
    for (const [tag,amounts] of Object.entries({
      model:[9000], reverse:[0], mid:[4500], multi:[4500,4500], moved:[4500], missing:[4500], existing:[4500],
    })) {
      const preview=await invoke(tag), singlePreview=await invoke(tag,'single_preview');
      assert.equal(preview.requiresApproval,true,tag);
      assert.deepEqual(preview.history.map(h=>h.after),amounts,tag);
      assert.deepEqual(singlePreview.history,preview.history);
      assert.equal(singlePreview.after,preview.after);
      const previous=await billing(tag);
      await query('savepoint comparison');
      await invoke(tag,'single_apply',singlePreview.token,true);
      const singleResult=await billing(tag);
      await query('rollback to comparison');
      await invoke(tag,'apply',preview.token,true);
      const monthlyResult=await billing(tag);
      assert.deepEqual(singleResult.map(c=>[c.month,c.amount,c.items.length]),monthlyResult.map(c=>[c.month,c.amount,c.items.length]));
      assert.equal(monthlyResult.length,previous.length+Number(tag==='missing'));
      assert.ok(previous.every(c=>monthlyResult.some(x=>x.id===c.id)));
      await reject(()=>invoke(tag,'apply',preview.token,true),/הנתונים השתנו/);
      const repeated=await invoke(tag);
      assert.deepEqual(repeated.history,[]);
      await invoke(tag,'apply',repeated.token);
      assert.deepEqual(await billing(tag),monthlyResult);
      if(tag==='model') {
        assert.deepEqual(monthlyResult.map(c=>c.amount),[0,0,0,0,0,9000,18000]);
        assert.deepEqual(monthlyResult[5].items.map(i=>i[2]),[4500,4500,0]);
        assert.deepEqual(monthlyResult[5].items.map(i=>i[0]),previous[5].items.map(i=>i[0]));
      }
    }
    for (const tag of ['paid','credit','manual','exclude','unproven','dup','ambiguous','invoice','ended','partial']) {
      const original=await billing(tag), p=await invoke(tag);
      assert.deepEqual(p.history,[],tag);
      assert.ok(p.issues.length,tag);
      await invoke(tag,'apply',p.token);
      assert.deepEqual(await billing(tag),original);
    }
    // Simulate the next series edit and its projection in the mock occurrence view.
    // The secretary uses exactly the same installed RPCs, without reinstallation.
    await query(`insert into lesson_payment_plan_periods(lesson_id,payment_plan_id,effective_from)
      select lid,p.id,'2026-11-09' from fam join payment_plans p on p.price=0 where tag='multi';
      update raw_occurrences o set payment_plan_id=p.id,lesson_price_agorot=0
        from fam f join payment_plans p on p.price=0
        where o.lesson_id=f.lid and f.tag='multi' and o.occur_date='2026-11-10'`);
    const changedAgain=await invoke('multi','single_preview');
    assert.deepEqual(changedAgain.history.map(h=>[h.month,h.before,h.after]),[['2026-11-01',4500,0]]);
    await reject(()=>invoke('multi','single_apply',changedAgain.token,false),/אישור מפורש/);
    await invoke('multi','single_apply',changedAgain.token,true);
    assert.deepEqual((await billing('multi')).map(c=>c.amount),[4500,0,0]);
    assert.deepEqual((await invoke('multi')).history,[]);
    const stale=await invoke('stale');
    await query("update lesson_payment_plan_periods set created_at=created_at+interval '1 second' where lesson_id in (select lid from fam where tag='stale')");
    await reject(()=>invoke('stale','apply',stale.token,true),/הנתונים השתנו/);
    const failure=await invoke('failure');
    const priorState=await billing('failure');
    await query("alter table charges add constraint test_prior_failure check(parent_uid<>'failure' or amount_agorot=0)");
    await reject(()=>invoke('failure','apply',failure.token,true),/test_prior_failure/);
    assert.deepEqual(await billing('failure'),priorState);
    await query("alter table charges drop constraint test_prior_failure");
    await invoke('failure','apply',failure.token,true);
    assert.deepEqual(await snapshot(),beforeProtected);
    const [protectedTotals]=await query(`select count(*) n,sum(-i.amount_agorot)+
      (select (excluded_draft_items->0->>'amount_agorot')::int from charges where parent_uid='offset-fixture') total
      from charge_items i where parent_uid='offset-fixture' and item_code='prior_month_lesson_credit'`);
    assert.equal(+protectedTotals.n,26);
    assert.equal(+protectedTotals.total,121500);
    await query('rollback');
    await require('./bereshit-collection-errors.cjs')({query,migration,auth,ended});
    await query(upgradedRpc);
    await require('./bereshit-draft-repair.cjs')({query,auth,migration,rpcDdl,ended});
  } finally {
    if (connected) await db.end();
    if (created) await admin.query('drop database '+database);
    await admin.end();
  }
});
