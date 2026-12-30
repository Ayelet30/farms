-- Development candidate. Run as the database owner, with before.sql reviewed.
begin;
set local search_path=pg_catalog;
set local lock_timeout='4s';
select pg_advisory_xact_lock(72461039);
do $init$
begin
 if not exists (select from pg_roles where rolname=current_user and (rolsuper or rolbypassrls))
 or not exists (select from pg_roles where rolname='service_role' and rolbypassrls)
 or exists (select from pg_roles where rolname in ('anon','authenticated') and (rolsuper or rolbypassrls))
 then raise exception 'Unexpected owner or API role attributes'; end if;
 if to_regnamespace('farm_guard_v1') is not null and not exists(
 select from pg_namespace where nspname='farm_guard_v1' and nspowner=current_user::regrole
 and to_regclass('farm_guard_v1.snapshot') is not null)
 then raise exception 'Private namespace collision'; end if;
end $init$;
create schema if not exists farm_guard_v1;
revoke all on schema farm_guard_v1 from public,anon,authenticated;
grant usage on schema farm_guard_v1 to authenticated,service_role;
create table if not exists farm_guard_v1.snapshot(
 obj oid primary key, ns text, nm text, kind text, was_rls boolean,
 old_view text, old_barrier text, auth_removed text[], removed text[], old_acl aclitem[], applied_acl aclitem[], applied_view text,
 applied_policies jsonb, grantor oid, original_options text[], original_owner oid
);
revoke all on farm_guard_v1.snapshot from public,anon,authenticated,service_role;
create or replace function farm_guard_v1.actor(farm text) returns text
language sql stable security definer set search_path=pg_catalog as $$
 with j as (select nullif(current_setting('request.jwt.claims',true),'')::jsonb c)
 select u.role_in_tenant::text from j
 join public.tenant_users u on u.uid::text=c->>'sub' and u.is_active
 and u.tenant_id::text=c->>'tenant_id' and u.role_in_tenant::text=c->>'role_in_tenant'
 join public.farms f on f.id=u.tenant_id and f.schema_name=farm
 where c->>'role'='authenticated' and nullif(c->>'sub','') is not null
 and (select count(*) from public.farms z where z.schema_name=farm)=1
 limit 1
$$;
create or replace function farm_guard_v1.subject() returns text language sql stable
set search_path=pg_catalog as $$
 select nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub'
$$;
-- Only self-bound lookups. No caller-selected UID or tenant id.
create or replace function farm_guard_v1.mine(farm text, mode text, object_id text) returns boolean
language plpgsql stable security definer set search_path=pg_catalog as $$
declare a text:=farm_guard_v1.actor(farm); ok boolean:=false;
begin
 if a='parent' and mode='child' then
  execute format('select exists(select from %I.children where child_uuid::text=$1 and parent_uid=$2)',farm)
  into ok using object_id,farm_guard_v1.subject();
 elsif a='instructor' and mode in ('teacher','availability') then
  execute format('select exists(select from %I.instructors where id_number=$1 and uid=$2 %s)',farm,
   case when mode='availability' then 'and allow_availability_edit is true' else '' end)
  into ok using object_id,farm_guard_v1.subject();
 end if;
 return ok;
