-- Expect 17 rows. No output contains source code or credentials.
select a.ns,p.proname,p.pronargs,
  coalesce(count(*) over()=17 and p.proowner=a.owner_id and not p.prosecdef
    and p.proacl is not distinct from a.grants and pg_get_functiondef(a.obj)=a.applied
    and h.proowner=a.owner_id and h.prosecdef and h.proacl is not distinct from a.helper_acl
    and pg_get_functiondef(a.helper)=a.helper_sql
    and not has_function_privilege('anon',a.helper,'execute')
    and has_function_privilege('authenticated',a.helper,'execute')
    and c.relowner=a.owner_id and pg_get_viewdef(a.busy_view,false)=a.busy_sql
    and c.relacl is not distinct from a.busy_acl
    and not exists(select from pg_roles r where r.rolname in ('anon','authenticated','service_role')
      and has_table_privilege(r.oid,a.busy_view,'SELECT')),false) verified
 from farm_guard_v1.slot_snapshot a
 left join pg_proc p on p.oid=a.obj left join pg_proc h on h.oid=a.helper
 left join pg_class c on c.oid=a.busy_view order by 1,2,3;
