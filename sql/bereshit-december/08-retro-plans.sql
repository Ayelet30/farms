-- Bereshit December 2026. Install only after preflight and local validation.
-- No billing data changes. Both entry points keep the existing approval ticket.
-- Also repairs an old RPC on a verified 08 planner without reinstalling pricing.
-- A current or unrecognized RPC is deliberately rejected. Check verify-billing-rpc.select.sql first.
BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL lock_timeout='2s';
DO $guard$
DECLARE
  plan_hash text;
BEGIN
  SELECT md5(translate(prosrc,chr(13),'')) INTO STRICT plan_hash FROM pg_proc
    WHERE oid='bereshit_billing_private.plan(text,date,boolean,boolean)'::regprocedure
      AND NOT prosecdef AND provolatile='s';
  -- Angular omits the two trailing arguments on single_preview. Check the
  -- actual PostgREST contract, not only prosrc (which excludes defaults).
  IF (SELECT count(*) FROM pg_proc WHERE pronamespace='bereshit_farm'::regnamespace
      AND proname='reconcile_parent_month')<>1 OR NOT EXISTS (
    SELECT FROM pg_proc WHERE oid='bereshit_farm.reconcile_parent_month(text,date,text,text,boolean)'::regprocedure
      AND proargnames=ARRAY['p_parent_uid','p_billing_date','p_mode','p_expected','p_approve_history']
      AND pg_get_expr(proargdefaults,0)='''preview''::text, NULL::text, false'
      AND has_function_privilege('authenticated',oid,'EXECUTE')
      AND NOT has_function_privilege('anon',oid,'EXECUTE')
  ) THEN RAISE EXCEPTION 'STOP: unexpected billing RPC arguments, overloads or grants'; END IF;
  IF EXISTS(SELECT FROM bereshit_billing_private.payment_in_progress)
    OR plan_hash NOT IN ('93601c8a2b00d3671d606c00b9cad344','d2c1778d85ca98d6347b6ef7a8104fc1',
                         'f24f3886eadcabd255a46d8434031d8d','51dfe35073ae6a698bf2dea55f2b3ba7')
    OR NOT EXISTS(SELECT FROM pg_proc WHERE oid='bereshit_farm.reconcile_parent_month(text,date,text,text,boolean)'::regprocedure
      AND prosecdef AND md5(translate(prosrc,chr(13),''))='5022e8ba6edc03c08c813447fd55266c'
      AND proconfig && ARRAY['statement_timeout=60s','statement_timeout=60000ms','statement_timeout=60000','statement_timeout=1min'])
    OR NOT EXISTS(SELECT FROM pg_proc WHERE oid='bereshit_farm.recalculate_draft_charge(uuid)'::regprocedure
      AND prosecdef AND md5(translate(prosrc,chr(13),''))='3e0dc195f9a178ea4fbb661810bad45e')
    OR NOT EXISTS(SELECT FROM pg_proc WHERE oid='bereshit_billing_private.check_collection(bereshit_billing_private.collection_attempt)'::regprocedure
      AND md5(translate(prosrc,chr(13),''))=CASE
          WHEN plan_hash IN ('93601c8a2b00d3671d606c00b9cad344','f24f3886eadcabd255a46d8434031d8d')
            THEN 'ab7719a992e84b92e7d6707a2bdb31e9'
          ELSE '3fbdb1134909775280afb5ad630fe4c3' END)
  THEN RAISE EXCEPTION 'STOP: release mismatch or pending collection'; END IF;
  IF plan_hash IN ('f24f3886eadcabd255a46d8434031d8d','51dfe35073ae6a698bf2dea55f2b3ba7') THEN
    RETURN;
  END IF;

CREATE FUNCTION bereshit_billing_private.retro_rows(p_parent text,p_month date)
RETURNS TABLE (uid text,billing_month date,charge_id uuid,source_status text,view_status text,
  before_amount integer,line jsonb,hold text)
LANGUAGE sql STABLE SET search_path=pg_catalog,pg_temp SET timezone='UTC' AS $history$
WITH kids AS MATERIALIZED (
  SELECT k.child_uuid,k.first_name,k.last_name,k.parent_uid FROM bereshit_farm.children k
  WHERE p_parent IS NULL OR k.parent_uid=p_parent
), occ AS MATERIALIZED (
  SELECT o.lesson_id,o.child_id,o.occur_date,o.original_occur_date,o.occurrence_change_id,
    o.instructor_id,o.start_datetime,o.end_datetime,o.start_time,o.end_time,
    o.status,o.is_billable,o.is_cancellation,o.payment_plan_id,o.lesson_price_agorot,
    k.parent_uid,concat_ws(' ',k.first_name,k.last_name) AS child_name,
    date_trunc('month',o.occur_date)::date AS m,
    count(*) OVER (PARTITION BY o.lesson_id,o.occur_date) AS copies,
    bereshit_farm.get_lesson_payment_plan_id(o.lesson_id,o.occur_date) AS plan_id
  FROM bereshit_farm.lessons_occurrences o JOIN kids k ON k.child_uuid=o.child_id
  WHERE o.occur_date<p_month AND o.lesson_id=ANY(ARRAY(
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
)
SELECT p.parent_uid::text,p.m,p.cid,p.raw,p.displayed,coalesce(p.total,0)::int,
  jsonb_build_object('source',p.item,'lesson',p.lesson_id,'child',p.child_id,'childName',p.child_name,
    'day',p.occur_date,'oldPrice',p.old_price,'newPrice',p.expected,'amount',p.delta,
    'plan',p.plan_id,'previousPlan',p.previous_plan,'effectiveFrom',p.effective_from,'recordedAt',p.recorded_at,'planPrice',p.price,'previousPrice',p.previous_price,
    'reason',CASE WHEN p.item IS NULL THEN 'שיעור חסר לפי המסלול בתאריך השיעור'
      ELSE 'שינוי מסלול בתוקף מ־'||to_char(p.effective_from,'DD.MM.YYYY') END),
  p.reason
FROM details p
WHERE p.delta<>0 OR p.expected IS NULL
$history$;
REVOKE ALL ON FUNCTION bereshit_billing_private.retro_rows(text,date) FROM PUBLIC,anon,authenticated,service_role;

-- A protected month is never partially rewritten. The entire proposed change
-- participates in the same digest as the current draft and the family snapshot.
CREATE FUNCTION bereshit_billing_private.retro_review(p_parent text,p_month date)
RETURNS jsonb LANGUAGE sql STABLE SET search_path=pg_catalog,pg_temp AS $review$
WITH rows AS MATERIALIZED (
  SELECT r.billing_month,r.charge_id,r.before_amount,r.line,r.hold,
    bool_or(hold IS NOT NULL) OVER (PARTITION BY billing_month) AS blocked
  FROM bereshit_billing_private.retro_rows(p_parent,p_month) r
), months AS (
  SELECT billing_month,charge_id,before_amount,before_amount+sum((line->>'amount')::int) AS updated,
    jsonb_agg(line ORDER BY line->>'day',line->>'lesson') AS lines
  FROM rows WHERE NOT blocked GROUP BY billing_month,charge_id,before_amount
)
SELECT jsonb_build_object(
  'history',coalesce((SELECT jsonb_agg(jsonb_build_object('month',billing_month,'chargeId',charge_id,
    'before',before_amount,'after',updated,'lines',lines) ORDER BY billing_month) FROM months),'[]'),
  'issues',coalesce((SELECT jsonb_agg(jsonb_build_object('reason',coalesce(hold,'שורה אחרת בחודש דורשת בירור'),
    'source',line) ORDER BY billing_month,line::text) FROM rows WHERE blocked),'[]'))
$review$;
REVOKE ALL ON FUNCTION bereshit_billing_private.retro_review(text,date) FROM PUBLIC,anon,authenticated,service_role;

-- Called only after the existing family locks, explicit approval and one-use ticket.
CREATE FUNCTION bereshit_billing_private.save_retro(p_parent text,p_month date,history jsonb)
RETURNS void LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp AS $save$
DECLARE
  m jsonb;
  j jsonb;
  d date;
  cid uuid;
  price integer;
  expected integer;
BEGIN
  IF p_month IS DISTINCT FROM DATE '2026-12-01' THEN RAISE EXCEPTION 'Invalid review month'; END IF;
  FOR m IN SELECT value FROM jsonb_array_elements(history) LOOP
    cid:=(m->>'chargeId')::uuid;
    d:=(m->>'month')::date;
    expected:=(m->>'after')::int;
    IF d IS NULL OR d>=p_month OR expected IS NULL OR expected<0 THEN RAISE EXCEPTION 'Invalid prior month'; END IF;
    IF cid IS NULL THEN
      IF expected=0 OR EXISTS (SELECT FROM bereshit_farm.charges c WHERE c.parent_uid=p_parent AND c.billing_month=d)
        THEN RAISE EXCEPTION 'Prior charge exists or invalid amount'; END IF;
      INSERT INTO bereshit_farm.charges(parent_uid,billing_month,amount_agorot,currency,status,
        description,charge_kind,created_at,updated_at)
      VALUES(p_parent,d,0,'ILS','draft','חיוב חודשי '||to_char(d,'YYYY-MM'),'monthly',now(),now())
      RETURNING id INTO cid;
    END IF;
    PERFORM 1 FROM bereshit_farm.charges c WHERE c.id=cid AND c.parent_uid=p_parent
      AND c.billing_month=d AND c.status='draft' AND c.charge_kind='monthly' AND c.currency='ILS'
      AND c.amount_agorot=(m->>'before')::int AND coalesce(c.excluded_draft_items,'[]')='[]'
      AND NOT EXISTS(SELECT FROM bereshit_farm.payments x WHERE x.charge_id=c.id)
      AND NOT EXISTS(SELECT FROM bereshit_farm.payment_invoices x WHERE x.charge_id=c.id)
      AND NOT EXISTS(SELECT FROM bereshit_farm.parent_credits x WHERE x.related_charge_id=c.id)
      FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Prior draft no longer writable'; END IF;
    FOR j IN SELECT value FROM jsonb_array_elements(m->'lines') LOOP
      price:=(j->>'newPrice')::int;
      IF price IS NULL OR price<0 OR date_trunc('month',(j->>'day')::date)::date IS DISTINCT FROM d THEN
        RAISE EXCEPTION 'Invalid prior line';
      END IF;
      IF j->>'source' IS NULL THEN
        INSERT INTO bereshit_farm.lesson_billing_items(charge_id,lesson_id,occur_date,child_id,instructor_id,
          start_datetime,end_datetime,unit_price_agorot,quantity,amount_agorot,billing_source,is_cancelled_billable)
        SELECT cid,o.lesson_id,o.occur_date,o.child_id,o.instructor_id,o.start_datetime,o.end_datetime,price,1,price,
          CASE o.status::text WHEN 'בוצע' THEN 'שיעור שבוצע' WHEN 'הושלם' THEN 'שיעור שהושלם' ELSE 'שיעור שאושר' END,false
        FROM bereshit_farm.lessons_occurrences o
        WHERE o.lesson_id=(j->>'lesson')::uuid AND o.child_id=(j->>'child')::uuid AND o.occur_date=(j->>'day')::date
          AND o.is_billable IS TRUE AND price>0 AND NOT EXISTS (SELECT FROM bereshit_farm.lesson_billing_items b
            WHERE b.lesson_id=o.lesson_id AND b.occur_date IN (o.occur_date,o.original_occur_date));
      ELSE
        UPDATE bereshit_farm.lesson_billing_items b SET amount_agorot=price,unit_price_agorot=price
        WHERE b.id=(j->>'source')::uuid AND b.charge_id=cid AND b.lesson_id=(j->>'lesson')::uuid
          AND b.occur_date=(j->>'day')::date AND b.child_id=(j->>'child')::uuid
          AND b.amount_agorot=(j->>'oldPrice')::int AND b.unit_price_agorot=b.amount_agorot AND b.quantity=1;
      END IF;
      IF NOT FOUND THEN RAISE EXCEPTION 'Prior line changed'; END IF;
    END LOOP;
    IF bereshit_farm.recalc_charge_amount(cid) IS DISTINCT FROM expected THEN
      RAISE EXCEPTION 'Unexpected prior amount';
    END IF;
    UPDATE bereshit_farm.charges SET amount_agorot=expected,updated_at=now() WHERE id=cid AND status='draft';
    IF NOT FOUND OR NOT EXISTS (SELECT FROM bereshit_farm.v_parent_charges v WHERE v.id=cid AND v.paid_agorot=0
      AND v.credits_agorot=0 AND v.remaining_agorot=expected AND v.charge_amount_agorot=expected)
    THEN RAISE EXCEPTION 'Prior draft reconciliation failed'; END IF;
  END LOOP;
END;
$save$;
REVOKE ALL ON FUNCTION bereshit_billing_private.save_retro(text,date,jsonb) FROM PUBLIC,anon,authenticated,service_role;
END;
$guard$;

-- Patch only the pinned definitions. Do not reconstruct their ACLs, trigger
-- rules, cancellation logic, stored exceptions, special charges or collection.
DO $upgrade$
DECLARE
  planner constant regprocedure:='bereshit_billing_private.plan(text,date,boolean,boolean)'::regprocedure;
  rpc constant regprocedure:='bereshit_farm.reconcile_parent_month(text,date,text,text,boolean)'::regprocedure;
  old_plan pg_proc%ROWTYPE;
  old_rpc pg_proc%ROWTYPE;
  body text;
  -- The pasted script may use CRLF while pg_get_functiondef uses LF (or vice versa).
  -- Only normalize CR, exactly as in the pinned source checks above.
  price_anchor constant text := translate($old$      ELSE
        amount:=CASE
         WHEN coalesce(entry.kupah_remaining_lessons,0)>0$old$,chr(13),'');
  expected_plan text;
BEGIN
  SELECT * INTO STRICT old_plan FROM pg_proc WHERE oid=planner;
  SELECT * INTO STRICT old_rpc FROM pg_proc WHERE oid=rpc;
  IF EXISTS (
    SELECT FROM (VALUES
      ('bereshit_billing_private.retro_rows(text,date)'::regprocedure,'0eb3ce5285f1c7d7dd2af5bb75f4f1d9'),
      ('bereshit_billing_private.retro_review(text,date)'::regprocedure,'26c2bd0cb7c60b124c2f861efc85a117'),
      ('bereshit_billing_private.save_retro(text,date,jsonb)'::regprocedure,'6ec23d4953b317c73b13219eda57aa75')
    ) required(fn,expected) JOIN pg_proc p ON p.oid=required.fn
    WHERE md5(translate(p.prosrc,chr(13),''))<>required.expected OR p.prosecdef
       OR has_function_privilege('authenticated',p.oid,'EXECUTE')
       OR has_function_privilege('anon',p.oid,'EXECUTE')
       OR has_function_privilege('service_role',p.oid,'EXECUTE')
  ) THEN RAISE EXCEPTION 'STOP: unexpected history helpers or grants'; END IF;
  IF md5(translate(old_plan.prosrc,chr(13),'')) IN
    ('93601c8a2b00d3671d606c00b9cad344','d2c1778d85ca98d6347b6ef7a8104fc1') THEN
  body:=translate(pg_get_functiondef(planner),chr(13),'');
  body:=replace(body,'  draft_scope boolean;', $patch$  draft_scope boolean;
  retro jsonb;$patch$);
  -- Keep old offsets and supplements out of the closing month, including
  -- families with no December draft yet. Handle historical plan changes below.
  body:=replace(body,$old$draft_scope:=routine_only OR (target_month=DATE '2026-12-01' AND writable AND initial_id IS NOT NULL);$old$,
    $patch$draft_scope:=routine_only OR target_month=DATE '2026-12-01';$patch$);
  IF cardinality(string_to_array(body,price_anchor))<>2 THEN
    RAISE EXCEPTION 'Planner patch failed: expected exactly one default price branch (plan %)',
      md5(translate(old_plan.prosrc,chr(13),''));
  END IF;
  body:=replace(body,price_anchor,
    $patch$      ELSIF target_month=DATE '2026-12-01' AND entry.kind IN ('סידרה','סדרה','רגיל')
        AND entry.base_lesson_uid IS NULL AND entry.day_plan IS NOT NULL THEN
        amount:=bereshit_farm.get_lesson_price_agorot(
          bereshit_farm.get_lesson_payment_plan_id(entry.lesson_id,entry.occur_date),entry.occur_date);
        IF amount IS NULL OR amount<0 OR entry.day_plan IS DISTINCT FROM
          bereshit_farm.get_lesson_payment_plan_id(entry.lesson_id,entry.occur_date) THEN
          RAISE EXCEPTION 'מחיר או מסלול לא ודאי במופע';
        END IF;
      ELSE
        amount:=CASE
         WHEN coalesce(entry.kupah_remaining_lessons,0)>0$patch$);
  body:=replace(body,$old$    report:=report||jsonb_build_object('chargeId',initial_id,'requiresApproval',approved_only);$old$,
    $patch$    report:=report||jsonb_build_object('history','[]'::jsonb);
    IF NOT routine_only AND target_month=DATE '2026-12-01' THEN
      retro:=bereshit_billing_private.retro_review(p_parent_uid,target_month);
      approved_only:=approved_only OR jsonb_array_length(retro->'history')>0;
      report:=report||jsonb_build_object('history',retro->'history','issues',issues||(retro->'issues'));
    END IF;
    report:=report||jsonb_build_object('chargeId',initial_id,'requiresApproval',approved_only);$patch$);
  body:=translate(body,chr(13),'');
  IF position('retro_review(' in body)=0 THEN
    RAISE EXCEPTION 'Planner patch failed: missing history review';
  ELSIF position('get_lesson_price_agorot(' in body)=0 THEN
    RAISE EXCEPTION 'Planner patch failed: missing occurrence pricing';
  ELSIF position('draft_scope:=routine_only OR target_month=' in body)=0 THEN
    RAISE EXCEPTION 'Planner patch failed: missing draft scope';
  END IF;
  -- Require the exact tested output for each approved input, not just marker strings.
  expected_plan:=CASE md5(translate(old_plan.prosrc,chr(13),''))
    WHEN '93601c8a2b00d3671d606c00b9cad344' THEN 'f24f3886eadcabd255a46d8434031d8d'
    WHEN 'd2c1778d85ca98d6347b6ef7a8104fc1' THEN '51dfe35073ae6a698bf2dea55f2b3ba7'
  END;
  EXECUTE body;
  IF expected_plan IS NULL OR (SELECT md5(translate(prosrc,chr(13),'')) FROM pg_proc WHERE oid=planner)
      IS DISTINCT FROM expected_plan THEN
    RAISE EXCEPTION 'Planner patch failed: unexpected resulting definition';
  END IF;
  END IF;

  body:=translate(pg_get_functiondef(rpc),chr(13),'');
  body:=replace(body,$old$  routine_only boolean := p_mode IN ('scheduled','single');$old$,
    $patch$  routine_only boolean := p_mode IN ('scheduled','single');
  single_review boolean := p_mode IN ('single_preview','single_apply');$patch$);
  body:=replace(body,$old$  IF p_mode IS NULL OR p_mode NOT IN$old$,
    $patch$  IF single_review THEN
    IF target_month IS DISTINCT FROM DATE '2026-12-01' THEN RAISE EXCEPTION 'חישוב זמין לדצמבר בלבד'; END IF;
    p_mode:=CASE WHEN p_mode='single_preview' THEN 'preview' ELSE 'apply' END;
  END IF;
  IF p_mode IS NULL OR p_mode NOT IN$patch$);
  body:=replace(body,'    PERFORM bereshit_billing_private.lock_family(p_parent_uid);',
    $patch$    LOCK TABLE bereshit_farm.lesson_payment_plan_periods,bereshit_farm.payment_plans,bereshit_farm.payment_plan_prices,
      bereshit_farm.lesson_occurrence_changes IN SHARE MODE;
    PERFORM bereshit_billing_private.lock_family(p_parent_uid);
    IF EXISTS (SELECT FROM bereshit_billing_private.payment_in_progress) THEN
      RAISE EXCEPTION 'גבייה בתהליך. יש לנסות לאחר סיומה';
    END IF;$patch$);
  body:=replace(body,$old$routine_only,p_mode='single');$old$,$patch$routine_only,single_review OR p_mode='single');$patch$);
  body:=replace(body,$old$  v_fingerprint:=decode(plan_data->>'fingerprint','hex');$old$,
    $patch$  v_fingerprint:=sha256(convert_to(jsonb_build_array('retro-v1',single_review,plan_data->>'fingerprint')::text,'UTF8'));$patch$);
  body:=replace(body,'    IF protected_rows IS DISTINCT FROM',
    $patch$    IF jsonb_array_length(report->'history')>0 THEN
      IF p_mode<>'apply' OR p_approve_history IS NOT TRUE OR (report->>'requiresApproval')::boolean IS NOT TRUE
        THEN RAISE EXCEPTION 'Approval required'; END IF;
      PERFORM bereshit_billing_private.save_retro(p_parent_uid,target_month,report->'history');
    END IF;
    IF protected_rows IS DISTINCT FROM$patch$);
  body:=translate(body,chr(13),'');
  IF position('save_retro(' in body)=0 OR position('single_review OR' in body)=0
    OR position('retro-v1' in body)=0 OR position('lesson_payment_plan_periods' in body)=0
    OR position('IF single_review' in body)=0 THEN RAISE EXCEPTION 'RPC patch failed'; END IF;
  EXECUTE body;
  IF (SELECT md5(translate(prosrc,chr(13),'')) FROM pg_proc WHERE oid=rpc)
      IS DISTINCT FROM '0363503f402aaaf367bbd4d13937fac5' THEN
    RAISE EXCEPTION 'RPC patch failed: unexpected resulting definition';
  END IF;
  IF (SELECT to_jsonb(t)-'prosrc' FROM pg_proc t WHERE oid=planner)<>to_jsonb(old_plan)-'prosrc'
    OR (SELECT to_jsonb(t)-'prosrc' FROM pg_proc t WHERE oid=rpc)<>to_jsonb(old_rpc)-'prosrc'
    THEN RAISE EXCEPTION 'Function settings changed'; END IF;
END;
$upgrade$;
COMMIT;
