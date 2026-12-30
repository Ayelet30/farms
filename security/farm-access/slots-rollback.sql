-- Restore the search definitions before rolling back the main guard.
begin;
set local search_path=pg_catalog;
set local lock_timeout='4s';
select pg_advisory_xact_lock(72461039);
do $restore$
declare a record; v oid;
begin
 if (select count(*) from farm_guard_v1.slot_snapshot)<>17 then raise exception 'Incomplete slot snapshot'; end if;
 for a in select * from farm_guard_v1.slot_snapshot loop
   if not exists(select from pg_proc p where p.oid=a.obj and p.proowner=a.owner_id and
       p.proacl is not distinct from a.grants and pg_get_functiondef(p.oid)=a.applied)
      or not exists(select from pg_proc p where p.oid=a.helper and p.proowner=a.owner_id and
       p.proacl is not distinct from a.helper_acl and pg_get_functiondef(p.oid)=a.helper_sql)
      or not exists(select from pg_class c where c.oid=a.busy_view and c.relowner=a.owner_id and
       c.relacl is not distinct from a.busy_acl and pg_get_viewdef(c.oid,false)=a.busy_sql)
   then raise exception 'Availability drift'; end if;
   execute a.original;
   if pg_get_functiondef(a.obj) is distinct from a.original then raise exception 'Slot restore mismatch'; end if;
   execute format('drop function %s restrict',a.helper::regprocedure);
 end loop;
 for v in select distinct busy_view from farm_guard_v1.slot_snapshot loop
   execute format('drop view %s restrict',v::regclass);
 end loop;
end $restore$;
drop table farm_guard_v1.slot_snapshot restrict;
notify pgrst,'reload schema';
commit;
