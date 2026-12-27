// Only called inside a newly created test_retro_* database. No network provider.
const assert=require('node:assert/strict');
const {Client}=require('pg');
const {randomUUID}=require('node:crypto');
const {processInvoice,reviewInvoice,invoiceInputs}=require('../functions/lib/bereshit-invoices.js');
const columns=`create schema storage;
  alter table payments add column if not exists invoice_updated_at timestamptz;
  alter table payment_invoices add column document_id text,add column document_number text,
    add column retrieval_key text,add column tranzila_pdf_url text,add column invoice_url text,
    add column invoice_storage_bucket text,add column invoice_storage_path text;
  create view storage.objects as select invoice_storage_bucket bucket_id,invoice_storage_path name
    from bereshit_farm.payment_invoices where invoice_storage_path not like '%/gone.pdf';`;
const dbFor=run=>({async rpc(name,args){
  assert.ok(['invoice_context','invoice_transition'].includes(name));
  const params=Object.keys(args).map((key,i)=>key+'=>$'+(i+1));
  return {data:await run('select bereshit_farm.'+name+'('+params.join(',')+') r',Object.values(args))};
}});
const stub=()=>{
  const created=[];
  return {created,terminal:'dummy',async create(p,slot){
    const document=String(1000000+Math.floor(Math.random()*900000000));
    created.push({slot,child:p.child,amount:p.amount,document});
    return {amount:p.amount,document,number:document,key:'test'};
  },async archive(p,r){
    return {path:'bereshit_farm/invoices/'+r.document+'.pdf',bucket:'payments-invoices',url:'https://example.invalid/'+r.document};
  },async verify(p,cmd){
    const match=created.find(c=>c.document===cmd.document&&c.child===p.child);
    assert.ok(match);
    return {...match,number:match.document};
  }};
};

async function fixture(query,amount=9000,paid=amount){
  const parent=randomUUID(),child=randomUUID(),other=randomUUID(),charge=randomUUID(),id=randomUUID();
  await query('insert into parents(uid,first_name) values($1,$1)',[parent]);
  await query("insert into children(child_uuid,parent_uid,first_name) values($1,$3,'first'),($2,$3,'second')",[child,other,parent]);
  await query(`insert into charges(id,parent_uid,billing_month,status,currency,amount_agorot,charge_kind)
    values($1,$2,'2026-12-01','paid','ILS',$3,'monthly')`,[charge,parent,amount]);
  await query(`insert into charge_items(charge_id,parent_uid,item_code,amount_agorot,quantity,child_id)
    values($1,$2,'special_child_charge',5000,1,$3),($1,$2,'discount',-500,1,$3),
    ($1,$2,'special_child_charge',$5,1,$4)`,[charge,parent,child,other,amount-4500]);
  await query(`insert into payments(id,charge_id,parent_uid,amount,date,method,payment_method,invoice_status)
    values($1,$2,$3,$4,'2026-12-27','cash','cash','pending')`,[id,charge,parent,paid/100]);
  return id;
}
async function scenarios({query,call,reject}){
  await query('savepoint invoices');
  await query("insert into bereshit_billing_private.collection_reviewers(subject) values('user')");
  const db=dbFor((sql,args)=>call(sql,args,'set role service_role'));
  const read=async id=>reviewInvoice((await invoiceInputs(db,'user',[id]))[0]);
  const issue=(id,provider,cmd={op:'ensure'},conn=db)=>processInvoice(conn,'user',id,cmd,async()=>provider);
  const verified=(r,op)=>({op,version:r.version,child:r.child,confirmed:true,evidence:'verified-01'});
  const check=async(id,count,sum)=>{
    const [r]=await query('select count(*)::int n,count(distinct document_id)::int d,sum(amount_agorot)::int total from payment_invoices where payment_id=$1',[id]);
    assert.deepEqual(r,{n:count,d:count,total:sum});
  };
  const id=await fixture(query);
  await reject(()=>call('select invoice_context($1,$2) r',['user',[id]]),{code:'42501'});
  await reject(()=>invoiceInputs(db,'stranger',[id]),{code:'42501'});
  const a=stub(),archive=a.archive;
  a.archive=async()=>{throw new Error('PDF unavailable')};
  await assert.rejects(issue(id,a),/PDF unavailable/);
  const file=await read(id);
  assert.equal(file.state,'file');
  assert.equal((await issue(id,a)).review.state,'file');
  assert.equal(a.created.length,1);
  a.archive=archive;
  const saved=await issue(id,a,verified(file,'restore'));
  assert.equal(saved.review.state,'partial');
  assert.equal(a.created.length,1);
  await check(id,1,4500);
  assert.equal((await issue(id,a)).review.state,'complete');
  await issue(id,a);
  assert.equal(a.created.length,2);
  assert.notEqual(a.created[0].slot,a.created[1].slot);
  assert.notEqual(a.created[0].child,a.created[1].child);
  await check(id,2,9000);
  await query('update payment_invoices set invoice_url=null where payment_id=$1',[id]);
  for(let i=0;i<2;i++)await issue(id,a,verified(await read(id),'restore'));
  assert.equal(a.created.length,2);
  await check(id,2,9000);
  await query("update payment_invoices set invoice_storage_path='bereshit_farm/gone.pdf' where payment_id=$1 and document_id=$2",[id,a.created[0].document]);
  assert.equal((await read(id)).state,'file');
  await issue(id,a,verified(await read(id),'restore'));
  assert.equal(a.created.length,2);
  const wrong=await fixture(query,4500),w=stub();
  const invalid=await issue(wrong,{...w,create:async(p,slot)=>({...await w.create(p,slot),amount:4600})});
  assert.equal(invalid.review.state,'mismatch');
  assert.equal(invalid.input.slots[0].document_id,w.created[0].document);
  assert.equal((await issue(wrong,w)).review.state,'mismatch');
  assert.equal(w.created.length,1);
  const second=await fixture(query,4500),b=stub();
  const broken={rpc:(name,args)=>args.p_op==='issued'?{error:'save failed'}:db.rpc(name,args)};
  await assert.rejects(issue(second,b,{op:'ensure'},broken),/transition/);
  const attempt=await read(second);
  assert.equal(attempt.state,'uncertain');
  await issue(second,b);
  assert.equal(b.created.length,1);
  await assert.rejects(issue(second,b,verified(attempt,'clear')),/Review required/);
  const expire=id=>query("update bereshit_billing_private.invoice_slot set sent_at=now()-interval '12 minutes' where payment_id=$1",[id]);
  await expire(second);
  const link={...verified(await read(second),'link'),document:b.created[0].document};
  await assert.rejects(issue(second,b,{...link,evidence:''}),/Review required/);
  await query('delete from bereshit_billing_private.collection_reviewers');
  await assert.rejects(issue(second,b,link),/Review required/);
  await query("insert into bereshit_billing_private.collection_reviewers(subject) values('user')");
  assert.equal((await issue(second,b,link)).review.state,'complete');
  await assert.rejects(issue(second,b,link),/changed/);
  await issue(second,b);
  assert.equal(b.created.length,1);
  await check(second,1,4500);
  const third=await fixture(query,9000,3333),c=stub();
  const alloc=(await issue(third,c)).review;
  assert.equal(alloc.state,'allocation');
  assert.deepEqual(alloc.parts.map(p=>p.amount),[1667,1666]);
  assert.equal(c.created.length,0);
  await issue(third,c,verified(alloc,'allocate'));
  assert.equal(c.created.length,0);
  assert.equal((await issue(third,c)).review.state,'complete');
  await check(third,2,3333);
  await query('update payments set amount=33.32 where id=$1',[third]);
  assert.equal((await issue(third,c)).review.state,'mismatch');
  assert.equal(c.created.length,2);
  const timeout=await fixture(query,4500,2100),d=stub();
  await assert.rejects(issue(timeout,{...d,create:async()=>{throw new Error('timeout')}}),/timeout/);
  await expire(timeout);
  assert.equal((await issue(timeout,d)).review.state,'uncertain');
  await issue(timeout,d,verified(await read(timeout),'clear'));
  assert.equal(d.created.length,0);
  await issue(timeout,d);
  await check(timeout,1,2100);
  const [attempts]=await query("select count(distinct slot_id)::int slots,count(distinct attempt)::int attempts from bereshit_billing_private.invoice_event where payment_id=$1 and action='claim'",[timeout]);
  assert.deepEqual(attempts,{slots:1,attempts:2});
  const historical=await fixture(query);
  await query('insert into bereshit_billing_private.invoice_legacy values ($1)',[historical]);
  const e=stub();
  for(let n=0;n<2;n++){
    const locked=(await issue(historical,e)).review;
    assert.equal(locked.state,'uncertain');
    await issue(historical,e,verified(locked,'clear'));
  }
  assert.equal(e.created.length,0);
  await issue(historical,e);
  await check(historical,2,9000);
  const closing=await query(`select p.id,c.amount_agorot amount from payments p join charges c on c.id=p.charge_id
    where c.parent_uid in ('six','four','two') and c.billing_month='2026-12-01'`);
  assert.equal(closing.length,3);
  for(const p of closing){
    const r=await issue(p.id,stub());
    assert.equal(r.review.state,'complete',JSON.stringify(r.review));
    await check(p.id,1,p.amount);
  }
  await query('rollback to invoices');
  console.log('16: partial, PDF, lost receipt, timeout, recovery, history, split, offset, ACL and exact totals passed');
}

