// Extend the synthetic bank case inside a savepoint. No production identifiers.
const assert = require('node:assert/strict');

module.exports = async ({query, review, finish, counts, reject, migration}) => {
  await query(`savepoint verified;
    update charges set amount_agorot=18000 where parent_uid='bank' and billing_month='2026-11-01';
    update payments set amount=180 where charge_id=(select paid from closing_cases where p='bank');
    update payment_invoices set amount_agorot=18000 where parent_uid='bank';
    update charges set amount_agorot=13500,billing_month='2026-08-01'
      where parent_uid='bank' and billing_month='2026-09-01';
    update parent_credits set amount_agorot=9000,reason=E'זיכוי עבור שני השיעורים שהתבטלו ב-\n23/7,30/7'
      where parent_uid='bank';
    insert into payment_invoices(charge_id,parent_uid,payment_id,amount_agorot,status)
      select charge_id,'bank',id,4500,'ready' from payments where parent_uid='bank' and amount=45;
    insert into previous select p,paid,lid,kid,gen_random_uuid(),gen_random_uuid(),'2026-11-15'
      from closing_cases where p='bank';
    insert into lesson_billing_items(id,charge_id,lesson_id,child_id,occur_date,quantity,amount_agorot,unit_price_agorot)
      select item,paid,lid,kid,d,1,4500,4500 from previous where p='bank' and d='2026-11-15'
      union all select gen_random_uuid(),paid,lid,kid,date '2026-11-08',1,4500,4500 from closing_cases where p='bank';
    insert into raw_occurrences(lesson_id,child_id,occur_date,status,is_billable,is_cancellation)
      select lid,kid,d,'בוטל',false,true from previous where p='bank' and d='2026-11-15';
    insert into lesson_occurrence_exceptions(id,lesson_id,occur_date,status,is_billable,canceller_role,is_makeup_allowed,note)
      select eid,lid,d,'בוטל',false,'parent',false,'אילוצי מערכת' from previous where p='bank' and d='2026-11-15';
    insert into lesson_notes_simple select lid,kid,'2026-12-06','לא לחייב זיכוי על ה15/11','office'
      from closing_cases where p='bank';
    insert into bereshit_billing_private.reported_transfer select encode(sha256(convert_to(item::text,'UTF8')),'hex'),
      encode(sha256(convert_to(item::text||':3377','UTF8')),'hex') from previous where p='bank' and d='2026-11-22';`);

  const audit=async()=> (await query(migration('audit-offsets.select'))).filter(x=>x.parent_uid==='bank');
  assert.deepEqual((await audit()).map(x=>x.disposition),['CHECK_PREVIEW','BANK_PROTECTED','BANK_PROTECTED']);
  const initial=await counts();
  const single=await review('bank'), month=await review('bank',false);
  assert.deepEqual(single.closing,month.closing);
  for(const plan of [single,month]){
    assert.equal(plan.before,4500);
    assert.equal(plan.closingTotal,4500,JSON.stringify(plan.closing));
    assert.equal(plan.after,0);
    assert.equal(plan.remaining,0);
    assert.deepEqual(plan.closing.map(x=>[x.day,x.amount,x.pending]),[
      ['2026-11-15',4500,false],['2026-11-22',0,true],['2026-11-29',0,true]]);
  }
  const credit="update parent_credits set ", family=" where parent_uid='bank'";
  const source=" from previous where p='bank' and d='2026-11-15'";
  for(const sql of [
    ...['זיכוי','זיכוי עבור שני השיעורים שהתבטלו ב-23/7,15/11',
      'זיכוי עבור שני השיעורים שהתבטלו ב-23/7,31/6','זיכוי עבור שני השיעורים שהתבטלו ב-23/7,23/7',
      'זיכוי עבור שני השיעורים שהתבטלו ב-23/7,30/7 ועוד שיעור','זיכוי על חשבון שיעור שהתבטל ב31.02']
      .map(memo=>credit+"reason='"+memo+"'"+family),
    credit+"related_charge_id=null"+family,
    credit+"related_charge_id=gen_random_uuid()"+family,
    credit+"related_charge_id=(select paid"+source+")"+family,
    "update charges set status='draft'"+family+" and billing_month='2026-08-01'",
    "update payments set amount=44"+family+" and amount=45",
    "update payments set office_note='החזר'"+family+" and amount=45",
    "update payment_invoices set status='refund'"+family+" and amount_agorot=4500",
    "update raw_occurrences set is_billable=true where lesson_id=(select lid"+source+") and occur_date='2026-11-15'",
    "update lesson_occurrence_exceptions set is_billable=true where id=(select eid"+source+")",
    "insert into charge_items(charge_id,parent_uid,source_id,amount_agorot) select related_charge_id,'bank',(select item"+source+"),-4500 from parent_credits"+family,
    "insert into lesson_notes_simple select lid,kid,'2026-10-03','הוחזר עבור 15/11','office'"+source
  ]){
    await query('savepoint conflict');
    await query(sql);
    assert.equal((await review('bank')).closingTotal,0,sql);
    await query('rollback to conflict');
  }
  await query("savepoint sibling17;insert into parent_credits(parent_uid,child_id,amount_agorot,reason) select p,sibling,4500,'לא ברור' from closing_cases where p='bank'");
  assert.equal((await review('bank')).closingTotal,4500);
  await query('rollback to sibling17');
  await query("savepoint change17;update payments set office_note='החזר' where parent_uid='bank' and amount=45");
  await reject(()=>finish(single),/הנתונים השתנו|אישור/);
  await query('rollback to change17');
  await query("update lesson_occurrence_exceptions set canceller_role='secretary' where id=(select eid"+source+")");
  assert.equal((await review('bank')).closingTotal,4500);
  await query('rollback to change17');
  for(const [plan,one] of [[single,true],[month,false]]){
    await query('savepoint replay17');
    assert.equal((await finish(plan,one)).remaining,0);
    await reject(()=>finish(plan,one),/הנתונים השתנו|אישור/);
    for(const mode of [true,false]) assert.equal((await review('bank',mode)).closingTotal,0);
    assert.deepEqual(await query("select amount_agorot,item_date::text from charge_items where parent_uid='bank'"),
      [{amount_agorot:-4500,item_date:'2026-11-15'}]);
    assert.equal((await audit())[0].disposition,'PRIOR_OFFSET');
    assert.deepEqual(await counts(),initial);
    await query('rollback to replay17');
  }
  await query('rollback to verified');
};
