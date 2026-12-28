// Offline PostgreSQL (PGlite 0.3.14). No network, user data or real credentials.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { PGlite } = require('@electric-sql/pglite');
const db = new PGlite();
const migration = readFileSync(join(__dirname,'../sql/secretary-children-page.sql'),'utf8');
const uuid = n => '00000000-0000-0000-0000-'+String(n).padStart(12,'0');
const fields = ['first_name','last_name','gov_id','status','parent_status'];
const pageSql = 'select farm_a.secretary_children_page($1::jsonb) as page';
const request = (filters={},extra={}) => ({fields,filters,today:'2026-12-28',...extra});
const page = async (filters,extra) => (await db.query(pageSql,[request(filters,extra)])).rows[0].page;
const login = async (tenant_id='a',role_in_tenant='secretary',sub='user') =>
  db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({tenant_id,role_in_tenant,sub})]);
const schema = `
  create role authenticated;
  create role anon;
  create table public.farms(id text,schema_name text);
  create table public.tenant_users(tenant_id text,uid text,role_in_tenant text,is_active boolean);
  insert into public.farms values ('a','farm_a'),('b','farm_b');
  insert into public.tenant_users values ('a','user','secretary',true),('b','user','secretary',true);
  grant select on public.tenant_users to authenticated;
  create schema farm_a;
  create schema farm_b;
  set search_path=farm_a,public;
  create table children(child_uuid uuid primary key, first_name text,last_name text,gov_id text,status text,
    parent_uid text,gender text,funding_source_id text,birth_date date,created_at timestamptz,updated_at timestamptz,
    deletion_note text,scheduled_deletion_at date,deletion_requested_at date);
  create table parents(uid text primary key,first_name text,last_name text,phone text,email text);
  create table instructors(id_number text,first_name text,last_name text);
  create table child_terms_signatures(child_id uuid,signed_pdf_bucket text,signed_pdf_path text,created_at timestamptz);
  create table child_documents(id serial,child_id uuid,document_type text,document_name text);
  create table lessons(id serial primary key, child_id uuid,instructor_id text,lesson_type text,day_of_week text,
    anchor_week_start date,series_end_date date,is_open_ended boolean,status text,payment_plan_id text,
    payment_docs_url text,payment_docs_history jsonb);
  create table payment_plans(id text primary key,name text,require_docs_at_booking boolean,required_docs text[]);
  create table lesson_payment_plan_periods(id serial,lesson_id integer,payment_plan_id text,effective_from date,created_at timestamptz);
  create table funding_sources(id text,name text);
  create table farm_b.children(like children);
  grant usage on schema farm_a,farm_b to authenticated;
  grant select on all tables in schema farm_a,farm_b to authenticated;
  insert into children
    select lpad(i::text,32,'0')::uuid,'ילד'||lpad(((i+1)/2)::text,4,'0'),'בדיקה','7'||lpad(i::text,8,'0'),
      case when i%11=0 then 'PendingApproval' when i%7=0 then 'Deleted' else 'Active' end,
      case when i%13<>0 then 'p'||((i+1)/2) end,'זכר','fund',date '2017-07-07','2025-02-01','2025-03-02'
    from generate_series(1,500) i;
  insert into children(child_uuid,first_name) values ('${uuid(999)}','invisible');
  alter table children enable row level security;
  create policy visible on children for select to authenticated using (child_uuid<>'${uuid(999)}');
  insert into parents select 'p'||i,'הורה'||i,'משפחה','050'||i,i||'@example.test' from generate_series(1,250)i;
  insert into instructors values('t','מדריך','אחד');
  insert into payment_plans values ('base','רגיל',true,array['referral']),('new','שני',false,null);
  insert into funding_sources values('fund','דוגמה');
  insert into lessons(child_id,instructor_id,lesson_type,day_of_week,anchor_week_start,status,payment_plan_id)
    select '${uuid(500)}','t','סידרה','ראשון','2026-12-20','אושר','base';
  insert into lesson_payment_plan_periods(lesson_id,payment_plan_id,effective_from)
    values (1,'new','2026-12-01'),(1,'base','2027-01-01');
  insert into child_terms_signatures values ('${uuid(500)}','bucket','path','2025-04-01'),('${uuid(500)}','bucket','path','2026-12-24');
  insert into child_documents(child_id,document_type) values ('${uuid(500)}','INTAKE');
  create function secretary_intake_overview() returns jsonb language sql stable as $$
    select jsonb_build_object('rows',jsonb_agg(jsonb_build_object('childId',child_uuid,'name',first_name,
      'id',case when child_uuid='${uuid(499)}' then 1 end,'status','COMPLETED'))) from farm_a.children
  $$;
`;
before(async()=>{
  await db.exec(schema);
  await db.exec(migration);
  await db.exec(migration);
  await db.exec('set role authenticated');
  await login();
});
after(()=>db.close());
test('visible counts, stable pairs, pages, picker, and neighbours across a boundary',async()=>{
  const first=await page();
  assert.equal(first.count,500);
  assert.equal(first.rows.length,25);
  assert.equal(first.stats.withoutParent,38);
  assert.equal(first.stats.total,500);
  assert.ok(!('birth_date' in first.rows[0]));
  for(const size of [25,50,100]) {
    const all=[];
    for(let i=1;i<=500/size;i++) all.push(...(await page({},{size,page:i})).rows.map(r=>r.child_uuid));
    assert.deepEqual(all,Array.from({length:500},(_,i)=>uuid(i+1)));
  }
  const nav=await page({},{action:'navigate',id:uuid(25)});
  assert.equal(nav.index,24);
  assert.equal(nav.next,uuid(26));
  assert.equal((await page({search:'ילד0250'},{action:'picker',id:uuid(500)})).rows[0].child_uuid,uuid(499));
  assert.equal((await page({search:'700000500'})).rows[0].child_uuid,uuid(500));
  assert.equal((await page({search:'7000 00500',mode:'id'})).rows[0].child_uuid,uuid(500));
  assert.equal((await page({search:'%'})).count,0);
  assert.equal((await page({},{action:'options'})).types[0],'סידרה');
});
test('tenant, role, revoked membership, and RLS',async()=>{
  for(const args of [['b'],['a','instructor'],['a','parent'],['a','secretary','gone']]) {
    await login(...args);
    await assert.rejects(page(),{code:'42501'});
  }
  await login();
  assert.equal((await page({search:'invisible'})).count,0);
  await assert.rejects(page({},{size:1000}),{code:'22023'});
});
test('intersection, latest signature, active series, referrals, plan period, digital/scanned intake',async()=>{
  const filters={status:'active',parent:'withParent',parentSearch:'250@example.test',gender:'זכר',
    healthFundId:'fund',birthFrom:'2017-07-07',birthTo:'2017-07-07',entryFrom:'2025-01-01',entryTo:'2025-03-01',
    terms:'signed',termsFrom:'2026-01-01',intake:'exists',instructorIds:['t'],lessonDay:'ראשון',
    lessonFrom:'2026-12-19',lessonTo:'2026-12-20',lessonType:'סידרה',series:'active',referral:'missing',
    missingDocs:'missing',paymentPlanId:'new'};
  assert.deepEqual((await page(filters)).rows.map(r=>r.child_uuid),[uuid(500)]);
  for(const override of [{termsTo:'2026-12-01'},{instructorIds:[]},{lessonTo:'2026-12-19'},
    {series:'none'},{missingDocs:'complete'},{paymentPlanId:'base'},{referral:'exists'},{intake:'missing'}])
    assert.equal((await page({...filters,...override})).count,0);
  assert.equal((await page({intake:'exists'})).count,2);
  assert.equal((await page({intake:'missing'})).count,498);
  assert.equal((await page({},{action:'digital',id:uuid(499)})).exists,true);
  assert.equal((await page({series:'none',missingDocs:'complete'})).count,499);
  const emails=await page(filters,{action:'email'});
  assert.equal(emails.rows[0].email,'250@example.test');
  assert.equal((await page(filters,{action:'export'})).rows[0].child_uuid,uuid(500));
});

