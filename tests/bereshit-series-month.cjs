// Runs inside the disposable PG17 December fixture, never calls a payment provider.
const assert=require('node:assert/strict');
module.exports=async function seriesMonth(context,override){
  const {query,migration,rpcDdl,freeze,review,apply,preview,counts,reject}=context;
  const p='finished';
  const setup=`
    create or replace function day_name_to_offset(text) returns int language sql immutable as
      $$select case when $1='רביעי' then 3 else 0 end$$;
    create temp table next_slots as select lid as old_id,kid,gen_random_uuid() next_id,
      gen_random_uuid() series,gen_random_uuid() parallel_id from samples where p='finished';
    update lessons l set day_of_week='רביעי',anchor_week_start='2026-11-29',series_id=n.series,
      payment_plan_id=(select id from payment_plans where price=4500)
      from next_slots n where l.id=n.old_id;
    update raw_occurrences o set instructor_id='old',payment_plan_id=l.payment_plan_id
      from lessons l join next_slots n on l.id=n.old_id where o.lesson_id=n.old_id;
    insert into instructors values('old','100','מדריכה','בדיקה');
    insert into lessons(id,child_id,day_of_week,anchor_week_start,series_id,payment_plan_id)
      select next_id,kid,'רביעי','2026-12-20',gen_random_uuid(),l.payment_plan_id
      from next_slots join lessons l on l.id=old_id;
    insert into raw_occurrences(lesson_id,child_id,occur_date,status,is_billable,lesson_price_agorot,
      instructor_id,start_datetime,end_datetime,payment_plan_id)
      select next_id,kid,d,'אושר',true,4500,'old',d+time '13:00',d+time '13:30',l.payment_plan_id
      from next_slots join lessons l on l.id=next_id cross join (values(date '2026-12-23'),(date '2026-12-30')) t(d);
    -- Same breakdown as the read-only check. Four unrelated lessons for another
    -- child plus five original Wednesdays. No family identifiers or live records.
    update lessons set series_id=null,lesson_type='סידרה',anchor_week_start='2026-08-23'
      from next_slots where id=old_id;
    delete from charge_items where parent_uid='finished' and item_code='special_child_charge';
    create temp table other_child as select gen_random_uuid() child,gen_random_uuid() lesson;
    insert into children(child_uuid,parent_uid,first_name) select child,'finished','other' from other_child;
    insert into lessons(id,child_id,anchor_week_start,day_of_week,payment_plan_id)
      select lesson,child,'2026-12-07','יום',id from other_child cross join payment_plans where price=4500;
    insert into raw_occurrences(lesson_id,child_id,occur_date,status,is_billable,lesson_price_agorot,
      instructor_id,start_datetime,end_datetime,payment_plan_id)
      select lesson,child,d,'אושר',true,4500,'teach',d+time '15:00',d+time '15:30',payment_plan_id
      from other_child join lessons on id=lesson cross join generate_series(0,3) n
      cross join lateral (select date '2026-12-07'+7*n d) dates;
    insert into lesson_billing_items(charge_id,lesson_id,child_id,occur_date,instructor_id,start_datetime,end_datetime,
      amount_agorot,quantity,unit_price_agorot,is_cancelled_billable,billing_source)
      select c.id,lesson,child,o.occur_date,o.instructor_id,o.start_datetime,o.end_datetime,4500,1,4500,false,'שיעור שאושר'
      from other_child join raw_occurrences o on lesson_id=lesson join charges c on c.parent_uid='finished';
    insert into parent_credits(parent_uid,child_id,related_charge_id,amount_agorot)
      select 'finished',child,gen_random_uuid(),18000 from other_child;`;
  const sameSeries='update lessons set series_id=series from next_slots where id in (old_id,next_id)';
  if(override==='08-from-06'){
    await query('begin');
    await freeze(await rpcDdl());
    await query(setup);
    assert.equal((await preview(p)).eligible,false);
    const blocked=await review(p);
    assert.match(blocked.blockedCancellation,/אין התאמה ודאית/);
    assert.deepEqual(blocked.issues.map(i=>i.source.day).sort(),['2026-12-23','2026-12-30']);
    return query('rollback');
  }
  if(!override){
    await query('begin');
    await freeze(await rpcDdl());
    await query(setup);
    const independent=await review(p);
    assert.equal(independent.after,40500);
    assert.equal(independent.changes.length,4,JSON.stringify(independent));
    await query(sameSeries);
    assert.match((await review(p)).blockedCancellation,/סיום הסדרה/);
    await query('rollback');
  }
  const patch=migration('13-month-occurrences');
  await query(patch.replaceAll('\n','\r\n').replace(/COMMIT;\s*$/,'ROLLBACK;'));
  await query(patch.replace(/COMMIT;\s*$/,''));
  const [inventory]=await query(migration('verify-collection.select'));
  assert.ok(inventory.month_occurrences_installed && inventory.repair_installed && inventory.guard_matches_planner);
  assert.equal(inventory.override_installed,override);
  if(override) assert.equal(inventory.pending_sql,'14,15,16');
  assert.equal((await query(migration('verify-release.select')))[0].planner_version,'13 month occurrences');
  await query('set local search_path=bereshit_farm,pg_catalog');
  await require('./bereshit-closing-offsets.cjs')(context,override ? setup : null);
  await freeze(await rpcDdl());
  await query(setup);
  const before=await counts();
  const [keys]=await query('select * from next_slots');
  const savedLines=()=>query(`select b.id,b.lesson_id,b.child_id,b.occur_date::text as day,b.amount_agorot as price,
      b.instructor_id,to_char(b.start_datetime,'HH24:MI') as start,to_char(b.end_datetime,'HH24:MI') as finish,
      get_lesson_payment_plan_id(b.lesson_id,b.occur_date) as plan
    from lesson_billing_items b join charges c on c.id=b.charge_id
    where c.parent_uid='finished' order by b.occur_date,b.lesson_id`);
  const parallel=`
    insert into lessons(id,child_id,day_of_week,anchor_week_start,series_id,payment_plan_id)
      select parallel_id,kid,'רביעי','2026-12-20',gen_random_uuid(),l.payment_plan_id
      from next_slots join lessons l on l.id=next_id;
    insert into raw_occurrences(lesson_id,child_id,occur_date,status,is_billable,lesson_price_agorot,
      instructor_id,start_datetime,end_datetime,payment_plan_id)
      select n.parallel_id,kid,occur_date,status,is_billable,lesson_price_agorot,'teach',
        start_datetime+interval '1 hour',end_datetime+interval '1 hour',payment_plan_id
      from next_slots n join raw_occurrences o on o.lesson_id=n.next_id;`;
  const cases=[
    ['actual','',40500],
    ['shared',sameSeries,40500],
    ['parallel',parallel,49500],
    ['already added',`insert into lesson_billing_items(charge_id,lesson_id,child_id,occur_date,instructor_id,start_datetime,end_datetime,
       amount_agorot,quantity,unit_price_agorot,is_cancelled_billable,billing_source)
       select c.id,o.lesson_id,o.child_id,o.occur_date,o.instructor_id,o.start_datetime,o.end_datetime,4500,1,4500,false,'שיעור שאושר'
       from next_slots join raw_occurrences o on lesson_id=next_id join charges c on c.parent_uid='finished'
       where o.occur_date='2026-12-23';
       update charges set amount_agorot=45000 where parent_uid='finished'`,40500],
    ['teacher',"update raw_occurrences set instructor_id='teach' from next_slots where lesson_id=next_id",40500],
    ['day',`update lessons set day_of_week='יום',anchor_week_start='2026-12-22' from next_slots where id=next_id;
       update raw_occurrences set occur_date=occur_date-1,start_datetime=start_datetime-interval '1 day',
          end_datetime=end_datetime-interval '1 day' from next_slots where lesson_id=next_id`,40500],
    ['plan',`insert into payment_plans(id,name,price) values(gen_random_uuid(),'מסלול חדש',6000);
       insert into lesson_payment_plan_periods(lesson_id,payment_plan_id,effective_from)
         select next_id,id,'2026-12-20' from next_slots cross join payment_plans where price=6000;
       update raw_occurrences set payment_plan_id=(select id from payment_plans where price=6000),
         lesson_price_agorot=6000 from next_slots where lesson_id=next_id`,43500],
    ['ended','delete from raw_occurrences using next_slots where lesson_id=next_id; delete from lessons using next_slots where id=next_id',31500],
    ['excluded',`update charges set excluded_draft_items=jsonb_build_array(jsonb_build_object(
       'row_type','lesson','lesson_id',next_id,'occur_date','2026-12-23')) from next_slots where parent_uid='finished'`,36000],
    ['same row',`update raw_occurrences set instructor_id='teach',start_datetime=start_datetime+interval '1 hour',
       end_datetime=end_datetime+interval '1 hour' from next_slots where lesson_id=old_id and occur_date='2026-12-16'`,40500],
    ['discount',`insert into charge_items(charge_id,parent_uid,item_code,amount_agorot,quantity)
       select id,parent_uid,'discount',-1000,1 from charges where parent_uid='finished';
       update charges set amount_agorot=39500 where parent_uid='finished'`,39500]
  ];
  for (const [scenario,change,total] of cases) {
    await query('savepoint scenario');
    if(change) await query(change);
    const prior=await savedLines();
    const audit=()=>query(`select (select jsonb_agg(to_jsonb(x) order by id) from parent_credits x where parent_uid='finished') credits,
      (select jsonb_agg(to_jsonb(x) order by id) from charge_items x where parent_uid='finished') extras,
      (select excluded_draft_items from charges where parent_uid='finished') exclusions`);
    const protectedRows=await audit();
    assert.equal((await preview(p)).eligible,false);
    const single=await review(p),monthly=await review(p,false);
    assert.ok(!single.blockedCancellation,scenario+JSON.stringify(single.issues));
    assert.deepEqual(single.changes,monthly.changes);
    assert.equal(single.after,total,scenario);
    assert.equal(monthly.after,total);
    assert.equal(single.changes.filter(c=>c.status==='סיום סדרה' && c.newPrice===0).length,2);
    assert.deepEqual(await savedLines(),prior);
    if(scenario==='actual'){
      assert.equal(single.changes.length,4);
      assert.deepEqual(single.changes.map(c=>c.amount),[-4500,4500,-4500,4500]);
      for(const c of single.changes){
        assert.equal(c.lesson,c.kind==='lesson'?keys.next_id:keys.old_id);
        assert.ok(c.slot.startsWith(c.kind==='lesson'?'13:00–13:30':'12:00–12:30'),c.slot);
        assert.match(c.slot,/מדריכה בדיקה · כללית מושלם/);
      }
    }
    await query('savepoint compare_series');
    const saved=await apply(single);
    assert.equal(saved.collectionReview.eligible,true,scenario+JSON.stringify(saved.collectionReview));
    assert.equal(saved.collectionReview.expectedRemainingAgorot,total);
    assert.deepEqual(saved.collectionReview,await preview(p));
    const lines=await savedLines();
    assert.equal(lines.filter(b=>b.price===0 && b.lesson_id===keys.old_id).length,2);
    for(const b of prior.filter(b=>b.lesson_id===keys.old_id && b.day>'2026-12-16')){
      assert.deepEqual(lines.find(x=>x.id===b.id),{...b,price:0});
    }
    assert.equal(new Set(lines.map(b=>b.lesson_id+b.day)).size,lines.length);
    const added=lines.filter(b=>b.lesson_id===keys.next_id);
    assert.equal(added.length,scenario==='ended'?0:scenario==='excluded'?1:2);
    for(const line of added){
      assert.equal(line.start,'13:00');
      assert.equal(line.finish,'13:30');
      assert.equal(line.instructor_id,scenario==='teacher'?'teach':'old');
      assert.equal(line.price,scenario==='plan'?6000:4500);
      if(!prior.some(b=>b.id===line.id))
        assert.equal(line.plan,single.changes.find(c=>c.lesson===line.lesson_id && c.day===line.day).paymentPlanId);
    }
    if(scenario==='actual'){
      assert.equal(lines.filter(b=>b.price>0).length,9);
      assert.deepEqual(added.map(b=>b.day),['2026-12-23','2026-12-30']);
      for(const b of prior.filter(b=>b.lesson_id!==keys.old_id || b.day<='2026-12-16'))
        assert.deepEqual(lines.find(x=>x.id===b.id),b);
    }
    if(scenario==='same row') assert.equal(lines.find(b=>b.day==='2026-12-16').start,'13:00');
    if(scenario==='day') assert.deepEqual(added.map(b=>b.day),['2026-12-22','2026-12-29']);
    if(scenario==='parallel') assert.equal(lines.filter(b=>b.lesson_id===keys.parallel_id).length,2);
    assert.deepEqual(await audit(),protectedRows);
    const repeat=await review(p);
    assert.deepEqual(repeat.changes,[],scenario);
    await apply(repeat);
    assert.deepEqual(await savedLines(),lines);
    if(scenario==='shared'){
      await query("update lessons set anchor_week_start='2026-12-06' from next_slots where id=next_id");
      assert.equal((await preview(p)).eligible,false,'overlap invalidates the zero proof');
    }
    await query('rollback to compare_series');
    assert.equal((await apply(monthly,false)).collectionReview.eligible,true);
    const noId=items=>items.map(({id,...b})=>b);
    assert.deepEqual(noId(await savedLines()),noId(lines));
    assert.deepEqual(await counts(),before);
    await query('rollback to scenario');
  }
  const valid=await review(p);
  await query('savepoint protected');
  await query("insert into payments(parent_uid,amount,charge_id) select parent_uid,1,id from charges where parent_uid='finished'");
  await reject(()=>apply(valid),/טיוטה נקייה/);
  await query('rollback to protected');
  await query(`insert into charge_items(charge_id,parent_uid,item_code,amount_agorot,quantity,related_lesson_id,item_date)
    select id,parent_uid,'prior_month_lesson_credit',-4500,1,old_id,'2026-12-23'
      from charges cross join next_slots where parent_uid='finished';
    update charges set amount_agorot=36000 where parent_uid='finished'`);
  assert.ok((await review(p)).blockedCancellation);
  await query('rollback to protected');
  for(const change of [
    sameSeries+";update lessons set anchor_week_start='2026-12-06' from next_slots where id=next_id",
    'insert into raw_occurrences select o.* from raw_occurrences o join next_slots on lesson_id=next_id',
    'update raw_occurrences set payment_plan_id=null from next_slots where lesson_id=next_id',
  ]){
    await query('savepoint mismatch');
    await query(change);
    const unsafe=await review(p);
    assert.ok(unsafe.blockedCancellation,change);
    assert.deepEqual(unsafe.changes,[]);
    await reject(()=>apply(valid),/הנתונים השתנו/);
    await reject(()=>apply(unsafe),/סיום|לברר|לבדוק/);
    await query('rollback to mismatch');
  }
  await query('rollback');
};
