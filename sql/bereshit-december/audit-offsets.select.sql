-- Run with private read access before and after 17. One SELECT, no tickets or approvals.
-- Source checks only. A draft still requires a fresh calculation and explicit approval.
WITH families AS MATERIALIZED (
  SELECT DISTINCT c.parent_uid
  FROM bereshit_farm.charges c
  JOIN bereshit_farm.lesson_billing_items b ON b.charge_id=c.id
  JOIN bereshit_farm.lesson_occurrence_exceptions e ON e.lesson_id=b.lesson_id AND e.occur_date=b.occur_date
  WHERE c.status IN ('paid','succeeded') AND c.charge_kind='monthly' AND c.billing_month<date '2026-12-01'
    AND b.occur_date<date '2026-12-01' AND b.amount_agorot>0 AND e.is_billable IS FALSE AND e.status::text='בוטל'
), sources AS MATERIALIZED (
  SELECT f.parent_uid,x.row_data AS j
  FROM families f CROSS JOIN LATERAL bereshit_billing_private.closing_lines(f.parent_uid) x(row_data)
), december AS (
  SELECT c.parent_uid,count(*) AS n,min(c.status::text) AS state,min(v.remaining_agorot) AS balance
  FROM bereshit_farm.charges c LEFT JOIN bereshit_farm.v_parent_charges v ON v.id=c.id
  WHERE c.charge_kind='monthly' AND c.billing_month=date '2026-12-01' GROUP BY c.parent_uid
)
SELECT count(*) OVER () AS report_rows, s.parent_uid, j->>'day' AS lesson_day, j->>'source' AS billing_item,
  (j->>'original')::numeric/100 AS original_ils, (j->>'prior')::numeric/100 AS prior_ils,
  (j->>'pending')::boolean AS reported, (j->>'bankAmount')::numeric/100 AS recorded_transfer_ils,
  j->>'reason' AS review_reason, CASE WHEN d.n=1 THEN d.state END AS december_status,
  CASE WHEN d.n=1 THEN d.balance::numeric/100 END AS december_balance_ils,
  CASE WHEN j->>'bankRef' IS NOT NULL OR (j->>'pending')::boolean THEN 'BANK_PROTECTED'
       WHEN (j->>'prior')::int>0 THEN 'PRIOR_OFFSET'
       WHEN j->>'reason' IS NOT NULL THEN 'REVIEW'
       WHEN d.n=1 AND d.state='draft' AND d.balance>0 THEN 'CHECK_PREVIEW'
       ELSE 'NO_OPEN_BALANCE_OR_DRAFT' END AS disposition
FROM sources s LEFT JOIN december d ON d.parent_uid=s.parent_uid
ORDER BY s.parent_uid,lesson_day,billing_item;
