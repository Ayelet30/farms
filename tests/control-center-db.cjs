// Disposable PGlite fixture only. Run with @electric-sql/pglite available in NODE_PATH.
const {PGlite}=require('@electric-sql/pglite');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const db=new PGlite();
const tenant='11111111-1111-1111-1111-111111111111';
const other='22222222-2222-2222-2222-222222222222';
const sql=fs.readFileSync('sql/control-center.sql','utf8');
const run=(role='secretary',section='main',id=tenant,user='u')=>
  db.query("select farm.control_center_activity($1,$2,$3,'2025-06-01',$4) v",[user,role,id,section]).then(r=>r.rows[0].v);
(async()=>{
 await db.exec(`
 create role authenticated; create role anon; create role service_role;
 create schema farm;
 create table farms(id uuid,schema_name text);
 insert into farms values ('${tenant}','farm'),('${other}','secondary');
 create schema secondary;
 grant usage on schema farm,secondary to service_role;
 create function farm.payroll_reference_data() returns jsonb language sql as $$ select '{}'::jsonb $$;
 revoke all on function farm.payroll_reference_data() from public,anon,authenticated;
 grant execute on function farm.payroll_reference_data() to service_role;
 create function farm.payroll_month_data(p_month date) returns jsonb language sql as $$ select '{}'::jsonb $$;
 revoke all on function farm.payroll_month_data(date) from public,anon,authenticated;
 grant execute on function farm.payroll_month_data(date) to service_role;
 create table tenant_users(tenant_id uuid,uid text,role_in_tenant text,is_active boolean);
 insert into tenant_users values ('${tenant}','u','secretary',true),('${tenant}','u','instructor',true),('${tenant}','v','instructor',true);
 create function get_enabled_features_for_schema(text) returns table(feature_key text) language sql as $$
 select feature from (values ('billing'),('invoices'),('therapeutic_core'),('farm_operations_advanced')) as mods(feature)
 where $1='farm' or feature='farm_operations_advanced' $$;
 set search_path=farm,public;
 create table instructors(id_number text,uid text,first_name text,last_name text,status text default 'Active');
 insert into instructors values ('1','u'),('2','v');
 create table payments(date date,amount numeric);
 insert into payments values ('2025-06-02',35.45),('2025-07-01',80);
 create table v_parent_charges(id serial,period_start date,remaining_agorot int,charge_amount_agorot int,paid_agorot int,credits_agorot int,status text,parent_name text);
 insert into v_parent_charges values (1,'2025-06-01',4000,10000,3500,2500,'partial'),(2,'2025-06-01',500,500,0,0,'draft');
 create table children(child_uuid int,status text,first_name text,last_name text);
 insert into children values(1,'Active'),(2,'Active');
 create table lessons(child_id int,instructor_id text,lesson_type text,status text,day_of_week text,anchor_week_start date,series_end_date date);
 insert into lessons values(1,'1','סדרה','אושר','ראשון',null,null);
 create table farm_settings(id uuid,require_instructor_note_on_presence boolean);
 insert into farm_settings values('00000000-0000-0000-0000-000000000001',true);
 create table lesson_notes_simple(lesson_id int,child_id int,occur_date date,category text,note text);
 insert into lesson_notes_simple values(1,1,'2025-06-01','general','ok');
 create table lessons_occurrences(lesson_id int,child_id int,instructor_id text,occur_date date,original_occur_date date,
 start_time time,end_time time,status text,is_cancellation boolean,attendance_status text);
 insert into lessons_occurrences values
 (1,1,'1','2025-06-01','2025-05-30','09:00','10:00','אושר',false,'present'),
 (2,2,'1','2025-06-01',null,'09:00','10:00','אושר',false,'הגיע'),
 (3,3,'1','2025-06-01',null,'09:30','10:30','אושר',false,null),
 (4,4,'2','2025-06-01',null,'10:30','11:30','בוטל',true,null);
 create view lessons_occurrences_with_attendance as select * from lessons_occurrences;
 create table riding_types(id int,code text,name text);
 create table instructor_weekly_availability(instructor_id_number text,day_of_week int,start_time time,end_time time,valid_from date,valid_until date,lesson_ridding_type int);
 insert into instructor_weekly_availability values ('1',0,'09:00','12:00',null,'2025-06-08'),('1',0,'09:00','10:00',null,'2025-06-01');
 create table farm_working_hours(day_of_week int,is_open boolean,farm_start time,farm_end time);
 insert into farm_working_hours values(0,true,'08:00','13:00');
 create table farm_days_off(start_date date,end_date date,is_active boolean,day_type text,start_time time,end_time time);
 insert into farm_days_off values('2025-06-08','2025-06-08',true,'FULL_DAY',null,null);
 create table instructor_unavailability(instructor_id_number text,from_ts timestamp,to_ts timestamp,all_day boolean);
 insert into instructor_unavailability values('1','2025-06-01 11:30','2025-06-01 12:00',false);
 create table instructor_break_occurrences(instructor_id_number text,break_date date,start_time time,end_time time);
 insert into instructor_break_occurrences values('1','2025-06-01','11:00','11:30');
 reset search_path;`);
 await db.exec(sql);await db.exec(sql);
 const verify=fs.readFileSync('sql/control-center-verify.sql','utf8');
 await db.exec('grant select on all tables in schema farm to service_role');
 const post=(await db.query(verify)).rows;
 assert.deepEqual(post.map(r=>[r.schema_name,r.result]),[['farm','OK'],['secondary','OK']]);
 await db.exec('begin;grant usage on schema farm to anon;grant select on farm.v_parent_charges to anon');
 assert.equal((await db.query(verify)).rows[0].result,'CHECK_DIRECT_READ');
 await db.exec('rollback');
 const catalog=await db.query(fs.readFileSync('docs/control-center-catalog.sql','utf8'));
 assert.ok(catalog.rows.some(r=>r.object_name.startsWith('control_center_activity(')
   && r.execution.service && !r.execution.anonymous && !r.execution.authenticated));
 const m=await run(),p=await run('instructor'),c=await run('instructor','capacity');
 console.log(m,p,c);
 assert.equal(p.reports,1);
 await db.exec("begin; alter table farm.farm_settings drop column require_instructor_note_on_presence");
 assert.equal((await run('instructor')).reports,1);
 await db.exec("rollback;begin;drop table farm.instructor_break_occurrences");
 assert.equal((await run('instructor','capacity')).free,undefined);
 await db.exec("rollback;begin;drop function farm.payroll_month_data(date)");
 assert.deepEqual(await run('instructor','payAccess'),{allowed:false,unavailable:true});
 await db.exec("rollback;begin;insert into farm.instructors(id_number,uid) values('1','different-user')");
 await assert.rejects(run('instructor','payAccess'));
 await db.exec("rollback");
 const acl=await db.query(fs.readFileSync('docs/control-center-access.sql','utf8'));
 assert.ok(acl.rows.some(r=>r.object_name==='v_parent_charges' && r.access.anon_select===false));
 assert.deepEqual([m.receipts,m.balance,m.credits,m.applied,m.done,m.missing,m.cancelled,m.active,m.noSeries],[3545,4000,2500,3500,1,1,1,2,1]);
 assert.deepEqual([p.receipts,p.balance,p.cancelled,p.active],[undefined,undefined,0,1]);
 assert.deepEqual([c.capacity,c.vacant,c.free,c.occupancy],[120,30,0,75]);
 const bill=await run('secretary','billing:0');
 assert.equal(bill.total,m.debts);
 assert.equal(bill.balances.reduce((sum,x)=>sum+x.remaining_agorot,0),m.balance);
 assert.equal((await run('instructor','billing:0')).balances,undefined);
 assert.equal((await run('instructor','children:0')).children.length,p.active);
 // The opportunity list is lazy, ordered and covers the exact future time, even beyond page one.
 await db.exec(`begin;
   insert into farm.instructors(id_number,uid,first_name) select i::text,'user-'||i,'instructor-'||i from generate_series(3,54) i;
   insert into farm.instructor_weekly_availability
     select i::text,extract(dow from (date_trunc('month',current_date)+interval '1 month 1 day')::date),'10:00','11:00',(date_trunc('month',current_date)+interval '1 month 1 day')::date,(date_trunc('month',current_date)+interval '1 month 1 day')::date from generate_series(3,54) i;
   insert into farm.farm_working_hours values (extract(dow from (date_trunc('month',current_date)+interval '1 month 1 day')::date),true,'08:00','15:00');
   insert into farm.lessons_occurrences values (9,9,'3',(date_trunc('month',current_date)+interval '1 month 1 day')::date,null,'10:00','10:30','אושר',false,null);
 `);
 await db.exec("insert into farm.riding_types values (1,'break','הפסקה'); insert into farm.instructor_weekly_availability values ('3',extract(dow from (date_trunc('month',current_date)+interval '1 month 1 day')::date),'11:30','12:00',(date_trunc('month',current_date)+interval '1 month 1 day')::date,(date_trunc('month',current_date)+interval '1 month 1 day')::date,1)");
 const future=async(section,role='secretary')=>(await db.query(
   "select farm.control_center_activity('u',$1,$2,(date_trunc('month',current_date)+interval '1 month')::date,$3) v",[role,tenant,section])).rows[0].v;
 const distant=await db.query("select farm.control_center_activity('u','secretary',$1,'2099-06-01','capacity') v",[tenant]);
 assert.equal(distant.rows[0].v.occupancy,undefined);
 const capacity=await future('capacity');
 assert.equal(capacity.openings,undefined);
 const first=await future('openings:0'), second=await future('openings:50');
 const openings=first.openings.concat(second.openings);
 assert.equal(first.total,52);
 assert.equal(first.openings.length,50);
 assert.equal(new Set(openings.map(w=>w.instructor_name)).size,52);
 assert.equal(capacity.free,52*60-30);
 assert.equal(openings.reduce((sum,w)=>sum+(Date.parse(w.ends)-Date.parse(w.starts))/60000,0),capacity.free);
 assert.equal((await future('openings:0','instructor')).total,0);
 await db.exec('rollback');
 assert.equal((await run('secretary','trend')).trend[0].receipts,3545);
 assert.equal((await run('instructor','activity')).days.length,1);
 await assert.rejects(run('secretary','main',other));
 await assert.rejects(run('secretary','main',tenant,'v'));
 await assert.rejects(run('parent'));
 await db.query("insert into public.tenant_users values ($1,'u','secretary',true)",[other]);
 const isolated=await db.query("select secondary.control_center_activity('u','secretary',$1,'2025-06-01','main') v",[other]);
 assert.deepEqual(Object.keys(isolated.rows[0].v),['updated']);
 await assert.rejects(db.query("select secondary.control_center_activity('u','instructor',$1,'2025-06-01','main')",[other]));
 await assert.rejects(run('secretary','main',other));
 await db.exec('grant execute on function farm.payroll_month_data(date) to authenticated');
 assert.equal((await db.query(verify)).rows[0].result,'BLOCK_PAYROLL');
 await assert.rejects(run('instructor','payAccess'));
 await db.exec('revoke execute on function farm.payroll_month_data(date) from authenticated');
 assert.deepEqual(await run('instructor','payAccess'),{allowed:true,teacher:'1'});
 await assert.rejects(run('secretary','payAccess',tenant,'v'));
 await db.exec("set role authenticated");
 await assert.rejects(run());
 await db.exec("reset role;insert into farm.lessons_occurrences select i,i,'1','2025-06-02',null,'11:00','11:30','אושר',false,'present' from generate_series(5,10004) i; analyze farm.lessons_occurrences");
 const rawStart=performance.now();
 const raw=await db.query("select * from farm.lessons_occurrences where occur_date>='2025-06-01' and occur_date<'2025-07-01'");
 console.log('one unaggregated table ms',performance.now()-rawStart,'bytes',Buffer.byteLength(JSON.stringify(raw.rows)));
 const t=performance.now();const res=await run();console.log('10k current ms',performance.now()-t,'bytes',Buffer.byteLength(JSON.stringify(res)));
 for(const section of ['main','capacity'])console.log((await db.query(`explain (analyze,buffers) select farm.control_center_activity('u','secretary','${tenant}','2025-06-01','${section}')`)).rows);
 await db.close();
})().catch(e=>{console.error(e.message,e.where,e.stack?.slice(0,400));process.exitCode=1});
