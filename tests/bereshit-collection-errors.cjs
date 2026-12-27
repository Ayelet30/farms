// Invoked on both disposable December chains after 08. No network provider.
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {collectApproved}=require('../functions/lib/approved-collection.js');

module.exports=async ({query,migration,auth,ended})=>{
  const patch=migration('10-collection-preview');
  const inventory=async()=> (await query(migration('verify-collection.select')))[0];
  const before=await inventory();
  assert.equal(before.approval_version,'02');
  assert.equal(before.guard_matches_planner,true);
  await query(`set search_path=bereshit_farm,pg_catalog;
    create table instructors(uid text,id_number text,first_name text,last_name text);
    insert into instructors values('teach','123','סיון','בדיקה');
    create temp table demo as select i,'demo'||i as parent,gen_random_uuid() as child,
      gen_random_uuid() as lesson,gen_random_uuid() as charge,amount
      from unnest(array[40500,110500,18000,22500,45000,22500,22500,45000,22500,4500,22500])
        with ordinality as x(amount,i);
    insert into parents(uid,first_name) select parent,parent from demo;
    insert into children(child_uuid,parent_uid,first_name) select child,parent,'kid'||i from demo;
    insert into lessons(id,child_id,anchor_week_start,day_of_week,series_end_date)
      select lesson,child,'2026-12-02','רביעי',case when i=1 then date '2026-12-16' end from demo;
    insert into charges(id,parent_uid,billing_month,status,currency,amount_agorot,charge_kind)
      select charge,parent,'2026-12-01','draft','ILS',amount,'monthly' from demo;
    insert into lesson_billing_items(charge_id,lesson_id,child_id,occur_date,instructor_id,amount_agorot)
      select charge,lesson,child,'2026-12-02',case when i%2=0 then '123' else 'teach' end,
        amount-case when i=1 then 9000 when i=5 then 4500 else 0 end from demo;
    insert into raw_occurrences(lesson_id,child_id,occur_date,status)
      select lesson,child,'2026-12-02','אושר' from demo;
    insert into lesson_billing_items(charge_id,lesson_id,child_id,occur_date,instructor_id,amount_agorot,
      quantity,unit_price_agorot,is_cancelled_billable,billing_source)
      select charge,lesson,child,dt,'other',4500,1,4500,false,'שיעור שאושר' from demo
      cross join (values (date '2026-12-23'),(date '2026-12-30')) as dates(dt) where i=1
      union all select charge,lesson,child,'2026-12-29','teach',4500,1,4500,false,'שיעור שאושר' from demo where i=5;
    insert into lesson_occurrence_changes(lesson_id,occur_date,change_type,new_start_datetime)
      select lesson,'2026-12-29','MOVE','2026-12-28 12:00+00' from demo where i=5;
    insert into raw_occurrences(lesson_id,child_id,occur_date,original_occur_date,occurrence_change_id,status)
      select lesson,child,'2026-12-28','2026-12-29',m.id,'אושר' from demo join lesson_occurrence_changes m
      on m.lesson_id=lesson where i=5;`);
  const all=await query(`select charge as "chargeId",parent as "parentUid",amount as "expectedRemainingAgorot",
    'draft' as "sourceStatus",'draft' as "viewStatus",'credit_card' as "paymentMethod" from demo order by i`);
  const nine=all.slice(0,9),seven=nine.filter((_,i)=>i!==0&&i!==4);
  const approve=async rows=>{
    await query(auth);
    try {return (await query('select approve_collection(p_rows=>$1) as a',[JSON.stringify(rows)]))[0].a;}
    finally {await query('reset role');}
  };
  assert.equal(all.reduce((sum,r)=>sum+r.expectedRemainingAgorot,0),376000);
  assert.equal(nine.reduce((sum,r)=>sum+r.expectedRemainingAgorot,0),349000);
  await assert.rejects(approve(nine),{code:'P2501',message:/חיוב דצמבר חסום/});
  await query(patch);
  assert.deepEqual(await inventory(),{...before,pending_sql:before.pending_sql.replace('10,',''),
    preview_contract:true,preview_hash:'8ef2e4dff3656637f727733b49a2d91d'});
  const preview=async (rows,claims=auth)=>{
    await query('begin read only');
    try {
      await query(claims);
      return (await query('select preview_collection(p_rows=>$1) as p',[JSON.stringify(rows)]))[0].p;
    } finally {await query('rollback');}
  };
  await assert.rejects(preview(nine,auth.replace('secretary','parent')),{code:'42501'});
  await assert.rejects(preview(nine,auth.replace('"farm"','"other"')),{code:'42501'});
  await assert.rejects(preview([nine[0],nine[0]]),/Invalid selection/);
  const checked=await preview(nine);
  const ready=checked.filter(r=>r.eligible);
  assert.deepEqual(ready.map(r=>r.chargeId),seven.map(r=>r.chargeId));
  assert.equal(ready.reduce((s,r)=>s+r.expectedRemainingAgorot,0),263500);
  assert.equal(checked.length,9);
  assert.deepEqual(checked[0].issues.map(r=>r.day),['23/12/2026','30/12/2026']);
  assert.equal(checked[0].issues[0].childName,'kid1');
  assert.match(checked[0].issues[0].reason,/16\/12\/2026/);
  assert.match(checked[4].issues[0].reason,/הוזז.*28\/12/);
  const [stale,foreign]=await preview([{...seven[0],expectedRemainingAgorot:1},{...seven[1],parentUid:'other'}]);
  assert.equal(stale.problem,'balance');
  assert.match(stale.issues[0].reason,/היתרה השתנתה/);
  assert.equal(stale.issues[0].childName,'kid2');
  assert.equal(foreign.problem,'missing');
  assert.equal(foreign.children,null);
  await assert.rejects(approve(nine),{code:'P2501'});
  await query("insert into bereshit_billing_private.payment_in_progress(parent_uid,charge_id) select parent,charge from demo where i=2");
  assert.equal((await preview(seven))[0].problem,'pending');
  await assert.rejects(approve(seven),/Payment pending/);
  await query("delete from bereshit_billing_private.payment_in_progress where parent_uid='demo2'");
  await assert.rejects(approve([...seven,{...all[10],expectedRemainingAgorot:1}]),{code:'P2501'});
  const audit=await query(`select d.charge from demo d join v_parent_charges v on d.charge=v.id
    where d.i<=9 and d.parent=v.parent_uid and v.status='draft' and v.remaining_agorot=d.amount
      and not exists(select from payments p where p.charge_id=d.charge)
      and not exists(select from bereshit_billing_private.payment_in_progress p where p.charge_id=d.charge)`);
  assert.equal(audit.length,9);
  const attempts=()=>query('select charge_id,state from bereshit_billing_private.collection_attempt join demo on charge_id=charge');
  assert.deepEqual(await attempts(),[]);
  await query(`update lesson_billing_items b set amount_agorot=0,unit_price_agorot=0,billing_source='סיום סדרה · ללא חיוב'
    from demo where i=1 and charge_id=charge and occur_date>'2026-12-16';
    update lesson_billing_items set occur_date='2026-12-28' from demo where i=5 and charge_id=charge and occur_date='2026-12-29'`);
  assert.equal((await preview(nine)).flatMap(r=>r.issues).length,ended?0:2);
  assert.deepEqual((await preview([nine[0],nine[4]])).map(r=>r.eligible),[ended,true]);
  // Simulate cancellation, then a missing slot on one of the two unselected bills.
  await query(`insert into lesson_occurrence_exceptions(lesson_id,occur_date,status,is_billable)
    select lesson,'2026-12-02','בוטל',false from demo where i=10;
    delete from raw_occurrences using demo where i=11 and lesson_id=lesson`);
  assert.match((await preview(all.slice(9))).flatMap(r=>r.issues).map(x=>x.reason).join(' '),/ביטול.*מופע חסר/);
  await assert.rejects(approve(all.slice(9)),{code:'P2501'});
  assert.deepEqual(await attempts(),[]);
  assert.ok((await preview(all.slice(9))).every(r=>!r.eligible));
  const approval=await approve(ready.map(r=>({...r,paymentMethod:'credit_card'})));
  assert.equal(approval.rows.length,7);
  const sent=[];
  const service={async rpc(name,p){
    assert.ok(['claim_collection','finish_collection'].includes(name));
    await query('set role service_role');
    try {
      const args=Object.keys(p).map((k,i)=>k+'=>$'+(i+1)).join(',');
      return (await query('select bereshit_farm.'+name+'('+args+') as data',Object.values(p)))[0];
    } finally {await query('reset role');}
  }};
  const pay=r=>collectApproved(service,{uid:'user',tenantId:'farm'},
    {...r,chargeIds:[r.chargeId],approvalId:approval.approvalId},'credit_card',{
      profile:randomUUID(),async send(amount){
        sent.push([r.chargeId,amount]);
        const id=randomUUID();
        return {ok:true,provider_id:id,raw:{transaction_result:{processor_response_code:'000',transaction_id:id}}};
      }});
  for(const r of approval.rows) await pay(r);
  await assert.rejects(pay(approval.rows[0]));
  assert.ok((await preview(seven)).every(r=>!r.eligible));
  await assert.rejects(approve(seven),{code:'P2501'});
  assert.deepEqual(sent.sort(),seven.map(r=>[r.chargeId,r.expectedRemainingAgorot]).sort());
  assert.equal(sent.reduce((sum,r)=>sum+r[1],0),263500);
  assert.equal((await attempts()).length,7);
  const paid=await query('select charge_id from payments join demo on charge_id=charge');
  assert.deepEqual(paid.map(r=>r.charge_id).sort(),seven.map(r=>r.chargeId).sort());
};
