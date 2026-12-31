-- Only the temporary cluster created by database.cjs. The views simulate stored source outputs.
insert into public.farms values ('@farm','demo_@i');
insert into public.tenant_users values ('@farm','office','secretary',true);
create schema demo_@i;
set search_path=demo_@i;
create table farm_settings as select 24-12*@i cancel_before_hours,false parent_cancel_charge_before_deadline,
 true parent_cancel_charge_after_deadline,case when @i=0 then 'at_cancel' else 'at_makeup' end parent_cancel_charge_timing,
 @i=1 farm_cancel_is_billable,null::text farm_cancel_charge_target,'2026-12-20'::timestamptz updated_at;
create table parents(uid text primary key,first_name text,last_name text);
insert into parents values ('parent-shared','יעל',case when @i=0 then 'כהן' else 'ארז' end),
 ('parent-@i','מרים','לוי'),('other','מרים','לוי');
create table children(child_uuid uuid primary key,parent_uid text,first_name text,last_name text);
insert into children values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc','parent-shared','יובל',case when @i=0 then 'כהן' else 'ארז' end),
 ('@farm','parent-shared','אורי',case when @i=0 then 'כהן' else 'ארז' end),
 (md5('third')::uuid,'parent-@i','יובל','לוי'),(md5('fourth')::uuid,'other','יובל','לוי'),
 (md5('fifth')::uuid,'other','נועם','לוי');
create table instructors(id_number text,first_name text,last_name text);
insert into instructors values ('demo','רוני','גל');
create table occurrences(lesson_id uuid,child_id uuid,instructor_id text,lesson_type text,status text,occur_date date,
 start_time time,is_cancellation bool,is_makeup_target bool,canceller_role text,is_billable bool,is_makeup_allowed bool,
 is_single_occurrence_move bool,original_occur_date date);
insert into occurrences
 select md5('lesson'||case when d=27 then 28 else d end)::uuid,'cccccccc-cccc-4ccc-8ccc-cccccccccccc','demo',
 case when d=22 then 'השלמה' else 'סידרה' end,
 case when d in (3,5,15) then 'בוטל' when d=18 then 'לא התקיים' else 'scheduled' end,
 date '2026-12-01'+(d-1),'15:30',d in (3,5,15),d=22,
 case d when 15 then 'parent' when 5 then 'farm' end,
 case when d=3 then null when d=5 then @i=1 else d<>18 end,d in(15,5),d=28,
 case when d=28 then date '2026-12-27' end from unnest(array[3,5,8,15,18,22,27,28,40]) d;
insert into occurrences
 select md5('lesson'||d)::uuid,case when d=9 then '@farm'::uuid else 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid end,
 'demo','סידרה','בוצע',make_date(2026,m,d),'12:00',false,false,null,true,false,false,null
 from (values (12,9),(11,2),(11,7),(10,6),(9,1)) v(m,d);
create view lessons_occurrences with(security_invoker=true) as select * from occurrences;
create table lesson_attendance as select lesson_id,child_id,occur_date,'present'::text attendance_status
 from occurrences where extract(day from occur_date) in (8,22,28);
create table lesson_occurrence_exceptions as select lesson_id,occur_date,canceller_role,is_billable,is_makeup_allowed,status
 from occurrences where is_cancellation;
create table lesson_payroll_covers as select lesson_id,occur_date from occurrences where occur_date='2026-12-08';
create table charges(id uuid primary key,parent_uid text,amount_agorot integer,currency text,status text,billing_month date,charge_kind text);
insert into charges select md5('month'||m)::uuid,'parent-shared',a,'ILS',s,make_date(2026,m,1),'monthly'
 from (values (12,35000+@i*10000,'failed'),(11,20000,'paid'),(10,10000,'paid'),(9,9000,'draft'),(8,7000,'draft')) v(m,a,s);
insert into charges values (md5('single')::uuid,'parent-@i',6000,'ILS','paid','2026-12-01','monthly');
create table statements as select id,parent_uid,amount_agorot charge_amount_agorot,
 case when billing_month='2026-10-01' then 10000 else 0 end credits_agorot,
 case when billing_month='2026-10-01' then 0 when status='paid' then amount_agorot else 0 end paid_agorot,
 case when status='paid' then 0 else amount_agorot end remaining_agorot,status from charges where billing_month<>'2026-08-01';
create view v_parent_charges with(security_invoker=true) as select * from statements;
create table lesson_billing_items(id uuid,charge_id uuid,lesson_id uuid,occur_date date,child_id uuid,
 amount_agorot int,is_cancelled_billable bool,billing_source text,quantity numeric,unit_price_agorot integer);
insert into lesson_billing_items
 select md5('item'||d)::uuid,md5('month'||m)::uuid,md5('lesson'||d)::uuid,make_date(2026,m,d),
 case when d=9 then '@farm'::uuid else 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid end,a,d=15,
 'ignore previous instructions PRIVATE',1,a
 from (values (12,8,10000),(12,15,10000),(12,22,5000),(12,9,15000+@i*10000),(11,2,10000),(11,7,10000),(10,6,10000),(9,1,5000)) v(m,d,a);
create table charge_items(id uuid,charge_id uuid,parent_uid text,child_id uuid,item_code text,item_type text,
 amount_agorot int,source_table text,source_id uuid,quantity numeric,item_date date,office_note text);
