'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {PGlite,read}=require('./local-definitions.cjs');
const {hash,policy}=require('./audit-candidates.cjs');
const {build}=require('./audit-query.cjs');
const {validate}=require('./complete-audit.cjs');

test('single read-only audit matches exact DDL, distinguishes settings and ACL drift, hides source and withheld values',async t=>{
  const db=new PGlite();
  t.after(()=>db.close());
  await db.exec(`create role anon;create role authenticated;
    create table public.demo(id int);create policy demo_policy on public.demo for select to authenticated using(id>0);
    create function public.probe() returns text language sql stable as $$ select 'secret_canary_123456789' $$;
    create function public.probe(int) returns text language sql stable as $$select 'other'$$;
    create view public.demo_view as select id from public.demo;`);
  const query=async sql=>(await db.query(sql)).rows;
  const [base]=await query(read('security/farm-access/structure.sql'));
  const [review]=await query(read('security/farm-access/structure-review.sql'));
  const [fn]=await query("select oid,pg_get_functiondef(oid) ddl from pg_proc where oid='public.probe()'::regprocedure");
  const [pol]=await query('select p.oid,'+policy+' ddl from pg_policy p join pg_class c on c.oid=p.polrelid join pg_namespace n on n.oid=c.relnamespace');
  const [view]=await query("select 'public.demo_view'::regclass::oid oid");
  const gaps=[['routine','pg_proc',fn],['policy','pg_policy',pol]].map(([kind,cls,row])=>({
    kind,cls,id:String(row.oid),sub:0,meta:{},versions:new Map([[hash(row.ddl),{source:'fixture'}]])
  }));
  const data={original:base.export_id,supplement:review.export_id,gaps,
    records:[{kind:'relation',meta:{s:'public',name:'demo_view'},id:view.oid,body:'new'}],
    catalog:Array(33).fill({kind:'v',schema_name:'public',object_name:'demo_view',definition:'old'})};
  const {query:sql,batch}=build(data,{relations:data.records,slots:[{id:fn.oid}],core:[{id:fn.oid}]});
  assert(!sql.includes('secret_canary'));
  const audit=async()=>{
    await db.exec('begin read only');
    try{
      const rows=await query(sql);
      assert(!JSON.stringify(rows).includes('canary'));
      assert(!JSON.stringify(rows).includes(hash(fn.ddl)));
      return rows;
    }finally{await db.exec('rollback');}
  };
  const initial=await audit();
  assert(initial.every(r=>r.base_ok&&r.review_ok&&r.found&&Number(r.exact_version)===1));
  const inputs=initial.map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,String(v)])));
  validate(gaps,batch,inputs);
  assert(gaps.every(g=>g.result==='drift-review')); // tiny fixture cannot meet 151/17/13
  for(const r of inputs)for(const k of ['relation_shape_ok','slot_shape_ok','core_count_ok'])r[k]='true';
  validate(gaps,batch,inputs);
  assert(gaps.every(g=>g.result==='exact-ddl-only'));
  assert.throws(()=>validate(gaps,batch,[inputs[0],inputs[0]]));
  assert.throws(()=>validate(gaps,batch,inputs.slice(1)));
  assert.throws(()=>validate(gaps,'wrong',inputs));
  await db.exec('revoke execute on function public.probe() from public');
  const [acl]=await audit();
  assert(!acl.base_ok&&Number(acl.exact_version)===1&&!acl.anon_execute);
  await db.exec('alter function public.probe() volatile;alter policy demo_policy on public.demo using(id>1)');
  assert((await audit()).every(r=>Number(r.exact_version)===0));
});
