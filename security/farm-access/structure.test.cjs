const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { PGlite } = require('@electric-sql/pglite');
const {decode,compare,reconstruct,inspectPages,mergeReview} = require('./structure.cjs');
const {build} = require('./prepare-review.cjs');
const sql = fs.readFileSync(path.join(__dirname,'structure.sql'),'utf8');

test('PG17 catalog only, grants, isolation, pre-output masking, paging and drift', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`
    create role anon;
    create role authenticated;
    create role api_user;
    grant authenticated to api_user;
    create schema bereshit_farm;
    create schema bereshit_billing_private;
    create schema auth;
    create type bereshit_farm.state as enum ('חדש','done');
    create domain bereshit_farm.count_value as int check (value >= 0);
    create table bereshit_farm.parent(id int primary key);
    create table bereshit_farm.sample(
      id int generated always as identity primary key,
      parent_id int references bereshit_farm.parent(id),
      code text default 'Bearer demoDefaultMarker',
      state bereshit_farm.state not null default 'חדש',
      n bereshit_farm.count_value, derived int generated always as (n+1) stored);
    insert into bereshit_farm.sample(code) values('rowMarker');
    create index sample_idx on bereshit_farm.sample(n) where n>1;
    comment on table bereshit_farm.sample is 'commentMarker';
    alter table bereshit_farm.sample enable row level security;
    alter table bereshit_farm.sample force row level security;
    create policy sample_policy on bereshit_farm.sample for select to authenticated using (n > 0);
    create policy restricted_policy on bereshit_farm.sample for insert with check (code <> 'api_key=policyMarker');
    grant select(id) on bereshit_farm.sample to authenticated;
    grant usage on schema bereshit_farm to authenticated;
    alter default privileges in schema bereshit_farm grant select on tables to authenticated;
    create view bereshit_farm.safe_view with (security_invoker=true) as select id,n from bereshit_farm.sample;
    create view bereshit_farm.unsafe_view as select 'postgres://viewMarker@demo.invalid'::text;
    create function bereshit_farm.reader(n int) returns int language sql
      security definer set search_path=pg_catalog as $$select n + 1$$;
    revoke all on function bereshit_farm.reader(int) from public;
    grant execute on function bereshit_farm.reader(int) to authenticated;
    create function bereshit_farm.reader(n text) returns text language sql as $$select n$$;
    create procedure public.demo() language sql as $$select 1$$;
    create function bereshit_billing_private.tr() returns trigger language plpgsql as $$begin return new; end;$$;
    create trigger sample_tr before insert on bereshit_farm.sample for each row
      execute function bereshit_billing_private.tr();
    create table auth.users(id int);
    create trigger auth_tr before update on auth.users for each row
      execute function bereshit_billing_private.tr('argumentMarker');
    create function public.held() returns text language sql set app.ordinary='configMarker' as $$ select 'heldMarker' $$;
    create function public.has_token() returns text language sql as $$ select 'Bearer secretMarker' $$;
    create function public.office_role() returns boolean language sql as $$
      select current_setting('request.jwt.claims',true)::jsonb->>'role_in_tenant'='secretary' $$;
    create function public.secretary_report() returns text language sql as $$ select 'password=hiddenMarker' $$;
    create function public.has_contact() returns text language sql as $$ select 'mailMarker@example.invalid' $$;
    create function public.has_password() returns text language sql as $$ select 'password=dbMarker' $$;
    create function public.has_pem() returns text language sql as $$ select '-----BEGIN PRIVATE KEY-----pemMarker' $$;
    create function public.has_key() returns text language sql as $$ select 'sb_secret_credentialMarker' $$;
    create function public.has_id() returns text language sql as $$ select 'idMarker 050-1234567' $$;
    create function public.has_late() returns text language sql as $$ select 'lateMarker' /*${'א '.repeat(14000)} api_key=blocked */ $$;
    create table public.backup_12345678(x int);
    create table public.partitioned(i int) partition by range(i);
    create table public.leaf partition of public.partitioned for values from (1) to (10);
    create materialized view public.mv as select 1 as i;
    begin read only;
  `);
  const all = (await db.query(sql)).rows;
  const text = JSON.stringify(all);
  assert.equal(text.includes('Marker'),false,'private fixture marker reached output');
  const records = decode([all]);
  const supplemental = build(sql.replace(/\r/g,''));
  assert.equal(fs.readFileSync(path.join(__dirname,'structure-review.sql'),'utf8').replace(/\r/g,''),supplemental);
  const review = (await db.query(supplemental)).rows;
  assert.ok(!JSON.stringify(review).includes('Marker'));
  assert.throws(()=>mergeReview(records,'wrong',[review]),/Original export/);
  const merged=mergeReview(records,all[0].export_id,[review]);
  const masked=merged.find(r=>r.kind==='relation' && r.blocked==='metadata');
  assert.ok(masked && masked.meta===null && masked.body===null);
  assert.ok(!JSON.stringify(review).includes('backup_12345678'));
  assert.ok(records.find(r=>r.meta?.name==='office_role').blocked);
  assert.ok(merged.find(r=>r.meta?.name==='office_role').body);
  assert.ok(merged.find(r=>r.meta?.name==='secretary_report').blocked);
  const match = (kind,name) => records.find(r => r.kind === kind && r.meta?.name === name);
  const routine = match('routine','reader');
  assert.ok(routine.body.includes('CREATE OR REPLACE FUNCTION'));
  assert.deepEqual(routine.meta.search_path,['search_path=pg_catalog']);
  assert.ok(routine.acl.grants.some(g => g[2] === 'EXECUTE'));
  assert.ok(!routine.acl.grants.some(g => String(g[1]) === '0'));
  assert.equal(match('routine','has_token').body,null);
  assert.ok(match('routine','held').blocked);
  assert.equal(match('routine','demo').meta.kind,'p');
  assert.equal(match('trigger','auth_tr').blocked,'manual');
  assert.match(match('trigger','sample_tr').body,/CREATE TRIGGER/);
  assert.equal(match('policy','restricted_policy').body,null);
  assert.ok(match('policy','sample_policy').body);
  assert.equal(match('relation','sample').meta.force,true);
  assert.equal(match('relation','sample').meta.rls,true);
  assert.match(match('relation','safe_view').body,/SELECT/);
  assert.equal(match('relation','unsafe_view').body,null);
  assert.ok(records.some(r => r.kind === 'column' && r.meta.name === 'id' && r.acl));
  assert.ok(!match('relation','users'));
  const result = compare(records,[{kind:'routine',schema_name:'bereshit_farm',
    object_name:'reader(n integer)',info:'{"definer":true}'}]);
  for (const kind of ['default_acl','membership','type','partition_bound','index','constraint','dependencies','sequence'])
    assert.ok(result.kinds[kind],kind);
  assert.equal(result.priorDefinersWithoutBody,0);
  assert.equal(result.missingGrantRoles,0);
  assert.equal(result.columnsMissingParent,0);
  assert.equal(result.unresolved,0);
  const {nodes} = reconstruct(records);
  const trigger = match('trigger','sample_tr');
  assert.ok(nodes.get('pg_trigger/'+trigger.id).out.some(e=>e.target==='pg_proc/'+match('routine','tr').id));
  assert.ok(nodes.get('pg_class/'+match('relation','sample').id).incoming.some(e=>e.source.startsWith('pg_rewrite/')));
  const page = n => db.query(sql.replace('1::int AS page_no',n+'::int AS page_no')
    .replace('60::int AS chunks_per_page','1::int AS chunks_per_page')
    .replace('24000::int AS chunk_chars','12000::int AS chunk_chars')).then(r=>r.rows);
  const pages = [await page(1)];
  for(let n=2; n<=pages[0][0].page_count; n++) pages.push(await page(n));
  assert.ok(pages.length>1);
  assert.deepEqual(inspectPages(pages.slice(1)).missingPages,[1]);
  assert.equal(inspectPages(pages).suspiciousFragments,0);
  const sample=s=>inspectPages([[{...all[0],total_chunks:1,page_count:1,
    payload:'>'+JSON.stringify(['routine','pg_proc',1,0,{},s,null,null])}]]).suspiciousFragments;
  assert.equal(sample('draft_token = gen_random_uuid(), old_token=NULL, draft_token::text'),0);
  assert.equal(sample("draft_token := 'demoMarker'"),1);
  assert.equal(sample("token='nullValue'"),1);
  const split = structuredClone(pages);
  split[0][0].payload += '\nBearer ';
  split[1][0].payload = '>testOnlyIndicator\n' + split[1][0].payload.slice(1);
  assert.ok(inspectPages(split).suspiciousFragments > 0);
  assert.deepEqual(decode(pages.slice().reverse()),records);
  assert.throws(()=>decode(pages.slice(1)));
  const broken = structuredClone(pages);
  broken[0][0].payload += 'x';
  assert.throws(()=>decode(broken),/Truncated/);
  broken[0][0].export_id = '0'.repeat(64);
  assert.throws(()=>decode(broken),/Mixed/);
  await db.exec('rollback');
});
