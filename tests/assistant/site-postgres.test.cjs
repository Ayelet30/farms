const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs');
const {database}=require('./database.cjs');

test('metadata probes parse read-only, expose missing schemas and flag demo-only service role access',async t=>{
 const {db,close}=await database(async()=>({uid:'office'}));
 t.after(close);
 const sql=fs.readFileSync('docs/smart-ai-pilot/verify-readonly.sql','utf8');
 await db.query('BEGIN READ ONLY');
 try{
  const missing=await db.query(sql);
  assert.ok(missing.every(x=>x.command==='SELECT'));
  assert.ok(missing[0].rows.filter(x=>x.ns==='bereshit_farm').every(x=>x.relkind===null));
  const results=await db.query(sql.replaceAll('bereshit_farm','demo_0').replace('<FIREBASE_UID>','office'));
  assert.ok(results.every(x=>x.command==='SELECT'));
  const [tables,rpc,,,,,account]=results;
  assert.equal(tables.rows.length,22);
  assert.deepEqual(tables.rows.flatMap(table=>Object.keys(table.expected).filter(field=>!table.expected[field].present).map(field=>table.rel+'.'+field)),[]);
  assert.ok(tables.rows.find(x=>x.rel==='farm_settings').rls);
  assert.equal(tables.rows.find(x=>x.rel==='tenant_users').readable,false);
  assert.equal(rpc.rows.find(x=>x.ns==='public').auth_execute,false);
  assert.equal(account.rows[0].matching_memberships,'1');
 }finally{await db.query('ROLLBACK')}
});
