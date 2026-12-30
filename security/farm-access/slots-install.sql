-- Companion to install.sql. Local candidate only. Apply after the core migration.
-- The caller-facing routines remain SECURITY INVOKER. No direct grants on busy rows.
begin;
set local search_path=pg_catalog;
set local lock_timeout='4s';
select pg_advisory_xact_lock(72461039);
create table if not exists farm_guard_v1.slot_snapshot(
 obj oid primary key, ns text not null, original text not null, applied text not null,
 owner_id oid not null, grants aclitem[], helper oid not null, helper_sql text not null,
 helper_acl aclitem[], busy_view oid not null, busy_sql text not null, busy_acl aclitem[]
);
revoke all on farm_guard_v1.slot_snapshot from public,anon,authenticated,service_role;
do $install$
declare
 f record; prior farm_guard_v1.slot_snapshot%rowtype; src text; old_sql text; next_body text;
 view_name text; busy regclass; def text; helper text; hid regprocedure;
 args text; arg_types text; result_type text; fragment text; calc text; replacement text;
 n int:=0; guard text; previous_schema text;
begin
 if (select count(*) from farm_guard_v1.snapshot)<>151 or
    (select count(*) from farm_guard_v1.routines)<>13 or
    not exists(select from pg_class where oid='farm_guard_v1.slot_snapshot'::regclass and relowner=current_user::regrole)
 then raise exception 'Verify core guards first'; end if;
 for f in
   with expected(ns,nm,argc,fingerprint) as (values
      ('bereshit_farm','get_public_riding_slots',3,'bc8f8004996de6254fa6a662973ee1348b7a14ba1a49d35b155dbe8a787e00fe'),
      ('moacha_atarim_app','get_public_riding_slots',3,'bc8f8004996de6254fa6a662973ee1348b7a14ba1a49d35b155dbe8a787e00fe'),
      ('moacha_atarim_app','find_series_slots_with_skips',5,'749ed0b8044a9d5e455f561d611a5c4aebf91631a10490febeca085110e14261'),
      ('bereshit_farm','find_series_slots_with_skips',5,'46f5cad99744926af3ffc6444412cb7d5e780da834bca38572d11b6775f40b30'),
      ('moacha_atarim_app','find_makeup_slots_for_lesson_by_id_number',4,'f6d21e7895a007265892005118606ad0140a625a9c7c1ab8e65c41fe5e615744'),
      ('moacha_atarim_app','find_open_ended_series_slots_with_skips',3,'eb38d45fbb1c7031b686809aa8cb31b4d71c0d1edaa691897a5821ac8898e4af'),
      ('raanana_farm','find_makeup_slots_for_lesson_by_id_number',4,'f6d21e7895a007265892005118606ad0140a625a9c7c1ab8e65c41fe5e615744'),
      ('raanana_farm','find_series_slots_with_skips',5,'f102ee5debf878fa3f76db2a4287c9635bc76fef2535772298792258a3a2730c'),
      ('raanana_farm','get_public_riding_slots',3,'bc8f8004996de6254fa6a662973ee1348b7a14ba1a49d35b155dbe8a787e00fe'),
      ('good_point_farm','find_makeup_slots_for_lesson_by_id_number',4,'f6d21e7895a007265892005118606ad0140a625a9c7c1ab8e65c41fe5e615744'),
      ('good_point_farm','find_makeup_slots_for_lesson_by_id_number',3,'dff249282bbcd994e756d25ba901041d5bf100ec7477595978be3f238faff315'),
      ('good_point_farm','find_series_slots_with_skips',5,'46f5cad99744926af3ffc6444412cb7d5e780da834bca38572d11b6775f40b30'),
      ('good_point_farm','get_public_riding_slots',3,'bc8f8004996de6254fa6a662973ee1348b7a14ba1a49d35b155dbe8a787e00fe'),
      ('bereshit_farm','find_open_ended_series_slots_with_skips',5,'c710ceefe276ed57fdec74f203b2ab0424e9c0f4fa870af7aabdb59a05d9f12d'),
      ('raanana_farm','find_open_ended_series_slots_with_skips',5,'c710ceefe276ed57fdec74f203b2ab0424e9c0f4fa870af7aabdb59a05d9f12d'),
      ('good_point_farm','find_open_ended_series_slots_with_skips',5,'c710ceefe276ed57fdec74f203b2ab0424e9c0f4fa870af7aabdb59a05d9f12d'),
      ('bereshit_farm','find_makeup_slots_for_lesson_by_id_number',4,'f6d21e7895a007265892005118606ad0140a625a9c7c1ab8e65c41fe5e615744'))
   select e.*,p.oid,p.prosrc,p.prosecdef,p.proacl,p.proowner,p.proargnames,p.prolang
   from expected e join pg_namespace s on s.nspname=e.ns join pg_proc p
     on p.pronamespace=s.oid and p.proname=e.nm and p.pronargs=e.argc
   order by e.ns,e.nm,e.argc
 loop
   n:=n+1;
   if f.prosecdef or f.proowner<>current_user::regrole then raise exception 'Unexpected slot owner or mode'; end if;
   old_sql:=pg_get_functiondef(f.oid);
   select * into prior from farm_guard_v1.slot_snapshot where obj=f.oid;
   if found then
     if prior.applied is distinct from old_sql or prior.grants is distinct from f.proacl
        or prior.owner_id<>f.proowner or not exists(select from pg_proc where oid=prior.helper
          and proowner=prior.owner_id and proacl is not distinct from prior.helper_acl and pg_get_functiondef(oid)=prior.helper_sql)
        or not exists(select from pg_class where oid=prior.busy_view and relowner=prior.owner_id
          and relacl is not distinct from prior.busy_acl and pg_get_viewdef(oid,false)=prior.busy_sql)
     then raise exception 'Availability drift %',f.oid::regprocedure; end if;
     continue;
   end if;
   src:=f.prosrc;
   if encode(sha256(convert_to(replace(replace(src,f.ns,'fixture'),chr(13),''),'UTF8')),'hex')<>f.fingerprint
      or position(src in old_sql)=0 then raise exception 'Unreviewed availability definition %',f.oid::regprocedure; end if;
   if previous_schema is distinct from f.ns then
     previous_schema:=f.ns;
     view_name:=format('farm_guard_v1.%I',f.ns||'_busy');
     select old_view into strict def from farm_guard_v1.snapshot
       where ns=f.ns and nm='lessons_occurrences' and original_owner=current_user::regrole
         and applied_view=pg_get_viewdef(obj,false);
     -- Keep only columns needed by the original occupancy expressions. Never grant SELECT.
     execute format('create view %s with(security_barrier=true) as select lesson_id,child_id,occur_date,
       instructor_id,start_time,end_time,status,is_cancellation from (%s) src',view_name,rtrim(def,E'; \r\n'));
     execute format('revoke all on %s from public,anon,authenticated,service_role',view_name);
     busy:=view_name::regclass;
     if exists(select from pg_roles r where r.rolname in ('anon','authenticated','service_role')
        and has_table_privilege(r.oid,busy,'SELECT')) then raise exception 'Unexpected private view grant'; end if;
     if not exists(select from pg_proc p join pg_namespace s on s.oid=p.pronamespace
        where s.nspname=f.ns and p.proname='open_ended_virtual_occurrences'
        and p.proowner=current_user::regrole and p.pronargs=3 and not p.prosecdef
        and encode(sha256(convert_to(replace(replace(p.prosrc,f.ns,'fixture'),chr(13),''),'UTF8')),'hex')='93260a73ce0e6c0e6d8aa7c929bf73b837a4692f6dd1d042268f74f64a0ee95b')
        or not exists(select from pg_proc p join pg_namespace s on s.oid=p.pronamespace
        where s.nspname=f.ns and p.proname='hebrew_dow' and p.proowner=current_user::regrole
        and p.pronargs=1 and not p.prosecdef
        and encode(sha256(convert_to(replace(replace(p.prosrc,f.ns,'fixture'),chr(13),''),'UTF8')),'hex')='f1f8d9beb773f5ef4d90869e171be133e7909fbbe94d241d458bd1fa7fc7d486')
     then raise exception 'Unreviewed calendar dependency'; end if;
   end if;
   helper:=format('farm_guard_v1.%I','capacity_'||f.oid::text);
   guard:=format('if current_setting(''role'',true) is distinct from ''service_role'' and
     coalesce(farm_guard_v1.actor(%L),'''') not in (''parent'',''independent'',''instructor'',''manager'',''secretary'',''admin'')
     then raise insufficient_privilege; end if;',f.ns);
   if f.nm='get_public_riding_slots' then
     args:='p_riding_type_id uuid,p_from_date date,p_to_date date';
     arg_types:='uuid,date,date';
     result_type:=pg_get_function_result(f.oid);
     calc:='return query '||rtrim(src,E'; \n\r ')||';';
     next_body:=format('select * from %s($1,$2,$3)',helper);
   else
     args:='p_day date,p_teacher text,p_start time,p_finish time';
     arg_types:='date,text,time,time';
     result_type:='bigint';
     -- Move only the existing aggregate, retaining every farm-specific date and overlap predicate.
     if f.nm='find_makeup_slots_for_lesson_by_id_number' then
       -- Cut only the pinned expression between these projection aliases.
       fragment:=split_part(split_part(src,'as max_capacity,',2),'as active_children',1);
       if fragment='' or position('open_ended_virtual_occurrences' in fragment)=0
          or position('count(distinct lo.child_id)' in fragment)=0
          or position('from slots_after_unavailability' in fragment)>0
       then raise exception 'Unknown makeup projection %',f.oid::regprocedure; end if;
       calc:=replace(replace(replace(replace(fragment,'s.occur_date','p_day'),
         's.instructor_id_number','p_teacher'),'s.start_time','p_start'),'s.end_time','p_finish');
       replacement:=format(' %s(s.occur_date,s.instructor_id_number,s.start_time,s.end_time) ',helper);
     else
       fragment:=substring(src from $re$(?is)select count\(distinct x\.child_id\).*?\)\s*x\s*;$re$);
       calc:=regexp_replace(fragment,'into\s+v_active_children','','i');
       calc:=replace(replace(replace(replace(calc,'v_occur_date','p_day'),'v_instr_id','p_teacher'),
                     'v_slot_start','p_start'),'v_slot_end','p_finish');
       replacement:=format('v_active_children := %s(v_occur_date,v_instr_id,v_slot_start,v_slot_end);',helper);
     end if;
     if fragment is null or position(f.ns||'.lessons_occurrences' in fragment)=0
     then raise exception 'Unexpected count expression %',f.oid::regprocedure; end if;
     calc:='return ('||rtrim(calc,E'; \n\r ')||')::bigint;';
     next_body:=replace(replace(src,fragment,replacement),f.ns||'.instructors',f.ns||'.booking_instructors_v1');
     -- The pinned three-argument overload also declares two unused SELECT-only CTEs.
     -- Discard them only if they have no consumers in the remaining query.
     if f.nm='find_makeup_slots_for_lesson_by_id_number' and f.argc=3 then
       if strpos(next_body,'existing_lessons as')<=0 or strpos(next_body,'candidate_slots as')<=strpos(next_body,'existing_lessons as')
       then raise exception 'Unknown legacy CTE'; end if;
       next_body:=left(next_body,strpos(next_body,'existing_lessons as')-1)||substr(next_body,strpos(next_body,'candidate_slots as'));
       if next_body ~* 'existing_lessons' then raise exception 'Unexpected legacy CTE'; end if;
     end if;
     if position(f.ns||'.instructors' in next_body)>0 or position(f.ns||'.lessons' in next_body)>0 or
        position('.booking_instructors_v1' in next_body)=0 then raise exception 'Unexpected remaining dependency'; end if;
   end if;
   calc:=replace(calc,f.ns||'.lessons_occurrences',view_name);
   execute format('create function %s(%s) returns %s language plpgsql stable security definer
      set search_path=pg_catalog,pg_temp as %L',helper,args,result_type,'begin '||guard||' '||calc||' end;');
   hid:=(helper||'('||arg_types||')')::regprocedure;
   execute format('revoke all on function %s from public,anon,authenticated,service_role',hid);
   execute format('grant execute on function %s to authenticated,service_role',hid);
   if has_function_privilege('anon',hid,'execute') then raise exception 'Unexpected helper defaults'; end if;
   execute replace(old_sql,src,next_body);
   insert into farm_guard_v1.slot_snapshot
     select f.oid,f.ns,old_sql,pg_get_functiondef(f.oid),f.proowner,f.proacl,hid,pg_get_functiondef(hid),
       p.proacl,busy,pg_get_viewdef(busy,false),c.relacl from pg_proc p,pg_class c where p.oid=hid and c.oid=busy;
 end loop;
 if n<>17 or (select count(*) from farm_guard_v1.slot_snapshot)<>17
 then raise exception 'Incomplete availability coverage'; end if;
end $install$;
notify pgrst,'reload schema';
commit;
