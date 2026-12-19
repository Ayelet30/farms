-- Read-only. Return definitions, signatures, types, policies and trigger bodies, no personal data.
SELECT n.nspname AS schema_name, p.proname,
       pg_get_function_identity_arguments(p.oid) AS arguments,
       pg_get_function_result(p.oid) AS result_type, pg_get_functiondef(p.oid) AS definition
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname IN ('bereshit_farm','public') AND p.prokind = 'f'
  AND (p.proname IN (
    'parent_request_cancel_lesson','create_farm_day_off_and_cancel_lessons','payroll_cancel_for_dayoff',
    'get_child_makeup_candidates','get_child_occupancy_candidates',
    'find_makeup_slots_for_lesson_by_id_number','find_makeup_slots_week_to_week',
    'book_makeup_lesson_with_validation','book_occupancy_lesson_with_validation','request_occupancy_lesson')
    OR p.prosrc ~* '(is_makeup_allowed|makeup_allowed_days|max_makeups_in_period|parent_cancel_charge_timing|base_lesson_uid)')
ORDER BY 1,2,3;

SELECT table_name, column_name, data_type, udt_schema, udt_name, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'bereshit_farm'
  AND table_name IN ('secretarial_requests','lesson_occurrence_exceptions','lessons','lessons_occurrences',
                     'instructors','farm_settings')
ORDER BY table_name, ordinal_position;

SELECT c.relname, pg_get_triggerdef(t.oid) AS trigger_sql, pg_get_functiondef(t.tgfoid) AS function_sql
FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'bereshit_farm' AND NOT t.tgisinternal
  AND c.relname IN ('farm_settings','lessons','lesson_occurrence_exceptions','secretarial_requests','farm_days_off','instructor_unavailability');

SELECT pg_get_viewdef('bereshit_farm.lessons_occurrences'::regclass, true) AS occurrence_definition;
SELECT tablename, indexdef FROM pg_indexes WHERE schemaname = 'bereshit_farm'
  AND tablename IN ('lessons','lesson_occurrence_exceptions','secretarial_requests');
SELECT tablename, policyname, roles, cmd, qual, with_check FROM pg_policies WHERE schemaname = 'bereshit_farm'
  AND tablename IN ('lessons','lesson_occurrence_exceptions','secretarial_requests','farm_settings');

-- Inspect the number of settings rows and possible pending duplicates without returning personal data.
SELECT count(*) AS settings_rows FROM bereshit_farm.farm_settings;
SELECT count(*) AS sources_with_multiple_pending_requests
FROM (
  SELECT payload::jsonb->>'base_lesson_uid' AS source
  FROM bereshit_farm.secretarial_requests
  WHERE request_type IN ('MAKEUP_LESSON','FILL_IN') AND status = 'PENDING'
    AND payload::jsonb->>'base_lesson_uid' IS NOT NULL
  GROUP BY 1 HAVING count(*) > 1
) d;
