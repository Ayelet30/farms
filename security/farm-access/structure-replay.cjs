// Offline PGlite only. Accept exactly reviewed templates per schema.
// No unreviewed definition, identifier, policy expression or GRANT is executed.
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {PGlite}=require('@electric-sql/pglite');
const {fixture,farms,id}=require('./fixture.cjs');
const sql=name=>fs.readFileSync(__dirname+'/'+name+'.sql','utf8');
const approved=new Map([
  ['instructor_completed_ids','032b90df8daa40c9e015ff9e909fb6ad9746142380a8c00554b2821c41241fd2'],
  ['instructor_intake_queue','af967f035373742a82fa2390b80c7683720c4e6aea19f126971b21849beebf05'],
  ['my_completed_intakes','c459788e59cc4e79b579b895391065637f49ab2f0f8d971f17589cd7982a530e'],
  ['my_instructor_intakes','dbac71707783af2606f45b82833159fd8fdb276b49f06355344a086b21246d1b'],
  ['get_public_riding_slots','1777b8a9aa578ffa098b0ce2e94b093ea5df92b2ae0c435620e830c7a60096fa']
]);
const active=farms.slice(0,4);
const hash=s=>crypto.createHash('sha256').update(s,'utf8').digest('hex');

async function replay(records,extra){
  const db=new PGlite();
  const reviewed=[];
  for (const s of active) for(const [name,digest] of approved){
    const rows=records.filter(r=>r.kind==='routine'&&r.meta?.s===s&&r.meta.name===name);
    assert.equal(rows.length,1);
    const body=rows[0].body?.replace(/\r/g,'').trim();
    assert.ok(body,'Required reviewed body missing');
    const template=body.replaceAll(s,'fixture');
    assert.ok(hash(template)===digest && template.replaceAll('fixture',s)===body,'Template changed. Review offline.');
    reviewed.push(body);
  }
  assert.equal(reviewed.length,20);
  const create=fixture
    .replace('lesson_billing_items(id int','lesson_billing_items(id uuid')
    .replaceAll('child_uuid int','child_uuid uuid').replaceAll('child_id int','child_id uuid')
    .replaceAll('lesson_id int','lesson_id uuid').replaceAll('lessons(id int','lessons(id uuid')
    .replaceAll("children values (1,'a','I','Active','x'),(2,",`children values ('${id(0)}','a','I','Active','x'),('${id(1)}',`)
    .replaceAll("lessons values(1,1,'I','2026-01-01'),(2,2,",`lessons values('${id(4)}','${id(0)}','I','2026-01-01'),('${id(5)}','${id(1)}',`)
    .replaceAll('riding_types(id int)','riding_types(id uuid)').replaceAll('riding_types values(1)',`riding_types values('${id(8)}')`)
    .replaceAll("charge_items values('a',1,11,'prior_month_lesson_credit',-4500),('b',2,",`charge_items values('a','${id(0)}',11,'prior_month_lesson_credit',-4500),('b','${id(1)}',`)
    .replaceAll('create view lessons_occurrences as', "alter table lessons add is_cancellation boolean default false,add status text default 'open'; create view lessons_occurrences as")
    .replaceAll('lesson_id,child_id,instructor_id,occur_date from lessons;',`lesson_id,child_id,instructor_id,occur_date,
       time '10:00' start_time,time '10:30' end_time,status,is_cancellation from lessons;`);
  async function call(i,user,role,query,tenant=i,update=''){
    if(update)await db.exec('begin; set local search_path='+active[i]+',public;'+update+';set local role authenticated;');
    else await db.exec('begin read only;set local role authenticated;');
    try{
      await db.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({
        role:'authenticated',role_in_tenant:role,tenant_id:id(tenant),sub:user})]);
      return (await db.query(query)).rows;
    }finally{await db.exec('rollback');}
  }
  try{
    await db.exec(create.replaceAll('2026-01-01','2032-01-01'));
    await db.exec(`create schema auth;
      create function auth.jwt() returns jsonb language sql stable as $$
        select current_setting('request.jwt.claims',true)::jsonb $$;`);
    // Match the trusted local fixtures to the catalog grants before adding private helpers.
    await require('./catalog-replay.cjs').applyGrants({query:async(q,a)=>{
      if(!a && q.includes(';'))return (await db.exec(q)).at(-1);
      return db.query(q,a);
    }},extra);
    for(const s of active){
      await db.exec(`set search_path=${s},public;
        alter table children add first_name text,add last_name text;
        update instructors set status='Active';
        alter table lessons add capacity int default 2,add current_booked int default 1,
          add appointment_kind text default 'non_therapy',
          add riding_type_id uuid default '${id(8)}';
        create table child_intakes(id uuid,child_id uuid,instructor_form_version int,created_at timestamptz,
          assigned_instructor_uid text,status text);
        create table intake_responses(intake_id uuid,section text,status text,draft_token text,submitted_at timestamptz,filled_by_uid text);
        insert into child_intakes values
          ('${id(2)}','${id(0)}',1,now(),'a','WAITING_INSTRUCTOR'),('${id(3)}','${id(1)}',1,now(),'b','IN_PROGRESS'),
          ('${id(6)}','${id(0)}',1,now(),'a','COMPLETED'),('${id(7)}','${id(1)}',1,now(),'b','COMPLETED');
        insert into intake_responses select id,case when status='COMPLETED' then 'INSTRUCTOR' else 'PARENT' end,
          'SUBMITTED',null,now(),assigned_instructor_uid from child_intakes;
        reset search_path;`);
    }
    for(const ddl of reviewed)await db.exec(ddl+';');
    for(const s of active)await db.exec(`revoke all on function ${s}.instructor_completed_ids(),${s}.instructor_intake_queue()
      from public,anon,authenticated;`);
    const matrix=async()=>{
      const results=[];
      let tested=0;
      for(const [i,s] of active.entries()){
        for(const [method,offset] of [['my_instructor_intakes',2],['my_completed_intakes',6]]){
          const q='select '+s+'.'+method+'() result';
          for(const [user,role,tenant,want] of [['a','instructor',i,id(offset)],['b','instructor',i,id(offset+1)],
            ['a','parent',i],['a','secretary',i],['a','instructor',(i+1)%4],['inactive','instructor',i]]){
            const [row]=await call(i,user,role,q,tenant);
            assert.deepEqual(row.result.map(r=>r.id),want?[want]:[]);
            tested++;
          }
        }
        const slots=`select to_jsonb(x) as slot from ${s}.get_public_riding_slots('${id(8)}','2032-01-01','2032-01-02') x order by 1`;
        const counts=[];
        for(const role of ['parent','secretary']) counts.push(await call(i,'a',role,slots));
        results.push(counts);
      }
      console.log('Intake comparisons',tested,'slot counts [parent, staff]',JSON.stringify(results.map(pair=>pair.map(r=>r.length))));
      return results;
    };
    const slots=require('./slots-replay.cjs');
    const routines=await slots.setup(db,records);
    const receipts=await require('./receipts-replay.cjs').setup(db,call);
    const receiptBefore=await receipts();
    const workflows=async guarded=>{
      const rows=[];
      for(const [i,s] of active.entries()){
        for(const view of ['claims_clalit_occurrences_v','claims_lessons_clalit_v','claims_lessons_maccabi_v','claims_lessons_meuhedet_v']){
          const q='select * from '+s+'.'+view+' order by 1';
          const staff=await call(i,'a','secretary',q);
          assert.equal(staff.length,1);
          assert.deepEqual(await call(i,'m','manager',q),staff);
          if(guarded)assert.deepEqual(await call(i,'a','parent',q),[]);
          rows.push(staff);
        }
        const dashboard='select '+s+'.get_farm_management_dashboard(2026,null) as result';
        rows.push(await call(i,'a','secretary',dashboard));
        if(guarded)await assert.rejects(call(i,'a','parent',dashboard),{code:'42501'});
        // The fixture assigns instructor I to the second child. Each write rolls back.
        const mark=child=>`insert into ${s}.lesson_attendance
          (lesson_id,child_id,occur_date,marked_by_id,marked_by_role,attendance_status)
          values('${id(4+child)}','${id(child)}','2032-01-01','a','instructor','present')
          returning lesson_id,child_id,attendance_status`;
        const written=await call(i,'a','instructor',mark(1),i,'select 1');
        assert.equal(written[0]?.child_id,id(1));
        rows.push(written);
        if(guarded)await assert.rejects(call(i,'a','instructor',mark(0),i,'select 1'),{code:'42501'});
      }
      return rows;
    };
    const workflowBefore=await workflows(false);
    assert.equal(routines.length,13);
    const compare=()=>slots.compareSlots(db,routines,call);
    const baseline=await compare();
    const before=await matrix();
    const {bundle}=require('./bundle.cjs');
    // Compare state, not just row counts. Include catalog-level changes to policies,
    // views, column grants, triggers and every function in the fixture schemas.
    const originalAcl=new Map();
    const state=async()=>{
      await db.exec('set search_path=pg_catalog');
      const rows=(await db.query(`
        with ns as (select oid from pg_namespace where nspname=any($1::text[])),
        rels as (select * from pg_class where relnamespace in (select oid from ns) and relkind in ('r','v'))
        select 'rel' k, oid, jsonb_build_array(relname,relowner,relacl,reloptions,relrowsecurity,relforcerowsecurity,
          case when relkind='v' then pg_get_viewdef(oid,false) end) v from rels
        union all select 'column',attrelid,jsonb_build_array(attnum,attacl) from pg_attribute
          where attrelid in (select oid from rels) and attnum>0
        union all select 'policy',oid,to_jsonb(p) from pg_policy p where polrelid in (select oid from rels)
        union all select 'trigger',oid,jsonb_build_array(tgenabled,pg_get_triggerdef(oid,false))
          from pg_trigger where tgrelid in (select oid from rels)
        union all select 'routine',oid,jsonb_build_array(proowner,proacl,pg_get_functiondef(oid))
          from pg_proc where pronamespace in (select oid from ns) and prokind='f'
        order by 1,2,3`,[[...farms,'public','bereshit_billing_private']])).rows;
      await db.exec('reset search_path');
      // ACL order can change after a revoke/grant. Preserve every entry including
      // grantor and grant options, and keep null distinct from an empty array.
      let reordered=0;
      for(const row of rows)if(row.k==='rel'&&Array.isArray(row.v[2])){
        const acl=row.v[2];
        const raw=JSON.stringify(acl);
        if(!originalAcl.has(row.oid))originalAcl.set(row.oid,raw);
        if(raw!==originalAcl.get(row.oid))reordered++;
        acl.sort();
      }
      console.log('Relation ACL arrays differing in order before normalization',reordered);
      return hash(JSON.stringify(rows));
    };
    const original=await state();
    for(const stage of ['install','reinstall']){
      await db.exec(bundle(false));
      await db.exec('set search_path=pg_catalog');
      const main=(await db.query(sql('after'))).rows;
      assert.equal(main.length,151);
      assert.ok(main.every(x=>x.verified));
      const checks=(await db.query(sql('slots-after'))).rows;
      assert.equal(checks.length,17);
      assert.ok(checks.every(x=>x.verified));
      await db.exec('reset search_path');
      assert.deepEqual(await workflows(true),workflowBefore);
      assert.deepEqual(await receipts(),receiptBefore);
      assert.deepEqual(await matrix(),before);
      assert.deepEqual(await compare(),baseline);
      console.log(stage,'verified',main.length,checks.length);
    }
    for(const [i,s] of active.entries()){
      const q=`select * from ${s}.get_public_riding_slots('${id(8)}','2032-01-01','2032-01-02')`;
      for(const [user,role,t] of [['a','parent',(i+1)%4],['inactive','secretary',i],['a','admin',i]])
        await assert.rejects(call(i,user,role,q,t),{code:'42501'});
      const other=`select * from ${s}.find_series_slots_with_skips('${id(1)}','2032-01-01','2032-01-01',1,'I')`;
      const hidden=await call(i,'a','parent',other).catch(e=>{
        if(!['P0001','42501'].includes(e.code))throw e;
        return [];
      });
      assert.equal(hidden.length,0);
    }
    await db.exec(bundle(true));
    assert.equal(await state(),original,'Rollback catalog mismatch');
    assert.deepEqual(await workflows(false),workflowBefore);
    assert.deepEqual(await receipts(),receiptBefore);
    console.log('Migration 17 receipt and denials unchanged through both installs and rollback');
    assert.equal((await db.query("select to_regnamespace('farm_guard_v1') is null gone")).rows[0].gone,true);
    assert.deepEqual(await matrix(),before);
    assert.deepEqual(await compare(),baseline);
    console.log('Identical booking results before/after/rollback:',baseline.size);
    // Run the known regression last so the combined bundle gets a pristine baseline.
    await db.exec(sql('install'));
    const core=await matrix();
    assert.ok(core.every(([p,s],i)=>p.length<before[i][0].length && s.length===before[i][1].length));
    await db.exec(sql('rollback'));
    assert.equal(await state(),original,'Core rollback catalog mismatch');
    return 0;
  }catch(e){
    console.error('Local replay error',e.position,e.column,e.table,e.code??'comparison',String(e.message).split('\n')[0].slice(0,140),String(e.stack).split('\n').filter(x=>x.includes('-replay.cjs')).slice(0,2));
    throw e;
  }finally{await db.close();}
}
module.exports={replay};
