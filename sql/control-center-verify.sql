-- One read-only statement in SQL Editor after installation. Review every row.
with farms as (
  select f.id, f.schema_name, n.oid ns,
    count(*) over(partition by f.schema_name) as registrations,
    array(select feature_key::text from public.get_enabled_features_for_schema(f.schema_name)
          order by feature_key) as modules
  from public.farms f left join pg_namespace n on n.nspname=f.schema_name
), checks as (
  select f.*, p.oid as api,
    coalesce(not p.prosecdef and p.provolatile='s' and
      position(quote_literal(f.id::text) in p.prosrc)>0 and
      position(quote_literal(f.schema_name) in p.prosrc)>0 and
      position('payments' in p.prosrc)>0 and position('payAccess' in p.prosrc)>0 and
      position('row_offset' in p.prosrc)>0 and
      has_function_privilege('service_role',p.oid,'execute') and
      not has_function_privilege('anon',p.oid,'execute') and
      not has_function_privilege('authenticated',p.oid,'execute'),false) api_ok,
    (select count(distinct r.proname)=2 from pg_proc r where r.pronamespace=f.ns and
      ((r.proname='payroll_month_data' and r.proargtypes='1082'::oidvector) or
       (r.proname='payroll_reference_data' and r.pronargs=0))
      and has_function_privilege('service_role',r.oid,'execute')) payroll_available,
    array(select c.relname::text from pg_class c where c.relnamespace=f.ns
      and c.relname in ('instructor_hourly_rates','lesson_payroll_covers','payroll_payment_types','payroll_type_rules',
                        'external_substitutes','payments','v_parent_charges','lessons_schedule_view','parent_credits','children')
      and (has_schema_privilege('anon',f.ns,'usage') and has_any_column_privilege('anon',c.oid,'select')
        or (has_schema_privilege('authenticated',f.ns,'usage') and has_any_column_privilege('authenticated',c.oid,'select')
            and ((c.relkind='r' and not c.relrowsecurity) or
                 (c.relkind='v' and not coalesce(c.reloptions @> array['security_invoker=true'],false)))))
      order by 1) direct_read_review,
    array(select r.proname::text from pg_proc r where r.pronamespace=f.ns
      and r.proname in ('payroll_month_data','payroll_reference_data','payroll_external_lessons')
      and (has_function_privilege('anon',r.oid,'execute') or has_function_privilege('authenticated',r.oid,'execute'))
      order by 1) exposed_payroll,
    array(select name from (values
      ('therapeutic_core','instructors'),('therapeutic_core','children'),('therapeutic_core','lessons'),
      ('therapeutic_core','lessons_occurrences'),('therapeutic_core','lessons_occurrences_with_attendance'),
      ('therapeutic_core','farm_settings'),('therapeutic_core','lesson_notes_simple'),
      ('therapeutic_core','instructor_weekly_availability'),('therapeutic_core','instructor_break_occurrences'),
      ('therapeutic_core','instructor_unavailability'),('therapeutic_core','farm_working_hours'),
      ('therapeutic_core','riding_types'),('therapeutic_core','farm_days_off'),('billing','v_parent_charges'),('invoices','payments')
    ) as required(module,name) where module=any(f.modules)
       and not exists(select from pg_class c where c.relnamespace=f.ns and c.relname=required.name
                      and has_table_privilege('service_role',c.oid,'select')) order by 1) missing_sources
  from farms f left join pg_proc p on p.pronamespace=f.ns and p.proname='control_center_activity'
    and p.proargtypes='25 25 2950 1082 25'::oidvector
)
select schema_name, modules, case
    when registrations<>1 or ns is null then 'CHECK_SCHEMA'
    when not (modules && array['therapeutic_core','farm_operations_advanced']) and api is null then 'INACTIVE'
    when not has_schema_privilege('service_role',ns,'usage') then 'CHECK_SERVICE_ACCESS'
    when not api_ok then 'CHECK_INSTALLATION'
    when cardinality(exposed_payroll)>0 then 'BLOCK_PAYROLL'
    when cardinality(direct_read_review)>0 then 'CHECK_DIRECT_READ'
    when 'therapeutic_core'=any(modules) and not payroll_available then 'PAYROLL_UNAVAILABLE'
    when cardinality(missing_sources)>0 then 'CHECK_SOURCES'
    else 'OK' end as result,
  api_ok,payroll_available,exposed_payroll,direct_read_review,missing_sources
from checks order by schema_name;
