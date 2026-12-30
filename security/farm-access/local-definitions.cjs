// Offline only. Never pass CSV, historical blobs or database source to exec().
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {PGlite} = require('@electric-sql/pglite');
const {farms,id} = require('./fixture.cjs');
const read = file => fs.readFileSync(path.resolve(__dirname,'../..',file),'utf8').replaceAll('\r','');
const fixture = (file, marker) => {
  const part = read('tests/bereshit-'+file+'.cjs').split(marker+'`');
  assert.equal(part.length,2);
  const sql = part[1].split('`')[0];
  assert(!sql.includes('$'+'{'));
  return sql;
};
const release = n => {
  const dir = 'sql/bereshit-december/';
  const files = fs.readdirSync(path.resolve(__dirname,'../..',dir)).filter(f=>f.startsWith(String(n).padStart(2,'0')+'-'));
  assert.equal(files.length,1);
  return read(dir+files[0]);
};
async function december(db, capture) {
  await db.exec(fixture('monthly-billing.test','const schema = ')+fixture('approved-collection.test','const extra=')+
    'set search_path=bereshit_farm,pg_catalog;'+read('tests/bereshit-retro-plans.test.cjs')
      .split('-- Baseline indexes.')[1].split('`')[0].replace(/^[^\n]+/,''));
  for (const n of [1,2,3,4,5,6,7,8,10,11,12,13,14,15,16,17]) {
    await db.exec('set search_path=bereshit_farm,pg_catalog');
    if(n===8) await db.exec(read('tests/bereshit-retro-plans.fixture.sql'));
    if(n===14) await db.exec('create table lesson_notes_simple'+read('tests/bereshit-invoice-safety.cjs').split('await query(`create table lesson_notes_simple')[1].split('`')[0]+fixture('invoice-safety','const columns='));
    await db.exec(release(n));
    if(n===17) {
      await db.exec(release(n));
      const result = (await db.query(releaseCheck())).rows;
      assert.equal(result[0].offsets_17,true);
    }
    await capture(db,'december-'+n);
  }
}
const releaseCheck=()=>read('sql/bereshit-december/verify-closing.select.sql').trim().replace(/;$/,'');
async function applications(db,capture) {
  // Synthetic IDs only. Exercise the installer template on the existing template schema too.
  await db.exec(`create role anon;create role authenticated;create role service_role;
    create schema auth; create function auth.jwt() returns jsonb language sql stable
      as $$select current_setting('request.jwt.claims',true)::jsonb$$;
    create table public.farms(schema_name text,id uuid);
    create table public.users(uid text,email text);
    create table public.tenant_users(tenant_id uuid,uid text,role_in_tenant text,is_active boolean);`);
  for(const [i,s] of farms.entries()) {
    await db.exec(`create schema ${s}; set search_path=${s},pg_temp;
      insert into public.farms values('${s}','${id(i)}');
      create table children(child_uuid uuid primary key,first_name text,last_name text,status text,parent_uid text);
      create table instructors(uid text primary key,first_name text,last_name text,status text);
      create table child_documents(id uuid primary key,child_id uuid,file_url text,bucket text,file_path text,created_at timestamptz);
      reset search_path;`);
  }
  const sql=read('sql/install-intakes-all-farms.sql')
    .replace('apply_changes boolean := false','apply_changes boolean := true')
    .replace("schema_name is distinct from 'moacha_atarim_app'","schema_name <> 'toranto_farm'");
  const results=(await db.exec(sql)).find(x=>x.rows.length)?.rows;
  assert.equal(results?.length,4);
  for(const row of results) if(row.result!=='INSTALLED')throw Error(row.details);
  await capture(db,'intakes');
  await db.exec(read('sql/fix-intake-template-publish.sql'));
  await db.exec(read('sql/secretary-children-page.sql'));
  await capture(db,'intake-fix-and-children');
  const template=read('sql/install-management-dashboard.sql').split('$dashboard$')[1];
  for(const withAdmin of [false,true]){
    for(const [i,s] of farms.slice(0,4).entries()){
      const check=withAdmin?'exists (select 1 from '+s+'.admin a where a.uid = v_uid)':'false';
      await db.exec(template.replace('CREATE FUNCTION','CREATE OR REPLACE FUNCTION').replaceAll('__farm__',s)
        .replaceAll('__tenant__',"'"+id(i)+"'").replaceAll('__admin_check__',check));
    }
    await capture(db,withAdmin?'dashboard-admin':'dashboard-no-admin');
  }
  // 09 has an independent preflight. Compile only this function, never replay its installation.
  const move=release(9).match(/CREATE FUNCTION bereshit_schedule_private\.move_checked\([\s\S]+?\$\$;/)[0];
  await db.exec('create schema bereshit_schedule_private;set check_function_bodies=off;'+move+'reset check_function_bodies;');
  await capture(db,'december-9-function');
}
module.exports={december,applications,read,release,PGlite,farms,id};