test('old filter predicates and ordered server IDs agree across every page',async()=>{
  const all=(await db.query('select * from children order by first_name,last_name,child_uuid')).rows;
  const cases=[
    [{status:'active'},c=>c.status.toLowerCase()==='active'],
    [{status:'inactive'},c=>['inactive','deleted'].includes(c.status.toLowerCase())],
    [{status:'pending'},c=>c.status.toLowerCase().includes('pending')],
    [{parent:'withoutParent'},c=>!c.parent_uid],
    [{search:'ילד01',parent:'withParent'},c=>!!c.parent_uid && (c.first_name+' '+c.last_name).includes('ילד01')],
    [{search:'7000003',mode:'id'},c=>c.gov_id.startsWith('7000003')],
    [{search:'7000003',status:'active'},c=>c.gov_id.startsWith('7000003') && c.status==='Active'],
    [{series:'none',terms:'missing',intake:'missing'},c=>![uuid(499),uuid(500)].includes(c.child_uuid)],
    [{series:'active',instructorIds:['t'],lessonDay:'ראשון',referral:'missing'},c=>c.child_uuid===uuid(500)],
    [{intake:'exists',missingDocs:'complete'},c=>c.child_uuid===uuid(499)],
    [{termsFrom:'2026-01-01',termsTo:'2026-12-31',healthFundId:'fund'},c=>c.child_uuid===uuid(500)],
  ];
  for(const [filters,predicate] of cases) {
    const expected=all.filter(predicate).map(c=>c.child_uuid);
    const actual=[];
    for(let i=1;i<=Math.max(1,Math.ceil(expected.length/100));i++) {
      const data=await page(filters,{page:i,size:100});
      assert.equal(data.count,expected.length,JSON.stringify(filters));
      actual.push(...data.rows.map(c=>c.child_uuid));
    }
    assert.deepEqual(actual,expected,JSON.stringify(filters));
  }
});

