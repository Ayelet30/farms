import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {approvedAmount, collectApproved} from './approved-collection';

const chargeId = randomUUID();
const request = {chargeId, chargeIds:[chargeId], expectedRemainingAgorot:4555, attemptId:randomUUID(),
  approvalId: randomUUID(), parentUid:'parent'};
const actor={uid:'secretary',tenantId:'farm'};
const sent = {ok:true, provider_id:'receipt',raw:{transaction_result:{transaction_id:'receipt',processor_response_code:'000'}}};
function mock(reject=false, failRecord=false) {
  const calls: string[] = [];
  const db:any = {rpc:async (fn:string,p:any)=>{
    calls.push(p.p_outcome ?? fn);
    if (fn==='claim_collection') {
      assert.deepEqual(p,{p_approval:request.approvalId,p_attempt:request.attemptId,p_subject:actor.uid,
        p_tenant:'farm',p_parent:'parent',p_charge:chargeId,p_amount:4555,p_method:'credit_card'});
      return {data:request.attemptId,error:reject};
    }
    assert.equal(fn,'finish_collection');
    return {data:'payment',error:failRecord};
  }};
  let count=0;
  const run=(result: any)=>collectApproved(db,actor,request,'credit_card',{profile:'profile',
    send:async amount=>{count++;assert.equal(amount,4555);if (result instanceof Error) throw result;return result;}});
  return {run,calls,count:()=>count};
}
test('no extra, missing or substituted IDs, no coercions',()=>{
  for (const chargeIds of [undefined, [],[chargeId,chargeId],[randomUUID()]])
    assert.throws(()=>approvedAmount({...request,chargeIds},'credit_card'));
  for (const expectedRemainingAgorot of [0,-1,0.5,Infinity,'4555',undefined,2147483648])
    assert.throws(()=>approvedAmount({...request,expectedRemainingAgorot},'credit_card'));
  assert.throws(()=>approvedAmount({...request,attemptId:''},'credit_card'));
});
test('rejection cannot reach provider',async()=>{
  const m=mock(true);
  await assert.rejects(m.run(sent));
  assert.equal(m.count(),0);
});
test('exact amount sent once and recorded',async()=>{
  const m=mock();
  assert.equal((await m.run(sent)).paymentId,'payment');
  assert.deepEqual(m.calls,['claim_collection','paid']);
  assert.equal(m.count(),1);
});
test('timeouts, ambiguous replies and missing receipts never cause fallback',async()=>{
  for(const response of [new Error('network'),{...sent,raw:{}},{...sent,raw:{...sent.raw,error_code:1}},
    {...sent,provider_id:null},{...sent,raw:{...sent.raw,transaction_id:'other'}},{ok:false,declined:true,raw:{transaction_result:{processor_response_code:'999'}}}]) {
    const m=mock();
    await assert.rejects(m.run(response),/אינה ודאית/);
    assert.deepEqual(m.calls,['claim_collection','uncertain']);
    assert.equal(m.count(),1);
  }
});
test('persistence failure cannot cause a second provider call',async()=>{
  const m=mock(false,true);
  await assert.rejects(m.run(sent),/אינה ודאית/);
  assert.deepEqual(m.calls,['claim_collection','paid','uncertain']);
  assert.equal(m.count(),1);
});
test('definitive decline consumes the attempt without trying another card',async()=>{
  const m=mock();
  await assert.rejects(m.run({ok:false,declined:true,provider_id:null,
    raw:{transaction_result:{processor_response_code:'004'}}}),/נדחתה/);
  assert.deepEqual(m.calls,['claim_collection','declined']);
  assert.equal(m.count(),1);
});
