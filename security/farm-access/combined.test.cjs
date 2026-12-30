// Local fixture only. No SQL from the exported catalog is evaluated here.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {PGlite}=require('@electric-sql/pglite');
const fs=require('node:fs'),path=require('node:path');
const {fixture,id}=require('./fixture.cjs');
const file=name=>fs.readFileSync(path.join(__dirname,name+'.sql'),'utf8');

test('receipt reader and control center through guard install, repeat and rollback',async t=>{
  const db=new PGlite();
  t.after(()=>db.close());
  // Give the first farm UUID keys as required by the real receipt adapter.
  const typed=fixture.replace('child_uuid int','child_uuid uuid')
    .replace("children values (1,'a','I','Active','x'),(2,",`children values ('${id(1)}','a','I','Active','x'),('${id(2)}',`)
    .replace('lessons(id int,child_id int','lessons(id int,child_id uuid')
    .replace("lessons values(1,1,'I','2026-01-01'),(2,2,",`lessons values(1,'${id(1)}','I','2026-01-01'),(2,'${id(2)}',`)
    .replace('lesson_attendance(lesson_id int,child_id int','lesson_attendance(lesson_id int,child_id uuid')
    .replace('lesson_notes_simple(lesson_id int,child_id int','lesson_notes_simple(lesson_id int,child_id uuid')
    .replace('table charges(parent_uid text)','table charges(id uuid,parent_uid text)')
    .replace('lesson_billing_items(id int,child_id int)','lesson_billing_items(id uuid,child_id uuid,lesson_id uuid,charge_id uuid,occur_date date,amount_agorot int)');
  await db.exec(typed);
  await db.exec(`
    create schema bereshit_billing_private;
    create table bereshit_billing_private.closing_transfer(item uuid,charge_id uuid,parent_uid text,
      child_id uuid,lesson_id uuid,occur_date date,amount_agorot int,receipt text,transferred date);
    create table bereshit_billing_private.reported_transfer(line_key text);
    insert into bereshit_farm.charges values('${id(3)}','a');
    insert into bereshit_farm.lesson_billing_items values
      ('${id(4)}','${id(1)}','${id(5)}','${id(3)}','2026-11-15',4500);
    insert into bereshit_billing_private.closing_transfer values
      ('${id(4)}','${id(3)}','a','${id(1)}','${id(5)}','2026-11-15',4500,'internal','2026-12-20');
    create function bereshit_billing_private.closing_lines(text) returns setof jsonb language sql stable
      as $$select jsonb_build_object('source',id,'child',child_id,'prior',0)
           from bereshit_farm.lesson_billing_items$$;
    grant select on bereshit_farm.children to authenticated;
  `);
  await db.exec(file('../../sql/control-center'));
  await db.exec(file('../../sql/child-lesson-receipts'));
  const read=async(role,tenant=0,sub='a')=>{
    await db.exec('begin read only; set local role authenticated;');
    try {
      await db.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({
        role:'authenticated',role_in_tenant:role,tenant_id:id(tenant),sub})]);
      return (await db.query('select bereshit_farm.child_lesson_receipts($1) as r',[id(1)])).rows[0].r;
    } finally {await db.exec('rollback');}
  };
  const expected=await read('secretary');
  assert.equal(expected.length,1);
  assert.equal(expected[0].bankAmount,4500);
  assert.ok(!JSON.stringify(expected).includes('internal'));
  for(const stage of ['install','install','rollback']){
    await db.exec(file(stage));
    assert.deepEqual(await read('secretary'),expected);
    for(const args of [['parent'],['instructor'],['secretary',1],['secretary',0,'inactive'],['secretary',0,'unknown']])
      await assert.rejects(read(...args),{code:'42501'});
    const {rows}=await db.query(`select
      has_schema_privilege('authenticated','bereshit_billing_private','usage') as private_usage,
      has_function_privilege('anon','bereshit_farm.child_lesson_receipts(uuid)','execute') as anonymous,
      has_function_privilege('authenticated','bereshit_farm.payroll_month_data(date)','execute') as direct_pay,
      has_function_privilege('service_role','bereshit_farm.payroll_month_data(date)','execute') as service_pay`);
    assert.deepEqual(rows,[{private_usage:false,anonymous:false,direct_pay:false,service_pay:true}]);
  }
});
