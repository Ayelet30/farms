-- קריאה בלבד. חתימות, עמודות ואילוצים של רכיבי התיקון בלבד.
SELECT c.relname AS object_name,
  (SELECT string_agg(a.attname||' '||format_type(a.atttypid,a.atttypmod),', ' ORDER BY a.attnum)
    FROM pg_attribute a WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped) AS columns_or_signature,
  (SELECT string_agg(pg_get_constraintdef(k.oid),'; ') FROM pg_constraint k WHERE k.conrelid=c.oid AND k.contype IN ('c','u')) AS details
FROM pg_class c WHERE c.relnamespace='bereshit_farm'::regnamespace AND c.relname IN
('instructor_unavailability','instructor_weekly_availability','instructor_break_occurrences','lesson_occurrence_changes','lesson_notes_simple','lesson_attendance','farm_working_hours')
UNION ALL
SELECT proname,pg_get_function_identity_arguments(oid),
       concat_ws(' ',md5(translate(prosrc,chr(13),'')),pg_get_function_result(oid),prosecdef::text,proconfig::text)
FROM pg_proc WHERE pronamespace='bereshit_farm'::regnamespace AND proname IN
('find_makeup_slots_week_to_week','schedule_child_inactivation','cancel_child_lessons_from_date',
 'inactivate_child_lessons_from_date','end_lesson_series','process_due_child_deletions','move_lesson_occurrence')
ORDER BY 1,2;