async function concurrent(query,migration){
  const [{name}]=await query('select current_database() name');
  assert.match(name,/^test_retro_[a-f0-9]{32}$/);
  await query(`create table lesson_notes_simple(lesson_id uuid,child_id uuid,occur_date date,note text,category text);
    create table lesson_attendance(lesson_id uuid,child_id uuid,occur_date date,attendance_status text);
    create table lesson_payroll_covers(lesson_id uuid,occur_date date);
    create table if not exists payment_profiles(id uuid primary key,parent_uid text);`+columns);
  for(const file of ['14-closing-offsets','15-collection-review','16-invoice-safety'])await query(migration(file));
  const id=await fixture(query,4500);
  const clients=[0,1].map(()=>new Client({database:name,host:'127.0.0.1',ssl:false}));
  try{
    const provider=stub();
    let count=0,release;
    const gate=new Promise(resolve=>{release=resolve});
    await Promise.all(clients.map(async c=>{await c.connect();await c.query('set role service_role')}));
    const results=await Promise.allSettled(clients.map(c=>processInvoice(
      dbFor(async(sql,args)=>(await c.query(sql,args)).rows[0].r),'user',id,{op:'ensure'},async()=>{
        if(++count===2)release();
        await gate;
        return provider;
      })));
    assert.equal(results.filter(r=>r.status==='fulfilled'&&r.value.review.state==='complete').length,1,JSON.stringify(results));
    assert.equal(results.filter(r=>r.status==='rejected'&&r.reason.code==='P2601').length,1);
    assert.equal(provider.created.length,1);
    assert.equal((await query('select id from payment_invoices where payment_id=$1',[id])).length,1);
    console.log('16: two concurrent independent PG sessions, one issuance and receipt');
  }finally{await Promise.all(clients.map(c=>c.end()))}
}
module.exports={columns,scenarios,concurrent};
