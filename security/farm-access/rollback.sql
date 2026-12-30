-- Same owner, same server. Atomic. No CASCADE. Refuse to overwrite drift.
begin;
set local search_path=pg_catalog;
set local lock_timeout='4s';
select pg_advisory_xact_lock(72461039);
do $rpc$
declare f record;
begin
 if (select count(*) from farm_guard_v1.routines)<>13 then raise exception 'Incomplete RPC snapshot'; end if;
 for f in select * from farm_guard_v1.routines loop
 if not exists(select from pg_proc p where p.oid=f.obj and p.proowner=f.owner_id and p.proacl is not distinct from f.grants and pg_get_functiondef(p.oid)=f.applied)
 then raise exception 'RPC drift %',f.obj; end if;
 execute f.original;
 if pg_get_functiondef(f.obj)<>f.original then raise exception 'RPC restore mismatch'; end if;
 end loop;
end $rpc$;
drop table farm_guard_v1.routines restrict;
do $$
declare r record; q text; p text; current_acl aclitem[];
begin
 if (select count(*) from farm_guard_v1.snapshot)<>151 then raise exception 'Incomplete snapshot'; end if;
 for r in select * from farm_guard_v1.snapshot order by ns,nm loop
 q:=format('%I.%I',r.ns,r.nm);
 if r.grantor<>current_user::regrole or to_regclass(q) is distinct from r.obj
 or not exists(select from pg_class where oid=r.obj and relowner=r.original_owner and relacl is not distinct from r.applied_acl
 and (r.kind='v' or relrowsecurity))
 or r.applied_policies is distinct from (select jsonb_agg(to_jsonb(pp) order by pp.polname) from pg_policy pp where polrelid=r.obj)
 then raise exception 'State drift on %',q; end if;
 if r.kind='v' then
 if pg_get_viewdef(r.obj,false) is distinct from r.applied_view then raise exception 'View drift %',q; end if;
 execute format('create or replace view %s as %s',q,r.old_view);
 if r.old_barrier is null then execute format('alter view %s reset (security_barrier)',q);
 else execute format('alter view %s set (security_barrier=%L)',q,r.old_barrier); end if;
 else
 if r.nm='instructors' and r.ns<>'toranto_farm' then execute format('drop view %I.booking_instructors_v1 restrict',r.ns); end if;
 if r.nm in ('children','instructors','secretarial_requests','lesson_attendance') then execute format('drop trigger fg_v1_transition on %s',q); end if;
 foreach p in array array['read','create','change','remove'] loop execute format('drop policy fg_v1_%s on %s',p,q); end loop;
 if not r.was_rls then
 execute format('drop policy fg_v1_base on %s',q);
 execute format('alter table %s disable row level security',q);
 end if;
 end if;
 if r.removed is not null then execute format('grant %s on table %s to anon',array_to_string(r.removed,','),q); end if;
 if r.auth_removed is not null then execute format('grant %s on table %s to authenticated',array_to_string(r.auth_removed,','),q); end if;
 select relacl into current_acl from pg_class where oid=r.obj;
 if (select jsonb_agg(to_jsonb(x) order by to_jsonb(x)::text) from aclexplode(current_acl) x)
 is distinct from (select jsonb_agg(to_jsonb(x) order by to_jsonb(x)::text) from aclexplode(r.old_acl) x)
 then raise exception 'ACL restore mismatch %',q; end if;
 end loop;
end $$;
drop function farm_guard_v1.transition(),farm_guard_v1.mine(text,text,text),farm_guard_v1.subject(),farm_guard_v1.actor(text) restrict;
drop table farm_guard_v1.snapshot restrict;
drop schema farm_guard_v1 restrict;
notify pgrst,'reload schema';
commit;
