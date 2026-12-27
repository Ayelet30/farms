// Disposable PG17 only. Test both named RPC paths with the same three lessons.
const assert=require('node:assert/strict');
module.exports=async ({query,auth,migration,rpcDdl,ended})=>{
  const setup=`
    insert into parents(uid,first_name,billing_day_of_month) values('pair','Pair',10),('finished','Finished',10);
    create temp table samples as select p,i,gen_random_uuid() kid,gen_random_uuid() lid,
      (case when p='pair' then date '2026-12-01' else date '2026-12-02' end) first_day
      from (values ('pair',1),('pair',2),('finished',3)) as t(p,i);
    insert into children(child_uuid,parent_uid,first_name) select kid,p,'child'||i from samples;
    insert into lessons(id,child_id,day_of_week,anchor_week_start,series_end_date)
      select lid,kid,'יום',first_day,case when i=3 then date '2026-12-16' end from samples;
    insert into charges(parent_uid,billing_month,status,currency,amount_agorot,charge_kind)
      values ('pair','2026-12-01','draft','ILS',45000,'monthly'),('finished','2026-12-01','draft','ILS',40500,'monthly');
    insert into charge_items(charge_id,parent_uid,item_code,amount_agorot,quantity)
      select id,parent_uid,'special_child_charge',18000,1 from charges where parent_uid='finished';
    insert into lesson_billing_items(charge_id,lesson_id,child_id,occur_date,instructor_id,start_datetime,end_datetime,
      amount_agorot,quantity,unit_price_agorot,is_cancelled_billable,billing_source)
      select c.id,lid,kid,d,'old',d+time '12:00',d+time '12:30',4500,1,4500,false,'שיעור שאושר'
      from samples join charges c on c.parent_uid=p cross join generate_series(0,4) n
      cross join lateral (select first_day+7*n d) dates;
    insert into lesson_occurrence_changes(lesson_id,occur_date,change_type,new_start_datetime)
      select lid,'2026-12-29','MOVE','2026-12-28 12:00+00' from samples where p='pair';
    insert into raw_occurrences(lesson_id,child_id,occur_date,original_occur_date,occurrence_change_id,
      status,is_billable,lesson_price_agorot,instructor_id,start_datetime,end_datetime)
      select b.lesson_id,b.child_id,coalesce(m.new_start_datetime::date,b.occur_date),m.occur_date,m.id,
        'אושר',true,4500,'new',coalesce(m.new_start_datetime::timestamp,b.start_datetime),
          coalesce(m.new_start_datetime::timestamp+interval '30 minutes',b.end_datetime)
      from samples join lesson_billing_items b on b.lesson_id=lid left join lesson_occurrence_changes m
        on m.lesson_id=b.lesson_id and m.occur_date=b.occur_date where i<>3 or b.occur_date<='2026-12-16';`;
  await query(setup);
  const call=async(sql,args,claims=auth)=>{
    await query(claims);
    const result=(await query(sql,args))[0].r;
    await query('reset role');
    return result;
  };
  const review=(p,one=true)=>call(`select reconcile_parent_month(p_parent_uid=>$1,p_billing_date=>$2,p_mode=>$3) r`,
    [p,one?'2026-12-23':'2026-12-10',one?'single_preview':'preview']);
  const apply=(plan,one=true)=>call(`select reconcile_parent_month(p_parent_uid=>$1,p_billing_date=>$2,p_mode=>$3,
    p_expected=>$4,p_approve_history=>false) r`,[plan.parentUid,plan.date,one?'single_apply':'apply',plan.token]);
  const rows=async p=>query(`select b.id,b.occur_date::text as day,b.start_datetime::text as start,b.instructor_id,
    b.amount_agorot as amount,b.billing_source,c.amount_agorot as total from lesson_billing_items b
    join charges c on b.charge_id=c.id where c.parent_uid=$1 order by b.id`,[p]);
  const preview=async p=> {
    const [row]=await query(`select id as "chargeId",parent_uid as "parentUid",amount_agorot as "expectedRemainingAgorot",
        'draft' as "sourceStatus",'draft' as "viewStatus" from charges where parent_uid=$1`,[p]);
    return (await call('select preview_collection(p_rows=>$1) r',[JSON.stringify([row])]))[0];
  };
  const freeze=async ddl=>query(ddl.replace("(statement_timestamp() AT TIME ZONE 'Asia/Jerusalem')::date","date '2026-12-23'"));
  const reject=async(fn,re)=>{
    await query('savepoint bad');
    await assert.rejects(fn,re);
    await query('rollback to bad');
  };
  const counts=()=>query(`select (select count(*) from payments) paid,
    (select count(*) from bereshit_billing_private.collection_attempt) attempts,
    (select count(*) from bereshit_billing_private.payment_in_progress) pending,
    (select jsonb_agg(to_jsonb(m) order by m.id) from lesson_occurrence_changes m) moves`);
  const original=await rpcDdl();
  const series=stage=>require('./bereshit-series-month.cjs')(
    {query,migration,rpcDdl,freeze,review,apply,preview,counts,reject,call,auth},stage);
  if(!ended) await series('08-from-06');
  await freeze(original);
  assert.match((await review('pair')).blockedCancellation,/אין התאמה ודאית/);
  if(!ended) assert.match((await review('finished')).blockedCancellation,/אין התאמה ודאית/);
  await query(original);
  assert.equal((await query(migration('verify-collection.select')))[0].pending_sql,'11,12,13,14,15,16');
  const script=migration('11-draft-repair');
  await query(script.replaceAll('\n','\r\n').replace(/COMMIT;\s*$/,'ROLLBACK;'));
  await query(script);
  const v=(await query(migration('verify-collection.select')))[0];
  assert.ok(v.preview_contract && v.rpc_contract && v.guard_matches_planner && v.repair_installed);
  assert.equal((await query(migration('verify-release.select')))[0].planner_version,'11 draft repair');
  assert.equal(v.approval_version,'02');
  assert.equal(v.pending_sql,'12,13,14,15,16');
  assert.equal(v.guard_version,'07 MOVE + series end');
  const originalAfterRepair=await rpcDdl();
  await freeze(originalAfterRepair);
  await assert.rejects(call("select reconcile_parent_month('pair','2026-12-23','single_preview') r",[],
    auth.replace('secretary','parent')),{code:'42501'});
  await query('reset role');
  await query('begin');
  const before=await counts();
  for(const p of ['pair','finished']){
    const pair=p==='pair',expected=pair?45000:31500;
    const prior=await rows(p);
    const blocked=await preview(p);
    assert.equal(blocked.eligible,false);
    assert.equal(blocked.issues.length,2);
    await reject(()=>call('select approve_collection($1) r',[JSON.stringify([{...blocked,paymentMethod:'credit_card'}])]),{code:'P2501'});
    const single=await review(p),monthly=await review(p,false);
    assert.ok(!single.blockedCancellation,JSON.stringify(single.issues));
    assert.equal(single.after,expected);
    assert.deepEqual(single.changes,monthly.changes);
    assert.equal(single.changes.length,2);
    for(const c of single.changes){
      assert.equal(c.newPrice,pair?4500:0);
      if(pair) assert.deepEqual([c.fromDay,c.day,c.amount],['2026-12-29','2026-12-28',0]);
      else assert.equal(c.status,'סיום סדרה');
    }
    assert.deepEqual(await rows(p),prior);
    await query('savepoint compare');
    const saved=await apply(single);
    const changed=await rows(p);
    assert.equal(saved.collectionReview.eligible,true);
    assert.deepEqual(changed.map(b=>b.id),prior.map(b=>b.id));
    assert.ok(changed.every(b=>b.total===expected));
    if(pair) {
      assert.equal(changed.filter(b=>b.day==='2026-12-28' && b.start.startsWith(b.day) && b.instructor_id==='new').length,2);
      assert.ok(!changed.some(b=>b.day==='2026-12-29'));
    } else assert.equal(changed.filter(b=>b.amount===0&&b.billing_source==='סיום סדרה · ללא חיוב').length,2);
    assert.deepEqual(saved.collectionReview,await preview(p));
    await reject(()=>apply(single),/הנתונים השתנו/);
    await query('rollback to compare');
    assert.equal((await apply(monthly,false)).collectionReview.eligible,true);
    assert.deepEqual(await rows(p),changed);
    const repeat=await review(p);
    assert.deepEqual(repeat.changes,[]);
    await apply(repeat);
    assert.deepEqual(await rows(p),changed);
    assert.deepEqual(await counts(),before);
    assert.equal((await query('select * from bereshit_billing_private.draft_repair_history where charge_id=$1',[single.chargeId])).length,2);
    if(!pair){
      await query("update lessons set series_end_date=null where id in (select lid from samples where i=3)");
      assert.equal((await preview(p)).eligible,false,'an unverified zero must not authorize payment');
    }
    await query('rollback to compare');
  }
  const plan=await review('pair');
  for(const change of [
    "update raw_occurrences set occurrence_change_id=null where lesson_id in (select lid from samples where i=1)",
    "insert into raw_occurrences select * from raw_occurrences where lesson_id in (select lid from samples where i=1) and occur_date='2026-12-28'",
    "update charges set excluded_draft_items=jsonb_build_array(jsonb_build_object('row_type','lesson','lesson_id',(select lid from samples where i=1),'occur_date','2026-12-29')) where parent_uid='pair'",
    "insert into lesson_billing_items(charge_id,lesson_id,occur_date,child_id,amount_agorot) select charge_id,lesson_id,'2026-12-28',child_id,0 from lesson_billing_items where lesson_id in (select lid from samples where i=1) and occur_date='2026-12-29'",
  ]){
    await query('savepoint changed');
    await query(change);
    const changed=await review('pair');
    assert.ok(changed.blockedCancellation,change);
    assert.deepEqual(changed.changes,[]);
    await reject(()=>apply(plan),/הנתונים השתנו/);
    await reject(()=>apply(changed),/הזזה|מופע/);
    await query('rollback to changed');
  }
  await query('savepoint price');
  await query("update raw_occurrences set lesson_price_agorot=6000 where lesson_id in (select lid from samples where i=1) and occur_date='2026-12-28'");
  const priced=await review('pair');
  assert.equal(priced.after,46500);
  await reject(()=>apply(plan),/הנתונים השתנו/);
  assert.equal((await apply(priced)).collectionReview.expectedRemainingAgorot,46500);
  await query('rollback to price');
  await query("insert into parent_credits(parent_uid,amount_agorot,related_charge_id) select parent_uid,35000,id from charges where parent_uid='finished'");
  assert.ok((await review('finished')).blockedCancellation);
  await query("insert into payments(parent_uid,amount,charge_id) select parent_uid,1,id from charges where parent_uid='pair'");
  await reject(()=>review('pair'),/טיוטה נקייה/);
  await query('rollback');
  await query(originalAfterRepair);
  await series(false);
  await require('./bereshit-collection-override.cjs')({query,auth,migration,series,install13:ended});
};
