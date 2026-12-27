// Inside the disposable PostgreSQL test only. No provider credentials or network calls.
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {collectApproved}=require('../functions/lib/approved-collection.js');
module.exports=async({query,call,reject,batch,service})=>{
  await query('savepoint review_start');
  const queue=()=>call('select collection_review_queue() r',[]);
  const can=()=>call('select can_review_collections() r',[]);
  assert.equal(await can(),false);
  await reject(queue,{code:'42501'});
  await query("insert into bereshit_billing_private.collection_reviewers(subject) values('user')");
  assert.equal(await can(),true);
  await reject(()=>call('select collection_review_queue() r',[],'set role service_role'),{code:'42501'});
  const rows=[batch.rows.find(r=>r.parentUid==='demo10'),...batch.rows.filter(r=>r.parentUid!=='demo10').slice(0,2)];
  let sends=0;
  for(const [i,row] of rows.entries()){
    const profile=randomUUID();
    await query('insert into payment_profiles values($1,$2)',[profile,row.parentUid]);
    await assert.rejects(collectApproved(service,{uid:'user',tenantId:'farm'},
      {...row,chargeIds:[row.chargeId],approvalId:batch.approvalId},'credit_card',{
        profile,async send(){
          sends++;
          if(i===0) throw new Error('timeout');
          return {ok:false,provider_id:String(7890+i),raw:{transaction_result:{
            transaction_id:7890+i,processor_response_code:i===1?'009':'000'}}};
        }}),/ודאית/);
  }
  const [a,b,c]=rows;
  const resolve=(r,outcome,provider=null,revision=0,ref='case-12',confirmed=true,amount=r.expectedRemainingAgorot)=>
    call('select resolve_card_collection($1,$2,$3,$4,$5,$6,$7,$8) r',
      [r.attemptId,r.chargeId,amount,revision,outcome,ref,provider,confirmed]);
  assert.equal((await queue()).length,3);
  await reject(()=>resolve(a,'paid'),{code:'22023'});
  await reject(()=>resolve(a,'not_charged',null,0,''),{code:'22023'});
  await reject(()=>resolve(a,'not_charged',null,0,'abc',false),{code:'22023'});
  await reject(()=>resolve(a,'paid','9081',0,'case',true,1),{code:'P2502'});
  await reject(()=>resolve(b,'paid','9081'),{code:'P2503'});
  await reject(()=>resolve(c,'not_charged','7892'),{code:'P2503'});
  await query("delete from bereshit_billing_private.collection_reviewers");
  await reject(()=>resolve(a,'paid','9081'),{code:'42501'});
  await query("insert into bereshit_billing_private.collection_reviewers(subject) values('user')");
  await resolve(a,'investigating');
  assert.equal((await queue()).find(r=>r.attemptId===a.attemptId).history.length,1);
  await reject(()=>resolve(a,'paid','9081'),{code:'P2502'});
  await reject(()=>resolve(a,'paid','7891',1),{code:'P2503'});
  await query('savepoint simulate_failure');
  await query("alter table bereshit_billing_private.collection_review_log add constraint fail_log check(outcome<>'paid')");
  await reject(()=>resolve(a,'paid','9081',1),{code:'23514'});
  assert.equal((await queue()).length,3);
  await query('rollback to simulate_failure');
  const recorded=await resolve(a,'paid','9081',1);
  assert.ok(recorded.paymentId);
  await reject(()=>resolve(a,'paid','9081',2),{code:'P2502'});
  await resolve(b,'not_charged','7891');
  assert.equal((await queue()).length,1);
  const [stats]=await query(`select (select count(*)::int from payments where charge_id=any($1)) payments,
    (select count(*)::int from payment_invoices where charge_id=any($1)) invoices,
    (select count(*)::int from bereshit_billing_private.payment_in_progress where charge_id=any($1)) locks,
    (select count(*)::int from bereshit_billing_private.collection_review_log where actor='user'
      and original_attempt->>'state'='uncertain' and original_lock->>'request_id'=attempt_id::text) history`,
    [rows.map(r=>r.chargeId)]);
  assert.deepEqual(stats,{payments:1,invoices:0,locks:1,history:3});
  assert.equal(sends,3);
  await query('rollback to review_start');
  console.log('Review 15: ACL, hold, paid, declined, override, stale review, audit rollback and replay passed');
};
