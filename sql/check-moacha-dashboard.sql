-- Check the RPC signature and role privileges, then request a PostgREST cache refresh.
begin;
notify pgrst, 'reload schema';
select p.oid is not null as function_exists,
       pg_get_function_arguments(p.oid) as arguments,
       pg_get_function_result(p.oid) as result_type,
       has_schema_privilege('authenticated', n.oid, 'USAGE') as schema_usage,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') as can_execute
from pg_namespace n
left join pg_proc p on p.pronamespace=n.oid
  and p.proname='get_farm_management_dashboard' and p.prokind='f'
where n.nspname='moacha_atarim_app';
commit;
