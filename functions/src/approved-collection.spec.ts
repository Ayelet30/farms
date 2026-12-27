import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readDebitReport,verifyDebitReport,type Evidence,type ReportStatus} from './tranzila-debit-report';
import {approvedAmount, collectApproved} from './approved-collection';

const chargeId = randomUUID();
const request = {chargeId, chargeIds:[chargeId], expectedRemainingAgorot:4555, attemptId:randomUUID(),
  approvalId: randomUUID(), parentUid:'parent'};
const actor={uid:'secretary',tenantId:'farm'};
const sent = {ok:true, provider_id:'receipt',raw:{transaction_result:{transaction_id:'receipt',processor_response_code:'000'}}};
function mock(reject=false, failRecord=false) {
  const calls: string[] = [];
  const events: any[] = [];
  let finishParams: any;
  const db:any = {rpc:async (fn:string,p:any)=>{
    calls.push(fn === 'hold_card_collection' ? 'uncertain' : p.p_outcome ?? fn);
    if (fn === 'hold_card_collection') {
      finishParams=p;
      return {data:request.attemptId};
    }
    if (fn==='claim_collection') {
      assert.deepEqual(p,{p_approval:request.approvalId,p_attempt:request.attemptId,p_subject:actor.uid,
        p_tenant:'farm',p_parent:'parent',p_charge:chargeId,p_amount:4555,p_method:'credit_card'});
      return {data:request.attemptId,error:reject};
    }
    assert.equal(fn,'finish_collection');
    finishParams=p;
    return {data:'payment',error:failRecord};
  }};
  let count=0;
  const run=(result: any,report?:(e:Evidence)=>Promise<ReportStatus>)=>collectApproved(db,actor,request,'credit_card',{report,profile:'profile',log:e=>events.push(e),
    send:async amount=>{count++;assert.equal(amount,4555);if (result instanceof Error) throw result;return result;}});
  return {run,calls,events,count:()=>count,last:()=>finishParams};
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

const refusal = (code: string, extra: Record<string,unknown> = {}) => ({
  ok:false,declined:true,provider_id:'53612',raw:{error_code:0,message:'success',
    transaction_result:{transaction_id:53612,processor_response_code:code,auth_number:'0000000',
      txn_type:'debit',amount:45.55,currency_code:'ILS',...extra}},
});

test('a logged debit refusal has an index, a safe explanation and no authorization',async()=>{
  for(const [code,reason] of [['001','חסום'],['002','כגנוב'],['004','ללא פירוט'],['015','תוקף'],['343','נוכחות']]){
    const m=mock();
    await assert.rejects(m.run(refusal(code,{token:'do-not-display'})), new RegExp(code+'.*'+reason));
    assert.deepEqual(m.calls,['claim_collection','declined']);
    assert.equal(m.last().p_provider,'53612');
    assert.match(m.last().p_note,new RegExp(code+'.*'+reason));
    assert.doesNotMatch(m.last().p_note,/do-not-display/);
    assert.equal(m.count(),1);
  }
});

test('unknown, partial, conflicting and duplicate responses retain the reservation',async()=>{
  const failed=refusal('004');
  for(const result of [
    ...['009','010','425','431','777','999','4','0040'].map(code=>refusal(code)),
    ...[{auth_number:'62801'},{authorization_number:'1'},{ConfirmationCode:9},{transaction_id:{}},
        {txn_type:'credit'},{transtatus:'1'},{amount:45.56},{currency_code:'USD'},
        {processor_response_code:['004']}].map(extra=>refusal('004',extra)),
    {...failed,declined:false},{...failed,provider_id:'other'},
    ...[{error_code:1},{transaction_id:888},{auth_number:23},{error:'broken'}]
      .map(extra=>({...failed,raw:{...failed.raw,...extra}})),
  ]){
    const m=mock();
    await assert.rejects(m.run(result),/אינה ודאית/);
    assert.deepEqual(m.calls,['claim_collection','uncertain']);
    assert.equal(m.count(),1);
  }
});

test('a failed decline write keeps the attempt on hold and never retries',async()=>{
  const m=mock(false,true);
  await assert.rejects(m.run(refusal('002')),/אינה ודאית/);
  assert.deepEqual(m.calls,['claim_collection','declined','uncertain']);
  assert.equal(m.count(),1);
});

test('Firebase event fields are bounded and contain no gateway or credential payload',async()=>{
  const m=mock();
  await assert.rejects(m.run(refusal('002',{token:'private',card_number:'private',password:'private'})),/002/);
  assert.deepEqual(m.events[1],{chargeId,attemptId:request.attemptId,amountAgorot:4555,processorCode:'002',
    transactionId:'53612',stage:'save_decline',outcome:'declined'});
  const h=mock();
  await assert.rejects(h.run(refusal('004',{transaction_id:'private',auth_number:'private'})),/ודאית/);
  assert.equal(h.events[1].transactionId,null);
  assert.doesNotMatch(JSON.stringify([...m.events,...h.events]),/private|profile|parent|token/);
  const timeout=mock();
  await assert.rejects(timeout.run(Object.assign(new Error('private'),{name:'AbortError'})),/ודאית/);
  assert.equal(timeout.events[1].stage,'timeout');
  assert.equal(timeout.last().p_stage,'timeout');
  assert.equal(timeout.count(),1);
});

test('an approved debit with contradictory amount, currency or type stays on hold',async()=>{
  for(const extra of [{amount:5},{currency_code:'USD'},{txn_type:'credit'}]){
    const m=mock();
    await assert.rejects(m.run({...sent,raw:{transaction_result:{...sent.raw.transaction_result,...extra}}}),/ודאית/);
    assert.equal(m.last().p_code,'000');
    assert.equal(m.events[1].stage,'response');
    assert.equal(m.count(),1);
  }
});

// Report examples use only synthetic data. The inbound debit is never repeated.
const evidence:Evidence={index:'53612',code:'000',amount:4555,authorization:'1234567',
  started:Date.parse('2026-12-12T16:07:53.541Z'),received:Date.parse('2026-12-12T16:07:55.031Z')};
const sample={index:evidence.index,transaction_date:'2026-12-12',transaction_time:'18:07:54',
  authorization_number:evidence.authorization,credit_card_token:'dummy-secret',amount:'4555',currency:'1',
  processor_response_code:'000',txn_type:'DEBIT',tranmode:'A',transtatus:'0'};
const reportRows=(...transactions:any[])=>({transactions,total:transactions.length,rows:transactions.length});
const alternate=(fields:object={})=>({ok:true,provider_id:evidence.index,raw:{error_code:0,
  transaction_result:{processor_response_code:'000',transaction_id:53612,txn_type:'debit',
    amount:'4555',currency_code:'1',auth_number:evidence.authorization,...fields}}});

test('an indexed read confirms an alternate format before one atomic payment write',async()=>{
  for(const fields of [{},{amount:'45.5500',currency_code:'ILS'},{amount:45.55,currency_code:'1'}]){
    const m=mock();
    let lookups=0;
    const result=await m.run(alternate(fields),async e=>{
      lookups++;
      assert.equal(e.amount,4555);assert.equal(e.index,evidence.index);
      assert.equal(e.authorization,evidence.authorization);
      return readDebitReport('test-terminal','dummy-secret',{...e,started:evidence.started,received:evidence.received},
        {appKey:'private',accessToken:'private',nonce:'private',timestamp:'1'},
        (async(url:string,init:any)=>{
          assert.equal(url,'https://api.tranzila.com/v1/transactions');
          assert.deepEqual(JSON.parse(init.body),{terminal_name:'test-terminal',transaction_index:53612});
          assert.equal(init.redirect,'error');
          return {ok:true,json:async()=>reportRows(sample)};
        }) as any);
    });
    assert.equal(lookups,1);
    assert.equal(m.count(),1);
    assert.equal(result.paymentId,'payment');
    assert.deepEqual(m.calls,['claim_collection','paid']);
    assert.equal(m.last().p_provider,evidence.index);
    assert.equal(m.events[1].reportStatus,'verified');
    assert.doesNotMatch(JSON.stringify(m.events),/private|dummy-secret|1234567/);
  }
});

test('report must match the exact approved debit, card, reference, currency and request window',()=>{
  const check=(...rows:any[])=>verifyDebitReport(reportRows(...rows),'dummy-secret',evidence);
  assert.equal(check(sample),'verified');
  assert.equal(check(),'not_unique');
  assert.equal(check(sample,sample),'not_unique');
  for(const fields of [{amount:'45.55'},{amount:'4556'},{credit_card_token:'different'},{currency:'2'},
    {transaction_date:'2026-12-13'},{transaction_time:'18:09:54'},{txn_type:'CREDIT'},{tranmode:'J'},
    {transtatus:'1'},{authorization_number:'0000000'},{authorization_number:'7654321'},
    {index:'53613'},{processor_response_code:'004'}]){
    assert.notEqual(check({...sample,...fields}),'verified');
  }
});

test('ambiguous report, error and lost payment acknowledgement hold the family without retry',async()=>{
  for(const status of ['unavailable','not_unique','different_card','different_amount','verified'] as const){
    const m=mock(false,status==='verified');
    await assert.rejects(m.run(alternate(),async()=>status),/000.*53612/);
    assert.deepEqual(m.calls,status==='verified'?['claim_collection','paid','uncertain']:['claim_collection','uncertain']);
    assert.equal(m.last().p_stage,status==='verified'?'save_paid':'response');
    assert.equal(m.last().p_code,'000');assert.equal(m.last().p_provider,evidence.index);
    assert.equal(m.count(),1);
  }
  const m=mock();
  await assert.rejects(m.run(alternate(),async()=>{throw new Error('private')}),/000/);
  assert.equal(m.last().p_stage,'response');
  assert.doesNotMatch(JSON.stringify(m.events),/private/);
});

test('an indexed report cannot override a contradictory inline response',async()=>{
  for(const fields of [{amount:50},{amount:45.551},{currency_code:'USD'},{txn_type:'credit'},
    {processor_response_code:'010'},{auth_number:'0000000'},{error_code:2}]){
    let lookups=0;
    const m=mock();
    await assert.rejects(m.run(alternate(fields),async()=>{lookups++;return 'verified'}),/ודאית/);
    assert.equal(lookups,0);
    assert.deepEqual(m.calls,['claim_collection','uncertain']);
    assert.ok(m.events[1].responseIssue);
  }
});

test('indexed refusals require zero authorization, same processor code and final-decline rules',async()=>{
  for(const code of ['001','002','004']){
    const m=mock();
    const row={...sample,authorization_number:'0000000',processor_response_code:code};
    const check=(r:object)=>verifyDebitReport(reportRows(r),'dummy-secret',{...evidence,code,authorization:undefined});
    assert.equal(check(row),'verified');
    assert.notEqual(check({...row,authorization_number:'1234567'}),'verified');
    await assert.rejects(m.run(refusal(code,{currency_code:'1',amount:'4555'}),async()=>check(row)),new RegExp(code));
    assert.deepEqual(m.calls,['claim_collection','declined']);
    assert.equal(m.count(),1);
  }
});
