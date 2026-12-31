-- Emergency reversal only. Reopens the confirmed insecure baseline. No business rows changed.
begin;
set local lock_timeout='3s';
set local search_path=pg_catalog;
lock table public.tenant_users in access exclusive mode;
do $check$
begin
 if current_user<>'postgres' or not exists (select from pg_proc
    where oid='public.get_enabled_features_for_schema(text)'::regprocedure
      and md5(replace(prosrc,chr(13),''))='468ece3fc45f43c61f5d2178f13f084d' and prosecdef and provolatile='s')
 then raise exception 'Module changed since installation'; end if;
end $check$;

CREATE OR REPLACE FUNCTION public.get_enabled_features_for_schema(p_schema_name text)
 RETURNS TABLE(feature_key text)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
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
    and feat.is_active = true;
$function$;
grant execute on function public.get_enabled_features_for_schema(text) to public, anon;
drop trigger membership_guard_change on public.tenant_users;
drop policy membership_no_anon on public.tenant_users;
drop policy membership_read on public.tenant_users;
drop policy membership_add on public.tenant_users;
drop policy membership_no_update on public.tenant_users;
drop policy membership_no_delete on public.tenant_users;
revoke insert(tenant_id,uid,role_in_tenant,role_id,is_active) on public.tenant_users from authenticated;
grant all on public.tenant_users to anon, authenticated;
drop function membership_guard_v1.block_client_change();
drop function membership_guard_v1.valid_add(uuid,text,text,bigint);
drop function membership_guard_v1.active_farm();
drop schema membership_guard_v1;
notify pgrst, 'reload schema';
commit;
