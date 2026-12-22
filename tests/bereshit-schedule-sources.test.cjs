// Offline only. Use a disposable database on a local PostgreSQL 17 cluster.
// PGUSER/PGPASSWORD/PGPORT identify a local role with CREATEDB and the existing
// Supabase fixture roles anon, authenticated, service_role. No production connection.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { Client } = require('pg');
const { randomUUID } = require('node:crypto');
const sql = readFileSync(join(__dirname, '../sql/bereshit-december/09-schedule-sources.sql'),'utf8');
const schema = `
CREATE SCHEMA bereshit_farm;
CREATE SCHEMA bereshit_billing_private;
CREATE TABLE bereshit_billing_private.payment_in_progress(id uuid);
CREATE TYPE public.tenant_role AS ENUM ('secretary','instructor');
CREATE TABLE public.farms(id text,schema_name text);
CREATE TABLE public.tenant_users(tenant_id text,uid text,role_in_tenant text,is_active boolean);
INSERT INTO public.farms VALUES('farm','bereshit_farm');
INSERT INTO public.tenant_users VALUES('farm','real-user','secretary',true);
SET search_path=bereshit_farm,public;
CREATE TABLE farm_settings(farm_cancel_is_billable boolean,farm_cancel_charge_target text,
 farm_cancel_makeup_allowed boolean,farm_max_makeups_in_period int,max_makeups_in_period int);
INSERT INTO farm_settings VALUES(false,'cancelled_lesson',true,0,0);
ALTER TABLE farm_settings ADD COLUMN updated_at timestamptz DEFAULT now();
CREATE TABLE children(child_uuid uuid PRIMARY KEY,scheduled_deletion_at timestamptz);
CREATE TABLE instructors(id_number text,status text);
INSERT INTO instructors VALUES ('one','Active'),('two','Active');
CREATE TABLE lessons(id uuid PRIMARY KEY,child_id uuid,instructor_id text,lesson_type text,status text,day_of_week text,
 start_time time,end_time time,repeat_weeks int CHECK(repeat_weeks between 1 and 104),anchor_week_start date,
 approval_id uuid,series_id uuid,appointment_kind text,is_open_ended bool,series_end_date date);
CREATE TABLE lesson_occurrence_exceptions(id uuid DEFAULT gen_random_uuid(),lesson_id uuid,occur_date date,
 status text,canceller_role tenant_role,is_billable boolean,is_makeup_allowed boolean,cancelled_at timestamptz,note text,
 UNIQUE(lesson_id,occur_date));
CREATE TABLE lesson_occurrence_changes(id uuid DEFAULT gen_random_uuid(),lesson_id uuid,occur_date date,change_type text,
 new_instructor_id text,new_day_of_week text,new_start_time time,new_end_time time,new_start_datetime timestamptz,
 new_end_datetime timestamptz,original_instructor_id text,original_start_time time,original_end_time time,original_day_of_week text,
 original_start_datetime timestamptz,note text,created_at timestamptz DEFAULT now(),created_by_role tenant_role,created_by_uid text,
 CONSTRAINT lesson_occurrence_changes_uk UNIQUE(lesson_id,occur_date));
CREATE TABLE farm_days_off(is_active boolean,start_date date,end_date date,day_type text,start_time time,end_time time);
CREATE TABLE lesson_attendance(lesson_id uuid,child_id uuid,occur_date date,attendance_status text,note text);
CREATE TABLE lesson_notes_simple(id uuid DEFAULT gen_random_uuid(),lesson_id uuid,child_id uuid,occur_date date,note text,category text);
CREATE TABLE instructor_unavailability(id uuid DEFAULT gen_random_uuid(),instructor_id_number text,from_ts timestamp,
 to_ts timestamp,category text,reason text,all_day boolean,sick_note_file_path jsonb);
CREATE TABLE instructor_weekly_availability(instructor_id_number text,day_of_week int,start_time time,end_time time,valid_from date,valid_until date);
CREATE TABLE instructor_break_occurrences(instructor_id_number text,break_date date,start_time time,end_time time);
CREATE TABLE secretarial_requests(id uuid PRIMARY KEY,request_type text,status text,instructor_id text,from_date date,to_date date,
 payload jsonb,decided_by_uid text,decided_at timestamptz,decision_note text);
CREATE FUNCTION day_name_to_offset(text) RETURNS integer AS $$SELECT 0$$ LANGUAGE sql;
CREATE FUNCTION get_lesson_payment_plan_id(uuid,date) RETURNS uuid AS $$SELECT null::uuid$$ LANGUAGE sql;
CREATE FUNCTION get_lesson_effective_price_agorot(uuid,date) RETURNS int AS $$SELECT 4500$$ LANGUAGE sql;
CREATE FUNCTION find_makeup_slots_week_to_week(uuid,text,date)
RETURNS TABLE(occur_date date,instructor_id text,start_time time,end_time time,remaining_capacity int)
AS $$SELECT $3,$2,time '13:00',time '13:30',1$$ LANGUAGE sql;
CREATE VIEW lessons_occurrences AS
SELECT l.id lesson_id,l.child_id,coalesce(m.new_instructor_id,l.instructor_id) instructor_id,
 coalesce(m.new_start_datetime::date,d) occur_date,m.occur_date original_occur_date,m.id occurrence_change_id,
 coalesce(m.new_start_time,l.start_time) start_time,coalesce(m.new_end_time,l.end_time) end_time,
 coalesce(me.status,e.status,l.status) status,coalesce(me.status,e.status,l.status)='בוטל' is_cancellation,l.appointment_kind
FROM lessons l CROSS JOIN LATERAL generate_series(0,CASE WHEN is_open_ended THEN 10
 WHEN appointment_kind='therapy_series' AND repeat_weeks=1 AND series_end_date IS NOT NULL
 THEN greatest(0,(series_end_date-anchor_week_start)/7) ELSE repeat_weeks-1 END) n
CROSS JOIN LATERAL (SELECT anchor_week_start+n*7 AS d) dates
LEFT JOIN lesson_occurrence_exceptions e ON e.lesson_id=l.id AND e.occur_date=d
LEFT JOIN lesson_occurrence_changes m ON m.lesson_id=l.id AND m.occur_date=d AND m.change_type='MOVE'
LEFT JOIN lesson_occurrence_exceptions me ON me.lesson_id=l.id AND me.occur_date=m.new_start_datetime::date AND me.status='בוטל'
WHERE series_end_date IS NULL OR d<=series_end_date;
`;
test('Bereshit schedule, isolated PostgreSQL', async () => {
  const database = 'test_schedule_'+randomUUID().replaceAll('-','');
  const connect = async name => {
    const client = new Client({ host:'127.0.0.1', database:name,ssl:false });
    await client.connect();
    return client;
  };
  const admin=await connect('postgres');
  let db, created=false;
  try {
    await admin.query('create database '+database+' template template0');
    created=true;
    db=await connect(database);
    const q=async (s,p)=>(await db.query(s,p)).rows;
    const one=async (s,p)=>(await q(s,p))[0];
    await q(schema);
    await assert.rejects(()=>q(sql),/Unexpected Bereshit version/);
    await q('rollback');
    // The fixture deliberately lacks installed release bodies. Only skip the version gate here.
    await q("begin;set local search_path=pg_catalog,pg_temp;"+sql.slice(sql.indexOf('CREATE SCHEMA bereshit_schedule_private')));
    await q("set search_path=bereshit_farm,public;set timezone='UTC'");
    await q("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:'real-user',role_in_tenant:'secretary',tenant_id:'farm'})]);
    const overlap=async (s,e)=> (await one(`select bereshit_schedule_private.overlaps_absence(
      '2026-11-29',$1,$2,'2026-11-29 13:30','2026-11-29 15:00',true) as matched`,[s,e])).matched;
    assert.equal(await overlap('13:00','13:30'),false);
    assert.equal(await overlap('13:10','13:45'),true);
    assert.equal(await overlap('15:00','15:30'),false);
    const add=async (d,at='14:00',weeks=1,open=false,kind='therapy_series',teacher='one')=>{
      const id=randomUUID();
      await q("insert into children values($1,null)",[id]);
      await q(`insert into lessons(id,child_id,instructor_id,status,start_time,end_time,repeat_weeks,anchor_week_start,
        appointment_kind,is_open_ended,day_of_week) values ($1,$1,$2,'אושר',$3::time,$3::time+interval '30 minutes',$4,$5,$6,$7,'ראשון')`,
        [id,teacher,at,weeks,d,kind,open]);
      return id;
    };
    const day=(await one("select (current_date+14-extract(dow from current_date)::int)::text d")).d;
    const next=(await one("select ($1::date+7)::text d",[day])).d;
    const end=async(id,d)=>one('select * from end_lesson_series($1,$2,null)',[id,d]);
    const off=async(id,d)=>q('select inactivate_child_lessons_from_date($1,$2)',[id,d]);
    const count=async(id)=>+(await one('select count(*) from lessons_occurrences where lesson_id=$1',[id])).count;
    const ex=async(id)=>one('select * from lesson_occurrence_exceptions where lesson_id=$1',[id]);
    const marks=async(id)=>q('select * from lesson_notes_simple where lesson_id=$1',[id]);
    const manual=async(id,d,status='בוטל')=>q(`insert into lesson_occurrence_exceptions
      (lesson_id,occur_date,status,canceller_role,is_billable,is_makeup_allowed,note)
      values ($1,$2,$3,'secretary',true,true,'preserve')`,[id,d,status]);
    const single=await add(day);
    await end(single,next);await off(single,next);assert.equal(await count(single),1);
    const fixed=await add(day,'09:00',4);
    await end(fixed,next);await end(fixed,'2099-01-01');assert.equal(await count(fixed),2);
    const open=await add(day,'10:00',1,true);
    await manual(open,day);const old=await ex(open);
    await off(open,next);assert.equal(await count(open),1);assert.deepEqual(await ex(open),old);
    assert.equal((await marks(open)).length,0);
    const non=await add(day,'10:00',1,false,'single');
    await manual(non,day,'אושר');const decision=await ex(non);await off(non,day);
    assert.deepEqual(await ex(non),decision);
    const yesterday=await add('2026-01-04');
    await off(yesterday,'2026-01-05');assert.equal((await marks(yesterday)).length,0);
    const unverified=await add('2026-01-04','11:00',2);
    await assert.rejects(()=>end(unverified,'2026-01-04'),/נדרש בירור/);
    assert.equal(await count(unverified),2);
    const excused=await add('2026-01-04');
    await q("insert into lesson_attendance values ($1,$1,'2026-01-04','excused',null)",[excused]);
    await off(excused,'2026-01-05');assert.equal((await marks(excused)).length,0);
    const attended=await add('2026-01-04');
    await q("insert into lesson_attendance values ($1,$1,'2026-01-04','present',null)",[attended]);
    await off(attended,'2026-01-05');assert.equal((await marks(attended)).length,1);
    const move=(id,d,teacher,hh='13:00',override,reason,target=d)=>{
      const fn=override===undefined?'move_lesson_occurrence':'move_lesson_occurrence_reviewed';
      return q(`select * from ${fn}($1,$2,$3,$4::timestamp,$4::timestamp+interval '30 min','test','secretary','spoof'${override===undefined?'':',$5,$6'})`,
        [id,d,teacher,target+' '+hh,...(override===undefined?[]:[override,reason])]);
    };
    await q("insert into instructor_weekly_availability values('two',0,'08:00','20:00',null,null),('one',0,'08:00','20:00',null,null)");
    await assert.rejects(()=>move(open,day,'two','13:00',true,'reason'),/ביטול/);
    const moved=await add(day,'14:15');
    await move(moved,day,'two');
    await assert.rejects(()=>move(moved,day,'two','14:30',false,'reason'),/אישור/);
    await assert.rejects(()=>move(moved,day,'two','14:30',true,'  '),/נימוק/);
    await move(moved,day,'two','14:30',true,'approved by office');
    const history=await q("select * from bereshit_schedule_private.move_history order by event_id");
    assert.equal(history.length,2);assert.equal(history[1].old_move.new_start_time,'13:00:00');
    assert.equal(history[1].actor_uid,'real-user');assert.equal(history[1].override_reason,'approved by office');
    const late=await add('2026-01-04');
    await assert.rejects(()=>move(late,'2026-01-04','two'),/PAST/);
    await q("update public.tenant_users set is_active=false");
    await assert.rejects(()=>move(single,day,'two','13:00',true,'reason'),/מזכירה/);
    await q("update public.tenant_users set is_active=true");
    await q("insert into instructor_break_occurrences values('two',$1,'13:00','13:15')",[day]);
    await assert.rejects(()=>move(single,day,'two'),/BREAK/);
    const req={id:randomUUID(),request_type:'INSTRUCTOR_DAY_OFF',status:'PENDING',instructor_id:'one',from_date:day,to_date:next,payload:{all_day:false}};
    await q("insert into secretarial_requests select * from jsonb_populate_record(null::secretarial_requests,$1)",[req]);
    const absence={instructor_id_number:'one',from_ts:day+' 14:00',to_ts:next+' 15:00',category:'SICK',all_day:false};
    const record=async (u,request=null)=>(await one("select record_instructor_absence($1,$2,'real-user',null,'test') result",[u,request])).result;
    assert.equal((await record(absence,{...req,payload:{all_day:true}})).conflict,true);
    await assert.rejects(()=>record({...absence,all_day:true}),/זמני/);
    await q('update farm_settings set farm_cancel_makeup_allowed=null');
    await assert.rejects(()=>record(absence),/מדיניות/);
    await q('update farm_settings set farm_cancel_makeup_allowed=true');
    const left=await add(day,'13:30'),right=await add(day,'15:00'),inside=await add(day,'14:45'),second=await add(next,'14:00');
    const held=await add(day,'14:10'),office=await add(day,'14:30');
    await q("insert into lesson_attendance values ($1,$1,$2,'present',null)",[held,day]);
    await q("insert into lesson_notes_simple(lesson_id,child_id,occur_date,note,category) values ($1,$1,$2,'substitute','office')",[office,day]);
    await off(inside,next);assert.equal((await marks(inside)).length,1);
    await q(`create function fail_slot() returns trigger language plpgsql as $$begin
      if new.lesson_id='${second}' then raise exception 'fixture error'; end if; return new; end;$$;
      create trigger fault before insert on lesson_occurrence_exceptions for each row execute function fail_slot();`);
    await assert.rejects(()=>record(absence,req),/fixture error/);
    assert.equal((await one('select status from secretarial_requests')).status,'PENDING');
    assert.equal((await q('select * from instructor_unavailability')).length,0);assert.equal(await ex(inside),undefined);
    assert.equal((await marks(inside)).length,1);
    await q("drop trigger fault on lesson_occurrence_exceptions");
    const result=await record(absence,req);
    assert.equal((await one('select status from secretarial_requests')).status,'APPROVED');
    assert.equal((await record(absence,req)).conflict,true);
    assert.equal(result.affected.length,3);assert.equal(result.review.length,2);
    for(const id of [inside,single,second]){
      const x=await ex(id);assert.equal(x.is_billable,false);assert.equal(x.is_makeup_allowed,true);
    }
    for(const id of [left,right,held,office,moved])assert.equal(await ex(id),undefined);
    assert.equal((await marks(inside)).length,0);
    const missing=await add(day,'14:10');await off(missing,next);
    assert.equal((await marks(missing)).length,0);
    await assert.rejects(()=>move(right,day,'one','14:00'),/ABSENCE/);
    await q("update farm_settings set farm_cancel_is_billable=true,farm_cancel_makeup_allowed=false");
    const full=await record({...absence,instructor_id_number:'two',from_ts:day+' 00:00',to_ts:day+' 23:59',all_day:true});
    assert.equal(full.affected.length,1);assert.equal((await ex(moved)).is_billable,true);
    assert.equal((await ex(moved)).is_makeup_allowed,false);
    const past=await record({...absence,from_ts:'2026-01-04 00:00',to_ts:'2026-01-04 23:59',all_day:true});
    assert.equal(past.affected.length,0);assert.ok(past.review.length>=2);
    const future=(await one("select ($1::date+14)::text d",[day])).d;
    const shifted=await add(next,'10:00');
    await move(shifted,next,'two','13:00',undefined,undefined,future);
    await assert.rejects(()=>off(shifted,future),/חוצה/);
    const actual=await record({...absence,instructor_id_number:'two',from_ts:future+' 13:00',to_ts:future+' 13:30'});
    assert.equal(actual.affected.length,1);
    assert.equal(actual.affected[0].source_day,next);
    assert.equal(actual.affected[0].occur_date,future);
    assert.equal((await one('select occur_date::text d from lesson_occurrence_exceptions where lesson_id=$1',[shifted])).d,next);
    await assert.rejects(()=>move(shifted,future,'two','14:30',true,'reason'),/ביטול/);
    const repeated=await record({...absence,instructor_id_number:'two',from_ts:future+' 13:00',to_ts:future+' 13:30'});
    assert.equal(repeated.affected.length,0);
    const nightly=await add(day,'08:00');
    await q("select cancel_child_lessons_from_date($1,$2)",[nightly,next]);
    assert.equal(await count(nightly),1);
    assert.doesNotMatch(sql,/\b(?:charges|payments|parent_credits|lesson_billing_items|charge_items|reconcile_parent_month)\b/i);
  } finally {
    if(db)await db.end();
    if(created)await admin.query('drop database '+database);
    await admin.end();
  }
});
