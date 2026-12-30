// Synthetic, disposable, no network access or production input.
const farms=['bereshit_farm','good_point_farm','moacha_atarim_app','raanana_farm','toranto_farm'];
const id=i=>'00000000-0000-0000-0000-00000000000'+(i+1);
const fixture=`
 create role anon; create role authenticated; create role service_role bypassrls;
 create role authenticator login noinherit;
 grant anon,authenticated,service_role to authenticator;
 create table public.farms(id uuid,schema_name text);
 create table public.tenant_users(tenant_id uuid,uid text,role_in_tenant text,is_active boolean);
 grant select on public.farms to authenticated,service_role;
 grant all on public.tenant_users to authenticated,anon,service_role;
 alter table public.tenant_users enable row level security;
 create policy members on public.tenant_users for all using(true) with check(true);
 create function public.get_enabled_features_for_schema(text) returns table(feature_key text) language sql as $$select unnest(array['therapeutic_core','farm_operations_advanced']) where $1<>'toranto_farm'$$;
 `+farms.map((s,i)=>`
 insert into public.farms values ('${id(i)}','${s}');
 insert into public.tenant_users select '${id(i)}',u,r,u<>'inactive' from (values
 ('a','parent'),('a','secretary'),('a','instructor'),('b','parent'),('b','instructor'),('boss','admin'),('m','manager'),('inactive','secretary'),('r','independent')) f(u,r);
 create schema ${s};
 set search_path=${s},public;
 grant usage on schema ${s} to anon,authenticated${i===4?'':',service_role'};
 create table children(child_uuid int,parent_uid text,instructor_id text,status text default 'Active',medical_notes text);
 insert into children values (1,'a','I','Active','x'),(2,'b','J','Active','y');
 create table instructors(uid text,id_number text,first_name text,last_name text,gender text,certificate text,about text,education text,phone text,
 accepts_makeup_others boolean,status text,taught_child_genders text,min_age_years_male int,max_age_years_male int,min_age_years_female int,max_age_years_female int,allow_availability_edit boolean,address text);
 insert into instructors(uid,id_number,first_name) values('a','I','A'),('b','J','B');
 create table lessons(id int,child_id int,instructor_id text,occur_date date);
 insert into lessons values(1,1,'I','2026-01-01'),(2,2,'J','2026-01-01');
 create view lessons_occurrences as select distinct id lesson_id,child_id,instructor_id,occur_date from lessons;
 create table payments(parent_uid text,amount int);
 insert into payments values('a',100),('b',200);
 create table riding_types(id int);
 insert into riding_types values(1);
 create function list_students() returns setof children language sql stable security invoker set search_path=${s},pg_catalog as $$select * from children$$;
 create function payroll_month_data(p_month date) returns int language sql as $$select 100$$;
 revoke execute on function payroll_month_data(date) from public;
 grant execute on function payroll_month_data(date) to service_role;
 ${i===4?'':`
 create table lesson_attendance(lesson_id int,child_id int,occur_date date,marked_by_id text,marked_by_uid text,marked_by_role text,attendance_status text,unique(lesson_id,child_id,occur_date));
 create table lesson_notes_simple(lesson_id int,child_id int,occur_date date,note text);
 create table secretarial_requests(id uuid primary key default gen_random_uuid(),request_type text, payload jsonb, lesson_occ_id uuid, from_date date, to_date date,requested_by_uid text,requested_by_role text,status text,decided_by_uid text,decided_at date,instructor_id text,child_id int,decision_note text);
 create table lesson_claims(id int); insert into lesson_claims values (1);
 create table instructor_weekly_availability(instructor_id_number text);
 create view v_secretarial_requests as select distinct * from secretarial_requests;
 create view lessons_with_children with(security_barrier=true) as select distinct lesson_id,child_id,occur_date,'hidden'::text child from lessons_occurrences;
 create table charges(parent_uid text);
 create table parent_credits(parent_uid text);
 create table charge_items(parent_uid text,child_id int,source_id int,item_code text,amount_agorot int);
 insert into charge_items values('a',1,11,'prior_month_lesson_credit',-4500),('b',2,12,'prior_month_lesson_credit',-4500);
 create table lesson_billing_items(id int,child_id int);
 create function payroll_reference_data() returns int language sql as $$select 1$$;
 revoke all on function payroll_reference_data() from public;
 grant execute on function payroll_reference_data() to service_role;
 create function my_completed_intakes() returns jsonb language sql security definer set search_path=pg_catalog as $$ select coalesce('[1]'::jsonb,null) $$;
 create function my_instructor_intakes() returns jsonb language sql security definer set search_path=pg_catalog as $$ select coalesce('[2]'::jsonb,null) $$;
 create function get_farm_management_dashboard(p_year int,p_instructor_id text default null) returns jsonb language plpgsql as $$ declare j jsonb:='{}'; begin return j; end; $$;
 revoke all on function my_completed_intakes(),my_instructor_intakes(),get_farm_management_dashboard(int,text) from public;
 grant execute on function my_completed_intakes(),my_instructor_intakes(),get_farm_management_dashboard(int,text) to authenticated;
 create table payment_plans(id int);
 create table farm_working_hours(id int);
 ${['charge_details_with_office_note','charges_with_office_notes','monthly_lessons_report','parent_charges_view','v_child_approval_balances','v_secretary_payments',...(i<2?['lessons_schedule_view_core','lessons_occurrences_with_resources']:[]),...(i===0?[]:['v_secretary_payoaents']),...(i===3?['lesson_billing_items_with_note']:[])].map(n=>'create view '+n+' as select distinct * from lessons_occurrences;').join('\n')}
 create view v_parent_charges as select distinct parent_uid,amount,'private'::text office_note from payments;
 create view lessons_schedule_view as select distinct *,'private'::text office_note from lessons_occurrences;
 create view lessons_occurrences_with_attendance as select distinct * from lessons_occurrences;
 create view lesson_billing_items_with_office_note as select distinct id from lesson_billing_items;
 ${i===3?'':'create view instructor_break_occurrences as select distinct * from instructor_weekly_availability;'}
 ${['claims_clalit_occurrences_v','claims_lessons_clalit_v','claims_lessons_maccabi_v','claims_lessons_meuhedet_v'].map(n=>'create view '+n+' as select distinct * from lesson_claims;').join('\n')}
 `}
 grant all on all tables in schema ${s} to anon,authenticated${i===4?'':',service_role'};
 ${[...(i>=2?['children']:[]),'payments','lessons',...(i===4?['instructors']:['charges','lesson_billing_items','lesson_attendance'])].map(n=>'alter table '+n+' enable row level security; create policy existing on '+n+' using(true) with check(true);').join('\n')}
 `).join('\n')+'reset search_path; create view public.lessons_with_children with(security_barrier=true) as select distinct * from bereshit_farm.lessons_with_children; grant all on public.lessons_with_children to anon,authenticated,service_role; create function bereshit_farm.get_farm_billing_summary(p_year int) returns jsonb language plpgsql as $$ declare j jsonb; begin return j; end; $$; revoke all on function bereshit_farm.get_farm_billing_summary(int) from public; grant execute on function bereshit_farm.get_farm_billing_summary(int) to authenticated;';
module.exports={farms,id,fixture};
