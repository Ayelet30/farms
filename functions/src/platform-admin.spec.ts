import { test, TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import * as billing from './farm-billing';
import { privateReceipt, receiptPath, platformReceipt } from './platform-billing-data';

const session = 'a'.repeat(64);
const digest = (input:string) => createHash('sha256').update(input).digest('hex');
const permitted = 'authorized';
const request = (token:string, data:any = {}) => ({
  auth:token ? {uid:token.split(':')[0],token:{role:'admin'}} : undefined,
  rawRequest:{headers:{authorization:'Bearer '+token}},data,
} as any);

// Exercise the actual callable.run handlers. No real auth, SQL, storage, or gateway.
function mock(t:TestContext) {
  if (!getApps().length) initializeApp({projectId:'demo-platform'});
  const env = {SUPABASE_URL:'https://fixture.invalid',SUPABASE_SERVICE_KEY:'fake',PUBLIC_BASE_URL:'https://fixture.invalid'};
  for (const [k,v] of Object.entries(env)) {
    const old = process.env[k];
    process.env[k]=v;
    t.after(()=> { if (old===undefined) delete process.env[k]; else process.env[k]=old; });
  }
  const state = {active:true, unavailable:false, firebaseRevoked:false, expired:false, grant:'grant1',
    role:'parent', calls:[] as string[], sessions:[{
      session_hash:digest(session),phase:'active',grant_id:'grant1',token_hash:digest(permitted+':platform'),
      expires_at:new Date(Date.now()+300000).toISOString(),after_auth_time:0,
    }] as any[]};
  t.mock.method(getAuth(),'verifyIdToken',async (token:string,check:boolean) => {
    if (!check || state.firebaseRevoked || token==='invalid') throw new Error();
    const roles = state.role === 'multi-role' ? ['admin','secretary','instructor','parent'] : [state.role];
    return {uid:token.split(':')[0], role:state.role, roles, firebase:{sign_in_provider:'password'},
      auth_time: Math.floor(Date.now()/1000)+(token.endsWith(':platform') ? 2 : -120)};
  });
  t.mock.method(globalThis,'fetch',async (input:any,init:RequestInit) => {
    const url = new URL(String(input));
    assert.equal(url.hostname,'fixture.invalid');
    const table = url.pathname.split('/').pop()!;
    const q = url.searchParams;
    const method = init.method;
    const body = init.body ? JSON.parse(String(init.body)) : null;
    if (table==='platform_admins') {
      if (state.unavailable) return Response.json({message:'unavailable'},{status:403});
      assert.equal(q.get('is_active'),'eq.true');
      assert.equal(q.get('revoked_at'),'is.null');
      return Response.json(state.active && q.get('uid')==='eq.'+permitted
        ? [{uid:permitted,id:state.grant,is_active:true,revoked_at:null}] : []);
    }
    if (table==='platform_admin_sessions') {
      const matches = state.sessions.filter(row=>Array.from(q).every(([k,v])=>{
        if(k==='select') return true;
        const value=v.slice(v.indexOf('.')+1);
        if(v.startsWith('lt.')) return row[k]<Number(value);
        if(v.startsWith('gt.')) return !state.expired && row[k]>value;
        if(v.startsWith('lte.')) return row[k]<=value;
        if(v.startsWith('neq.')) return row[k]!==value;
        return v==='eq.'+row[k];
      }));
      if(method==='POST') state.sessions.push(body);
      if(method==='DELETE') state.sessions=state.sessions.filter(row=>!matches.includes(row));
      if(method==='PATCH') {
        matches.forEach(row=>Object.assign(row,body));
        return Response.json(matches[0] ?? null);
      }
      return Response.json(matches);
    }
    state.calls.push(table);
    if (table==='v_farm_billing_dashboard') return Response.json([{farm_id:'farm',secret:'must never leak'}]);
    if (table==='farm_billing_customers') {
      if(method==='GET' && !q.has('id')) return Response.json([]);
      return Response.json({id:'customer',farm_id:'farm',email:'test@example.invalid',farm_name:'Test'});
    }
    if (table==='farm_billing_payments') return Response.json({id:'pay',farm_id:'farm',
      status:q.get('id')==='eq.paid' ? 'paid':'pending',farm_billing_customers:{email:'test@example.invalid'}});
    assert.ok(['farm_billing_documents','farm_billing_subscriptions'].includes(table));
    return Response.json({});
  });
  return state;
}

const base = {farm_id:'farm',customer_id:'customer',farm_name:'Test',email:'test@example.invalid',
  description:'fixture',payment_type:'one_time',amount_agorot:100};
const handlers = [
  ['upsertFarmBillingCustomer',base,'farm_billing_customers'],
  ['createFarmBillingPaymentLink',base,'farm_billing_payments'],
  ['markFarmBillingPaidManually',base,'farm_billing_payments'],
  ['setFarmBillingStopped',{...base,stop:true},'farm_billing_subscriptions'],
  ['cancelFarmBillingPayment',{paymentId:'pending'},'farm_billing_payments'],
  ['sendFarmBillingReceipt',{paymentId:'paid'},'farm_billing_documents'],
] as const;
for (const [name,input,table] of handlers) {
  const run = (token:string,data:any={platformSession:session}) =>
    Promise.resolve(billing[name].run(request(token,{...input,...data})));
  for (const role of ['anonymous','parent','secretary','instructor','manager','admin','multi-role']) {
    test(name+' denies '+role,async t=>{
      const state=mock(t);
      state.role=role;
      await assert.rejects(run(role==='anonymous'?'':role),{code:role==='anonymous'?'unauthenticated':'permission-denied'});
      assert.deepEqual(state.calls,[]);
    });
  }
  test(name+' denies active platform UID in farm context, wrong bearer and role spoofing',async t=>{
    const state=mock(t);
    state.role='multi-role';
    await assert.rejects(run('authorized:parent',{}),{code:'permission-denied'});
    await assert.rejects(run('authorized:parent'),{code:'permission-denied'});
    await assert.rejects(run('authorized:platform',{platformSession:session,role:'parent'}),{code:'permission-denied'});
    await assert.rejects(run('authorized:platform',{platformSession:session,role:'admin'}),{code:'permission-denied'});
    await assert.rejects(run('authorized:platform',{platformSession:session,tenant_id:'farm'}),{code:'permission-denied'});
    assert.deepEqual(state.calls,[]);
  });
  test(name+' grants only the verified platform session and rechecks after revocation',async t=>{
    const state=mock(t);
    await run('authorized:platform');
    assert.ok(state.calls.includes(table));
    state.calls=[];
    state.active=false;
    await assert.rejects(run('authorized:platform'),{code:'permission-denied'});
    state.active=true;
    state.grant='new-grant';
    await assert.rejects(run('authorized:platform'),{code:'permission-denied'});
    assert.deepEqual(state.calls,[]);
  });
  test(name+' fails closed on expired context, database failure and revoked Firebase token',async t=>{
    const state=mock(t);
    state.expired=true;
    await assert.rejects(run('authorized:platform'),{code:'permission-denied'});
    state.expired=false;
    state.unavailable=true;
    await assert.rejects(run('authorized:platform'),{code:'unavailable'});
    state.firebaseRevoked=true;
    await assert.rejects(run('authorized:platform'),{code:'unauthenticated'});
    assert.deepEqual(state.calls,[]);
  });
}

test('fresh authentication required, challenge used once, logout invalidates session',async t=>{
  mock(t);
  const run = (token:string,data:any) => Promise.resolve(billing.platformAdminSession.run(request(token,data)));
  await assert.rejects(Promise.resolve(billing.platformAdminSession.run({
    ...request('authorized:platform',{action:'begin'}),auth:{uid:'different'},
  } as any)),{code:'unauthenticated'});
  await assert.rejects(run('secretary',{action:'begin'}),{code:'permission-denied'});
  const {challenge}:any=await run('authorized:parent',{action:'begin'});
  const redeem={action:'activate',challenge};
  await assert.rejects(run('authorized:refreshed',redeem),{code:'permission-denied'});
  const {session:platformSession}:any=await run('authorized:platform',redeem);
  assert.match(platformSession,/^[0-9a-f]{64}$/);
  await assert.rejects(run('authorized:platform',redeem),{code:'permission-denied'});
  await run('authorized:platform',{action:'check',platformSession});
  await run('authorized:platform',{action:'end',platformSession});
  await assert.rejects(run('authorized:platform',{action:'check',platformSession}),{code:'permission-denied'});
});

test('data and receipt APIs use the same gate',async t=>{
  const state=mock(t);
  for (const action of ['dashboard','history','payments','download','upload']) {
    const fn=['download','upload'].includes(action)?billing.accessFarmBillingReceipt:billing.readFarmBilling;
    await assert.rejects(Promise.resolve(fn.run(request('authorized:parent',{action,platformSession:session}))),
      {code:'permission-denied'});
  }
  assert.deepEqual(state.calls,[]);
  const result:any=await billing.readFarmBilling.run(request('authorized:platform',{action:'dashboard',platformSession:session}));
  assert.equal(result[0].farm_id,'farm');
  assert.ok(!('secret' in result[0]));
  assert.equal(receiptPath('https://fixture.invalid/storage/v1/object/public/farm-billing-receipts/farm/manual-123.pdf'),'farm/manual-123.pdf');
  assert.equal(receiptPath('https://another.invalid/secret.pdf'),null);
  assert.throws(()=>privateReceipt('other/x.pdf','farm'));
});
test('private upload and download accept only safe paths and bounded PDF uploads', async ()=>{
  const bytes = Buffer.from('%PDF-1.7 fixture');
  const store = {
    upload:async (path:string,content:Buffer,options:any)=>{
      assert.match(path,/^farm\/[a-f0-9-]+\.pdf$/);
      assert.deepEqual(content,bytes);
      assert.equal(options.upsert,false);
      return {};
    },
    download:async ()=>({data:new Blob([bytes])}),
  };
  const db:any={storage:{from:(bucket:string)=>{assert.equal(bucket,'farm-billing-receipts');return store;}}};
  const content=bytes.toString('base64');
  const upload:any=await platformReceipt(db,{action:'upload',content,farmId:'farm'});
  assert.deepEqual(await platformReceipt(db,{action:'download',path:upload.storagePath}),{content});
  await assert.rejects(platformReceipt(db,{action:'download',path:'../farm/x.pdf'}));
  await assert.rejects(platformReceipt(db,{action:'upload',farmId:'farm',content:'YWJj'}));
});
