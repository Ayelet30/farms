-- Standalone SELECT for Bereshit, before or after installation. Units are ILS.
-- One row per affected month, child and charge. Only sum child_delta_ils.
-- A computed paid status is evidence of exposure, not an execution log.
WITH kids AS MATERIALIZED (
  SELECT k.child_uuid,k.first_name,k.last_name,k.parent_uid FROM bereshit_farm.children k
), occ AS MATERIALIZED (
  SELECT o.lesson_id,o.child_id,o.occur_date,o.original_occur_date,o.occurrence_change_id,
    o.instructor_id,o.start_datetime,o.end_datetime,o.start_time,o.end_time,
    o.status,o.is_billable,o.is_cancellation,o.payment_plan_id,o.lesson_price_agorot,
    k.parent_uid,concat_ws(' ',k.first_name,k.last_name) AS child_name,
    date_trunc('month',o.occur_date)::date AS m,
    count(*) OVER (PARTITION BY o.lesson_id,o.occur_date) AS copies,
    bereshit_farm.get_lesson_payment_plan_id(o.lesson_id,o.occur_date) AS plan_id
  FROM bereshit_farm.lessons_occurrences o JOIN kids k ON k.child_uuid=o.child_id
  WHERE o.occur_date<DATE '2026-12-01' AND o.lesson_id=ANY(ARRAY(
    SELECT l.id FROM bereshit_farm.lessons l JOIN kids k ON k.child_uuid=l.child_id))
), priced AS MATERIALIZED (
  -- The inclusive series boundary belongs to the original lesson, even for a moved occurrence.
  SELECT o.lesson_id,o.child_id,o.occur_date,o.original_occur_date,o.occurrence_change_id,
    o.instructor_id,o.start_datetime,o.end_datetime,o.start_time,o.end_time,
    o.status,o.is_billable,o.is_cancellation,o.payment_plan_id,o.lesson_price_agorot,
    o.parent_uid,o.child_name,o.m,o.copies,o.plan_id,
    l.lesson_type::text AS kind,l.base_lesson_uid,l.series_end_date AS source_series_end_date,
    h.effective_from,h.created_at AS recorded_at,h.payment_plan_id AS period_plan,h.period_count,
    prev.payment_plan_id AS previous_plan,
    CASE WHEN o.plan_id IS NOT NULL THEN bereshit_farm.get_lesson_price_agorot(o.plan_id,o.occur_date) END AS price,
    CASE WHEN prev.payment_plan_id IS NOT NULL THEN
      bereshit_farm.get_lesson_price_agorot(prev.payment_plan_id,o.occur_date) END AS previous_price,
    ex.n AS exceptions,ex.disallow,ex.approved,
    c.id AS cid,c.amount_agorot AS total,c.status::text AS raw,c.currency,c.excluded_draft_items AS exclusions,
    coalesce(b.created_at,c.created_at) AS drafted,c.n AS monthly_count,v.status::text AS displayed,
    v.paid_agorot,v.remaining_agorot,v.credits_agorot,
    b.id AS item,b.charge_id AS item_charge,b.child_id AS item_child,b.unit_price_agorot AS unit,
    b.amount_agorot AS saved,b.billing_source AS label,b.quantity,b.is_cancelled_billable,b.n AS items
  FROM occ o JOIN bereshit_farm.lessons l ON l.id=o.lesson_id AND l.child_id=o.child_id
  LEFT JOIN LATERAL (
    SELECT x.effective_from,x.created_at,x.payment_plan_id,
      count(*) OVER (PARTITION BY x.effective_from) AS period_count
    FROM bereshit_farm.lesson_payment_plan_periods x
    WHERE x.lesson_id=o.lesson_id AND x.effective_from<=o.occur_date
    ORDER BY x.effective_from DESC,x.created_at DESC,x.id LIMIT 1
  ) h ON true
  LEFT JOIN LATERAL (
    -- The initial plan lives on lessons, not necessarily in the periods table.
    SELECT CASE WHEN h.effective_from IS NOT NULL THEN
      bereshit_farm.get_lesson_payment_plan_id(o.lesson_id,h.effective_from-1) END AS payment_plan_id
  ) prev ON true
  LEFT JOIN LATERAL (
    SELECT count(*) n,bool_or(e.is_billable IS FALSE OR e.status::text='בוטל') disallow,
           bool_and(e.is_billable IS TRUE AND e.status::text IN ('אושר','הושלם','בוצע')) approved
    FROM bereshit_farm.lesson_occurrence_exceptions e
    WHERE e.lesson_id=o.lesson_id AND e.occur_date IN (o.occur_date,o.original_occur_date)
  ) ex ON true
  LEFT JOIN LATERAL (
    SELECT a.id,a.amount_agorot,a.status,a.currency,a.excluded_draft_items,a.created_at,
      count(*) OVER () n FROM bereshit_farm.charges a
    WHERE a.parent_uid=o.parent_uid AND a.billing_month=o.m AND a.charge_kind='monthly'
    ORDER BY a.id LIMIT 1
  ) c ON true
  LEFT JOIN bereshit_farm.v_parent_charges v ON v.id=c.id
  LEFT JOIN LATERAL (
    SELECT i.id,i.charge_id,i.child_id,i.unit_price_agorot,i.amount_agorot,i.billing_source,
      i.quantity,i.is_cancelled_billable,i.created_at,count(*) OVER () n FROM bereshit_farm.lesson_billing_items i
    WHERE i.lesson_id=o.lesson_id AND i.occur_date IN (o.occur_date,o.original_occur_date)
    ORDER BY (i.occur_date=o.occur_date) DESC,i.id LIMIT 1
  ) b ON true
  WHERE o.plan_id IS NOT NULL OR h.payment_plan_id IS NOT NULL
), evaluated AS MATERIALIZED (
  SELECT p.parent_uid,p.m,p.cid,p.raw,p.displayed,p.total,p.item,p.lesson_id,p.child_id,p.child_name,
    p.occur_date,p.plan_id,p.previous_plan,p.effective_from,p.recorded_at,p.price,p.previous_price,p.saved,
    CASE WHEN p.status::text='בוטל' OR p.disallow OR p.is_billable IS FALSE THEN 0 ELSE p.price END AS expected,
    CASE
    WHEN p.raw IN ('paid','succeeded') OR p.paid_agorot>0 OR EXISTS (
      SELECT FROM bereshit_farm.payments x WHERE x.charge_id=p.cid
        OR (x.parent_uid=p.parent_uid AND x.charge_id IS NULL))
      THEN 'תשלום או חיוב סגור'
    WHEN EXISTS (SELECT FROM bereshit_farm.payment_invoices x WHERE x.charge_id=p.cid
      OR (x.parent_uid=p.parent_uid AND x.charge_id IS NULL AND (x.child_id IS NULL OR x.child_id=p.child_id)))
      THEN 'קיימת חשבונית'
    WHEN p.credits_agorot<>0 OR EXISTS (SELECT FROM bereshit_farm.parent_credits x
      WHERE x.related_charge_id=p.cid OR (x.parent_uid=p.parent_uid AND (x.child_id IS NULL OR x.child_id=p.child_id))
        OR position(p.item::text IN to_jsonb(x)::text)>0 OR position(p.lesson_id::text IN to_jsonb(x)::text)>0)
      THEN 'קיים זיכוי או קיזוז אפשרי'
    WHEN p.cid IS NOT NULL AND (p.monthly_count<>1 OR p.raw IS DISTINCT FROM 'draft' OR p.currency IS DISTINCT FROM 'ILS'
      OR p.paid_agorot IS DISTINCT FROM 0 OR p.credits_agorot IS DISTINCT FROM 0
      OR p.remaining_agorot IS DISTINCT FROM p.total OR p.total IS NULL OR p.total<0
      OR bereshit_farm.recalc_charge_amount(p.cid) IS DISTINCT FROM p.total)
      THEN 'טיוטה לא תקינה או כפולה'
    WHEN p.exclusions<>'[]'::jsonb OR EXISTS (SELECT FROM bereshit_farm.charges a
      CROSS JOIN LATERAL jsonb_array_elements(a.excluded_draft_items) j
      WHERE j->>'lesson_id'=p.lesson_id::text AND j->>'occur_date' IN (p.occur_date::text,p.original_occur_date::text))
      OR EXISTS (SELECT FROM bereshit_farm.charge_items x WHERE x.charge_id=p.cid OR x.source_id=p.item
        OR x.metadata->>'billing_item_id'=p.item::text OR position(p.item::text IN x.description)>0
        OR (x.parent_uid=p.parent_uid AND (x.child_id IS NULL OR x.child_id=p.child_id)
          AND (x.amount_agorot<0 OR x.item_code='prior_month_lesson_credit')
          AND (x.item_date IS NULL OR x.item_date IN (p.occur_date,p.original_occur_date)))
        OR (x.related_lesson_id=p.lesson_id AND (x.item_date IS NULL OR x.item_date IN (p.occur_date,p.original_occur_date))))
      THEN 'החרגה, התאמה ידנית או קיזוז'
    WHEN p.copies<>1 OR p.items>1 OR p.exceptions>1 OR (p.item IS NOT NULL AND
      (p.item_charge IS DISTINCT FROM p.cid OR p.item_child IS DISTINCT FROM p.child_id
        OR NOT EXISTS (SELECT FROM bereshit_farm.lesson_billing_items b WHERE b.id=p.item AND b.occur_date=p.occur_date)))
      THEN 'שיוך לא ודאי או שיעור שכבר חויב במקום אחר'
    WHEN p.disallow OR p.is_billable IS NOT TRUE OR p.is_cancellation IS TRUE OR p.status IS NULL OR p.status::text NOT IN ('אושר','בוצע','הושלם')
      OR (p.status::text='הושלם' AND p.approved IS NOT TRUE)
      OR (p.exceptions>0 AND p.approved IS NOT TRUE)
      OR p.base_lesson_uid IS NOT NULL OR coalesce(p.kind,'') NOT IN ('סידרה','סדרה','רגיל')
      OR coalesce(p.original_occur_date,p.occur_date)>p.source_series_end_date
      OR EXISTS (SELECT FROM bereshit_farm.farm_days_off f WHERE f.is_active
        AND p.occur_date BETWEEN f.start_date AND coalesce(f.end_date,f.start_date)
        AND (f.day_type::text='FULL_DAY' OR (p.start_time<f.end_time AND p.end_time>f.start_time)))
      THEN 'ביטול, סיום סדרה או זכאות שאינה ודאית'
    WHEN (p.original_occur_date IS NOT NULL AND p.original_occur_date<>p.occur_date AND
      (NOT EXISTS (SELECT FROM bereshit_farm.lesson_occurrence_changes a WHERE a.id=p.occurrence_change_id
        AND a.lesson_id=p.lesson_id AND a.change_type='MOVE' AND a.occur_date=p.original_occur_date
        AND a.new_start_datetime::date=p.occur_date)
        OR EXISTS (SELECT FROM occ a WHERE a.lesson_id=p.lesson_id AND a.occur_date=p.original_occur_date)))
      OR EXISTS (SELECT FROM bereshit_farm.lesson_occurrence_changes a WHERE a.lesson_id=p.lesson_id AND a.change_type='MOVE'
        AND a.id IS DISTINCT FROM p.occurrence_change_id AND (a.occur_date IN (p.occur_date,p.original_occur_date)
          OR a.new_start_datetime::date IN (p.occur_date,p.original_occur_date)))
      THEN 'נדרש אימות הזזה'
    WHEN p.price IS NULL OR p.price<0 OR p.plan_id IS NULL OR p.period_plan IS DISTINCT FROM p.plan_id
      OR p.period_count<>1 OR p.payment_plan_id IS DISTINCT FROM p.plan_id OR p.lesson_price_agorot IS DISTINCT FROM p.price
      THEN 'אין התאמה בין היסטוריית המסלול, המופע והמחיר'
    WHEN p.item IS NOT NULL AND (p.saved IS NULL OR p.saved<0 OR p.quantity IS DISTINCT FROM 1
      OR p.unit IS DISTINCT FROM p.saved OR p.is_cancelled_billable IS TRUE
      OR p.label IS NULL OR p.label NOT IN ('שיעור שאושר','שיעור אושר','שיעור שבוצע','שיעור בוצע','שיעור שהושלם','שיעור הושלם')
      OR p.recorded_at IS NULL OR p.drafted IS NULL OR p.recorded_at<=p.drafted
      OR p.previous_price IS DISTINCT FROM p.saved OR p.previous_plan IS NOT DISTINCT FROM p.plan_id)
      THEN 'מחיר ידני אפשרי או מחיר קודם שלא אומת'
    WHEN p.item IS NULL AND (p.instructor_id IS NULL OR p.start_datetime IS NULL OR p.end_datetime IS NULL
      OR p.end_datetime<=p.start_datetime OR EXISTS (SELECT FROM bereshit_farm.charges z
        WHERE z.parent_uid=p.parent_uid AND z.billing_month=p.m AND z.id IS DISTINCT FROM p.cid)
      OR (p.cid IS NOT NULL AND p.total=0 AND NOT EXISTS(SELECT FROM bereshit_farm.lesson_billing_items z WHERE z.charge_id=p.cid))
      OR (p.status::text NOT IN ('בוצע','הושלם') AND p.approved IS NOT TRUE))
      THEN 'חסרה אסמכתה לביצוע שיעור ללא שורת חיוב'
    END AS reason
  FROM priced p
  WHERE p.price IS DISTINCT FROM coalesce(p.saved,0) OR p.disallow OR p.is_billable IS FALSE OR p.status::text='בוטל'
), details AS (
  SELECT p.parent_uid,p.m,p.cid,p.raw,p.displayed,p.total,p.item,p.lesson_id,p.child_id,p.child_name,
    p.occur_date,p.plan_id,p.previous_plan,p.effective_from,p.recorded_at,p.price,p.previous_price,
    p.expected,p.reason,coalesce(p.saved,0) AS old_price,
    coalesce(p.expected,p.saved,0)-coalesce(p.saved,0) AS delta
  FROM evaluated p
), raw_rows(uid,billing_month,charge_id,source_status,view_status,before_amount,line,hold) AS MATERIALIZED (
SELECT p.parent_uid::text,p.m,p.cid,p.raw,p.displayed,coalesce(p.total,0)::int,
  jsonb_build_object('source',p.item,'lesson',p.lesson_id,'child',p.child_id,'childName',p.child_name,
    'day',p.occur_date,'oldPrice',p.old_price,'newPrice',p.expected,'amount',p.delta,
    'plan',p.plan_id,'previousPlan',p.previous_plan,'effectiveFrom',p.effective_from,'recordedAt',p.recorded_at,'planPrice',p.price,'previousPrice',p.previous_price,
    'reason',CASE WHEN p.item IS NULL THEN 'שיעור חסר לפי המסלול בתאריך השיעור'
      ELSE 'שינוי מסלול בתוקף מ־'||to_char(p.effective_from,'DD.MM.YYYY') END),
  p.reason
FROM details p
WHERE p.delta<>0 OR p.expected IS NULL
), unique_rows AS (
  SELECT DISTINCT ON(uid,billing_month,line->>'lesson',line->>'day')
    uid,billing_month,charge_id,source_status,view_status,before_amount,line,hold
  FROM raw_rows ORDER BY uid,billing_month,line->>'lesson',line->>'day',line::text
), grouped AS (
  SELECT uid,billing_month,charge_id,source_status,view_status,before_amount,
    line->>'child' AS child_id,line->>'childName' AS child_name,
    sum((line->>'oldPrice')::int) AS saved,sum((line->>'newPrice')::int) AS expected,
    sum((line->>'amount')::int) AS delta,
    bool_or((line->>'newPrice')::int>(line->>'oldPrice')::int) AS price_increase,
    bool_or(line->>'previousPlan' IS NOT NULL AND line->>'previousPlan'<>line->>'plan') AS changed_plan,
    string_agg(DISTINCT hold,' / ') AS problems,
    jsonb_agg(line||jsonb_build_object('hold',hold) ORDER BY line->>'day',line->>'lesson') AS evidence_agorot
  FROM unique_rows GROUP BY 1,2,3,4,5,6,7,8
), affected AS (
  SELECT uid,billing_month,charge_id,source_status,view_status,before_amount,child_id,child_name,
    saved,expected,delta,price_increase,changed_plan,problems,evidence_agorot,
    bool_or(problems IS NOT NULL) OVER (PARTITION BY uid,billing_month) AS blocked,
    sum(delta) OVER (PARTITION BY uid,billing_month) AS month_delta
  FROM grouped
), result AS (
  SELECT a.uid,a.billing_month,a.charge_id,a.child_name,a.source_status,a.view_status,a.before_amount,
    a.saved,a.expected,a.delta,a.before_amount+a.month_delta AS projected,
    a.price_increase,a.changed_plan,
    CASE WHEN blocked THEN 'REVIEW' WHEN charge_id IS NULL THEN 'CREATE_AFTER_APPROVAL'
      ELSE 'UPDATE_AFTER_APPROVAL' END AS decision,
    coalesce(problems,CASE WHEN blocked THEN 'שורה אחרת בחודש דורשת בירור'
      WHEN charge_id IS NULL THEN 'טיוטה חסרה וביצוע מאומת'
      WHEN changed_plan THEN 'שינוי מסלול בתוקף במועד המופע' ELSE 'שורת שיעור חסרה' END) AS reason,
    evidence_agorot
  FROM affected a
  UNION ALL
  SELECT c.parent_uid,c.billing_month,c.id,
    (SELECT string_agg(DISTINCT concat_ws(' ',k.first_name,k.last_name),', ')
     FROM bereshit_farm.lesson_billing_items b JOIN bereshit_farm.children k ON k.child_uuid=b.child_id
     WHERE b.charge_id=c.id),c.status::text,v.status::text,0,0,0,0,0,false,
    EXISTS (SELECT FROM bereshit_farm.lesson_billing_items b JOIN priced p ON p.item=b.id
      WHERE b.charge_id=c.id AND p.previous_plan IS NOT NULL AND p.previous_plan<>p.plan_id),
    CASE WHEN c.excluded_draft_items<>'[]' OR EXISTS (SELECT FROM bereshit_farm.payments x WHERE x.charge_id=c.id)
      OR EXISTS (SELECT FROM bereshit_farm.payment_invoices x WHERE x.charge_id=c.id)
      OR EXISTS (SELECT FROM bereshit_farm.parent_credits x WHERE x.related_charge_id=c.id)
      OR EXISTS (SELECT FROM bereshit_farm.charge_items x WHERE x.charge_id=c.id)
      OR NOT EXISTS(SELECT FROM bereshit_farm.lesson_billing_items x WHERE x.charge_id=c.id)
      THEN 'REVIEW' ELSE 'NO_DELTA' END,
    'טיוטת אפס ללא הפרש מסלול מוכח','[]'::jsonb
  FROM bereshit_farm.charges c LEFT JOIN bereshit_farm.v_parent_charges v ON v.id=c.id
  WHERE c.billing_month<DATE '2026-12-01' AND c.status='draft' AND c.amount_agorot=0 AND c.charge_kind='monthly'
    AND NOT EXISTS (SELECT FROM affected a WHERE a.charge_id=c.id)
)
SELECT concat_ws(' ',p.first_name,p.last_name) AS parent_name,r.child_name,r.billing_month,r.charge_id,
  r.source_status,r.view_status,r.source_status='draft' AND r.before_amount=0 AND r.view_status='paid' AS computed_paid_zero,
  r.price_increase,r.changed_plan,r.decision,r.reason,
  r.before_amount/100.0 AS charge_before_ils,r.projected/100.0 AS potential_charge_ils,
  r.saved/100.0 AS affected_lines_before_ils,r.expected/100.0 AS potential_lines_ils,r.delta/100.0 AS child_delta_ils,
  sum(CASE WHEN r.decision IN ('UPDATE_AFTER_APPROVAL','CREATE_AFTER_APPROVAL') THEN r.delta ELSE 0 END) OVER ()/100.0 AS farm_approved_candidate_delta_ils,
  sum(CASE WHEN r.decision='REVIEW' THEN r.delta ELSE 0 END) OVER ()/100.0 AS farm_review_delta_ils,
  r.evidence_agorot
FROM result r JOIN bereshit_farm.parents p ON p.uid=r.uid
ORDER BY r.decision,r.billing_month,parent_name,r.child_name;