test('expired duplicated URL, mixed referrals, pending, updates and additions',async()=>{
  await db.exec(`
    reset role;
    update lessons set payment_docs_url='old',payment_docs_history='[{"url":"old","validUntil":"2026-12-27"}]';
    insert into lessons(child_id,instructor_id,lesson_type,day_of_week,anchor_week_start,status,payment_docs_url)
      values ('${uuid(500)}','legacy','series','ראשון','2026-10-11','approved','valid'),
             ('${uuid(500)}','future','סדרה','שלישי','2026-12-27','אושר',null);
    set role authenticated;`);
  for (const referral of ['exists','missing']) assert.equal((await page({referral})).count,1);
  assert.equal((await page({series:'active',instructorIds:['future']})).count,0);
  assert.equal((await page({instructorIds:['future'],lessonDay:'ראשון'})).count,1);
  assert.equal((await page({status:'pending'})).count,45);
  const count = (await page({status:'active'})).count;
  await db.exec(`reset role;
    update children set status='Inactive' where child_uuid='${uuid(500)}';
    insert into children(child_uuid,first_name,status) values ('${uuid(800)}','added','Active');
    set role authenticated;`);
  assert.equal((await page({status:'active'})).count,count);
  assert.equal((await page({status:'inactive',search:'700000500'})).count,1);
  assert.equal((await page({status:'active',search:'added'})).count,1);
  await db.exec(`reset role;
    delete from children where child_uuid='${uuid(800)}';
    update children set status='Active' where child_uuid='${uuid(500)}';
    truncate lessons,child_documents;
    insert into lessons(child_id,instructor_id,lesson_type,day_of_week,anchor_week_start,status,payment_plan_id,payment_docs_history)
      select child_uuid,'t','סידרה','ראשון','2026-10-11','אושר','base','[]' from children cross join generate_series(1,3);
    insert into child_documents(child_id,document_type,document_name)
      select child_uuid,'OTHER','מסמך' from children cross join generate_series(1,2);
    analyze children; analyze lessons; analyze child_documents; analyze parents;
    set role authenticated;`);
});

