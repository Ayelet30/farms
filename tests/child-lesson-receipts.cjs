// Isolated PostgreSQL, no network or tenant data.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { PGlite } = require('@electric-sql/pglite');
const sql = require('node:fs').readFileSync('sql/child-lesson-receipts.sql','utf8');

test('one scoped receipt read, no anonymous, wrong-role, wrong-tenant or sibling data', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  const id = n => '00000000-0000-0000-0000-' + String(n).padStart(12,'0');
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA bereshit_farm; CREATE SCHEMA bereshit_billing_private;
    GRANT USAGE ON SCHEMA bereshit_farm TO anon,authenticated;
    CREATE TABLE farms(id int,schema_name text);
    INSERT INTO farms VALUES(1,'bereshit_farm'),(2,'other');
    CREATE TABLE tenant_users(tenant_id int,uid text,is_active boolean,role_in_tenant text);
    INSERT INTO tenant_users VALUES(1,'office',true,'secretary'),(1,'office',true,'parent'),
      (2,'office',true,'secretary'),(1,'former',false,'secretary');
    SET search_path=bereshit_farm;
    CREATE TABLE children(child_uuid uuid,parent_uid text);
    INSERT INTO children VALUES('${id(1)}','family'),('${id(2)}','family');
    CREATE TABLE charges(id uuid,parent_uid text);
    INSERT INTO charges VALUES('${id(3)}','family');
    CREATE TABLE lesson_billing_items(id uuid,child_id uuid,charge_id uuid,lesson_id uuid,occur_date date,amount_agorot int);
    INSERT INTO lesson_billing_items VALUES
      ('${id(4)}','${id(1)}','${id(3)}','${id(6)}','2026-11-15',4500),
      ('${id(5)}','${id(2)}','${id(3)}','${id(7)}','2026-11-15',4500);
    SET search_path=bereshit_billing_private;
    CREATE TABLE reported_transfer(line_key text PRIMARY KEY,receipt_key text);
    INSERT INTO reported_transfer VALUES(encode(sha256(convert_to('${id(5)}','UTF8')),'hex'),'hidden');
    CREATE TABLE closing_transfer(item uuid,charge_id uuid,parent_uid text,child_id uuid,lesson_id uuid,
      occur_date date,amount_agorot int,receipt text,transferred date);
    INSERT INTO closing_transfer VALUES('${id(4)}','${id(3)}','family','${id(1)}','${id(6)}',
      '2026-11-15',2000,'hidden','2026-12-20');
    CREATE FUNCTION closing_lines(text) RETURNS SETOF jsonb LANGUAGE sql STABLE AS $$
      SELECT jsonb_build_object('source',id,'child',child_id,'prior',2500,'reason','check','note','hidden')
        FROM bereshit_farm.lesson_billing_items $$;
    RESET search_path;
  `);
  await db.exec(sql);
  await db.exec(sql);
  const read = async n => (await db.query('select bereshit_farm.child_lesson_receipts($1) as result',[id(n)])).rows[0].result;
  await db.exec('SET ROLE anon');
  const denied = { code: '42501' };
  await assert.rejects(read(1),denied);
  await db.exec('RESET ROLE; SET ROLE authenticated');
  for (const [sub,tenant_id,role_in_tenant] of [
    ['office',1,'parent'],['office',2,'secretary'],['former',1,'secretary'],['stranger',1,'secretary'],['office',1,'secretary']
  ]) {
    await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({role:'authenticated',sub,tenant_id,role_in_tenant})]);
    if (sub !== 'office' || tenant_id !== 1 || role_in_tenant !== 'secretary') await assert.rejects(read(1),denied);
  }
  await assert.rejects(db.query('select * from bereshit_billing_private.closing_transfer'),denied);
  await db.exec('BEGIN READ ONLY');
  const rows = await read(1);
  assert.equal(rows.length,1);
  assert.equal(rows[0].source,id(4));
  assert.equal(rows[0].prior,2500);
  assert.equal(rows[0].bankAmount,2000);
  assert.equal(rows[0].reason,'check');
  assert.ok(!JSON.stringify(rows).includes('hidden'));
  assert.equal((await read(2))[0].pending,true);
  await db.exec('COMMIT');
});