end $$;
revoke all on function farm_guard_v1.actor(text),farm_guard_v1.subject(),farm_guard_v1.mine(text,text,text) from public,anon;
grant execute on function farm_guard_v1.actor(text),farm_guard_v1.subject(),farm_guard_v1.mine(text,text,text) to authenticated,service_role;
-- Row transitions require both a permitted role and a minimal set of changed fields.
create or replace function farm_guard_v1.transition() returns trigger
language plpgsql set search_path=pg_catalog as $$
declare a text; fields text[]; oldj jsonb:=to_jsonb(old); newj jsonb:=to_jsonb(new);
begin
 if current_user not in ('anon','authenticated') then return new; end if;
 a:=farm_guard_v1.actor(tg_table_schema);
 if a in ('secretary','admin') then return new; end if;
 case
 when tg_table_name='children' and a='parent' and
 (oldj->>'status',newj->>'status') in (('Active','Pending Deletion Approval'),('Pending Deletion Approval','Active'))
 then fields:=array['status'];
 when tg_table_name='secretarial_requests' and oldj->>'status'='PENDING'
 and newj->>'status'='CANCELLED_BY_REQUESTER' then fields:=array['status','decided_at','decision_note'];
 when tg_table_name='instructors' and a='instructor' then fields:=array['first_name','last_name','phone','address','gender','license_id','certificate','education','about','birth_date','min_age_years','max_age_years','color_hex','notify','photo_url','non_therapy_riding_types','taught_child_genders','min_age_years_male','max_age_years_male','min_age_years_female','max_age_years_female','accepts_makeup_others'];
 when tg_table_name='lesson_attendance' and a='instructor' then fields:=array['attendance_status','marked_by_uid','marked_by_id','marked_by_role','marked_at'];
 else raise insufficient_privilege;
 end case;
 if oldj-fields is distinct from newj-fields then raise insufficient_privilege; end if;
 return new;
end $$;
revoke all on function farm_guard_v1.transition() from public,anon,authenticated;

do $migrate$
declare
 t record; s text; n text; q text; a text; staff text; member text; own text; teacher text; child text; self_request text;
 rd text; ins text; upd text; del text; chk text; gate text; privileges text[]; snap farm_guard_v1.snapshot;
 orig text; cols text; pol jsonb; directory text; grants aclitem[]; vdef text;