test('EXPLAIN ANALYZE and loopback transport comparison',async()=>{
  const childSql='select * from farm_a.children order by first_name,last_name,child_uuid limit 100 offset $1';
  const lessonSql=`select l.id,l.child_id,l.instructor_id,l.lesson_type,l.day_of_week,l.anchor_week_start,
    l.series_end_date,l.is_open_ended,l.status,l.payment_docs_history,l.payment_docs_url, json_build_object('required_docs',p.required_docs,
    'require_docs_at_booking',p.require_docs_at_booking) payment_plans
    from farm_a.lessons l left join farm_a.payment_plans p on p.id=l.payment_plan_id
    where l.child_id=any($1::uuid[]) order by l.id limit 100 offset $2`;
  const docsSql='select * from farm_a.child_documents where child_id=any($1::uuid[]) order by id limit 100 offset $2';
  const active = {status:'active',mode:'name'};
  const payload=request(active);
  for(const [name,sql,params] of [
    ['children100',childSql,[0]], ['lessons100',lessonSql,[Array.from({length:100},(_,i)=>uuid(i+1)),0]],
    ['directory',pageSql,[payload]],['advanced',pageSql,[request({...active,series:'active',referral:'missing',instructorIds:['t']})]],
  ]) {
    const plan=(await db.query('explain (analyze, buffers, format json) '+sql,params)).rows[0]['QUERY PLAN'][0];
    console.log('EXPLAIN', name, plan['Execution Time'],'ms',plan.Plan['Shared Hit Blocks'],'hits');
  }

  // HTTP response bodies are uncompressed JSON. Only predefined requests run on this in-memory database.
  const {createServer} = require('node:http');
  const jobs = new Map();
  let serial = 0;
  const server=createServer(async(req,res)=>{
    const job=jobs.get(req.url);
    if(!job) { res.writeHead(404).end(); return; }
    jobs.delete(req.url);
    try {
      const rows=(await db.query(job.sql,job.params)).rows;
      res.setHeader('Content-Type','application/json');
      res.end(JSON.stringify(job.scalar ? rows[0].page : rows));
    } catch { res.writeHead(500).end(); }
  });
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port;
  async function measure(legacy) {
    let bytes=0,requests=0;
    const read=async(sql,params=[],scalar=false)=>{
      const path='/'+(++serial);
      jobs.set(path,{sql,params,scalar});
      const response=await fetch(url+path);
      assert.ok(response.ok);
      const body=await response.text();
      requests++;
      bytes+=Buffer.byteLength(body);
      return JSON.parse(body);
    };
    const start=performance.now();
    let count;
    if (legacy) {
      await read('select id,name from funding_sources');
      await read('select id,name from payment_plans');
      const children=[];
      for(;;) {
        const batch=await read(childSql,[children.length]);
        children.push(...batch);
        if(batch.length<100) break;
      }
      await read('select uid,first_name,last_name,email from parents where uid=any($1::text[])',
        [[...new Set(children.map(c=>c.parent_uid).filter(Boolean))]]);
      await read('select id_number,first_name,last_name from instructors');
      await read('select * from child_terms_signatures where child_id=any($1::uuid[])',[children.map(c=>c.child_uuid)]);
      for(const sql of [docsSql,lessonSql]) {
        if(sql===lessonSql) await read('select secretary_intake_overview() as page',[],true);
        for(let i=0;i<children.length;i+=100) {
          const ids=children.slice(i,i+100).map(c=>c.child_uuid);
          for(let offset=0;;offset+=100) if((await read(sql,[ids,offset])).length<100) break;
        }
      }
      count=children.filter(c=>c.status==='Active').length;
    } else {
      const data=await read(pageSql,[payload],true);
      count=data.count;
      assert.equal(data.rows.length,25);
    }
    return {count,requests,bytes,ms:Math.round((performance.now()-start)*10)/10};
  }
  try {
    await measure(false);
    const samples=[];
    for(let i=0;i<5;i++) {
      const old=await measure(true), current=await measure(false);
      assert.equal(current.count,old.count);
      assert.equal(current.requests,1);
      assert.ok(current.bytes<old.bytes/10);
      samples.push([old,current]);
    }
    for(const idx of [0,1]) console.log(idx?'NEW':'OLD',samples.map(s=>s[idx]).sort((a,b)=>a.ms-b.ms)[2]);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
