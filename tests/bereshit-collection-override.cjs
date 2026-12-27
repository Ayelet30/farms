// Temporary, isolated PostgreSQL. All provider responses are local stubs.
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {collectApproved}=require('../functions/lib/approved-collection.js');

module.exports=async ({query,auth,migration,series,install13})=>{
  const patch=migration('12-collection-override');
  await query(patch.replaceAll('\n','\r\n').replace(/COMMIT;\s*$/,'ROLLBACK;'));
  await query(patch);
  const [inventory]=await query(migration('verify-collection.select'));
  assert.ok(inventory.repair_installed && inventory.guard_matches_planner && inventory.override_installed);
  assert.equal(inventory.approval_version,'12');
  assert.equal(inventory.pending_sql,'13,14,15,16');
  await series(true);
  // Exercise the complete approval/override suite both before and after 13.
  if(install13) await query(migration('13-month-occurrences'));
  if(install13)await require('./bereshit-invoice-safety.cjs').concurrent(query,migration);
  const call=async (sql,args,role=auth)=>{
    await query(role);
    try {return (await query(sql,args))[0].r;} finally {await query('reset role');}
  };
  const preview=async rows=>call('select preview_collection($1) r',[JSON.stringify(rows)]);
  const approve=async (rows,role)=>call('select approve_collection($1) r',[JSON.stringify(rows)],role);
  const issue=(r,reason='אישור המזכירה לאחר בירור',confirm=true,role=auth)=>
    call('select authorize_collection_override($1,$2,$3,$4) r',
      [JSON.stringify(r),r.overrideFingerprint,reason,confirm],role);
  const row=async parent=>(await query(`select c.id as "chargeId",c.parent_uid as "parentUid",
    v.remaining_agorot::int as "expectedRemainingAgorot",c.status as "sourceStatus",v.status as "viewStatus",
    'credit_card' as "paymentMethod" from charges c join v_parent_charges v on c.id=v.id where c.parent_uid=$1`,[parent]))[0];
  await query(`update lesson_billing_items b set quantity=1,unit_price_agorot=b.amount_agorot
    from demo where i in (10,11) and b.charge_id=demo.charge;
    insert into parents(uid) values('clean');
    insert into charges(parent_uid,billing_month,status,currency,amount_agorot,charge_kind)
      values('clean','2026-12-01','draft','ILS',9000,'monthly');
    insert into charge_items(charge_id,parent_uid,item_code,amount_agorot,quantity)
      select id,parent_uid,'special_child_charge',9000,1 from charges where parent_uid='clean';
    insert into public.tenant_users values('farm','other','secretary',true)`);
  const move=await row('pair'),end=await row('finished'),cancel=await row('demo10'),missing=await row('demo11');
  const clean=await row('clean');
  const checked=await preview([move,end,cancel,missing]);
  for(const c of checked) {
    assert.equal(c.problem,'lesson');
    assert.ok(c.overrideFingerprint,JSON.stringify(c));
  }
  await assert.rejects(issue(checked[0],'   '));
  await assert.rejects(issue(checked[0],'בדיקה',false));
  await assert.rejects(issue(checked[0],'בדיקה',true,auth.replace('secretary','parent')),{code:'42501'});
  await assert.rejects(issue(checked[0],'בדיקה',true,auth.replace('"farm"','"other"')),{code:'42501'});
  await assert.rejects(issue({...checked[0],expectedRemainingAgorot:1}));
  assert.equal((await preview([{...move,expectedRemainingAgorot:1}]))[0].problem,'balance');
  const changedBack=(await issue(checked[1])).overrideId;
  await query("update charges set amount_agorot=amount_agorot+1 where parent_uid='finished'");
  await query("update charges set amount_agorot=amount_agorot-1 where parent_uid='finished'");
  await assert.rejects(approve([{...end,overrideId:changedBack}]),{code:'P2502'});
  await assert.rejects(issue({...checked[0],parentUid:'finished'}));
  await assert.rejects(issue({...clean,overrideFingerprint:checked[0].overrideFingerprint}));
  await assert.rejects(call('select * from bereshit_billing_private.collection_override',[]),{code:'42501'});
  await assert.rejects(approve([clean,move]),{code:'P2501'});
  const issueFor=async r=>({...r,overrideId:(await issue((await preview([r]))[0])).overrideId});
  const expire=r=>query(`update bereshit_billing_private.collection_override
    set authorized_at=authorized_at-interval '11 minutes',expires_at=expires_at-interval '11 minutes' where id=$1`,[r.overrideId]);
  const expired=await issueFor(move);
  await expire(expired);
  await assert.rejects(approve([expired]),{code:'P2502'});
  const ticket=await issueFor(move);
  await assert.rejects(approve([ticket],auth.replace('"user"','"other"')),{code:'P2502'});
  await assert.rejects(approve([{...end,overrideId:ticket.overrideId}]),{code:'P2502'});
  await assert.rejects(approve([{...ticket,expectedRemainingAgorot:44999}]),{code:'P2501'});
  await query("update lesson_occurrence_changes set new_start_datetime=new_start_datetime+interval '10 minutes' where lesson_id in(select lid from samples where i=1)");
  await assert.rejects(approve([ticket]),{code:'P2502'});
  await assert.rejects(issue(checked[0]),{code:'P2502'});
  await query(`insert into lesson_billing_items(charge_id,lesson_id,child_id,occur_date,quantity,amount_agorot,unit_price_agorot)
    select $1,lid,kid,'2026-12-28',1,0,0 from samples where i=1`,[clean.chargeId]);
  assert.equal((await preview([move]))[0].overrideFingerprint,null);
  await query("delete from lesson_billing_items where charge_id=$1",[clean.chargeId]);
  await query("update children set parent_uid='clean' where child_uuid in (select kid from samples where i=1)");
  assert.equal((await preview([move]))[0].overrideFingerprint,null);
  await query("update children set parent_uid='pair' where child_uuid in (select kid from samples where i=1)");
  const sent=[];
  const service={async rpc(name,p){
    assert.ok(['claim_collection','finish_collection'].includes(name));
    const args=Object.keys(p).map((k,i)=>k+'=>$'+(i+1)).join(',');
    const data=await call('select bereshit_farm.'+name+'('+args+') r',Object.values(p),'set role service_role');
    return {data};
  }};
  const pay=(batch,r=batch.rows[0],uncertain=false)=>collectApproved(service,{uid:'user',tenantId:'farm'},
    {...r,chargeIds:[r.chargeId],approvalId:batch.approvalId},'credit_card',{
      profile:randomUUID(),async send(amount){
        sent.push([r.chargeId,amount]);
        if(uncertain) throw new Error('timeout');
        const id=randomUUID();
        return {ok:true,provider_id:id,raw:{transaction_result:{processor_response_code:'000',transaction_id:id}}};
      }});
  const expiredClaim=await issueFor(cancel);
  const stale=await approve([expiredClaim]);
  await expire(expiredClaim);
  await assert.rejects(pay(stale),{code:'P2502'});
  const pending=await issueFor(cancel);
  await query("insert into bereshit_billing_private.payment_in_progress(parent_uid,charge_id) values('demo10',$1)",[cancel.chargeId]);
  await assert.rejects(approve([pending]));
  assert.equal((await preview([cancel]))[0].problem,'pending');
  await query("delete from bereshit_billing_private.payment_in_progress where parent_uid='demo10'");
  const changed=await approve([await issueFor(end)]);
  await query("update lessons set series_end_date='2026-12-15' where id in(select lid from samples where i=3)");
  await assert.rejects(pay(changed),{code:'P2502'});
  const revoked=await approve([await issueFor(end)]);
  await query("update public.tenant_users set is_active=false where uid='user'");
  await assert.rejects(pay(revoked),{code:'42501'});
  await query("update public.tenant_users set is_active=true where uid='user'");
  const credit=await approve([await issueFor(end)]);
  await query("insert into parent_credits(parent_uid,related_charge_id,amount_agorot) values('finished',$1,100)",[end.chargeId]);
  await assert.rejects(pay(credit));
  assert.equal(sent.length,0);
  const override=await issueFor(move);
  await assert.rejects(approve([override,end]),{code:'P2501'});
  const batch=await approve([clean,override,await issueFor(cancel)]);
  assert.equal(batch.rows.find(r=>r.chargeId===move.chargeId).overrideId,override.overrideId);
  await assert.rejects(approve([override]),{code:'23505'});
  const [audit]=await query('select * from bereshit_billing_private.collection_override where id=$1',[override.overrideId]);
  assert.deepEqual([audit.subject,audit.charge_id,audit.expected,audit.original_issues.length],['user',move.chargeId,45000,2]);
  assert.ok(audit.reason && audit.authorized_at && audit.expires_at);
  const schedule=()=>query(`select (select jsonb_agg(to_jsonb(l) order by id) from lessons l) lessons,
    (select jsonb_agg(to_jsonb(e) order by id) from lesson_occurrence_exceptions e) exceptions,
    (select jsonb_agg(to_jsonb(b) order by id) from lesson_billing_items b) lines,
    (select jsonb_agg(to_jsonb(m) order by id) from lesson_occurrence_changes m) moves`);
  const before=await schedule();
  for(const r of batch.rows) {
    if (r.chargeId===move.chargeId) {
      // A confirmed transaction must still be recorded when its provider reply is late.
      const result=await collectApproved(service,{uid:'user',tenantId:'farm'},
        {...r,chargeIds:[r.chargeId],approvalId:batch.approvalId},'credit_card',{
          profile:randomUUID(),async send(amount){
            sent.push([r.chargeId,amount]);
            await assert.rejects(pay(batch,r));
            await expire(override);
            const id=randomUUID();
            return {ok:true,provider_id:id,raw:{transaction_result:{processor_response_code:'000',transaction_id:id}}};
          }});
      assert.ok(result.paymentId);
    } else await pay(batch,r);
  }
  assert.deepEqual(sent.sort(),[clean,move,cancel].map(r=>[r.chargeId,r.expectedRemainingAgorot]).sort());
  assert.deepEqual(await schedule(),before);
  await assert.rejects(pay(batch,batch.rows.find(r=>r.chargeId===move.chargeId)));
  await assert.rejects(issue(checked[0]));
  assert.equal(sent.length,3);
  const uncertain=await approve([await issueFor(missing)]);
  await assert.rejects(pay(uncertain,uncertain.rows[0],true));
  await assert.rejects(pay(uncertain));
  await assert.rejects(issue(checked[3]));
  assert.equal((await preview([missing]))[0].problem,'pending');
  assert.equal(sent.length,4);
};