begin
 for t in
 with farms as (
 select nspname::text ns from pg_namespace where nspname in ('bereshit_farm','good_point_farm','moacha_atarim_app','raanana_farm','toranto_farm')
 ), plan as (
 select ns,unnest(array['riding_types','children','instructors','lessons','payments','lessons_occurrences']) nm from farms
 union all select ns,unnest(array['farm_working_hours','instructor_weekly_availability','lesson_claims','lesson_notes_simple','charge_items','parent_credits',
 'payment_plans','secretarial_requests','lesson_attendance','charges','lesson_billing_items','claims_clalit_occurrences_v',
 'claims_lessons_clalit_v','claims_lessons_maccabi_v','claims_lessons_meuhedet_v','lesson_billing_items_with_office_note',
 'lessons_occurrences_with_attendance','lessons_schedule_view','v_parent_charges']) from farms where ns<>'toranto_farm'
 union all select ns,'instructor_break_occurrences' from farms where ns not in ('raanana_farm','toranto_farm')
 union all select ns,unnest(array['charge_details_with_office_note','charges_with_office_notes','lessons_with_children',
 'monthly_lessons_report','parent_charges_view','v_child_approval_balances','v_secretarial_requests','v_secretary_payments'])
 from farms where ns<>'toranto_farm'
 union all select ns,unnest(array['lessons_occurrences_with_resources','lessons_schedule_view_core'])
 from farms where ns in ('bereshit_farm','good_point_farm')
 union all select ns,'v_secretary_payoaents' from farms where ns in ('good_point_farm','moacha_atarim_app','raanana_farm')
 union all select 'raanana_farm','lesson_billing_items_with_note'
 union all select 'public','lessons_with_children'
 union all select 'public','tenant_users'
 )
 select p.*,c.oid,c.relkind,c.relowner,c.relacl,c.reloptions,c.relrowsecurity,c.relforcerowsecurity
 from plan p left join pg_class c on c.oid=to_regclass(format('%I.%I',p.ns,p.nm))
 order by p.ns,case when p.nm='lessons_occurrences' then 0 else 1 end,p.nm
 loop
 s:=t.ns; n:=t.nm; q:=format('%I.%I',s,n);
 if t.oid is null or t.relkind not in ('r','v') or t.relowner in ('anon'::regrole,'authenticated'::regrole)
 or (s<>'public' and (select count(*) from public.farms where schema_name=s)<>1)
 then raise exception 'Missing, ambiguous or unsupported object %',q; end if;
 select * into snap from farm_guard_v1.snapshot where obj=t.oid;
 if found then
 if snap.applied_acl is distinct from t.relacl or snap.original_owner<>t.relowner or snap.ns<>s or snap.nm<>n or
 (t.relkind='r' and not t.relrowsecurity) or
 (t.relkind='v' and (snap.applied_view is distinct from pg_get_viewdef(t.oid,false) or not coalesce(t.reloptions @> array['security_barrier=true'],false))) or
 snap.applied_policies is distinct from (select jsonb_agg(to_jsonb(pp) order by pp.polname) from pg_policy pp where polrelid=t.oid)
 then raise exception 'State drift on %',q; end if;
 continue;
 end if;
 if exists(select from farm_guard_v1.snapshot where ns=s and nm=n) or
 exists(select from pg_attribute where attrelid=t.oid and attacl is not null and not attisdropped)
 then raise exception 'Review replacement or column grants on %',q; end if;
 if exists(select from aclexplode(t.relacl) where grantee in ('anon'::regrole,'authenticated'::regrole) and (grantor<>current_user::regrole or is_grantable))
 then raise exception 'Review grant chain on %',q; end if;
 select array_agg(privilege_type order by privilege_type) into privileges from aclexplode(t.relacl)
 where grantee='anon'::regrole;
 orig:=case when t.relkind='v' then pg_get_viewdef(t.oid,false) end;
 insert into farm_guard_v1.snapshot(obj,ns,nm,kind,was_rls,old_view,removed,old_acl,grantor,original_options,original_owner,old_barrier)
 values(t.oid,s,n,t.relkind,t.relrowsecurity,orig,privileges,t.relacl,current_user::regrole,t.reloptions,t.relowner,
 (select option_value from pg_options_to_table(t.reloptions) where option_name='security_barrier'));
 if privileges is not null then
 execute format('revoke %s on table %s from anon restrict',array_to_string(privileges,','),q);
 end if;
 select array_agg(privilege_type order by privilege_type) into privileges from aclexplode(t.relacl)
 where grantee='authenticated'::regrole and
 (privilege_type in ('TRUNCATE','TRIGGER','REFERENCES','MAINTAIN') or (t.relkind='v' and privilege_type<>'SELECT'));
 if privileges is not null then
 update farm_guard_v1.snapshot set auth_removed=privileges where obj=t.oid;
 execute format('revoke %s on table %s from authenticated restrict',array_to_string(privileges,','),q);
 end if;
 if has_table_privilege('anon',t.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') or
 has_table_privilege('authenticated',t.oid,'TRUNCATE,TRIGGER,REFERENCES') or
 (t.relkind='v' and has_table_privilege('authenticated',t.oid,'INSERT,UPDATE,DELETE'))
 then raise exception 'Inherited privileges require review on %',q; end if;
 a:=format('(select farm_guard_v1.actor(%L))',s);
 staff:=a||' in (''admin'',''secretary'')';
 member:=a||' in (''admin'',''secretary'',''instructor'',''parent'',''independent'',''manager'')';
 own:=format('(%s=''parent'' and parent_uid=(select farm_guard_v1.subject()))',a);
 teacher:=format('farm_guard_v1.mine(%L,''teacher'',instructor_id::text)',s);
 child:=format('farm_guard_v1.mine(%L,''child'',child_id::text)',s);
 rd:=staff; ins:=staff; upd:=staff; del:=staff; chk:=null;
 case
 when n='tenant_users' then
 -- The role picker needs all and only the current user's own active memberships.
 gate:='(select farm_guard_v1.actor(f.schema_name) from public.farms f where f.id=tenant_users.tenant_id)';
 rd:=format('((uid=(select farm_guard_v1.subject()) and is_active) or %s in (''admin'',''secretary''))',gate);
 ins:=format('(%s in (''admin'',''secretary'') and role_in_tenant::text in (''parent'',''instructor'',''independent''))',gate);
 upd:=ins; del:=ins;
 when n='lessons_with_children' and s='public' then
 -- Legacy cross-schema alias. Never derive the target farm from a caller parameter.
 rd:='false';
 when n='lessons_with_children' then
 rd:=format('(%s or (%s=''instructor'' and exists(select from %I.lessons_occurrences o where o.lesson_id=src.lesson_id and o.occur_date=src.occur_date and o.child_id=src.child_id and farm_guard_v1.mine(%L,''teacher'',o.instructor_id::text))))',staff,a,s,s);
 when n='lessons_occurrences_with_resources' then rd:='('||staff||' or '||teacher||')';
 when n='v_secretarial_requests' then
 rd:=format('(%s or (%s in (''parent'',''instructor'',''independent'') and requested_by_role::text=%s and requested_by_uid=(select farm_guard_v1.subject())))',staff,a,a);
 when n in ('charge_details_with_office_note','charges_with_office_notes','lessons_schedule_view_core','monthly_lessons_report',
 'parent_charges_view','v_child_approval_balances','v_secretary_payments','v_secretary_payoaents','lesson_billing_items_with_note') then rd:=staff;
 when n='children' then
 rd:=format('(%s or %s or %s or (%s=''instructor'' and exists(select from %I.lessons_occurrences o where o.child_id=children.child_uuid and farm_guard_v1.mine(%L,''teacher'',o.instructor_id::text))))',staff,own,teacher,a,s,s);
 upd:='('||staff||' or '||own||')';
 when n='instructors' then
 rd:=format('(%s or (%s=''instructor'' and uid=(select farm_guard_v1.subject())))',staff,a); upd:=rd;
 when n='instructor_weekly_availability' then
 rd:=member;
 ins:=format('(%s or farm_guard_v1.mine(%L,''availability'',instructor_id_number::text))',staff,s);
 upd:=ins; del:=ins;
 when n in ('farm_working_hours','riding_types','payment_plans','instructor_break_occurrences') then rd:=member;
 when n in ('lesson_claims','claims_clalit_occurrences_v','claims_lessons_clalit_v','claims_lessons_maccabi_v','claims_lessons_meuhedet_v') then
 rd:='('||staff||' or '||a||'=''manager'')'; ins:=rd; upd:=rd; del:=rd;
 when n in ('payments','parent_credits','v_parent_charges','charges') then rd:='('||staff||' or '||own||')';
 -- Adjustment metadata contains internal approval notes. Only staff and
 -- existing BYPASSRLS services need raw rows. Keep all existing DML grant ceilings.
 when n in ('charge_items','lesson_billing_items_with_office_note') then rd:=staff;
 when n='lesson_billing_items' then rd:='('||staff||' or '||child||')';
 when n in ('lessons','lessons_occurrences','lessons_occurrences_with_attendance') then
 rd:=format('(%s or %s or %s)',staff,teacher,child);
 when n='lessons_schedule_view' then rd:='('||staff||' or '||teacher||')';
 when n in ('lesson_attendance','lesson_notes_simple') then
 rd:=format('(%s or (%s=''instructor'' and exists(select from %I.lessons_occurrences o where o.lesson_id=%I.lesson_id and o.child_id=%I.child_id and o.occur_date=%I.occur_date and farm_guard_v1.mine(%L,''teacher'',o.instructor_id::text))))',staff,a,s,n,n,n,s);
 ins:=rd;
 if n='lesson_attendance' then
 upd:=rd;
 ins:=format('(%s or (%s and marked_by_id::text=(select farm_guard_v1.subject()) and marked_by_role::text=''instructor'' and marked_by_uid is null))',staff,rd);
 chk:=ins;
 end if;
 when n='secretarial_requests' then
 self_request:=format('(%s in (''parent'',''independent'',''instructor'') and requested_by_role::text=%s and requested_by_uid=(select farm_guard_v1.subject()))',a,a);
 rd:='('||staff||' or '||self_request||')';
 ins:=format('(%s or (%s and status::text=''PENDING'' and decided_by_uid is null and decided_at is null and (child_id is null or %s) and (%s<>''instructor'' or %s)))',staff,self_request,child,a,teacher);
 upd:=rd;
 else raise exception 'Unclassified object %',q;
 end case;
 if t.relkind='r' then
 if not t.relrowsecurity then
 execute format('create policy fg_v1_base on %s for all to authenticated using (true) with check (true)',q);
 end if;
 execute format('create policy fg_v1_read on %s as restrictive for select to authenticated using (%s)',q,rd);
 execute format('create policy fg_v1_create on %s as restrictive for insert to authenticated with check (%s)',q,ins);
 execute format('create policy fg_v1_change on %s as restrictive for update to authenticated using (%s) with check (%s)',q,upd,coalesce(chk,upd));
 execute format('create policy fg_v1_remove on %s as restrictive for delete to authenticated using (%s)',q,del);
 if n in ('children','instructors','secretarial_requests','lesson_attendance') then
 execute format('create trigger fg_v1_transition before update on %s for each row execute function farm_guard_v1.transition()',q);
 end if;
 if not t.relrowsecurity then execute format('alter table %s enable row level security',q); end if;
 if n='instructors' and s<>'toranto_farm' then
 directory:=format('%I.booking_instructors_v1',s);
 execute format('create view %s with(security_barrier=true) as select id_number,uid,first_name,last_name,gender,certificate,about,education,accepts_makeup_others,status,taught_child_genders,min_age_years_male,max_age_years_male,min_age_years_female,max_age_years_female from %s where %s or current_user=''service_role'' offset 0',directory,q,member);
 execute format('revoke all on table %s from public,anon,authenticated,service_role',directory);
 execute format('grant select on table %s to authenticated,service_role',directory);
 end if;
 else
 -- Retain the original owner and dependency tree. No new grants on source tables.
 if t.reloptions && array['security_invoker=true','security_invoker=on'] or pg_relation_is_updatable(t.oid,true)<>0
 then raise exception 'Review invoker/updatable view %',q; end if;
 select string_agg(case when attname in ('child','office_note','occurrence_change_note','occurrence_change_created_by_uid')
 then format('case when %s or current_user=''service_role'' then src.%I else null end as %I',staff,attname,attname)
 else format('src.%I',attname) end,',' order by attnum) into cols
 from pg_attribute where attrelid=t.oid and attnum>0 and not attisdropped;
 execute format('create or replace view %s with(security_barrier=true) as select %s from (%s) src where current_user=''service_role'' or (%s)',q,cols,rtrim(orig,E'; \n\r'),rd);
 end if;
 update farm_guard_v1.snapshot set applied_acl=(select relacl from pg_class where oid=t.oid),
 applied_view=case when t.relkind='v' then pg_get_viewdef(t.oid,false) end,
 applied_policies=(select jsonb_agg(to_jsonb(pp) order by pp.polname) from pg_policy pp where polrelid=t.oid)
 where obj=t.oid;
 end loop;
 if (select count(*) from farm_guard_v1.snapshot)<>151 then raise exception 'Unexpected manifest'; end if;
end $migrate$;
-- Existing endpoints only. Keep OID, argument defaults, ownership and original query.
create table if not exists farm_guard_v1.routines(
 obj oid primary key, original text, applied text, owner_id oid, grants aclitem[]
);
revoke all on farm_guard_v1.routines from public,anon,authenticated,service_role;
do $rpc$
declare f record; old_sql text; guarded text; expected int:=0;
begin
 for f in
 select p.oid,p.proowner,p.proacl,p.proname,p.prosrc,p.prosecdef,p.pronargs,p.prorettype,p.proretset,
 n.nspname ns,l.lanname from pg_proc p join pg_namespace n on n.oid=p.pronamespace join pg_language l on l.oid=p.prolang
 where n.nspname in ('bereshit_farm','good_point_farm','moacha_atarim_app','raanana_farm')
 and (p.proname in ('my_completed_intakes','my_instructor_intakes','get_farm_management_dashboard') or
 (n.nspname='bereshit_farm' and p.proname='get_farm_billing_summary'))
 loop
 expected:=expected+1;
 old_sql:=pg_get_functiondef(f.oid);
 if exists(select from farm_guard_v1.routines where obj=f.oid) then
 if not exists(select from farm_guard_v1.routines where obj=f.oid and applied=old_sql and owner_id=f.proowner and grants is not distinct from f.proacl)
 then raise exception 'RPC drift %',f.oid::regprocedure; end if;
 continue;
 end if;
 if has_function_privilege('anon',f.oid,'execute') or f.prorettype<>'jsonb'::regtype or f.proretset
 or not has_function_privilege(f.proowner,'farm_guard_v1.actor(text)','execute')
 or f.prosrc='' or position(f.prosrc in old_sql)=0
 then raise exception 'Review RPC %',f.oid::regprocedure; end if;
 if f.proname in ('my_completed_intakes','my_instructor_intakes') then
 if f.lanname<>'sql' or not f.prosecdef or f.pronargs<>0 or f.prosrc !~* '^\s*select\s+coalesce'
 then raise exception 'Unexpected intake body %',f.oid::regprocedure; end if;
 guarded:=format('select case when current_setting(''role'',true)=''service_role'' or farm_guard_v1.actor(%L)=''instructor'' then (%s) else ''[]''::jsonb end',f.ns,rtrim(f.prosrc,E'; \n\r'));
 else
 if f.lanname<>'plpgsql' or f.prosecdef or f.prosrc !~* '^\s*declare' or f.prosrc !~* 'end;\s*$'
 then raise exception 'Unexpected dashboard body %',f.oid::regprocedure; end if;
 guarded:=format('begin if current_user<>''service_role'' and coalesce(farm_guard_v1.actor(%L),'''') not in (''admin'',''secretary'') then raise insufficient_privilege; end if; %s end;',f.ns,f.prosrc);
 end if;
 execute replace(old_sql,f.prosrc,guarded);
 insert into farm_guard_v1.routines values(f.oid,old_sql,pg_get_functiondef(f.oid),f.proowner,f.proacl);
 end loop;
 if expected<>13 or (select count(*) from farm_guard_v1.routines)<>13 then raise exception 'Review RPC coverage'; end if;
end $rpc$;
-- Validate newly created views even on rerun, including inherited and column grants.
-- A tenant default ACL must never turn the directory into a write path to instructors.
do $directory$
declare farm text; v oid;
begin
 foreach farm in array array['bereshit_farm','good_point_farm','moacha_atarim_app','raanana_farm'] loop
  v:=to_regclass(format('%I.booking_instructors_v1',farm));
  if v is null or not exists(
    select from pg_class where oid=v and relkind='v' and relowner=current_user::regrole
    and reloptions @> array['security_barrier=true'] and pg_relation_is_updatable(v,true)=0)
    or has_table_privilege('anon',v,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,TRIGGER,REFERENCES')
    or has_any_column_privilege('anon',v,'SELECT,INSERT,UPDATE,REFERENCES')
    or exists(select from pg_roles r where r.rolname in ('authenticated','service_role')
       and (not has_table_privilege(r.oid,v,'SELECT')
        or has_table_privilege(r.oid,v,'INSERT,UPDATE,DELETE,TRUNCATE,TRIGGER,REFERENCES')
        or has_any_column_privilege(r.oid,v,'INSERT,UPDATE,REFERENCES')))
  then raise exception 'Review directory defaults for %',farm; end if;
 end loop;
end $directory$;
notify pgrst,'reload schema';
commit;
