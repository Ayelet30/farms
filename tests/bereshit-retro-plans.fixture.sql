ALTER TABLE raw_occurrences ADD COLUMN is_cancellation boolean DEFAULT false;
-- Same column names as the deployed view. Deliberately different series boundary
-- on the view so the regression checks the source series, not just compilation.
CREATE OR REPLACE VIEW lessons_occurrences AS
SELECT r.*,l.lesson_type,l.day_of_week,l.repeat_weeks,l.anchor_week_start,0 AS week_index,
  false AS is_makeup_target,l.series_id,l.appointment_kind,l.is_open_ended,
  DATE '2026-12-31' AS series_end_date,NULL::text AS canceller_role,false AS is_makeup_allowed,
  NULL::text AS occurrence_change_type,false AS is_single_occurrence_move,
  NULL::text AS original_instructor_id,NULL::text AS original_instructor_name,
  NULL::text AS new_instructor_id,NULL::text AS new_instructor_name,
  NULL::time AS original_start_time,NULL::time AS original_end_time,
  NULL::time AS new_start_time,NULL::time AS new_end_time,
  NULL::text AS original_day_of_week,NULL::text AS new_day_of_week,
  NULL::timestamp AS original_start_datetime,NULL::timestamp AS new_start_datetime,
  NULL::timestamp AS new_end_datetime,NULL::text AS occurrence_change_note,
  NULL::timestamptz AS occurrence_change_created_at,NULL::text AS occurrence_change_created_by_role,
  NULL::text AS occurrence_change_created_by_uid
FROM raw_occurrences r LEFT JOIN lessons l ON l.id=r.lesson_id;
ALTER TABLE lesson_billing_items ADD COLUMN created_at timestamptz DEFAULT '2026-11-11';
CREATE TABLE payment_plan_prices(payment_plan_id uuid,valid_from date,customer_amount numeric);
CREATE TABLE payment_plans(id uuid primary key, name text, price int, customer_amount numeric GENERATED ALWAYS AS (price / 100.0) STORED);
INSERT INTO payment_plans(id,name,price) VALUES (gen_random_uuid(),'מכבי שלי',0),(gen_random_uuid(),'כללית מושלם',4500);
CREATE TABLE lesson_payment_plan_periods(id uuid default gen_random_uuid(),lesson_id uuid,payment_plan_id uuid,effective_from date,created_at timestamptz default '2026-12-20');
CREATE FUNCTION get_lesson_payment_plan_id(uuid,date) RETURNS uuid LANGUAGE sql STABLE SET search_path=bereshit_farm AS $$
  SELECT coalesce((SELECT payment_plan_id FROM lesson_payment_plan_periods WHERE lesson_id=$1 AND effective_from<=$2 ORDER BY effective_from DESC LIMIT 1),(SELECT payment_plan_id FROM lessons WHERE id=$1))
$$;
CREATE FUNCTION get_lesson_price_agorot(uuid,date) RETURNS int LANGUAGE sql STABLE SET search_path=bereshit_farm AS $$
  SELECT (coalesce((SELECT v.customer_amount FROM payment_plan_prices v
   WHERE v.payment_plan_id=p.id AND v.valid_from<=$2 ORDER BY valid_from DESC LIMIT 1),p.customer_amount)*100)::int
   FROM payment_plans p WHERE p.id=$1
$$;
-- Local test fixtures only. See bereshit-retro-plans.test.cjs.
CREATE OR REPLACE VIEW v_parent_charges AS
SELECT a.*,CASE WHEN a.charge_amount_agorot=0 OR a.remaining_agorot=0 THEN 'paid' ELSE c.status END AS status
FROM (SELECT c.id,c.amount_agorot AS charge_amount_agorot,
 coalesce((SELECT sum(round(amount*100)) FROM payments WHERE charge_id=c.id),0) AS paid_agorot,
 coalesce((SELECT sum(amount_agorot) FROM parent_credits WHERE related_charge_id=c.id),0) AS credits_agorot,
 (c.amount_agorot-coalesce((SELECT sum(round(amount*100)) FROM payments WHERE charge_id=c.id),0)
 -coalesce((SELECT sum(amount_agorot) FROM parent_credits WHERE related_charge_id=c.id),0))::numeric AS remaining_agorot,
 c.parent_uid FROM charges c) a JOIN charges c ON c.id=a.id;
