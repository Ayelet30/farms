const assert=require('node:assert/strict');
module.exports=async (context,seriesSetup)=>{
  const {query,migration,rpcDdl,freeze,review,apply,counts,reject,call,auth}=context;
  await query(`create table lesson_notes_simple(lesson_id uuid,child_id uuid,occur_date date,note text,category text);
    create table lesson_attendance(lesson_id uuid,child_id uuid,occur_date date,attendance_status text);
    create table lesson_payroll_covers(lesson_id uuid,occur_date date);`);
  await query(migration('14-closing-offsets').replace(/^BEGIN;$/m,'').replace(/COMMIT;\s*$/,''));
  await query('set local search_path=bereshit_farm,pg_catalog');
  const [inventory]=await query(migration('verify-collection.select'));
  assert.ok(inventory.closing_offsets_installed && inventory.guard_matches_planner && inventory.repair_installed);
  if(seriesSetup) {
    assert.equal(inventory.pending_sql,'15,16');
    await query('create table if not exists payment_profiles(id uuid primary key,parent_uid text)');
    await query(migration('15-collection-review').replace(/^BEGIN;$/m,'').replace(/COMMIT;\s*$/,''));
    await query('set local search_path=bereshit_farm,pg_catalog');
    assert.equal((await query(migration('verify-collection.select')))[0].pending_sql,'16');
    await query(require('./bereshit-invoice-safety.cjs').columns);
    await query(migration('16-invoice-safety').replace(/^BEGIN;$/m,'').replace(/COMMIT;\s*$/,''));
    await query('set local search_path=bereshit_farm,pg_catalog');
    assert.equal((await query(migration('verify-collection.select')))[0].pending_sql,'NONE');
    const [release]=await query(migration('verify-closing.select'));
    assert.ok(release.ready_for_hosting,JSON.stringify(release));
    assert.equal(release.offsets_17,false);
    const patch=migration('17-verified-offsets').replace(/^BEGIN;$/m,'').replace(/COMMIT;\s*$/,'');
    await query(patch.replaceAll('\n','\r\n'));
    await query(patch);
    const [installed]=await query(migration('verify-closing.select'));
    assert.ok(installed.ready_for_hosting && installed.offsets_17,JSON.stringify(installed));
    await query('set local search_path=bereshit_farm,pg_catalog');
  }
  await query('savepoint closing');
  await freeze(await rpcDdl());
  await freeze((await query("select pg_get_functiondef('record_closing_transfer(text,uuid,uuid,int,text,date)'::regprocedure) ddl"))[0].ddl);
  const finish=(plan,one=true,mode=one?'single_apply_closing':'apply_closing')=>call(
    'select reconcile_parent_month($1,$2,$3,$4,true) r',[plan.parentUid,plan.date,mode,plan.token]);
  await query(`
    create temp table closing_cases as select p,total,gen_random_uuid() target,gen_random_uuid() paid,
      gen_random_uuid() kid,gen_random_uuid() sibling,gen_random_uuid() lid,gen_random_uuid() other_lid
      from (values('carry',4500),('six',27000),('four',18000),('two',22500),('bank',4500),
        ('split',2000),('credited',9000),('stale14',9000),('note14',4500)) v(p,total);
    insert into parents(uid,first_name,billing_day_of_month) select p,p,10 from closing_cases;
    insert into children(child_uuid,parent_uid,first_name)
      select kid,p,'original' from closing_cases union all select sibling,p,'sibling' from closing_cases;
    insert into lessons(id,child_id) select lid,kid from closing_cases
      union all select other_lid,sibling from closing_cases where p='two';
    create temp table previous as select p,paid,lid,kid,gen_random_uuid() item,gen_random_uuid() eid,
      case p when 'bank' then date '2026-11-22' else date '2026-11-24' end d from closing_cases
      union all select p,paid,case p when 'two' then other_lid else lid end,case p when 'two' then sibling else kid end,
      gen_random_uuid(),gen_random_uuid(),case p when 'carry' then date '2026-11-03' when 'two' then date '2026-11-24'
        else date '2026-11-29' end from closing_cases where p in ('carry','two','bank');
    insert into charges(id,parent_uid,billing_month,status,currency,amount_agorot,charge_kind)
      select target,p,date '2026-12-01','draft','ILS',total,'monthly' from closing_cases
      union all select paid,p,date '2026-11-01','paid','ILS',count(*)*4500,'monthly' from previous group by paid,p;
    insert into payments(charge_id,parent_uid,amount,method,invoice_status)
      select paid,p,count(*)*45,'charge','ready' from previous group by paid,p;
    insert into payment_invoices(charge_id,parent_uid,payment_id,amount_agorot,status)
      select paid,p,id,amount*100,'ready' from closing_cases join payments on charge_id=paid;
    insert into lesson_billing_items(id,charge_id,lesson_id,child_id,occur_date,quantity,amount_agorot,unit_price_agorot,billing_source)
      select item,paid,lid,kid,d,1,4500,4500,'שיעור שאושר' from previous;
    insert into raw_occurrences(lesson_id,child_id,occur_date,status,is_billable,is_cancellation)
      select lid,kid,d,'בוטל',false,true from previous;
    insert into lesson_occurrence_exceptions(id,lesson_id,occur_date,status,is_billable)
      select eid,lid,d,'בוטל',false from previous;
    insert into charge_items(charge_id,parent_uid,item_code,amount_agorot,quantity,child_id)
      select target,p,'special_child_charge',total+case p when 'carry' then 4500 else 0 end,1,sibling from closing_cases;
    insert into charge_items(charge_id,parent_uid,item_code,amount_agorot,quantity,child_id,item_date,related_lesson_id,source_table,source_id,metadata)
      select target,p,'prior_month_lesson_credit',-4500,1,kid,d,lid,'lesson_billing_items',item,jsonb_build_object('exception_id',eid)
      from previous join closing_cases using(p,kid,lid) where d='2026-11-03';
    insert into parent_credits(parent_uid,child_id,reason,amount_agorot,related_charge_id)
      select p,kid,'זיכוי על חשבון שיעור שהתבטל ב'||case when p='credited' then '24.11' else '08.09' end,4500,gen_random_uuid()
      from closing_cases;
    insert into charges(id,parent_uid,billing_month,status,currency,amount_agorot,charge_kind)
      select related_charge_id,p,'2026-09-01','paid','ILS',9000,'monthly'
      from closing_cases join parent_credits on parent_uid=p;
    insert into payments(charge_id,parent_uid,amount,method,invoice_status)
      select related_charge_id,p,45,'charge','ready' from closing_cases join parent_credits on parent_uid=p;
    insert into lesson_notes_simple select lid,kid,'2026-12-06','לא לחייב זיכוי על ה24/11','office'
      from closing_cases where p='note14';
    -- A memo promising a credit does not prove it was applied. The target still costs 45.
    delete from charge_items where parent_uid='bank';
    insert into lesson_notes_simple select lid,kid,'2026-12-06','לא לחייב זיכוי על ה22/11','office'
      from closing_cases where p='bank';
    insert into raw_occurrences(lesson_id,child_id,occur_date,status,is_billable,lesson_price_agorot,
      instructor_id,start_datetime,end_datetime)
      select lid,kid,'2026-12-06','אושר',true,4500,'teach','2026-12-06 13:00','2026-12-06 13:30'
        from closing_cases where p='bank';
    insert into lesson_billing_items(charge_id,lesson_id,child_id,occur_date,instructor_id,start_datetime,end_datetime,
      amount_agorot,quantity,unit_price_agorot,is_cancelled_billable,billing_source)
      select target,lid,kid,'2026-12-06','teach','2026-12-06 13:00','2026-12-06 13:30',4500,1,4500,false,'שיעור שאושר'
        from closing_cases where p='bank';
    insert into bereshit_billing_private.reported_transfer select encode(sha256(convert_to(item::text,'UTF8')),'hex'),
      encode(sha256(convert_to(item::text||':3377','UTF8')),'hex') from previous where d='2026-11-29';`);
  if(seriesSetup) await require('./bereshit-verified-offsets.cjs')({...context,finish});
  const before=await counts();
  for(const [parent,start,end,n] of [['carry',4500,0,1],['six',27000,22500,1],['four',18000,13500,1],
      ['two',22500,13500,2],['split',2000,0,1]]){
    const plan=await review(parent),month=await review(parent,false);
    assert.equal(plan.before,start);
    assert.equal(plan.after,end,JSON.stringify(plan));
    assert.deepEqual(month.closing,plan.closing);
    assert.equal(month.after,end);
    assert.equal(plan.closing.filter(x=>x.amount>0).length,n);
    await reject(()=>apply(plan),/אישור/);
    await reject(()=>finish(plan,true,'single_apply'),/אישור/);
    const result=parent==='four'?await finish(month,false):await finish(plan);
    assert.equal(result.remaining,end);
    assert.ok(end?result.collectionReview.eligible:result.collectionReview.noBalance,JSON.stringify(result));
    await reject(()=>finish(plan),/הנתונים השתנו/);
    const again=await review(parent);
    assert.equal(again.after,end);
    assert.equal(again.closingTotal,0);
    assert.equal(again.closing.reduce((s,v)=>s+v.manual,0),parent==='split'?2500:0);
    await apply(again);
    const linked=await query(`select i.item_date from charge_items i join previous s on s.item=i.source_id
      where i.parent_uid=$1 and i.child_id=s.kid and i.related_lesson_id=s.lid and i.item_date=s.d`,[parent]);
    assert.equal(linked.length,n+(parent==='carry'?1:0));
  }
  for(const parent of ['credited','note14'])assert.equal((await review(parent)).closingTotal,0);
  const stale=await review('stale14');
  await query("insert into lesson_payroll_covers select lid,d from previous where p='stale14'");
  await reject(()=>finish(stale),/הנתונים השתנו|אישור/);
  assert.equal((await review('stale14')).closingTotal,0);
  const bank=await review('bank');
  assert.equal(bank.closing[0].amount,4500);
  assert.equal(bank.closing[1].pending,true);
  assert.equal(bank.closing[1].manual,0);
  const receipt=(x,ref='3377',amount=4500,jwt=auth)=>call('select record_closing_transfer($1,$2,$3,$4,$5,$6) r',
    ['bank',x.sourceCharge,x.source,amount,ref,'2026-12-11'],jwt);
  await reject(()=>receipt(bank.closing[1],'3377',4500,auth.replace('secretary','parent')),/denied|הרשא|secretary/i);
  await reject(()=>receipt(bank.closing[1],'bad'),/אסמכתה/);
  await reject(()=>call('select record_closing_transfer($1,$2,$3,$4,$5,$6) r',
    ['four',bank.closing[1].sourceCharge,bank.closing[1].source,4500,'3377','2026-12-10']),/מקור/);
  await reject(()=>call('select record_closing_transfer($1,$2,$3,$4,$5,$6) r',
    ['bank',bank.closing[1].sourceCharge,bank.closing[1].source,4500,'3377','2027-01-01']),/תאריך/);
  await reject(()=>receipt(bank.closing[1],'3377',9000),/הסכום/);
  await receipt(bank.closing[1]);
  // Exercise the read-only child adapter against the installed closing_lines
  // (the longer fixture includes 15–17). The outer test owns the transaction.
  const adapter = require('node:fs').readFileSync(require('node:path').join(__dirname,'../sql/child-lesson-receipts.sql'),'utf8')
    .replace(/^BEGIN;$/m,'').replace(/COMMIT;\s*$/,'');
  await query(adapter);
  const childReceipts = kid => call('select child_lesson_receipts($1) r',[kid]);
  const [{kid,sibling}] = await query("select kid,sibling from closing_cases where p='bank'");
  const childBank = await childReceipts(kid);
  assert.equal(childBank.find(x=>x.source===bank.closing[1].source).bankAmount,4500);
  assert.ok(childBank.every(x=>x.child===kid && !('bankRef' in x) && !('note' in x)));
  assert.deepEqual(await childReceipts(sibling),[]);
  const documented=await call('select closing_receipts($1,$2) r',['bank',bank.closing[1].sourceCharge]);
  assert.equal(documented.find(x=>x.source===bank.closing[1].source).bankAmount,4500);
  assert.deepEqual(await call('select closing_receipts($1,$2) r',['other',bank.closing[1].sourceCharge]),[]);
  await reject(()=>receipt(bank.closing[1]),/תיעוד/);
  await reject(()=>finish(bank),/הנתונים השתנו/);
  const fresh=await review('bank');
  assert.equal(fresh.before,4500);
  assert.equal(fresh.closing[1].bankRef,'3377');
  assert.equal(fresh.closing[1].bankDate,'2026-12-11');
  assert.equal(fresh.closing[0].day,'2026-11-22');
  await finish(fresh);
  await reject(()=>receipt(bank.closing[0]),/הסכום/);
  assert.equal((await review('bank')).closingTotal,0);
  const partial=(await review('split')).closing[0];
  await call('select record_closing_transfer($1,$2,$3,$4,$5,$6) r',
    ['split',partial.sourceCharge,partial.source,2500,'333','2026-12-10']);
  const post=await review('split');
  assert.equal(post.after,0);
  assert.equal(post.closing[0].manual,0);
  assert.equal(post.closing[0].prior,2000);
  const [childSplit] = await childReceipts(partial.child);
  assert.equal(childSplit.prior,2000);
  assert.equal(childSplit.bankAmount,2500);
  assert.deepEqual(await counts(),before);
  assert.equal((await query("select * from charges where parent_uid in(select p from closing_cases) and billing_month>='2027-01-01'")).length,0);
  if(seriesSetup) await require('./bereshit-unified.cjs')(context,seriesSetup);
  if(seriesSetup) await require('./bereshit-invoice-safety.cjs').scenarios(context);
  await query('rollback to closing');
};
