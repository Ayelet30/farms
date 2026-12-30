-- Run as the installing owner. Expect 151 true results. Review before.sql again for external routines.
with directories as (
 select c.oid from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where n.nspname in ('bereshit_farm','good_point_farm','moacha_atarim_app','raanana_farm')
 and c.relname='booking_instructors_v1' and c.relkind='v' and c.relowner=current_user::regrole
 and c.reloptions @> array['security_barrier=true'] and pg_relation_is_updatable(c.oid,true)=0
 and not has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,TRIGGER,REFERENCES')
 and not has_any_column_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,REFERENCES')
 and not exists(select from pg_roles r where r.rolname in ('authenticated','service_role')
  and (not has_table_privilege(r.oid,c.oid,'SELECT')
   or has_table_privilege(r.oid,c.oid,'INSERT,UPDATE,DELETE,TRUNCATE,TRIGGER,REFERENCES')
   or has_any_column_privilege(r.oid,c.oid,'INSERT,UPDATE,REFERENCES')))
), checks as (
 select s.ns,s.nm,s.kind,s.was_rls,c.relrowsecurity as now_rls,s.removed,s.auth_removed,
 s.old_acl,c.relacl as new_acl,
 (c.relacl is not distinct from s.applied_acl and c.relowner=s.original_owner and
 c.oid=to_regclass(format('%I.%I',s.ns,s.nm)) and
 not has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
 and not has_any_column_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,REFERENCES')
 and not has_table_privilege('authenticated',c.oid,'TRUNCATE,TRIGGER,REFERENCES')
 and s.applied_policies is not distinct from (select jsonb_agg(to_jsonb(pp) order by pp.polname) from pg_policy pp where polrelid=s.obj)
 and case when s.kind='v' then c.reloptions @> array['security_barrier=true']
 and s.applied_view=pg_get_viewdef(c.oid,false) and not has_table_privilege('authenticated',c.oid,'INSERT,UPDATE,DELETE')
 else c.relrowsecurity and (select count(*) from pg_policy where polrelid=c.oid and not polpermissive and polname in ('fg_v1_read','fg_v1_create','fg_v1_change','fg_v1_remove'))=4
 and (s.nm not in ('children','instructors','secretarial_requests','lesson_attendance') or
 exists(select from pg_trigger where tgrelid=c.oid and tgname='fg_v1_transition' and tgenabled='O')) end) ok
 from farm_guard_v1.snapshot s left join pg_class c on c.oid=s.obj
)
select *,coalesce(ok,false) and count(*) over()=151 and (select count(*)=4 from directories)
 and (select count(*)=13 from farm_guard_v1.routines f join pg_proc p on p.oid=f.obj
 where p.proowner=f.owner_id and p.proacl is not distinct from f.grants and pg_get_functiondef(p.oid)=f.applied
 and not has_function_privilege('anon',p.oid,'execute')) as verified from checks order by ns,nm;
