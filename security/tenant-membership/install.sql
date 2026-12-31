-- Candidate only. Deploy authenticated first-login client BEFORE enabling this.
-- Requires postgres, reviewed baseline, and a separate production approval.
begin;
set local lock_timeout = '3s';
set local search_path = pg_catalog;
lock table public.tenant_users in access exclusive mode;

do $check$
declare
  t oid := 'public.tenant_users'::regclass;
  f oid := 'public.get_enabled_features_for_schema(text)'::regprocedure;
  r oid;
  farm record;
  ok boolean;
begin
  if current_user <> 'postgres' or not exists (
    select from pg_class where oid=t and relowner='postgres'::regrole
      and relkind='r' and relrowsecurity and not relforcerowsecurity
  ) or exists (select from pg_attribute where attrelid=t and attacl is not null)
    or exists (select from pg_roles where rolname in ('anon','authenticated') and (rolbypassrls or rolsuper))
    or exists (select from pg_proc where pronamespace='public'::regnamespace
       and proname='get_enabled_features_for_schema' and oid<>f)
    or not exists (select from pg_proc where oid=f and proowner='postgres'::regrole
       and md5(btrim(replace(pg_get_functiondef(f), E'\r\n', E'\n'), E' \r\n\t'))
          ='ad709566f4ce44a8f70c685c2e839aad')
  then raise exception 'Unreviewed role, relation, overload or module definition'; end if;
  if (select count(*) from pg_policy where polrelid=t)<>3 or
     (select count(*) from pg_policies where schemaname='public' and tablename='tenant_users'
      and roles=array['public']::name[] and permissive='PERMISSIVE' and
      (policyname,cmd) in (('tenant_users_insert_any','INSERT'),('tenant_users_select','SELECT'),
          ('tenant_users_update_any','UPDATE')) and coalesce(qual,'true')='true'
          and coalesce(with_check,'true')='true')<>3
  then raise exception 'Policy baseline changed'; end if;
  -- Rollback restores only these exact direct grants. Preserve all other principals.
  foreach r in array array['anon'::regrole::oid,'authenticated'::regrole::oid] loop
    if (select count(*) from pg_class c, lateral aclexplode(c.relacl) a where c.oid=t
       and a.grantee=r and not a.is_grantable and a.grantor=c.relowner)
       <> (select count(*) from aclexplode(acldefault('r','postgres'::regrole)))
    then raise exception 'Unexpected table ACL'; end if;
  end loop;
  if (select count(*) from pg_proc p, lateral aclexplode(p.proacl) a where p.oid=f
       and a.grantee in (0,'anon'::regrole,'authenticated'::regrole,'service_role'::regrole)
       and not a.is_grantable and a.grantor=p.proowner)<>4
  then raise exception 'Unexpected RPC ACL'; end if;
  if exists (select from public.farms group by schema_name having count(*)<>1)
     or not exists (select from public.farms)
  then raise exception 'Ambiguous or empty farm registry'; end if;
  -- No FK changes. The current shared FK targets bereshit_farm.role.
  if not exists (select from pg_constraint k join pg_attribute a on a.attrelid=t
       and a.attname='role_id' and k.conkey=array[a.attnum]
       where k.conrelid=t and k.contype='f' and k.confrelid='bereshit_farm.role'::regclass)
  then raise exception 'Check role FK'; end if;
  for farm in select schema_name from public.farms loop
    if farm.schema_name is null or farm.schema_name !~ '^[a-z_][a-z0-9_]{0,62}$'
       or not exists (select from pg_class c join pg_namespace n on n.oid=c.relnamespace
         where n.nspname=farm.schema_name and c.relname='role' and c.relkind='r'
           and c.relowner='postgres'::regrole and has_schema_privilege('authenticated',n.oid,'USAGE')
           and has_table_privilege('authenticated',c.oid,'SELECT'))
    then raise exception 'Check farm role source'; end if;
    execute format('select count(*)=3 and count(distinct r."table")=3 and bool_and(b.id is not null)
       from %I.role r left join bereshit_farm.role b on b.id=r.id and b."table"=r."table"
       where r."table" in (''parents'',''instructors'',''independent_riders'')',farm.schema_name) into ok;
    if ok is not true then raise exception 'Inconsistent role mapping across farms'; end if;
  end loop;
end $check$;

create schema membership_guard_v1;
revoke all on schema membership_guard_v1 from public, anon, authenticated, service_role;
grant usage on schema membership_guard_v1 to authenticated;

-- Only the caller's currently active, signed membership. Never use user_metadata.
create function membership_guard_v1.active_farm() returns uuid
language sql stable security definer set search_path=pg_catalog,pg_temp as $$
  with j as (select nullif(current_setting('request.jwt.claims',true),'')::jsonb c)
  select u.tenant_id from j join public.tenant_users u
    on u.uid=nullif(c->>'sub','') and u.is_active
    and u.tenant_id::text=c->>'tenant_id' and u.role_in_tenant::text=c->>'role_in_tenant'
  where c->>'role'='authenticated'
$$;

-- Invoker rights for the same role lookup used by the two secretary screens.
create function membership_guard_v1.valid_add(farm uuid, target text, kind text, rid bigint)
returns boolean language plpgsql stable security invoker set search_path=pg_catalog,pg_temp as $$
declare j jsonb := nullif(current_setting('request.jwt.claims',true),'')::jsonb;
  ns text; ok boolean;
begin
  if (j->>'role_in_tenant'='secretary' and farm=membership_guard_v1.active_farm()
      and target<>j->>'sub' and btrim(target)<>'' and kind in ('parent','instructor')) is not true
  then return false; end if;
  select schema_name into strict ns from public.farms where id=farm;
  execute format('select count(*)=1 and bool_and(id=$1) from %I.role where "table"=$2',ns)
    into ok using rid,case kind when 'parent' then 'parents' else 'instructors' end;
  return ok is true;
end $$;

-- FK cascades run with the parent operation's session role, even when RLS is bypassed.
create function membership_guard_v1.block_client_change() returns trigger
language plpgsql security invoker set search_path=pg_catalog,pg_temp as $$
begin
  if current_setting('role') in ('anon','authenticated') or session_user in ('anon','authenticated')
  then raise insufficient_privilege; end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end $$;
revoke all on all functions in schema membership_guard_v1 from public, anon, authenticated, service_role;
grant execute on function membership_guard_v1.active_farm(),
  membership_guard_v1.valid_add(uuid,text,text,bigint) to authenticated;

create trigger membership_guard_change before update or delete on public.tenant_users
for each row execute function membership_guard_v1.block_client_change();
revoke all on public.tenant_users from anon, authenticated;
grant select, insert (tenant_id,uid,role_in_tenant,role_id,is_active) on public.tenant_users to authenticated;

-- Keep original policies intact for other DB principals. Restrictive policies AND with them.
create policy membership_no_anon on public.tenant_users as restrictive to anon
  using(false) with check(false);
create policy membership_read on public.tenant_users as restrictive for select to authenticated
using (
  (select membership_guard_v1.active_farm()) is not null and (
    (is_active and uid=(select nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'sub'))
    or (tenant_id=(select membership_guard_v1.active_farm())
        and (select nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'role_in_tenant')='secretary'
        and (role_in_tenant::text in ('parent','instructor') or (is_active and role_in_tenant::text='secretary')))
  )
);
create policy membership_add on public.tenant_users as restrictive for insert to authenticated
with check (is_active and membership_guard_v1.valid_add(tenant_id,uid,role_in_tenant::text,role_id));
create policy membership_no_update on public.tenant_users as restrictive for update to authenticated
using(false) with check(false);
create policy membership_no_delete on public.tenant_users as restrictive for delete to authenticated using(false);

-- Keep OID, named argument, output and package filters. Allow GET and POST.
CREATE OR REPLACE FUNCTION public.get_enabled_features_for_schema(p_schema_name text)
 RETURNS TABLE(feature_key text)
 LANGUAGE sql STABLE
 SECURITY DEFINER
 SET search_path TO pg_catalog, pg_temp
AS $function$
  select distinct feat.key as feature_key
  from public.farms farm
  join public.farm_packages fp
    on fp.farm_id = farm.id
  join public.feature_packages pkg
    on pkg.id = fp.package_id
  join public.features feat
    on feat.package_id = pkg.id
  where farm.schema_name = p_schema_name
    and fp.enabled = true
    and pkg.is_active = true
    and feat.is_active = true
    and case current_setting('role')
      when 'authenticated' then farm.id = membership_guard_v1.active_farm()
      when 'service_role' then true
      when 'postgres' then true
      when 'none' then session_user in ('service_role','postgres')
      else false end;
$function$;
revoke execute on function public.get_enabled_features_for_schema(text) from public, anon;
do $verify$
begin
  if has_function_privilege('anon','public.get_enabled_features_for_schema(text)','execute')
     or has_any_column_privilege('anon','public.tenant_users','select,insert,update,references')
     or has_table_privilege('anon','public.tenant_users','delete,truncate,trigger')
     or has_any_column_privilege('authenticated','public.tenant_users','update,references')
     or has_table_privilege('authenticated','public.tenant_users','insert,delete,truncate,trigger')
     or not has_table_privilege('service_role','public.tenant_users','insert')
  then raise exception 'Unexpected effective permissions'; end if;
end $verify$;
notify pgrst, 'reload schema';
commit;
