-- Single metadata-only SELECT. Run as database owner in SQL Editor. No business rows.
with schemas as (
  select n.oid,n.nspname as schema_name,
    has_schema_privilege('anon',n.oid,'usage') as anon_usage,
    has_schema_privilege('authenticated',n.oid,'usage') as authenticated_usage,
    has_schema_privilege('service_role',n.oid,'usage') as service_usage,
    case when n.nspname<>'public' then array(select feature_key::text
      from public.get_enabled_features_for_schema(n.nspname::text) order by 1) end as modules
  from pg_namespace n where n.nspname='public'
    or exists(select from public.farms f where f.schema_name=n.nspname)
), objects as (
  select c.relnamespace as ns,c.relname::text as object_name,c.relkind::text as kind,
    jsonb_build_object(
      'anon_select',has_table_privilege('anon',c.oid,'select'),
      'anon_any_column',has_any_column_privilege('anon',c.oid,'select'),
      'authenticated_select',has_table_privilege('authenticated',c.oid,'select'),
      'authenticated_any_column',has_any_column_privilege('authenticated',c.oid,'select'),
      'service_select',has_table_privilege('service_role',c.oid,'select'),
      'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,
      'owner_bypass_rls',o.rolbypassrls or o.rolsuper,'options',c.reloptions,
      'policies',(select jsonb_agg(jsonb_build_object('roles',p.roles,'cmd',p.cmd,'mode',p.permissive,'using',p.qual))
                  from pg_policies p where p.schemaname=n.nspname and p.tablename=c.relname and p.cmd in ('ALL','SELECT'))
    ) as access
  from pg_class c join schemas n0 on n0.oid=c.relnamespace
    join pg_namespace n on n.oid=n0.oid join pg_roles o on o.oid=c.relowner
  where c.relkind in ('r','p','v','m') and
    c.relname in ('tenant_users','farms','instructors','instructor_hourly_rates','external_substitutes',
      'lesson_payroll_covers','payroll_payment_types','payroll_type_rules','payroll_mail_outbox',
      'instructor_weekly_availability','instructor_break_occurrences','instructor_break_exceptions',
      'instructor_unavailability','children','lessons','lesson_notes_simple','lessons_occurrences',
      'lesson_occurrence_changes','lesson_occurrence_exceptions','lessons_occurrences_with_attendance',
      'lessons_schedule_view','lesson_attendance','v_parent_charges','payments','parent_credits','charges',
      'lesson_billing_items','lesson_billing_items_with_office_note','farm_settings','farm_days_off',
      'farm_working_hours','lesson_claims','secretarial_requests','riding_types','payment_plans',
      'claims_clalit_occurrences_v','claims_lessons_clalit_v','claims_lessons_maccabi_v','claims_lessons_meuhedet_v')
  union all
  select p.pronamespace,p.proname||'('||pg_get_function_identity_arguments(p.oid)||')','routine',
    jsonb_build_object('anon_execute',has_function_privilege('anon',p.oid,'execute'),
      'authenticated_execute',has_function_privilege('authenticated',p.oid,'execute'),
      'service_execute',has_function_privilege('service_role',p.oid,'execute'),'definer',p.prosecdef)
  from pg_proc p where p.prokind='f' and (p.proname ~ '(payroll|hourly_rate)' or
    p.proname in ('get_parent_charges_summary','get_farm_management_dashboard','get_farm_billing_summary',
    'control_center_activity','get_enabled_features_for_schema','my_completed_intakes','my_instructor_intakes','secretary_children_page'))
)
select s.schema_name,s.modules,s.anon_usage,s.authenticated_usage,s.service_usage,
  o.object_name,o.kind,o.access from schemas s join objects o on o.ns=s.oid order by 1,7,6;