CREATE TEMP TABLE cases AS SELECT unnest(ARRAY['model','reverse','mid','multi','paid','credit','invoice',
 'manual','exclude','moved','ended','missing','unproven','dup','ambiguous','stale','partial','existing','failure']) AS tag;
INSERT INTO parents(uid,billing_day_of_month) SELECT tag,10 FROM cases;
INSERT INTO children(child_uuid,parent_uid,first_name,kupah_remaining_lessons) SELECT gen_random_uuid(),tag,tag,0 FROM cases;
INSERT INTO lessons(id,child_id,lesson_type,payment_source,payment_plan_id,payment_docs_history,series_end_date)
SELECT gen_random_uuid(),child_uuid,'סידרה','private',id,'[]',CASE WHEN tag='ended' THEN date '2026-11-09' END
FROM cases JOIN children ON parent_uid=tag JOIN payment_plans ON price=CASE WHEN tag IN ('paid','reverse','credit','partial') THEN 4500 ELSE 0 END;
CREATE TEMP TABLE fam AS SELECT tag,l.id AS lid,l.child_id,(SELECT id FROM payment_plans WHERE id<>l.payment_plan_id) AS pid FROM cases
JOIN children k ON k.parent_uid=tag JOIN lessons l ON l.child_id=k.child_uuid;
INSERT INTO lesson_payment_plan_periods(lesson_id,payment_plan_id,effective_from,created_at)
SELECT lid,pid,(CASE tag WHEN 'multi' THEN '2026-10-01' WHEN 'mid' THEN '2026-11-15' WHEN 'model' THEN '2026-11-10' ELSE '2026-11-01' END)::date,'2026-12-20' FROM fam;
CREATE TEMP TABLE dates AS SELECT tag,lid,child_id,d::date AS day,get_lesson_payment_plan_id(lid,d::date) AS plan,
  CASE WHEN d>='2026-12-01' THEN 4500 WHEN tag IN ('paid','reverse','credit','partial') THEN 4500 ELSE 0 END AS old
FROM fam CROSS JOIN unnest(ARRAY['2026-06-10','2026-07-10','2026-08-10','2026-09-10','2026-10-10','2026-11-10',
'2026-11-17','2026-11-24','2026-12-01','2026-12-08','2026-12-15','2026-12-22']) d
WHERE (tag='model' OR d='2026-11-10' OR (tag='mid' AND d='2026-11-17') OR (tag='multi' AND d='2026-10-10'));
INSERT INTO charges(parent_uid,billing_month,charge_kind,status,amount_agorot,currency,created_at)
SELECT tag,'2026-12-01','monthly','draft',CASE WHEN tag='model' THEN 18000 ELSE 0 END,'ILS','2026-12-01' FROM fam;
INSERT INTO charges(parent_uid,billing_month,charge_kind,status,amount_agorot,currency,created_at)
SELECT tag,date_trunc('month',day)::date,'monthly',CASE WHEN tag='paid' THEN 'paid' ELSE 'draft' END,
 CASE WHEN tag='existing' THEN 0 ELSE sum(old) END,'ILS',min(day) FROM dates WHERE day<'2026-12-01' AND tag NOT IN ('missing','unproven') GROUP BY 1,2;

