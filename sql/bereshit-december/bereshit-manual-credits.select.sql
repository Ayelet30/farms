-- Bereshit only. One read-only statement. All months, including inactive families.
-- Export every row, compare the exported count with report_rows. No automatic payment.
-- Only candidate_ils is additive. Verify the provider and manual refund records first.
-- A projection, a discount, an exclusion and a draft allocation are not cash refunds.
WITH payment_summary AS (
  SELECT charge_id,sum(round(amount*100)) AS paid,
    bool_or(amount IS NULL OR amount<=0 OR concat_ws(' ',method,to_jsonb(p)->>'invoice_status',
      to_jsonb(p)->>'office_note') ~* 'refund|revers|chargeback|void|cancel|זיכוי|החזר') AS ambiguous
  FROM bereshit_farm.payments p WHERE charge_id IS NOT NULL GROUP BY charge_id
), credit_summary AS (
  SELECT related_charge_id,sum(amount_agorot) AS face
  FROM bereshit_farm.parent_credits WHERE related_charge_id IS NOT NULL GROUP BY related_charge_id
), ledger AS MATERIALIZED (
  SELECT c.id,c.parent_uid,c.status::text AS state,c.billing_month,c.amount_agorot AS total,
    v.remaining_agorot AS remaining,v.credits_agorot AS credits,v.paid_agorot AS paid,
    (c.currency='ILS' AND c.parent_uid=v.parent_uid AND c.amount_agorot>=0
      AND v.charge_amount_agorot=c.amount_agorot AND v.paid_agorot=coalesce(p.paid,0)
      AND v.credits_agorot=coalesce(pc.face,0)
      AND v.remaining_agorot=c.amount_agorot-v.paid_agorot-v.credits_agorot
      AND NOT coalesce(p.ambiguous,false)
      AND NOT EXISTS (SELECT FROM bereshit_farm.payments pay WHERE pay.charge_id=c.id
          AND pay.parent_uid IS DISTINCT FROM c.parent_uid)
      AND NOT EXISTS (SELECT FROM bereshit_farm.parent_credits x WHERE x.related_charge_id=c.id
          AND (x.amount_agorot<=0 OR x.parent_uid IS DISTINCT FROM c.parent_uid))
      AND NOT EXISTS (SELECT FROM bereshit_farm.payment_invoices d WHERE d.charge_id=c.id
          AND (d.amount_agorot<=0 OR d.status::text ~* 'refund|revers|credit|void|cancel|זיכוי|החזר'))
    ) IS TRUE AS consistent
  FROM bereshit_farm.charges c
  LEFT JOIN bereshit_farm.v_parent_charges v ON v.id=c.id
  LEFT JOIN payment_summary p ON p.charge_id=c.id
  LEFT JOIN credit_summary pc ON pc.related_charge_id=c.id
), manual AS MATERIALIZED (
  SELECT pc.*,h.billing_month,h.state,h.remaining,
    CASE WHEN pc.related_charge_id IS NULL THEN 'OPEN_CREDIT'
      WHEN h.parent_uid IS DISTINCT FROM pc.parent_uid OR NOT h.consistent
        OR h.remaining<0 OR pc.amount_agorot<=0 OR pc.amount_agorot>h.credits THEN 'REVIEW_CREDIT'
      WHEN h.state IN ('paid','succeeded') AND h.remaining=0 THEN 'USED_CREDIT'
      WHEN h.state='draft' THEN 'DRAFT_CREDIT' ELSE 'REVIEW_CREDIT' END AS disposition
  FROM bereshit_farm.parent_credits pc LEFT JOIN ledger h ON h.id=pc.related_charge_id
), adjustments AS MATERIALIZED (
  SELECT i.*,h.billing_month,h.state,h.remaining,
    CASE WHEN h.parent_uid IS DISTINCT FROM i.parent_uid OR NOT h.consistent OR h.remaining<0
       OR i.amount_agorot>=0 THEN 'REVIEW_OFFSET'
      WHEN h.state IN ('paid','succeeded') AND h.remaining=0 THEN 'USED_OFFSET'
      WHEN h.state='draft' THEN 'DRAFT_OFFSET' ELSE 'REVIEW_OFFSET' END AS disposition
  FROM bereshit_farm.charge_items i LEFT JOIN ledger h ON h.id=i.charge_id
  WHERE i.item_code='prior_month_lesson_credit'
     OR (i.amount_agorot<0 AND coalesce(i.item_code,'')<>'discount')
), ev AS MATERIALIZED (
  SELECT lesson_id,occur_date,min(id::text)::uuid AS eid,count(*) AS n,
    bool_or(status::text='בוטל' AND is_billable IS FALSE) AS cancelled,
    bool_or(is_billable IS FALSE) AS exempt,min(note) AS note
  FROM bereshit_farm.lesson_occurrence_exceptions GROUP BY lesson_id,occur_date
), sources AS MATERIALIZED (
  SELECT h.*,b.id AS item,b.child_id,b.lesson_id,b.occur_date,b.amount_agorot AS line,
    b.unit_price_agorot,b.quantity,e.eid,e.n,e.cancelled,e.note,
    count(*) OVER (PARTITION BY b.lesson_id,b.occur_date) AS copies
  FROM bereshit_farm.lesson_billing_items b JOIN ledger h ON h.id=b.charge_id
  JOIN ev e ON e.lesson_id=b.lesson_id AND e.occur_date=b.occur_date
  WHERE b.amount_agorot>0 AND e.exempt
), covered AS (
  SELECT s.*,a.links,a.exact_links,
    (s.consistent AND s.cancelled AND s.n=1 AND s.copies=1 AND s.quantity=1
      AND s.line=s.unit_price_agorot AND s.state IN ('paid','succeeded') AND s.remaining=0
      AND s.paid=s.total AND s.credits=0 AND s.total>=s.line
      AND EXISTS (SELECT FROM bereshit_farm.lessons l JOIN bereshit_farm.children ch ON ch.child_uuid=l.child_id
        WHERE l.id=s.lesson_id AND l.child_id=s.child_id AND ch.parent_uid=s.parent_uid)
      AND s.total=bereshit_farm.recalc_charge_amount(s.id)
      AND NOT EXISTS (SELECT FROM bereshit_farm.charge_items i WHERE i.charge_id=s.id AND i.amount_agorot<0)
      AND NOT EXISTS (SELECT FROM manual pc WHERE pc.parent_uid=s.parent_uid
         AND (pc.child_id IS NULL OR pc.child_id=s.child_id))
      AND NOT EXISTS (SELECT FROM adjustments i WHERE i.parent_uid=s.parent_uid
        AND (i.child_id IS NULL OR i.child_id=s.child_id)
        AND (i.related_lesson_id IS NULL OR i.item_date IS NULL OR i.disposition='REVIEW_OFFSET'))
      AND NOT EXISTS (SELECT FROM bereshit_farm.payments p WHERE p.parent_uid=s.parent_uid
         AND (p.charge_id IS NULL OR p.amount<=0 OR p.method::text ~* 'refund|revers|החזר|זיכוי'))
      AND NOT EXISTS (SELECT FROM bereshit_farm.payment_invoices d WHERE d.parent_uid=s.parent_uid
         AND (d.amount_agorot<=0 OR d.status::text ~* 'refund|revers|credit|void|cancel|זיכוי|החזר'))
      AND NOT EXISTS (SELECT FROM bereshit_farm.charges c CROSS JOIN LATERAL jsonb_array_elements(c.excluded_draft_items) j
         WHERE c.parent_uid=s.parent_uid AND (j->>'source_id'=s.item::text
          OR j->'metadata'->>'exception_id'=s.eid::text
          OR (j->>'related_lesson_id'=s.lesson_id::text AND j->>'item_date'=s.occur_date::text)))
    ) IS TRUE AS clean_paid
  FROM sources s CROSS JOIN LATERAL (
    SELECT count(*) AS links,count(*) FILTER (WHERE i.parent_uid=s.parent_uid AND i.child_id=s.child_id
      AND i.source_table='lesson_billing_items' AND i.source_id=s.item
      AND i.item_code='prior_month_lesson_credit' AND i.metadata->>'exception_id'=s.eid::text
      AND i.related_lesson_id=s.lesson_id AND i.item_date=s.occur_date AND i.quantity=1
      AND i.amount_agorot=-s.line AND i.disposition IN ('USED_OFFSET','DRAFT_OFFSET')) AS exact_links
    FROM adjustments i WHERE i.source_id IN (s.item,s.eid) OR i.metadata->>'exception_id'=s.eid::text
      OR i.metadata->>'billing_item_id'=s.item::text
      OR (i.related_lesson_id=s.lesson_id AND i.item_date=s.occur_date)
  ) a
), excess AS (
  -- Allocate the excess once per charge. Never repeat it for each lesson.
  SELECT s.id,s.parent_uid,s.billing_month,s.state,s.remaining,
    CASE WHEN count(DISTINCT s.child_id)=1 THEN min(s.child_id::text)::uuid END AS child_id,
    string_agg(DISTINCT to_char(s.occur_date,'YYYY-MM-DD'),', ' ORDER BY to_char(s.occur_date,'YYYY-MM-DD')) AS days,
    string_agg(DISTINCT coalesce(s.note,'ביטול ללא חיוב'),' | ') AS memo,
    greatest(sum(s.line)-greatest(0,s.remaining),0) AS surplus,
    string_agg(s.item::text,', ' ORDER BY s.item) AS items
  FROM sources s WHERE s.cancelled AND s.state IN ('draft','partial','open','failed','pending')
    AND s.remaining IS NOT NULL
  GROUP BY s.id,s.parent_uid,s.billing_month,s.state,s.remaining
  HAVING sum(s.line)>greatest(0,s.remaining)
), entries(parent_uid,child_id,lesson_day,face,reason,kind,charge_id,ref,billing_month,state,remaining) AS (
  SELECT parent_uid,child_id,days,surplus,'עודף צפוי לאחר איפוס שיעור שלא לחיוב • '||memo,
    'HOLD_SURPLUS',id,items,billing_month,state,remaining FROM excess
  UNION ALL
  SELECT s.parent_uid,s.child_id,to_char(s.occur_date,'YYYY-MM-DD'),s.line,
    concat_ws(' • ',s.note,CASE WHEN s.links>0 THEN 'קיזוז אפשרי או חלקי טעון התאמה'
      WHEN NOT s.cancelled THEN 'פטור שאינו ביטול רגיל'
      WHEN s.state NOT IN ('paid','succeeded') THEN 'חיוב לא סגור. לבדוק הפחתה לפני החזר'
      ELSE 'שיעור ששולם ובוטל ללא חיוב' END),
    CASE WHEN s.links=0 AND s.clean_paid THEN 'PAID_NOT_OFFSET' ELSE 'REVIEW_LESSON' END,
    s.id,s.item::text,s.billing_month,s.state,s.remaining
  FROM covered s
  WHERE NOT (s.links=1 AND s.exact_links=1)
    AND NOT EXISTS (SELECT FROM excess x WHERE x.id=s.id AND s.cancelled)
    AND (s.state IN ('paid','succeeded') OR s.paid>0 OR s.remaining IS NULL OR s.n<>1 OR s.copies<>1)
  UNION ALL
  SELECT pc.parent_uid,pc.child_id,NULL,pc.amount_agorot,pc.reason,pc.disposition,
    pc.related_charge_id,pc.id::text,pc.billing_month,pc.state,pc.remaining FROM manual pc
  UNION ALL
  SELECT i.parent_uid,i.child_id,CASE WHEN i.related_lesson_id IS NOT NULL THEN to_char(i.item_date,'YYYY-MM-DD') END,
    -i.amount_agorot,coalesce(i.description,i.item_code,'התאמה'),i.disposition,
    i.charge_id,i.id::text,i.billing_month,i.state,i.remaining FROM adjustments i
  UNION ALL
  SELECT h.parent_uid,NULL,NULL,-h.remaining,'יתרה שלילית. להשוות תנועות מול הספק ולשלול רישום כפול',
    'REVIEW_OVERPAYMENT',h.id,h.id::text,h.billing_month,h.state,h.remaining FROM ledger h WHERE h.remaining<0
  UNION ALL
  SELECT p.parent_uid,NULL,NULL,abs(round(p.amount*100)),'תנועת החזר או ביטול תשלום. לוודא ביצוע מול הספק',
    'REFUND_RECORD',p.charge_id,p.id::text,h.billing_month,h.state,h.remaining
  FROM bereshit_farm.payments p LEFT JOIN ledger h ON h.id=p.charge_id
  WHERE p.amount<0 OR p.method::text ~* 'refund|revers|chargeback|החזר|זיכוי'
), result AS (
  SELECT nullif(concat_ws(' ',p.first_name,p.last_name),'') AS parent_name,
    nullif(concat_ws(' ',k.first_name,k.last_name),'') AS child_name,
    e.lesson_day,round(e.face/100.0,2) AS amount_ils,
    CASE WHEN e.kind='PAID_NOT_OFFSET' THEN round(e.face/100.0,2) END AS candidate_ils,
    CASE e.kind
      WHEN 'PAID_NOT_OFFSET' THEN 'טרם נמצא מימוש • לאימות לפני הפקה'
      WHEN 'OPEN_CREDIT' THEN 'זיכוי פתוח • לא משויך, נדרש אימות'
      WHEN 'USED_CREDIT' THEN 'מומש בחיוב סגור • אין להפיק שוב'
      WHEN 'USED_OFFSET' THEN 'קוזז בחיוב סגור • אין להפיק שוב'
      WHEN 'DRAFT_CREDIT' THEN 'משויך לטיוטה • אין להפיק במקביל'
      WHEN 'DRAFT_OFFSET' THEN 'קיזוז בטיוטה • אין להפיק במקביל'
      WHEN 'HOLD_SURPLUS' THEN 'עודף צפוי • להסדרה ידנית, לא יתרה סופית'
      WHEN 'REFUND_RECORD' THEN 'החזר מתועד • למניעת כפל'
      ELSE 'בירור • אין להפיק לפי שורה זו' END AS status_he,
    e.reason,e.kind,e.billing_month,e.state,round(e.remaining/100.0,2) AS charge_balance_ils,
    e.charge_id,e.ref,e.parent_uid,e.child_id
  FROM entries e LEFT JOIN bereshit_farm.parents p ON p.uid=e.parent_uid
  LEFT JOIN bereshit_farm.children k ON k.child_uuid=e.child_id
)
SELECT r.*,sum(candidate_ils) OVER (PARTITION BY parent_uid) AS parent_candidate_ils,
  count(*) OVER () AS report_rows
FROM result r
ORDER BY CASE kind WHEN 'HOLD_SURPLUS' THEN 1 WHEN 'PAID_NOT_OFFSET' THEN 2 WHEN 'OPEN_CREDIT' THEN 3
         WHEN 'REVIEW_OVERPAYMENT' THEN 4 WHEN 'REVIEW_LESSON' THEN 5 WHEN 'REVIEW_CREDIT' THEN 6
         WHEN 'REVIEW_OFFSET' THEN 7 ELSE 8 END,
  parent_name,parent_uid,lesson_day,billing_month,kind,ref;
