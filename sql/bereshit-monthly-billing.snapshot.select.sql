-- Compare output before/after preview on a quiet clone in the same session time zone.
-- Row order independent. Tickets are intentionally excluded.
WITH rows_by_table(name, row_hash) AS (
  SELECT 'charges',sha256(convert_to(to_jsonb(x)::text,'UTF8')) FROM bereshit_farm.charges x
  UNION ALL
  SELECT 'charge_items',sha256(convert_to(to_jsonb(x)::text,'UTF8')) FROM bereshit_farm.charge_items x
  UNION ALL
  SELECT 'lesson_billing_items',sha256(convert_to(to_jsonb(x)::text,'UTF8')) FROM bereshit_farm.lesson_billing_items x
  UNION ALL
  SELECT 'parent_credits',sha256(convert_to(to_jsonb(x)::text,'UTF8')) FROM bereshit_farm.parent_credits x
  UNION ALL
  SELECT 'payments',sha256(convert_to(to_jsonb(x)::text,'UTF8')) FROM bereshit_farm.payments x
  UNION ALL
  SELECT 'payment_invoices',sha256(convert_to(to_jsonb(x)::text,'UTF8')) FROM bereshit_farm.payment_invoices x
  UNION ALL
  SELECT 'lessons',sha256(convert_to(to_jsonb(x)::text,'UTF8')) FROM bereshit_farm.lessons x
  UNION ALL
  SELECT 'lesson_occurrence_exceptions',sha256(convert_to(to_jsonb(x)::text,'UTF8')) FROM bereshit_farm.lesson_occurrence_exceptions x
  UNION ALL
  SELECT 'child_special_charge_state',sha256(convert_to(to_jsonb(x)::text,'UTF8')) FROM bereshit_farm.child_special_charge_state x
  UNION ALL
  SELECT 'special_charges',sha256(convert_to(to_jsonb(x)::text,'UTF8')) FROM bereshit_farm.special_charges x
  UNION ALL
  SELECT 'parents',sha256(convert_to(to_jsonb(x)::text,'UTF8')) FROM bereshit_farm.parents x
  UNION ALL
  SELECT 'children',sha256(convert_to(to_jsonb(x)::text,'UTF8')) FROM bereshit_farm.children x
  UNION ALL
  SELECT 'farm_settings',sha256(convert_to(to_jsonb(x)::text,'UTF8')) FROM bereshit_farm.farm_settings x
  UNION ALL
  SELECT 'farm_days_off',sha256(convert_to(to_jsonb(x)::text,'UTF8')) FROM bereshit_farm.farm_days_off x
  UNION ALL
  SELECT 'secretarial_requests',sha256(convert_to(to_jsonb(x)::text,'UTF8')) FROM bereshit_farm.secretarial_requests x
  UNION ALL
  SELECT 'paid_rows',sha256(convert_to(to_jsonb(x)::text,'UTF8'))
  FROM bereshit_farm.charges x WHERE x.status IN ('paid','succeeded')
  UNION ALL
  SELECT 'paid_lesson_items',sha256(convert_to(to_jsonb(x)::text,'UTF8'))
  FROM bereshit_farm.lesson_billing_items x JOIN bereshit_farm.charges c ON x.charge_id=c.id WHERE c.status IN ('paid','succeeded')
  UNION ALL
  SELECT 'paid_extra_items',sha256(convert_to(to_jsonb(x)::text,'UTF8'))
  FROM bereshit_farm.charge_items x JOIN bereshit_farm.charges c ON x.charge_id=c.id WHERE c.status IN ('paid','succeeded')
)
SELECT name,count(*) AS rows,encode(sha256(string_agg(row_hash,''::bytea ORDER BY row_hash)),'hex') AS digest
FROM rows_by_table GROUP BY name ORDER BY name;
