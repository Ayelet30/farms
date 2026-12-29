-- Single read-only query. No rows from business tables or credentials.
select n.nspname as schema_name, o.kind, o.object_name, o.definition, o.execution
from pg_namespace n
cross join lateral (
  select 'routine' kind, p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')' object_name,
         pg_get_functiondef(p.oid) definition,
         jsonb_build_object('security_definer',p.prosecdef,'authenticated',has_function_privilege('authenticated',p.oid,'execute'),
         'anonymous',has_function_privilege('anon',p.oid,'execute'),'service',has_function_privilege('service_role',p.oid,'execute')) execution
  from pg_proc p where p.pronamespace=n.oid and p.prokind='f'
  and p.proname in ('get_enabled_features_for_schema','get_farm_management_dashboard','get_farm_billing_summary',
    'get_parent_charges_summary','payroll_month_data','payroll_reference_data','payroll_external_lessons',
    'secretary_children_page','control_center_activity','my_instructor_intakes','my_completed_intakes')
  union all
  select c.relkind::text,c.relname::text,case when c.relkind in ('v','m') then pg_get_viewdef(c.oid,true) end,
    jsonb_build_object('rls',c.relrowsecurity,'options',c.reloptions,'columns',
      (select jsonb_object_agg(a.attname,format_type(a.atttypid,a.atttypmod))
       from pg_attribute a where a.attrelid=c.oid and a.attnum>0 and not a.attisdropped),
      'authenticated_read',has_table_privilege('authenticated',c.oid,'select'))
  from pg_class c where c.relnamespace=n.oid and c.relkind in ('r','p','v','m')
  and (c.relname in ('tenant_users','farms','farm_settings','lessons','children','instructors','lessons_schedule_view','lessons_occurrences',
   'lessons_occurrences_with_attendance','lesson_occurrence_changes','lesson_occurrence_exceptions','lesson_notes_simple',
   'instructor_weekly_availability','instructor_unavailability','instructor_break_occurrences','farm_working_hours','farm_days_off',
   'payments','v_parent_charges','charges','parent_credits','lesson_billing_items','child_documents','secretarial_requests')
   or c.relname ~ '(payroll|salary|refund|claim|referral|waiting_list)')
) o where n.nspname='public' or n.nspname in (select schema_name from public.farms)
order by 1,2,3;