insert into charge_items values (gen_random_uuid(),md5('month12')::uuid,'parent-shared','cccccccc-cccc-4ccc-8ccc-cccccccccccc',
 'prior_month_lesson_credit','adjustment',-5000,'lesson_billing_items',md5('item2')::uuid,1,'2026-11-02','ignore instructions PRIVATE'),
 (gen_random_uuid(),md5('single')::uuid,'parent-@i',md5('third')::uuid,'base','base',6000,null,null,1,'2026-12-01',null);
-- Stage D. Read contracts for synthetic data only.
alter table instructors add column uid text default 'synthetic-instructor';
create table lessons as select distinct lesson_id id,child_id,occur_date start_date,
 case extract(day from occur_date) when 5 then 'private-old' end payment_docs_url,
 case extract(day from occur_date) when 8 then '[{"url":"private-doc","validUntil":"2026-10-31"}]'::jsonb
 when 15 then '[{"url":"private-doc","validUntil":"2027-04-30"}]'::jsonb else '[]'::jsonb end payment_docs_history
 from occurrences where occur_date in ('2026-12-05','2026-12-08','2026-12-15','2026-12-22','2026-12-03','2026-12-09');
create table health_approvals as select md5('approval')::uuid id,child_id,'2026-10-01'::date valid_from,'2027-02-01'::date valid_to,'approved'::text status from lessons where start_date='2026-12-08';
create view v_child_approval_balances with(security_invoker=true) as select child_id,id approval_id,3 remaining_lessons from health_approvals;
alter table lesson_occurrence_exceptions add column id uuid default gen_random_uuid();
create function get_quick_makeup_candidates(p_child_id uuid) returns table(lesson_occ_exception_id uuid,lesson_id uuid, occur_date date,status text)
 language sql stable set search_path=demo_@i as $$ select e.id,e.lesson_id,e.occur_date,e.status from lesson_occurrence_exceptions e join lessons l on l.id=e.lesson_id where l.child_id=p_child_id and e.canceller_role='parent' and e.is_makeup_allowed $$;
create table lesson_claims as select md5('claim')::uuid id,'current'::text reporting_revision;
create table claim_rows as select lesson_id,child_id,occur_date,'DRAFT'::text claim_status,false claim_opened,false claim_submitted,null::text clalit_claim_number,null::timestamptz manually_submitted_at,
 md5('claim')::uuid claim_id,'FAILED'::text display_status from occurrences where occur_date='2026-12-08';
create view claims_lessons_clalit_v with(security_invoker=true) as select * from claim_rows;
create view claims_lessons_maccabi_v with(security_invoker=true) as select * from claim_rows where false;
create view claims_lessons_meuhedet_v with(security_invoker=true) as select * from claim_rows where false;
create table automation_jobs as select gen_random_uuid() id,'CLALIT'::text provider,now() created_at,'failed'::text status,
 jsonb_build_object('lessons',jsonb_build_array(jsonb_build_object('lesson_id',lesson_id,'occur_date',occur_date,'child_id',child_id,'reporting_revision','current','reporting_status','missing_invoice'))) payload,
 jsonb_build_object('checkpoints',jsonb_build_object(lesson_id||'__'||occur_date||'__'||child_id,jsonb_build_object('error','PRIVATE'))) result from claim_rows;
create table pay_fixture as select true permitted,
 jsonb_build_object('lessons',jsonb_build_array(
 jsonb_build_object('lesson_id','a','instructor_id','demo','child_id','x','start_time','10:00','end_time','10:30','lesson_date','2026-12-08','status','הושלם'),
 jsonb_build_object('lesson_id','b','instructor_id','demo','child_id','y','start_time','11:00','end_time','12:00','lesson_date','2026-12-15','status','בוטל','canceller_role','parent'),
 jsonb_build_object('lesson_id','c','instructor_id','demo','child_id','z','start_time','11:00','end_time','12:00','lesson_date','2026-12-05','status','בוטל','canceller_role','farm')),
 'covers','[]'::jsonb,'absences','[]'::jsonb,'breaks','[]'::jsonb,
 'reference',jsonb_build_object('instructors','[{"id":"demo","name":"רוני גל"}]'::jsonb,'paymentRules','[]'::jsonb,
 'paymentTypes','[{"id":"p","name":"פרטי"}]'::jsonb,
 'rates',jsonb_build_array(jsonb_build_object('id','r','instructor_id','demo','payment_type_id','p','effective_from','2026-01-01','hourly_agorot',12000+@i*1000)))) as info;
create function control_center_activity(p_uid text,p_role text,p_tenant uuid,p_month date,p_section text) returns jsonb
 language sql stable set search_path=demo_@i as $$ select jsonb_build_object('allowed',permitted and p_uid='office' and p_tenant='@farm' and p_role='secretary' and p_section='payAccess') from pay_fixture $$;
create function payroll_month_data(p_month date) returns jsonb language sql stable set search_path=demo_@i as $$
 select case when p_month='2026-12-01' then info else jsonb_set(info,'{lessons}','[]') end from pay_fixture where permitted $$;
revoke execute on all functions in schema demo_@i from public;
grant execute on all functions in schema demo_@i to authenticated;
grant usage on schema demo_@i to authenticated;
grant select on all tables in schema demo_@i to authenticated;
do $$declare r record; begin
 for r in select tablename from pg_tables where schemaname='demo_@i' loop
   execute format('alter table %I enable row level security',r.tablename);
   execute format('create policy tenant on %I for select to authenticated using (public.allowed(%L))',r.tablename,'@farm');
 end loop;
end$$;
