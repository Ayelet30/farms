-- Read-only installation inventory. No family data, billing calls or tokens.
WITH routines AS (
  SELECT p.oid::regprocedure::text AS signature, p.proname,
    md5(translate(p.prosrc,chr(13),'')) AS body_hash, p.proconfig AS settings
  FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
  WHERE (n.nspname='bereshit_billing_private' AND p.proname IN
    ('plan','check_collection','retro_rows','retro_review','save_retro','protect_collection',
     'closing_lines','closing_preview','other_credit_day'))
     OR (n.nspname='bereshit_farm' AND p.proname IN
    ('reconcile_parent_month','recalculate_draft_charge','record_instructor_absence','closing_receipts','record_closing_transfer',
     'move_lesson_occurrence_reviewed','move_lesson_occurrence','end_lesson_series',
     'inactivate_child_lessons_from_date','cancel_child_lessons_from_date'))
)
SELECT CASE (SELECT body_hash FROM routines WHERE proname='plan')
  WHEN '8b6e0ac388f2543718bc290c85594ff1' THEN 'baseline'
  WHEN 'a4bc457628c77821fb1ec95380d25312' THEN 'legacy performance patch'
  WHEN '85b59171abffd45ba86b9b1c5aa9a31d' THEN '04'
  WHEN 'd06196a1eeb5286ba86c3008276e083f' THEN '05'
  WHEN '93601c8a2b00d3671d606c00b9cad344' THEN '06'
  WHEN 'd2c1778d85ca98d6347b6ef7a8104fc1' THEN '07'
  WHEN 'f24f3886eadcabd255a46d8434031d8d' THEN '08 from 06'
  WHEN '51dfe35073ae6a698bf2dea55f2b3ba7' THEN '08 from 07'
  WHEN 'e9866bd7b7343796b5cf56677f6cf23f' THEN '11 draft repair'
  WHEN '64623fecf306a65b264c058ce6ddc064' THEN '13 month occurrences'
  ELSE 'unknown' END AS planner_version,
  to_regclass('bereshit_billing_private.payment_in_progress') IS NOT NULL AS collection_guard_table,
  to_regclass('bereshit_schedule_private.move_history') IS NOT NULL AS schedule_history_table,
  jsonb_agg(to_jsonb(r) ORDER BY signature) AS routines
FROM routines r;
