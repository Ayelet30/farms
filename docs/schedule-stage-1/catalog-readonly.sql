-- Manual review only. Replace the schema literal after approval.
-- One catalog query. No tenant rows or application routines are evaluated.
WITH RECURSIVE
target AS (
  SELECT n.oid, n.nspname FROM pg_catalog.pg_namespace n
  WHERE n.nspname = 'bereshit_farm'
),
root AS (
  SELECT c.oid FROM pg_catalog.pg_class c JOIN target t ON t.oid = c.relnamespace
  WHERE c.relname = 'lessons_occurrences' AND c.relkind IN ('v','m')
),
relations(oid) AS (
  SELECT oid FROM root
  UNION
  SELECT d.refobjid FROM relations r
  JOIN pg_catalog.pg_rewrite w ON w.ev_class = r.oid AND w.rulename = '_RETURN'
  JOIN pg_catalog.pg_depend d ON d.classid = 'pg_catalog.pg_rewrite'::regclass AND d.objid = w.oid
  WHERE d.refclassid = 'pg_catalog.pg_class'::regclass AND d.refobjid <> r.oid
),
objects AS (
  SELECT c.*, n.nspname FROM pg_catalog.pg_class c
  JOIN pg_catalog.pg_namespace n ON c.relnamespace = n.oid
  WHERE c.oid IN (SELECT oid FROM relations)
     OR (n.oid IN (SELECT oid FROM target) AND c.relname IN (
       'lessons','lesson_occurrence_changes','lesson_occurrence_exceptions',
       'lesson_attendance','lesson_notes_simple','lesson_resources','lesson_occurrence_metadata',
       'lessons_with_children','lesson_payroll_covers','children','parents','instructors',
       'instructor_weekly_availability','instructor_break_occurrences','farm_days_off',
       'instructor_unavailability','secretarial_requests','farm_working_hours','riding_types'))
),
roles AS (
  SELECT oid, rolname, rolbypassrls, rolsuper FROM pg_catalog.pg_roles
  WHERE rolname IN ('anon','authenticated','service_role',current_user)
     OR oid IN (SELECT relowner FROM objects)
),
expected(name) AS (
  SELECT unnest(ARRAY['lesson_id','original_occur_date','occur_date','child_id','instructor_id',
    'original_instructor_id','new_instructor_id','occurrence_change_id','occurrence_change_type',
    'is_single_occurrence_move','status','is_cancellation','lesson_type','day_of_week',
    'start_time','end_time','start_datetime','end_datetime'])
),
rpc(name) AS (
  SELECT unnest(ARRAY['get_quick_booking_slot_info','get_quick_makeup_candidates',
    'get_quick_occupancy_candidates','create_quick_series_with_override',
    'create_quick_single_lesson_with_override','book_quick_makeup_lesson_with_override',
    'book_quick_occupancy_lesson_with_override','parent_offer_book','parent_request_cancel_lesson',
    'waitlist_book_matching_series','matching_validate_booking_start_date','my_pending_intake_names',
    'add_one_time_instructor_break','cancel_break_exception','cancel_weekly_break_occurrence',
    'shorten_weekly_break_occurrence','delete_lesson_or_series','end_lesson_series',
    'find_series_slots_with_skips','auto_assign_horses_and_arenas','find_makeup_slots_week_to_week',
    'move_lesson_occurrence_reviewed','move_lesson_occurrence','move_lesson_series',
    'count_remaining_series_lessons_for_move','payroll_assign_external'])
),
dependencies AS (
  SELECT DISTINCT r.oid::regclass::text AS source_relation, d.refclassid, d.refobjid,
    pg_catalog.pg_describe_object(d.refclassid,d.refobjid,d.refobjsubid) AS dependency
  FROM relations r JOIN pg_catalog.pg_rewrite w ON w.ev_class = r.oid AND w.rulename = '_RETURN'
  JOIN pg_catalog.pg_depend d ON d.classid = 'pg_catalog.pg_rewrite'::regclass AND d.objid = w.oid
  WHERE NOT (d.refclassid = 'pg_catalog.pg_class'::regclass AND d.refobjid = r.oid)
),
routines AS (
  SELECT p.*, n.nspname FROM pg_catalog.pg_proc p
  JOIN pg_catalog.pg_namespace n ON n.oid = p.pronamespace
  WHERE ((n.nspname = 'public' OR n.oid IN (SELECT oid FROM target)) AND p.proname IN (SELECT name FROM rpc))
    OR p.oid IN (SELECT refobjid FROM dependencies WHERE refclassid = 'pg_catalog.pg_proc'::regclass)
),
report AS (
  SELECT '01 view' AS section, jsonb_build_object('schema',(SELECT nspname FROM target),
    'definition',(SELECT pg_catalog.pg_get_viewdef(oid,true) FROM root),
    'server',current_setting('server_version'), 'reader',current_user) AS details
  UNION ALL
  SELECT '02 dependencies', to_jsonb(d) FROM dependencies d
  UNION ALL
  SELECT '03 expected columns', jsonb_build_object('column',e.name,'found',a.attnum IS NOT NULL,
    'type',pg_catalog.format_type(a.atttypid,a.atttypmod))
  FROM expected e LEFT JOIN pg_catalog.pg_attribute a ON a.attrelid IN (SELECT oid FROM root)
    AND a.attname = e.name AND a.attnum > 0 AND NOT a.attisdropped
  UNION ALL
  SELECT '04 relation access', jsonb_build_object('schema',o.nspname,'relation',o.relname,
    'kind',o.relkind,'owner',pg_catalog.pg_get_userbyid(o.relowner),'options',o.reloptions,
    'view_permissions',CASE WHEN o.relkind = 'v' THEN
      CASE WHEN o.reloptions && ARRAY['security_invoker=true','security_invoker=on','security_invoker=1']
           THEN 'SECURITY INVOKER' ELSE 'view owner' END END,
    'rls',o.relrowsecurity,'force_rls',o.relforcerowsecurity,'role',r.rolname,
    'bypass_rls',r.rolbypassrls OR r.rolsuper,
    'schema_usage',pg_catalog.has_schema_privilege(r.oid,o.relnamespace,'USAGE'),
    'read',pg_catalog.has_table_privilege(r.oid,o.oid,'SELECT'),
    'any_column',pg_catalog.has_any_column_privilege(r.oid,o.oid,'SELECT'))
  FROM objects o CROSS JOIN roles r WHERE o.relkind IN ('r','p','v','m','f')
  UNION ALL
  SELECT '05 policies',to_jsonb(p) FROM pg_catalog.pg_policies p
  JOIN objects o ON o.nspname = p.schemaname AND o.relname = p.tablename
  WHERE p.cmd IN ('SELECT','ALL')
  UNION ALL
  SELECT '06 keys',jsonb_build_object('relation',o.oid::regclass::text,'name',c.conname,
    'definition',pg_catalog.pg_get_constraintdef(c.oid),'validated',c.convalidated)
  FROM objects o JOIN pg_catalog.pg_constraint c ON c.conrelid = o.oid AND c.contype IN ('p','u','f','x')
  UNION ALL
  SELECT '07 indexes',jsonb_build_object('relation',o.oid::regclass::text,
    'definition',pg_catalog.pg_get_indexdef(i.indexrelid),'valid',i.indisvalid,'unique',i.indisunique)
  FROM objects o JOIN pg_catalog.pg_index i ON i.indrelid = o.oid
  UNION ALL
  SELECT '08 routines',jsonb_build_object('schema',p.nspname,'routine',p.proname,
    'args',pg_catalog.pg_get_function_identity_arguments(p.oid),'owner',pg_catalog.pg_get_userbyid(p.proowner),
    'security',CASE WHEN p.prosecdef THEN 'SECURITY DEFINER' ELSE 'SECURITY INVOKER' END,
    'role',r.rolname,'schema_usage',pg_catalog.has_schema_privilege(r.oid,p.pronamespace,'USAGE'),
    'can_call',pg_catalog.has_function_privilege(r.oid,p.oid,'EXECUTE'))
  FROM routines p CROSS JOIN roles r
  UNION ALL
  SELECT '09 missing RPC',to_jsonb(rpc.name) FROM rpc
  WHERE NOT EXISTS (SELECT 1 FROM routines p WHERE p.proname = rpc.name
      AND (p.nspname = 'public' OR p.pronamespace IN (SELECT oid FROM target)))
)
SELECT section, details FROM report ORDER BY section, details;
