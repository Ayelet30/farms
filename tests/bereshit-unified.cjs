// Inside the disposable PostgreSQL transaction with 10, 11, 12, 13 and 14.
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {collectApproved}=require('../functions/lib/approved-collection.js');

module.exports=async ({query,review,apply,preview,call,reject},seriesSetup)=>{
  await query(seriesSetup);
  for(const [uid,expected] of [['pair',45000],['finished',40500]]){
    assert.equal((await preview(uid)).eligible,false);
    const plan=await review(uid);
    assert.equal(plan.after,expected);
    const saved=await apply(plan);
    assert.equal(saved.collectionReview.eligible,true);
    assert.equal((await preview(uid)).eligible,true);
    assert.deepEqual((await review(uid)).changes,[]);
  }
  const [moved]=await query(`select count(*) filter(where occur_date='2026-12-28')::int moved,
    count(*) filter(where occur_date='2026-12-29')::int stale from lesson_billing_items b
    join charges c on b.charge_id=c.id where c.parent_uid='pair'`);
  assert.deepEqual(moved,{moved:2,stale:0});
  const [replaced]=await query(`select count(*) filter(where lesson_id=next_id and amount_agorot=4500)::int added,
    count(*) filter(where lesson_id=old_id and amount_agorot>0)::int stale
    from lesson_billing_items cross join next_slots where occur_date in ('2026-12-23','2026-12-30')`);
  assert.deepEqual(replaced,{added:2,stale:0});

  await query(`update lesson_billing_items b set quantity=1,unit_price_agorot=b.amount_agorot
      from demo where i=10 and b.charge_id=demo.charge`);
  const rows=await query(`select c.id as "chargeId",c.parent_uid as "parentUid",
      v.remaining_agorot::int as "expectedRemainingAgorot",c.status as "sourceStatus",v.status as "viewStatus",
      'credit_card' as "paymentMethod" from charges c join v_parent_charges v on c.id=v.id
      where c.parent_uid in ('pair','finished','two','four','six','demo10')
        and c.billing_month='2026-12-01' order by c.parent_uid`);
  assert.equal(rows.length,6);
  const checked=await call('select preview_collection($1) r',[JSON.stringify(rows)]);
  const exception=checked.find(r=>r.parentUid==='demo10');
  assert.equal(exception.problem,'lesson');
  assert.ok(exception.overrideFingerprint);
  assert.equal(checked.filter(r=>r.eligible).length,5);
  const approve=items=>call('select approve_collection($1) r',[JSON.stringify(items)]);
  await reject(()=>approve(rows),{code:'P2501'});
  const ticket=await call('select authorize_collection_override($1,$2,$3,true) r',
    [JSON.stringify(exception),exception.overrideFingerprint,'בדיקת חריגה בסביבה מבודדת']);
  const allowed=rows.map(r=>r.parentUid==='demo10'?{...r,overrideId:ticket.overrideId}:r);
  const batch=await approve(allowed);
  const sent=[];
  const service={async rpc(name,p){
    assert.ok(['claim_collection','finish_collection','hold_card_collection'].includes(name));
    const args=Object.keys(p).map((k,i)=>k+'=>$'+(i+1)).join(',');
    return {data:await call('select bereshit_farm.'+name+'('+args+') r',Object.values(p),'set role service_role')};
  }};
  await require('./bereshit-collection-review.cjs')({query,call,reject,batch,service});
  // Run the refusal path in isolation, then restore the original mock batch.
  await query('savepoint before_refusal');
  const attempt=batch.rows[0];
  let sends=0;
  const decline=()=>collectApproved(service,{uid:'user',tenantId:'farm'},
    {...attempt,chargeIds:[attempt.chargeId],approvalId:batch.approvalId},'credit_card',{
      profile:randomUUID(),async send(amount){
        sends++;
        return {ok:false,declined:true,provider_id:'90123',raw:{error_code:0,transaction_result:{
          transaction_id:90123,processor_response_code:'001',amount:amount/100,currency_code:'ILS',
          txn_type:'debit',auth_number:'0000000'}}};
      }});
  await assert.rejects(decline,/001.*חסום/);
  const [failure]=await query(`select a.state,a.provider_id,c.status,c.failure_reason,
      a.payment_id is null and a.finished_at is not null as closed,
      v.remaining_agorot=a.expected as unchanged,
      not exists(select from payments where charge_id=c.id) as unpaid,
      not exists(select from payment_invoices where charge_id=c.id) as no_invoice,
      not exists(select from bereshit_billing_private.payment_in_progress where parent_uid=c.parent_uid) as released
    from bereshit_billing_private.collection_attempt a join charges c on c.id=a.charge_id
      join v_parent_charges v on v.id=c.id where a.attempt_id=$1`,[attempt.attemptId]);
  assert.deepEqual(failure,{state:'declined',provider_id:'90123',status:'failed',
    failure_reason:'העסקה נדחתה (טרנזילה 001). הכרטיס חסום',
    closed:true,unchanged:true,unpaid:true,no_invoice:true,released:true});
  await reject(decline,{code:'P2502'});
  assert.equal(sends,1);
  await query('rollback to before_refusal');
  const {verifyDebitReport}=require('../functions/lib/tranzila-debit-report.js');
  let reportChecks=0;
  const payment=row=>collectApproved(service,{uid:'user',tenantId:'farm'},
    {...row,chargeIds:[row.chargeId],approvalId:batch.approvalId},'credit_card',{
      profile:randomUUID(),
      report:row.parentUid==='two'?async e=>{
        reportChecks++;
        assert.equal(e.amount,13500);
        const timestamp=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jerusalem',dateStyle:'short',timeStyle:'medium'}).format(e.started);
        const [transaction_date,transaction_time]=timestamp.split(' ');
        return verifyDebitReport({rows:1,total:1,transactions:[{index:'80912',amount:'13500',currency:'1',
          transaction_date,transaction_time,credit_card_token:'dummy',processor_response_code:'000',
          authorization_number:'1234567',txn_type:'DEBIT',tranmode:'A',transtatus:'0'}]},'dummy',e);
      }:undefined,
      async send(amount){
        sent.push([row.parentUid,amount]);
        if(row.parentUid==='two')return {ok:true,provider_id:'80912',raw:{error_code:0,transaction_result:{
          processor_response_code:'000',transaction_id:80912,auth_number:'1234567',amount:'13500',currency_code:'1',txn_type:'debit'}}};
        const id=randomUUID();
        return {ok:true,provider_id:id,raw:{transaction_result:{processor_response_code:'000',transaction_id:id}}};
      }});
  for(const row of batch.rows)assert.ok((await payment(row)).paymentId);
  await reject(()=>payment(batch.rows[0]),/./);
  assert.deepEqual(sent.sort(),rows.map(r=>[r.parentUid,r.expectedRemainingAgorot]).sort());
  const paid=await query(`select c.id from charges c join v_parent_charges v on v.id=c.id
    where c.id=any($1) and v.remaining_agorot=0 and v.paid_agorot=c.amount_agorot
      and (select count(*) from payments p where p.charge_id=c.id)=1`,[rows.map(r=>r.chargeId)]);
  assert.equal(paid.length,6);
  assert.equal(reportChecks,1);
  assert.equal((await query("select count(*)::int n from bereshit_billing_private.payment_in_progress where parent_uid='two'"))[0].n,0);
  assert.equal((await query(`select count(*)::int n from payments p join charges c on c.id=p.charge_id
    where c.billing_month='2026-12-01' and c.parent_uid in ('carry','bank','split','credited','note14','stale14')`))[0].n,0);
  console.log('Unified 10-15: 2 moves, 2 replacement slots, 3 offset families, 1 approved exception, 6 mock settlements');
};
