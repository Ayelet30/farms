// Only connects to its own new disposable PostgreSQL. No farm credentials or provider.
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),{join}=require('node:path'),{tmpdir}=require('node:os');
const {Client}=require('pg');
const read=f=>fs.readFileSync(join(__dirname,f),'utf8');
const schema=read('bereshit-monthly-billing.test.cjs').split(String.fromCharCode(96))[1];
const install=sql=>sql.replace(/ROLLBACK;\s*$/,'COMMIT;');
const extra=`
create type public.payment_method as enum ('credit_card','cash','check','bank_transfer');
alter table bereshit_farm.payments add column payment_method public.payment_method,add column date date,
 add column payment_profile_id uuid,add column office_note text;
alter table bereshit_farm.charges add column profile_id uuid,add column failure_reason text;
create or replace view bereshit_farm.v_parent_charges as
 select t.*,charge_amount_agorot-paid_agorot-credits_agorot as remaining_agorot,c.parent_uid,c.status from (
 select c.id,c.amount_agorot as charge_amount_agorot,
 coalesce((select sum(round(amount*100)) from bereshit_farm.payments where charge_id=c.id),0) paid_agorot,
 coalesce((select sum(amount_agorot) from bereshit_farm.parent_credits where related_charge_id=c.id),0) credits_agorot
 from bereshit_farm.charges c) t join bereshit_farm.charges c on c.id=t.id;
grant usage on schema bereshit_farm to authenticated,service_role;
insert into bereshit_farm.parents(uid) values('p'),('r'),('s');`;
test('v17 and approved collection on PostgreSQL',async t=>{
 const dir=fs.mkdtempSync(join(tmpdir(),'approved-collection-test-')),pw=join(dir,'pass'),cluster=join(dir,'local');
 const port=50000+Math.floor(Math.random()*12000),password=require('crypto').randomBytes(22).toString('hex');
 const run=(name,args)=>require('child_process').execFileSync(join(process.env.TEST_PG_BIN,name+(process.platform==='win32'?'.exe':'')),args,
  {windowsHide:true,stdio:'ignore',timeout:45000});
 const client=()=>new Client({host:'127.0.0.1',port,user:'test_billing',database:'postgres',password});
 const db=client(),db2=client();
 let started=false;
 try{
  fs.writeFileSync(pw,password,{mode:0o600});
  run('initdb',['-D',cluster,'-U','test_billing','--auth=scram-sha-256','--pwfile='+pw,'-E','UTF8','--locale=C']);
  fs.unlinkSync(pw);
  run('pg_ctl',['-D',cluster,'-l',join(dir,'local.log'),'-o','-p '+port+' -h 127.0.0.1','-w','start']);
  started=true;
  await db.connect();await db2.connect();
  const q=async(sql,args=[],conn=db)=>(await conn.query(sql,args)).rows?.[0];
  const exec=sql=>db.query(sql);
  await exec(schema);await exec(extra);
  await exec(install(read('../sql/bereshit-monthly-billing.rollback.sql')));
  const migration=read('../sql/bereshit-approved-collection.rollback.sql');
  await exec(migration);
  assert.equal((await q("select to_regclass('bereshit_billing_private.collection_attempt') as rel")).rel,null);
  await exec(install(migration));
  const check=()=>q(read('../sql/bereshit-approved-collection.verify.select.sql'));
  assert.equal((await check()).clean_install,true);
  const charge=async parentUid=>{
   const {id}=await q("insert into bereshit_farm.charges(parent_uid,status,currency,amount_agorot) values($1,'draft','ILS',4555) returning id",[parentUid]);
   return {parentUid,chargeId:id,expectedRemainingAgorot:4555,sourceStatus:'draft',viewStatus:'draft',paymentMethod:'credit_card'};
  };
  const role=async (actor,fn,conn=db)=>{
    await conn.query('begin');
    try{
     await conn.query('set local role '+actor);
     await conn.query(`set local request.jwt.claims='{"sub":"user","tenant_id":"farm","role":"authenticated","role_in_tenant":"secretary"}'`);
     const r=await fn();
     await conn.query('commit');
     return r;
    }catch(e){await conn.query('rollback');throw e}
  };
  const approve=async (...rows)=>(await role('authenticated',()=>q('select bereshit_farm.approve_collection($1) as a',[JSON.stringify(rows)]))).a;
  const claim=(batch,patch={},conn=db)=>role('service_role',()=>{
    const r={...batch.rows[0],...patch};
    return q('select bereshit_farm.claim_collection($1,$2,$3,$4,$5,$6,$7,$8) as id',
     [batch.approvalId,r.attemptId,'user',patch.tenant??'farm',r.parentUid,r.chargeId,r.expectedRemainingAgorot,r.paymentMethod],conn);
  },conn);
  const finish=(a,status,provider=null)=>role('service_role',()=>q(
    'select bereshit_farm.finish_collection($1,$2,$3,$4) as id',[a.rows[0].attemptId,status,provider,provider?require('crypto').randomUUID():null]));
  const p=await charge('p'),other=await charge('p'),r=await charge('r'),s=await charge('s');
  await t.test('atomic approval, ACL and ownership',async()=>{
    await assert.rejects(approve(p,p));
    await assert.rejects(approve(p,{...r,expectedRemainingAgorot:4556}));
    await assert.rejects(approve({...p,parentUid:'q'}));
    assert.equal((await q('select count(*)::int n from bereshit_billing_private.collection_attempt')).n,0);
    await assert.rejects(role('authenticated',()=>q('select * from bereshit_billing_private.collection_attempt')));
    await assert.rejects(role('authenticated',()=>q('select bereshit_farm.finish_collection(null,null)')));
    await assert.rejects(role('service_role',()=>q("select bereshit_farm.approve_collection('[]')")));
  });
  const stale=await approve(p),c=await approve(other);
  await t.test('forged requests, changed amount or status, revoked access',async()=>{
    for(const patch of [{chargeId:other.chargeId},{tenant:'wrong'},{expectedRemainingAgorot:1},{paymentMethod:'cash'},{parentUid:'q'}])
      await assert.rejects(claim(stale,patch));
    await exec('update public.tenant_users set is_active=false');
    await assert.rejects(claim(stale));
    await exec('update public.tenant_users set is_active=true');
    await q('update bereshit_farm.charges set amount_agorot=4556 where id=$1',[p.chargeId]);
    await assert.rejects(claim(stale));
    await q("update bereshit_farm.charges set amount_agorot=4555,status='failed' where id=$1",[p.chargeId]);
    await assert.rejects(claim(stale));
    await q("update bereshit_farm.charges set status='draft' where id=$1",[p.chargeId]);
  });
  await assert.rejects(claim(stale));
  const a=await approve(p),b=await approve(p);
  await t.test('simultaneous claims, ongoing edits, replay and settlement',async()=>{
    const result=await Promise.allSettled([claim(a),claim(b,{},db2)]);
    assert.equal(result.filter(x=>x.status==='fulfilled').length,1,JSON.stringify(result));
    const win=result[0].status==='fulfilled'?a:b;
    await assert.rejects(claim(c));
    await assert.rejects(q('update bereshit_farm.charges set amount_agorot=1 where id=$1',[p.chargeId]));
    await assert.rejects(q("insert into bereshit_farm.parent_credits(parent_uid,related_charge_id,amount_agorot) values('p',$1,500)",[p.chargeId]));
    await assert.rejects(q("insert into bereshit_farm.payments(charge_id,amount) values($1,10)",[p.chargeId]));
    await finish(win,'paid','test-provider');
    assert.equal((await q('select amount from bereshit_farm.payments where charge_id=$1',[p.chargeId])).amount*100,4555);
    await assert.rejects(finish(win,'paid','test-provider'));
    await assert.rejects(claim(a));await assert.rejects(claim(b));
    assert.equal((await q('select count(*)::int n from bereshit_farm.payments')).n,1);
    assert.equal((await q('select status from bereshit_farm.charges where id=$1',[other.chargeId])).status,'draft');
  });
  await t.test('uncertain outcome persists, other families independent',async()=>{
    await claim(c);await finish(c,'uncertain');
    await assert.rejects(claim(c));await assert.rejects(approve(other));
    await assert.rejects(finish(c,'paid','late'));
    assert.equal(Number((await check()).uncertain),1);
    const manual=await approve({...r,paymentMethod:'cash'});
    await claim(manual);await finish(manual,'paid');
    const declined=await approve(s);
    await claim(declined);await finish(declined,'declined');
    await assert.rejects(claim(declined));
    assert.equal((await q('select count(*)::int n from bereshit_billing_private.payment_in_progress')).n,1);
  });
 }catch(e){if(e.stderr)console.error(String(e.stderr).slice(-500));throw e}
 finally{
  await db.end();await db2.end();
  if(started)run('pg_ctl',['-D',cluster,'-m','fast','-w','stop']);
  if(dir.startsWith(join(tmpdir(),'approved-collection-test-')))fs.rmSync(dir,{recursive:true,force:true});
 }
});