INSERT INTO lesson_billing_items(charge_id,lesson_id,child_id,occur_date,quantity,unit_price_agorot,amount_agorot,billing_source,is_cancelled_billable)
SELECT c.id,lid,child_id,day,1,old,old,CASE WHEN tag='manual' THEN 'איפוס ידני' WHEN day='2026-11-24' THEN 'בוטל עקב היעדרות מדריך' ELSE 'שיעור שאושר' END,false
FROM dates JOIN charges c ON c.parent_uid=tag AND c.billing_month=date_trunc('month',day) WHERE tag<>'existing';
INSERT INTO lesson_billing_items(charge_id,lesson_id,child_id,occur_date,quantity,unit_price_agorot,amount_agorot,billing_source,is_cancelled_billable)
SELECT c.id,gen_random_uuid(),child_id,'2026-11-01',1,0,0,'שיעור שאושר',false FROM fam JOIN charges c ON c.parent_uid=tag
WHERE tag='existing' AND c.billing_month='2026-11-01';
INSERT INTO raw_occurrences(lesson_id,child_id,occur_date,status,lesson_price_agorot,is_billable,payment_plan_id,instructor_id,start_time,end_time,start_datetime,end_datetime)
SELECT lid,child_id,day,CASE WHEN tag IN ('existing','missing') THEN 'בוצע' WHEN day='2026-11-24' THEN 'בוטל' ELSE 'אושר' END,
 get_lesson_price_agorot(plan,day),day<>'2026-11-24',plan,'inst','14:00','14:30',day+time '14:00',day+time '14:30' FROM dates;
UPDATE raw_occurrences SET is_cancellation=true WHERE occur_date='2026-11-24' AND status='בוטל';
INSERT INTO lesson_occurrence_exceptions(lesson_id,occur_date,status,is_billable,note,canceller_role,is_makeup_allowed)
SELECT lid,day,'בוטל',false,'בוטל עקב היעדרות מדריך','secretary',true FROM dates WHERE day='2026-11-24';
UPDATE charges SET excluded_draft_items='[{"row_type":"lesson"}]' WHERE parent_uid='exclude' AND billing_month='2026-11-01';
INSERT INTO payments(id,parent_uid,charge_id,amount) SELECT gen_random_uuid(),parent_uid,id,CASE WHEN parent_uid='partial' THEN 10 ELSE 45 END FROM charges WHERE parent_uid IN ('paid','partial') AND billing_month='2026-11-01';
INSERT INTO payment_invoices(id,parent_uid,charge_id) SELECT gen_random_uuid(),parent_uid,id FROM charges WHERE parent_uid='invoice' AND billing_month='2026-11-01';
INSERT INTO parent_credits(id,parent_uid,related_charge_id,amount_agorot) SELECT gen_random_uuid(),parent_uid,id,4500 FROM charges WHERE parent_uid='credit' AND billing_month='2026-11-01';
INSERT INTO lesson_occurrence_changes(lesson_id,occur_date,change_type,new_start_datetime)
SELECT lid,'2026-11-09','MOVE','2026-11-10T12:00Z' FROM fam WHERE tag='moved';
UPDATE raw_occurrences o SET original_occur_date='2026-11-09',occurrence_change_id=m.id FROM lesson_occurrence_changes m
WHERE m.lesson_id=o.lesson_id AND m.occur_date='2026-11-09';
UPDATE raw_occurrences o SET original_occur_date='2026-11-09' FROM fam WHERE lid=o.lesson_id AND tag='ambiguous';
INSERT INTO raw_occurrences SELECT o.* FROM raw_occurrences o JOIN fam ON lid=o.lesson_id WHERE tag='dup';


-- Synthetic offsets and one exclusion. No identifiers from a live database.
INSERT INTO parents(uid,billing_day_of_month) VALUES('offset-fixture',10);
INSERT INTO charges(parent_uid,billing_month,charge_kind,status,amount_agorot,currency,excluded_draft_items)
VALUES('offset-fixture','2026-12-01','monthly','draft',0,'ILS',
  jsonb_build_array(jsonb_build_object('row_type','lesson','id',gen_random_uuid(),'amount_agorot',4500)));
INSERT INTO charge_items(charge_id,parent_uid,child_id,item_type,item_code,amount_agorot,quantity,item_date,
  related_lesson_id,source_table,source_id,metadata)
SELECT id,parent_uid,gen_random_uuid(),'adjustment','prior_month_lesson_credit',-4500,1,DATE '2026-10-01'+n,
  gen_random_uuid(),'lesson_billing_items',gen_random_uuid(),jsonb_build_object('exception_id',gen_random_uuid())
FROM charges CROSS JOIN generate_series(1,26) n WHERE parent_uid='offset-fixture';
