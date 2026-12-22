-- Bereshit monthly billing baseline. Install only on a compatible pre-billing schema.
-- אין כאן הפעלה של ריצה חודשית או של סליקה.
BEGIN;
SET LOCAL lock_timeout='3s';
SET LOCAL search_path=pg_catalog,pg_temp;

-- כפל קיים מחייב בירור לפני התקנה. אין מחיקה או שינוי של נתוני עבר.
CREATE UNIQUE INDEX IF NOT EXISTS one_lesson_offset_per_source
 ON bereshit_farm.charge_items(source_id)
 WHERE source_table='lesson_billing_items' AND source_id IS NOT NULL
   AND item_code='prior_month_lesson_credit' AND amount_agorot<0;

CREATE UNIQUE INDEX IF NOT EXISTS one_offset_per_exception
 ON bereshit_farm.charge_items((metadata->>'exception_id'))
 WHERE item_code='prior_month_lesson_credit' AND amount_agorot<0 AND metadata->>'exception_id' IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS one_offset_per_lesson_day
 ON bereshit_farm.charge_items(parent_uid,child_id,related_lesson_id,item_date)
 WHERE item_code='prior_month_lesson_credit' AND amount_agorot<0;

CREATE INDEX IF NOT EXISTS billing_nonempty_exclusions ON bereshit_farm.charges(parent_uid)
 WHERE excluded_draft_items<>'[]'::jsonb;
-- אין הרשאה ללקוחות להפיק אסמכתאות, לשנות כרטיסי אישור או להריץ את המתכנן הפנימי.
CREATE SCHEMA IF NOT EXISTS bereshit_billing_private;
REVOKE ALL ON SCHEMA bereshit_billing_private FROM PUBLIC,authenticated,service_role;
CREATE TABLE IF NOT EXISTS bereshit_billing_private.review_ticket (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), subject text NOT NULL, tenant text NOT NULL,
  parent_uid text NOT NULL, billing_date date NOT NULL, fingerprint bytea NOT NULL,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS billing_review_expiry ON bereshit_billing_private.review_ticket(expires_at);
-- בקשה שנשלחה ללא תשובה סופית נשארת חסומה לבירור מול הספק.
CREATE TABLE IF NOT EXISTS bereshit_billing_private.payment_in_progress (
  parent_uid text PRIMARY KEY, charge_id uuid UNIQUE NOT NULL,
  request_id uuid UNIQUE NOT NULL DEFAULT gen_random_uuid(), started_at timestamptz NOT NULL DEFAULT now()
);
-- אין מילוי אוטומטי ממחיר נוכחי. דרושה אסמכתה מאומתת פרטנית למימון, לחוב ולתוקף המחיר.
CREATE TABLE IF NOT EXISTS bereshit_billing_private.lesson_evidence (
  lesson_id uuid NOT NULL, occur_date date NOT NULL, child_id uuid NOT NULL, parent_uid text NOT NULL,
  valid_from date NOT NULL, valid_through date NOT NULL, price_agorot integer NOT NULL CHECK(price_agorot>0),
  private_unpaid boolean NOT NULL, billable boolean NOT NULL,
  reference text NOT NULL CHECK(length(btrim(reference))>0),
  verified_by text NOT NULL CHECK(length(btrim(verified_by))>0), verified_at timestamptz NOT NULL DEFAULT now(),
  CHECK(occur_date BETWEEN valid_from AND valid_through),
  PRIMARY KEY(lesson_id,occur_date)
);
REVOKE ALL ON ALL TABLES IN SCHEMA bereshit_billing_private FROM PUBLIC,authenticated,service_role;

CREATE OR REPLACE FUNCTION bereshit_billing_private.lock_family(family text)
RETURNS void LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp SET lock_timeout='2s' AS $lock$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('bereshit:billing:'||family,0));
  PERFORM 1 FROM bereshit_farm.parents p WHERE p.uid=family FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Missing parent'; END IF;
  IF EXISTS(SELECT FROM bereshit_billing_private.payment_in_progress a WHERE a.parent_uid=family)
    OR EXISTS(SELECT FROM bereshit_farm.charges c WHERE c.parent_uid=family AND
        (lower(c.status::text) IN ('pending','processing','in_progress','authorized','submitted')
         OR (c.status='draft' AND nullif(to_jsonb(c)->>'provider_id','') IS NOT NULL)))
    OR EXISTS(SELECT FROM bereshit_farm.payments p WHERE p.parent_uid=family AND
        lower(to_jsonb(p)->>'status') IN ('pending','processing','in_progress','authorized','submitted'))
    OR EXISTS(SELECT FROM bereshit_farm.secretarial_requests r
      WHERE r.request_type::text ~* '^(payment|charge|billing|collection|תשלום|גבייה)(_|$)'
        AND r.status::text ~* 'pending|open|process|wait|ממתין'
        AND (r.requested_by_uid=family OR r.payload->>'parent_uid'=family OR r.payload->>'parentUid'=family
          OR EXISTS(SELECT FROM bereshit_farm.children k WHERE k.parent_uid=family AND k.child_uuid=r.child_id)
          OR EXISTS(SELECT FROM bereshit_farm.charges c WHERE c.parent_uid=family
            AND c.id::text IN (r.payload->>'chargeId',r.payload->>'charge_id'))))
  THEN RAISE EXCEPTION 'קיימת בקשת תשלום פתוחה. יש לבדוק את מצב הגבייה'; END IF;
END;
$lock$;

CREATE OR REPLACE FUNCTION bereshit_farm.guard_parent_payment(
  p_parent_uid text, p_charge_id uuid, p_amount integer, p_request uuid DEFAULT NULL
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $guard$
DECLARE result uuid;
BEGIN
  IF current_setting('role',true) IS DISTINCT FROM 'service_role' THEN
    RAISE EXCEPTION 'Service only' USING ERRCODE='42501';
  END IF;
  IF p_request IS NULL THEN
    PERFORM bereshit_billing_private.lock_family(p_parent_uid);
    IF p_amount IS NULL OR p_amount<=0 OR NOT EXISTS(
      SELECT FROM bereshit_farm.charges c JOIN bereshit_farm.v_parent_charges v ON c.id=v.id
      WHERE c.id=p_charge_id AND c.parent_uid=p_parent_uid AND c.status IN ('draft','failed','open','partial')
        AND v.remaining_agorot=p_amount) THEN RAISE EXCEPTION 'Charge changed before payment'; END IF;
    INSERT INTO bereshit_billing_private.payment_in_progress(parent_uid,charge_id)
      VALUES(p_parent_uid,p_charge_id) RETURNING request_id INTO result;
  ELSE
    DELETE FROM bereshit_billing_private.payment_in_progress WHERE parent_uid=p_parent_uid
      AND charge_id=p_charge_id AND request_id=p_request RETURNING request_id INTO STRICT result;
  END IF;
  RETURN result;
END;
$guard$;

-- מתכנן קריאה בלבד. הפלט הפנימי משמש לשמירה בלי לחשב מחדש לפי החלטה אחרת.
CREATE OR REPLACE FUNCTION bereshit_billing_private.plan(
  p_parent_uid text, p_billing_date date, routine_only boolean, single_draft boolean
) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER
SET search_path=pg_catalog,pg_temp
SET timezone='UTC'
AS $plan$
DECLARE
  target_month date := date_trunc('month',p_billing_date)::date;
  settings jsonb;
  replacement_billable boolean;
  historical boolean;
  family_name text;
  day_number int;
  dst bereshit_farm.charges%rowtype;
  entry record;
  source record;
  reason text;
  amount int;
  initial_id uuid;
  previous_amount int;
  new_amount int;
  balance bigint;
  writable boolean;
  changes jsonb := '[]';
  actions jsonb := '[]';
  issues jsonb := '[]';
  report jsonb;
  detail jsonb;
  signature jsonb;
  reserved bigint := 0;
  approved_only boolean := false;
  refunded boolean;
BEGIN
  SELECT to_jsonb(f) INTO STRICT settings FROM bereshit_farm.farm_settings f;
  IF settings->>'billing_mode' IS DISTINCT FROM 'month_ahead'
  THEN RAISE EXCEPTION 'Expected month_ahead billing'; END IF;
  SELECT concat_ws(' ',p.first_name,p.last_name), p.billing_day_of_month
    INTO STRICT family_name,day_number FROM bereshit_farm.parents p
    WHERE p.uid=p_parent_uid;
  IF NOT single_draft AND day_number IS DISTINCT FROM extract(day FROM p_billing_date)::int
  THEN RAISE EXCEPTION 'Billing day changed'; END IF;
  IF (SELECT count(*) FROM bereshit_farm.charges c WHERE c.parent_uid=p_parent_uid
      AND c.billing_month=target_month AND c.charge_kind='monthly')>1
  THEN RAISE EXCEPTION 'Multiple monthly charges'; END IF;
  SELECT * INTO dst FROM bereshit_farm.charges c WHERE c.parent_uid=p_parent_uid
    AND c.billing_month=target_month AND c.charge_kind='monthly';
  initial_id:=dst.id;
  previous_amount:=coalesce(dst.amount_agorot,0);
  writable:=initial_id IS NULL OR (
    dst.status='draft' AND dst.currency='ILS'
    AND NOT EXISTS(SELECT FROM bereshit_farm.payments WHERE charge_id=dst.id)
    AND NOT EXISTS(SELECT FROM bereshit_farm.payment_invoices WHERE charge_id=dst.id)
    AND EXISTS(SELECT FROM bereshit_farm.v_parent_charges v WHERE v.id=dst.id
       AND v.paid_agorot=0 AND v.remaining_agorot>=0
       AND v.remaining_agorot=dst.amount_agorot-v.credits_agorot)
    AND bereshit_farm.recalc_charge_amount(dst.id)=dst.amount_agorot);
  IF writable IS NOT TRUE AND single_draft THEN
    RAISE EXCEPTION 'חיוב יעד אינו טיוטה נקייה. נדרשת בדיקה לפני חישוב';
  END IF;
  IF writable IS NOT TRUE AND dst.status NOT IN ('paid','succeeded') THEN
    SELECT v.remaining_agorot INTO STRICT balance FROM bereshit_farm.v_parent_charges v WHERE v.id=initial_id;
    report:=jsonb_build_object('parentUid',p_parent_uid,'parentName',family_name,'date',p_billing_date,
      'chargeId',initial_id,'before',previous_amount,'after',previous_amount,'remaining',balance,
      'created',false,'protected',true,'changes',changes,'requiresApproval',false,
      'issues',jsonb_build_array(jsonb_build_object('reason','חיוב שאינו טיוטה נקייה, המשפחה דולגה','source','{}'::jsonb)));
    RETURN jsonb_build_object('report',report,'actions',actions,'fingerprint',
      encode(sha256(convert_to(jsonb_build_array(dst,report)::text,'UTF8')),'hex'));
  END IF;
  SELECT coalesce(sum(pc.amount_agorot),0) INTO reserved
    FROM bereshit_farm.parent_credits pc WHERE pc.related_charge_id=dst.id;
  IF reserved<0 OR EXISTS(SELECT FROM bereshit_farm.parent_credits pc
     WHERE pc.related_charge_id=dst.id AND (pc.parent_uid<>p_parent_uid OR pc.amount_agorot<=0))
  THEN RAISE EXCEPTION 'Unexpected assigned credit'; END IF;

  IF single_draft AND initial_id IS NULL THEN RAISE EXCEPTION 'Expected an existing monthly draft'; END IF;
  new_amount:=previous_amount;
  -- כולל שורות גם לפי שיוך לחיוב, גם אם מזהה המשלם הוזן באופן שגוי.
  WITH kids AS (SELECT * FROM bereshit_farm.children WHERE parent_uid=p_parent_uid),
    ls AS (SELECT * FROM bereshit_farm.lessons WHERE child_id IN (SELECT child_uuid FROM kids)),
    cs AS (SELECT * FROM bereshit_farm.charges WHERE parent_uid=p_parent_uid),
    ps AS (SELECT * FROM bereshit_farm.payments WHERE parent_uid=p_parent_uid OR charge_id IN (SELECT id FROM cs)),
    docs AS (SELECT * FROM bereshit_farm.payment_invoices WHERE parent_uid=p_parent_uid
             OR charge_id IN (SELECT id FROM cs) OR payment_id IN (SELECT id FROM ps))
  SELECT jsonb_build_array(settings,
    (SELECT to_jsonb(p) FROM bereshit_farm.parents p WHERE p.uid=p_parent_uid),
    (SELECT jsonb_agg(to_jsonb(k) ORDER BY k.child_uuid) FROM kids k),
    (SELECT jsonb_agg(to_jsonb(l) ORDER BY l.id) FROM ls l),
    (SELECT jsonb_agg(to_jsonb(o) ORDER BY to_jsonb(o)) FROM bereshit_farm.lessons_occurrences o
      WHERE o.lesson_id IN (SELECT id FROM ls) AND o.occur_date<target_month+interval '1 month'),
    (SELECT jsonb_agg(to_jsonb(e) ORDER BY e.id) FROM bereshit_farm.lesson_occurrence_exceptions e
      WHERE e.lesson_id IN (SELECT id FROM ls) OR e.id IN (SELECT base_lesson_uid FROM ls)),
    (SELECT jsonb_agg(to_jsonb(d) ORDER BY to_jsonb(d)) FROM bereshit_farm.farm_days_off d),
    (SELECT jsonb_agg(to_jsonb(x) ORDER BY x.lesson_id,x.occur_date)
      FROM bereshit_billing_private.lesson_evidence x WHERE x.lesson_id IN (SELECT id FROM ls)),
    (SELECT jsonb_agg(to_jsonb(c) ORDER BY c.id) FROM cs c),
    (SELECT jsonb_agg(to_jsonb(v) ORDER BY v.id) FROM bereshit_farm.v_parent_charges v WHERE v.id IN (SELECT id FROM cs)),
    (SELECT jsonb_agg(to_jsonb(pc) ORDER BY pc.id) FROM bereshit_farm.parent_credits pc
      WHERE pc.parent_uid=p_parent_uid OR pc.related_charge_id IN (SELECT id FROM cs)),
    (SELECT jsonb_agg(to_jsonb(i) ORDER BY i.id) FROM bereshit_farm.charge_items i
      WHERE i.parent_uid=p_parent_uid OR i.charge_id IN (SELECT id FROM cs) OR i.related_lesson_id IN (SELECT id FROM ls)),
    (SELECT jsonb_agg(to_jsonb(b) ORDER BY b.id) FROM bereshit_farm.lesson_billing_items b
      WHERE b.charge_id IN (SELECT id FROM cs) OR b.lesson_id IN (SELECT id FROM ls)),
    (SELECT jsonb_agg(to_jsonb(p) ORDER BY p.id) FROM ps p),
    (SELECT jsonb_agg(to_jsonb(d) ORDER BY d.id) FROM docs d),
    (SELECT jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)) FROM bereshit_farm.child_special_charge_state t
      WHERE t.child_id IN (SELECT child_uuid FROM kids)),
    (SELECT jsonb_agg(to_jsonb(sc) ORDER BY sc.id) FROM bereshit_farm.special_charges sc)
  ), EXISTS(SELECT FROM ps p WHERE p.amount<=0 OR p.amount IS NULL OR
        concat_ws(' ',p.method,to_jsonb(p)->>'payment_method',to_jsonb(p)->>'invoice_status',
          to_jsonb(p)->>'office_note') ~* 'refund|revers|chargeback|זיכוי|החזר')
     OR EXISTS(SELECT FROM docs d WHERE d.amount_agorot<=0 OR d.status::text ~* 'refund|revers|credit|void|cancel|זיכוי|החזר')
    INTO signature,refunded;

    -- רק שורה יחידה בטיוטת היעד ניתנת לתמחור מחדש. אין בנייה מחדש של פריטים.
    -- אין בנייה מחדש של טיוטה ישנה. חוסרים מחוץ לטיוטת היעד מקבלים חיוב השלמה נפרד.
    FOR entry IN
      SELECT o.lesson_id,o.occur_date,o.child_id,o.instructor_id,o.start_datetime,o.end_datetime,
        o.status::text AS status,o.original_occur_date,o.lesson_price_agorot,o.is_billable AS occurrence_billable,
        l.base_lesson_uid,l.lesson_type::text AS kind,base.id AS base_id,base.canceller_role::text AS actor,base.note AS base_note,
        base_lesson.child_id AS original_child,e.is_billable AS explicit_billable,
        l.payment_source,l.approval_id,l.payment_plan_id,l.payment_docs_url,l.payment_docs_history,
        o.approval_id AS day_approval,o.payment_plan_id AS day_plan,
        x.price_agorot AS verified_price,x.private_unpaid,x.billable AS verified_billable,
        old.id AS old_id,old.amount_agorot AS old_amount,old.unit_price_agorot AS old_price,
        old.quantity AS old_quantity,old.billing_source AS old_source,
        ch.kupah_remaining_lessons,e.id AS exception_id,e.note,
        concat_ws(' ',ch.first_name,ch.last_name) AS child_name,
        date_trunc('month',o.occur_date)::date AS m,
        count(*) OVER(PARTITION BY o.lesson_id,o.occur_date) AS copies
      FROM bereshit_farm.lessons_occurrences o
      JOIN bereshit_farm.lessons l ON l.id=o.lesson_id AND l.child_id=o.child_id
      JOIN bereshit_farm.children ch ON ch.child_uuid=o.child_id AND ch.parent_uid=p_parent_uid
      LEFT JOIN bereshit_farm.lesson_billing_items old ON writable AND old.charge_id=initial_id
        AND old.lesson_id=o.lesson_id AND old.occur_date=o.occur_date AND o.occur_date>=target_month
        AND old.child_id=o.child_id
      LEFT JOIN bereshit_farm.lesson_occurrence_exceptions e ON e.lesson_id=o.lesson_id AND e.occur_date=o.occur_date
      LEFT JOIN bereshit_farm.lesson_occurrence_exceptions base ON base.id=l.base_lesson_uid
      LEFT JOIN bereshit_farm.lessons base_lesson ON base_lesson.id=base.lesson_id
      LEFT JOIN bereshit_billing_private.lesson_evidence x ON x.lesson_id=o.lesson_id
        AND x.occur_date=o.occur_date AND x.child_id=o.child_id AND x.parent_uid=p_parent_uid
        AND o.occur_date BETWEEN x.valid_from AND x.valid_through
      WHERE o.occur_date<target_month+interval '1 month'
        AND (NOT routine_only OR (writable AND o.occur_date>=target_month))
        AND (o.status::text IN ('אושר','בוצע','הושלם') OR (o.status::text='בוטל' AND e.is_billable))
        AND coalesce(e.is_billable,o.is_billable,true)
        AND NOT EXISTS (SELECT FROM bereshit_farm.lesson_occurrence_exceptions ex
            WHERE ex.lesson_id=o.lesson_id AND ex.occur_date IN (o.occur_date,o.original_occur_date)
              AND ex.status::text IN ('בוטל','הושלם','נשלחה בקשה להשלמה','נשלחה בקשה למילוי מקום')
              AND ex.is_billable IS NOT TRUE)
        AND (e.is_billable IS TRUE OR NOT EXISTS (SELECT FROM bereshit_farm.farm_days_off f WHERE f.is_active
          AND o.occur_date BETWEEN f.start_date AND coalesce(f.end_date,f.start_date)
          AND (f.day_type::text='FULL_DAY' OR (f.day_type::text IN ('HALF_DAY','HOURS')
                 AND o.start_time<f.end_time AND o.end_time>f.start_time))))
        AND NOT EXISTS (SELECT FROM bereshit_farm.lesson_billing_items b
          WHERE b.id IS DISTINCT FROM old.id AND b.lesson_id=o.lesson_id AND b.occur_date IN (o.occur_date,o.original_occur_date))
        AND NOT EXISTS (SELECT FROM bereshit_farm.charges h
          CROSS JOIN LATERAL jsonb_array_elements(h.excluded_draft_items) j
          WHERE h.excluded_draft_items<>'[]'::jsonb AND j->>'row_type'='lesson' AND j->>'lesson_id'=o.lesson_id::text
            AND j->>'occur_date' IN (o.occur_date::text,o.original_occur_date::text))
      ORDER BY o.occur_date,o.lesson_id
    LOOP
      detail:=jsonb_build_object('lesson',entry.lesson_id,'day',entry.occur_date,'child',entry.child_id,
                                 'childName',entry.child_name);
      IF (entry.status='הושלם' AND entry.explicit_billable IS NOT TRUE) OR entry.copies<>1 OR (entry.original_occur_date IS NOT NULL AND entry.original_occur_date<>entry.occur_date)
         OR (entry.base_lesson_uid IS NOT NULL AND (entry.base_id IS NULL OR entry.kind IS DISTINCT FROM 'השלמה' OR entry.original_child IS DISTINCT FROM entry.child_id)) THEN
        issues:=issues||jsonb_build_object('reason','נדרשת בדיקת שיבוץ או מחיר חלופי','source',detail);
        CONTINUE;
      END IF;

      historical:=entry.m<target_month OR NOT writable;
      IF entry.kind='השלמה' OR entry.base_lesson_uid IS NOT NULL THEN
        -- זכאות המקור אינה תשלום ואינה החלטה על המחליף. החלטה על המחליף עדיפה על ברירת מחדל.
        replacement_billable:=CASE
          WHEN entry.base_id IS NULL THEN NULL
          WHEN entry.explicit_billable IS NOT NULL THEN entry.explicit_billable
          WHEN historical THEN entry.verified_billable
          WHEN entry.actor='parent' THEN (settings->>'parent_makeup_is_billable')::boolean
          WHEN entry.actor IN ('instructor','farm') OR (entry.actor='secretary' AND
             (entry.base_note IN ('בוטל עקב היעדרות מדריך','בוטל עקב חופש מדריך','בוטל עקב הפיכת מדריך ללא פעיל')
              OR entry.base_note LIKE 'בוטל עקב יום השבתה בחווה: %'
              OR entry.base_note LIKE 'בוטל עקב יום מיוחד בחווה: %'))
            THEN coalesce((settings->>'farm_makeup_is_billable')::boolean,
              CASE settings->>'farm_cancel_charge_target' WHEN 'makeup_lesson' THEN true
                WHEN 'cancelled_lesson' THEN false END)
        END;
        IF replacement_billable IS FALSE AND (entry.old_id IS NULL OR entry.old_amount=0)
          THEN CONTINUE; END IF;
        IF replacement_billable IS NULL THEN
          issues:=issues||jsonb_build_object('reason','חסרה החלטת חיוב מתועדת להשלמה','source',detail);
          CONTINUE;
        END IF;
      END IF;
      IF NOT historical AND entry.kind='השלמה' AND replacement_billable IS FALSE THEN
        amount:=0;
      ELSIF historical THEN
        reason:=NULL;
        IF entry.occurrence_billable IS NOT TRUE OR entry.payment_source IS DISTINCT FROM 'private' OR entry.approval_id IS NOT NULL
          OR entry.day_approval IS NOT NULL OR entry.payment_plan_id IS NOT NULL OR entry.day_plan IS NOT NULL
          OR nullif(entry.payment_docs_url,'') IS NOT NULL OR coalesce(entry.payment_docs_history,'[]')<>'[]'::jsonb
          OR entry.private_unpaid IS FALSE OR entry.verified_billable IS FALSE
          OR entry.status NOT IN ('בוצע','בוטל','הושלם') OR (entry.status IN ('בוטל','הושלם') AND entry.explicit_billable IS NOT TRUE)
        THEN reason:='מימון, פטור, מסמך תשלום או ביצוע שלא אומת';
        ELSIF entry.verified_price IS NULL OR entry.verified_price IS DISTINCT FROM entry.lesson_price_agorot
           OR entry.private_unpaid IS NOT TRUE OR entry.verified_billable IS NOT TRUE
        THEN reason:='אין אסמכתה תואמת למחיר ולחוב פרטי ביום השיעור';
        ELSIF refunded OR EXISTS(SELECT FROM bereshit_farm.payments p WHERE p.parent_uid=p_parent_uid AND p.charge_id IS NULL)
          OR EXISTS(SELECT FROM bereshit_farm.parent_credits pc WHERE pc.parent_uid=p_parent_uid
                AND (pc.child_id IS NULL OR pc.child_id=entry.child_id))
          OR EXISTS(SELECT FROM bereshit_farm.payment_invoices d WHERE d.parent_uid=p_parent_uid AND d.child_id=entry.child_id
                AND NOT EXISTS(SELECT FROM bereshit_farm.charges c WHERE c.id=d.charge_id AND c.billing_month<>entry.m))
          OR EXISTS(SELECT FROM bereshit_farm.charge_items i WHERE i.related_lesson_id=entry.lesson_id
             OR (i.parent_uid=p_parent_uid AND (i.child_id IS NULL OR i.child_id=entry.child_id)
               AND (i.item_date=entry.occur_date OR i.item_date IS NULL) AND coalesce(i.item_code,'') NOT IN ('discount','special_child_charge')))
          OR EXISTS(SELECT FROM bereshit_farm.charges c WHERE c.parent_uid=p_parent_uid AND c.billing_month=entry.m
             AND (c.status<>'draft' OR EXISTS(SELECT FROM bereshit_farm.payments p WHERE p.charge_id=c.id))
             AND NOT (c.charge_kind='monthly' AND c.status IN ('paid','succeeded')
               AND c.currency='ILS' AND c.amount_agorot>0
               AND bereshit_farm.recalc_charge_amount(c.id)=c.amount_agorot
               AND EXISTS(SELECT FROM bereshit_farm.v_parent_charges v WHERE v.id=c.id
                 AND v.remaining_agorot=0 AND v.credits_agorot=0 AND v.paid_agorot=c.amount_agorot)
               AND NOT EXISTS(SELECT FROM bereshit_farm.payments p WHERE p.charge_id=c.id
                 AND (p.parent_uid IS DISTINCT FROM p_parent_uid OR p.amount IS NULL OR p.amount<=0))))
        THEN reason:='קיים תשלום, זיכוי או חיוב שעשוי לכסות את השיעור';
        END IF;
        IF reason IS NOT NULL THEN
          issues:=issues||jsonb_build_object('reason',reason,'source',detail);
          CONTINUE;
        END IF;
        amount:=entry.verified_price;
      ELSE
        amount:=CASE
         WHEN coalesce(entry.kupah_remaining_lessons,0)>0 THEN coalesce(entry.lesson_price_agorot,
                bereshit_farm.get_default_lesson_price_agorot())
         ELSE bereshit_farm.get_default_lesson_price_agorot() END;
      END IF;
      IF amount IS NULL OR amount<0 THEN
        issues:=issues||jsonb_build_object('reason','מחיר חסר או שגוי','source',detail);
        CONTINUE;
      END IF;

      IF entry.old_id IS NOT NULL THEN
        IF entry.old_amount=amount AND entry.old_price=amount THEN CONTINUE; END IF;
        IF entry.old_quantity IS DISTINCT FROM 1 OR entry.old_price IS DISTINCT FROM entry.old_amount
           OR entry.old_amount IS NULL OR entry.old_amount<0
           OR (entry.old_source IS NOT NULL AND entry.old_source NOT IN
              ('שיעור שאושר','שיעור שבוצע','שיעור שהושלם','שיעור אושר','שיעור בוצע','שיעור הושלם',
               'ביטול בתשלום','שיעור בוטל','שיעור השלמה ללא חיוב')
              AND NOT (entry.status='בוטל' AND entry.old_source IS NOT DISTINCT FROM entry.note))
        THEN
          issues:=issues||jsonb_build_object('reason','מחיר או כמות מיוחדים בטיוטה','source',detail);
          CONTINUE;
        END IF;
        changes:=changes||(detail||jsonb_build_object('kind','reprice','source',entry.old_id,
          'cancelled',entry.status='בוטל','oldPrice',entry.old_amount,'newPrice',amount,'amount',amount-entry.old_amount));
        new_amount:=new_amount+amount-entry.old_amount;
        CONTINUE;
      END IF;
      changes:=changes||(detail||jsonb_build_object('kind',CASE WHEN historical THEN 'missing' ELSE 'lesson' END,'amount',amount));
      actions:=actions||jsonb_build_object('entry',to_jsonb(entry),'historical',historical,'amount',amount);
      IF historical THEN approved_only:=true; ELSE new_amount:=new_amount+amount; END IF;
    END LOOP;

    IF initial_id IS NULL THEN
      -- רק חיובים מיוחדים שמועד החיוב שלהם ידוע. המחולל עצמו יופעל בשמירה בלבד.
      FOR entry IN SELECT t.child_id,t.next_charge_date AS due,t.id,sc.item,sc.charge_times_per_year AS frequency,round(sc.amount*100)::int AS price
        FROM bereshit_farm.child_special_charge_state t JOIN bereshit_farm.special_charges sc ON sc.id=t.special_charge_id
        JOIN bereshit_farm.children ch ON ch.child_uuid=t.child_id AND ch.parent_uid=p_parent_uid
        WHERE sc.is_active AND sc.amount>0 AND t.next_charge_date<=p_billing_date
        ORDER BY t.next_charge_date,t.child_id,t.id
      LOOP
        IF entry.due<target_month OR entry.frequency IS NULL OR entry.frequency<=0 OR EXISTS(
          SELECT FROM bereshit_farm.charge_items i WHERE i.source_table='child_special_charge_state'
            AND i.source_id=entry.id AND i.item_date=entry.due) THEN
          RAISE EXCEPTION 'חיוב מיוחד מחודש אחר, כפול או ללא תדירות דורש בירור לפני יצירת טיוטה';
        END IF;
        changes:=changes||jsonb_build_object('kind','special','amount',entry.price,'day',entry.due,
          'child',entry.child_id,'description',entry.item,'source',entry.id,
          'nextDate',(entry.due+make_interval(months=>12/entry.frequency::int))::date);
        new_amount:=new_amount+entry.price;
      END LOOP;
    END IF;

    -- קובעת החלטת החיוב השמורה במופע המקורי. אין תלות בתפקיד המבטל או במלל.
    -- מוציאים קודם שורות שגויות מטיוטות נקיות, ורק אז מחשבים מקום לקיזוז.
    FOR source IN
      SELECT b.id AS item,b.charge_id,b.child_id,b.lesson_id,b.occur_date,b.amount_agorot,b.quantity,
        c.status::text AS state,c.billing_month,c.currency,e.id AS eid,e.note,e.status::text AS event_status,
        e.canceller_role::text AS actor,
        count(*) OVER(PARTITION BY b.lesson_id,b.occur_date) AS copies
      FROM bereshit_farm.charges c
      JOIN bereshit_farm.lesson_billing_items b ON b.charge_id=c.id
      JOIN bereshit_farm.lesson_occurrence_exceptions e ON e.lesson_id=b.lesson_id AND e.occur_date=b.occur_date
      WHERE c.parent_uid=p_parent_uid AND b.amount_agorot>0 AND c.billing_month<=target_month
        AND b.occur_date<target_month+interval '1 month'
        AND c.status NOT IN ('void','cancelled','canceled')
        AND NOT routine_only
        AND e.is_billable IS FALSE
        AND (e.status::text IN ('בוטל','הושלם','נשלחה בקשה להשלמה','נשלחה בקשה למילוי מקום')
          OR (c.id=initial_id AND writable AND b.occur_date>=target_month AND e.status::text IN ('בוצע','אושר')))
      ORDER BY (c.status='draft') DESC,b.occur_date,b.id
    LOOP
      detail:=jsonb_build_object('lesson',source.lesson_id,'day',source.occur_date,'child',source.child_id,
          'source',source.item,'exception',source.eid,'amount',-source.amount_agorot,
          'status',source.event_status,'role',source.actor,'childName',
          (SELECT concat_ws(' ',ch.first_name,ch.last_name) FROM bereshit_farm.children ch WHERE ch.child_uuid=source.child_id));
      reason:=NULL;
      IF source.copies<>1 OR source.quantity IS DISTINCT FROM 1 OR source.currency IS DISTINCT FROM 'ILS'
        OR NOT EXISTS (SELECT FROM bereshit_farm.lessons l WHERE l.id=source.lesson_id AND l.child_id=source.child_id)
        OR EXISTS (SELECT FROM bereshit_farm.lesson_billing_items b WHERE b.lesson_id=source.lesson_id
          AND b.occur_date=source.occur_date AND b.amount_agorot>0 AND b.id<>source.item)
        OR EXISTS (SELECT FROM bereshit_farm.lessons_occurrences o WHERE o.lesson_id=source.lesson_id
          AND o.original_occur_date IS NOT NULL AND o.original_occur_date<>o.occur_date
          AND source.occur_date IN(o.occur_date,o.original_occur_date)) THEN
        reason:='מקור חיוב לא חד משמעי';

      ELSIF refunded THEN
        reason:='סימן להחזר כספי מחייב התאמה';
      ELSIF EXISTS (SELECT FROM bereshit_farm.parent_credits pc WHERE
          pc.related_charge_id=source.charge_id OR position(source.item::text IN pc.reason)>0
          OR position(source.eid::text IN pc.reason)>0 OR (pc.parent_uid=p_parent_uid
          AND (pc.child_id IS NULL OR pc.child_id=source.child_id))) THEN
        reason:='זיכוי ידני או פתוח מחייב התאמה';
      ELSIF EXISTS (SELECT FROM bereshit_farm.charge_items i LEFT JOIN bereshit_farm.charges h ON h.id=i.charge_id
        WHERE (i.amount_agorot<0 OR i.item_code='prior_month_lesson_credit'
           OR concat_ws(' ',i.item_code,i.description) ~* 'refund|revers|credit|זיכוי|החזר') AND
          (i.source_id=source.item OR i.metadata->>'exception_id'=source.eid::text
           OR (i.related_lesson_id=source.lesson_id AND i.item_date=source.occur_date)
           OR ((i.parent_uid=p_parent_uid OR h.parent_uid=p_parent_uid)
             AND (i.child_id=source.child_id OR i.child_id IS NULL) AND (
              (i.item_code='prior_month_lesson_credit' AND (i.related_lesson_id IS NULL OR i.item_date IS NULL))
              OR (coalesce(i.item_code,'') NOT IN ('discount','prior_month_lesson_credit'))
              OR concat_ws(' ',i.item_code,i.description) ~* 'refund|revers|זיכוי|החזר')))
          AND (i.source_table='lesson_billing_items' AND i.item_code='prior_month_lesson_credit'
            AND i.amount_agorot=-source.amount_agorot AND i.quantity=1
            AND i.parent_uid=p_parent_uid AND h.parent_uid=p_parent_uid AND i.child_id=source.child_id
            AND h.status IN ('draft','paid','succeeded') AND i.related_lesson_id=source.lesson_id
            AND i.item_date=source.occur_date AND i.metadata->>'exception_id'=source.eid::text
            AND i.source_id=source.item) IS NOT TRUE) THEN
        reason:='קיזוז מבוטל, חלקי או בעל מקור שהשתנה מחייב התאמה';
      ELSIF EXISTS (SELECT FROM bereshit_farm.charge_items i JOIN bereshit_farm.charges h ON h.id=i.charge_id
           WHERE i.source_table='lesson_billing_items' AND i.source_id=source.item
            AND i.item_code='prior_month_lesson_credit' AND i.amount_agorot=-source.amount_agorot
            AND i.parent_uid=p_parent_uid AND h.parent_uid=p_parent_uid AND i.child_id=source.child_id
            AND h.status IN ('draft','paid','succeeded') AND i.related_lesson_id=source.lesson_id
            AND i.item_date=source.occur_date) THEN
        CONTINUE;
      ELSIF EXISTS (SELECT FROM bereshit_farm.charges h CROSS JOIN LATERAL jsonb_array_elements(h.excluded_draft_items) j
         WHERE h.parent_uid=p_parent_uid AND (j->>'source_id'=source.item::text
           OR j->'metadata'->>'exception_id'=source.eid::text
           OR (j->>'related_lesson_id'=source.lesson_id::text AND j->>'item_date'=source.occur_date::text)
           OR (j->>'item_code'='prior_month_lesson_credit' AND j->>'source_id' IS NULL
             AND (j->>'child_id'=source.child_id::text OR j->>'child_id' IS NULL)))) THEN
        reason:='קיזוז שהוחרג ידנית';
      ELSIF source.state='draft' THEN
        IF EXISTS(SELECT FROM bereshit_farm.payments WHERE charge_id=source.charge_id)
          OR EXISTS(SELECT FROM bereshit_farm.payment_invoices WHERE charge_id=source.charge_id)
          OR NOT EXISTS(SELECT FROM bereshit_farm.charges h JOIN bereshit_farm.v_parent_charges v ON v.id=h.id
               WHERE h.id=source.charge_id AND h.status='draft' AND v.remaining_agorot=h.amount_agorot
                 AND v.paid_agorot=0 AND v.credits_agorot=0
                 AND (h.id=dst.id OR h.amount_agorot=bereshit_farm.recalc_charge_amount(h.id))
                 AND bereshit_farm.recalc_charge_amount(h.id)>=source.amount_agorot)
        THEN reason:='טיוטת מקור עם תשלום, מסמך או יתרה שאינה מתאימה';
        ELSE

          IF (SELECT coalesce(sum(-(j->>'amount')::int),0) FROM jsonb_array_elements(changes) j
              WHERE j->>'charge'=source.charge_id::text)+source.amount_agorot >
             bereshit_farm.recalc_charge_amount(source.charge_id) THEN
            reason:='יתרה אינה מספיקה להסרת פריט נוסף';
          ELSE
            changes:=changes||(detail||jsonb_build_object('kind','remove','charge',source.charge_id));
            approved_only:=true;
            IF source.charge_id=initial_id THEN new_amount:=new_amount-source.amount_agorot; END IF;
          END IF;
        END IF;
      ELSIF source.state NOT IN ('paid','succeeded') OR NOT EXISTS(
        SELECT FROM bereshit_farm.charges h JOIN bereshit_farm.v_parent_charges v ON v.id=h.id
        WHERE h.id=source.charge_id AND v.remaining_agorot=0 AND v.credits_agorot=0
          AND v.paid_agorot=h.amount_agorot AND h.amount_agorot>=source.amount_agorot
          AND (SELECT sum(round(p.amount*100)) FROM bereshit_farm.payments p WHERE p.charge_id=h.id)=h.amount_agorot)
        OR EXISTS(SELECT FROM bereshit_farm.payments p WHERE
          (p.charge_id=source.charge_id AND (p.parent_uid IS DISTINCT FROM p_parent_uid OR p.amount IS NULL OR p.amount<=0))
          OR (p.parent_uid=p_parent_uid AND (p.amount<0 OR p.method::text ~* 'refund|revers|זיכוי|החזר')
              AND (p.charge_id=source.charge_id OR p.charge_id IS NULL))) THEN
        reason:='תשלום חלקי, חסר או מוחזר';
      ELSIF NOT writable OR source.billing_month>=target_month OR source.occur_date>=target_month
         OR new_amount-reserved<source.amount_agorot THEN
        reason:='ממתין לטיוטה עתידית עם יתרה מספקת';
      ELSE

        new_amount:=new_amount-source.amount_agorot;
        changes:=changes||(detail||jsonb_build_object('kind','offset'));
        approved_only:=true;
      END IF;
      IF reason IS NOT NULL THEN
        issues:=issues||jsonb_build_object('reason',reason,'source',detail);
      END IF;
    END LOOP;
    IF writable THEN
      balance:=new_amount-reserved;
      IF balance<0 THEN RAISE EXCEPTION 'Negative draft balance'; END IF;
    ELSE
      SELECT v.remaining_agorot INTO STRICT balance FROM bereshit_farm.v_parent_charges v WHERE v.id=dst.id;
    END IF;
    report:=jsonb_build_object('parentUid',p_parent_uid,'parentName',family_name,'date',p_billing_date,
       'before',previous_amount,'after',coalesce(new_amount,previous_amount),'remaining',balance,
       'created',initial_id IS NULL,'protected',NOT writable,'changes',changes,'issues',issues);

    report:=report||jsonb_build_object('chargeId',initial_id,'requiresApproval',approved_only);
    RETURN jsonb_build_object('report',report,'actions',actions,'fingerprint',
      encode(sha256(convert_to(jsonb_build_array(signature,report,actions)::text,'UTF8')),'hex'));
END;
$plan$;
REVOKE ALL ON FUNCTION bereshit_billing_private.plan(text,date,boolean,boolean) FROM PUBLIC,authenticated,service_role;

CREATE OR REPLACE FUNCTION bereshit_billing_private.check_secretary()
RETURNS void LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp AS $auth$
DECLARE
  claims jsonb := nullif(current_setting('request.jwt.claims',true),'')::jsonb;
  caller text := coalesce(nullif(current_setting('role',true),'none'),session_user);
BEGIN
    IF caller IS DISTINCT FROM 'authenticated' OR claims->>'role' IS DISTINCT FROM 'authenticated'
      OR claims->>'role_in_tenant' IS DISTINCT FROM 'secretary' OR nullif(claims->>'sub','') IS NULL
    THEN RAISE EXCEPTION 'Billing access denied' USING ERRCODE='42501'; END IF;
    PERFORM 1 FROM public.farms f JOIN public.tenant_users u ON u.tenant_id=f.id
      WHERE f.schema_name='bereshit_farm' AND f.id::text=claims->>'tenant_id'
        AND u.uid::text=claims->>'sub' AND u.is_active AND u.role_in_tenant::text=claims->>'role_in_tenant'
      FOR SHARE OF f,u;
    IF NOT FOUND THEN RAISE EXCEPTION 'Billing access denied' USING ERRCODE='42501'; END IF;
END;
$auth$;

-- עורכי הטיוטה הישנים אינם דרך חלופית לעריכת עבר. שומרים את גוף הפונקציות המקוריות.
DO $move$
BEGIN
  IF to_regprocedure('bereshit_billing_private.remove_draft_charge_item(uuid,uuid,text)') IS NULL THEN
    ALTER FUNCTION bereshit_farm.remove_draft_charge_item(uuid,uuid,text) SET SCHEMA bereshit_billing_private;
  END IF;
  IF to_regprocedure('bereshit_billing_private.restore_draft_charge_item(uuid,uuid,text)') IS NULL THEN
    ALTER FUNCTION bereshit_farm.restore_draft_charge_item(uuid,uuid,text) SET SCHEMA bereshit_billing_private;
  END IF;
END;
$move$;
CREATE OR REPLACE FUNCTION bereshit_billing_private.check_current_item(
  cid uuid, iid uuid, kind text, restoring boolean
) RETURNS void LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp AS $check$
DECLARE
  m date:=date_trunc('month',statement_timestamp() AT TIME ZONE 'Asia/Jerusalem')::date;
  exclusions jsonb;
  item jsonb;
  d date;
BEGIN
  PERFORM bereshit_billing_private.check_secretary();
  PERFORM bereshit_billing_private.lock_family((SELECT parent_uid FROM bereshit_farm.charges WHERE id=cid));
  SELECT c.excluded_draft_items INTO exclusions FROM bereshit_farm.charges c
    WHERE c.id=cid AND c.billing_month=m AND c.status='draft' AND c.charge_kind='monthly'
      AND NOT EXISTS(SELECT FROM bereshit_farm.payments WHERE charge_id=cid)
      AND NOT EXISTS(SELECT FROM bereshit_farm.payment_invoices WHERE charge_id=cid)
    FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'עריכת חיוב עבר מחייבת תצוגה ואישור' USING ERRCODE='42501'; END IF;
  IF restoring THEN
    SELECT j INTO STRICT item FROM jsonb_array_elements(exclusions) j
      WHERE j->>'id'=iid::text AND j->>'row_type'=kind;
  ELSIF kind='lesson' THEN
    SELECT to_jsonb(b) INTO STRICT item FROM bereshit_farm.lesson_billing_items b
      WHERE b.charge_id=cid AND b.id=iid FOR UPDATE;
  ELSIF kind='extra' THEN
    SELECT to_jsonb(i) INTO STRICT item FROM bereshit_farm.charge_items i
      WHERE i.charge_id=cid AND i.id=iid FOR UPDATE;
  ELSE
    RAISE EXCEPTION 'Invalid draft item';
  END IF;
  d:=coalesce((item->>'occur_date')::date,(item->>'item_date')::date,m);
  IF d<m OR d>=m+interval '1 month' OR item->>'item_code'='prior_month_lesson_credit'
     OR item->>'source_table'='lesson_billing_items' OR item->'metadata' ? 'exception_id' THEN
    RAISE EXCEPTION 'עריכת פריט עבר מחייבת תצוגה ואישור' USING ERRCODE='42501';
  END IF;
END;
$check$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA bereshit_billing_private FROM PUBLIC,authenticated,service_role;

CREATE OR REPLACE FUNCTION bereshit_farm.remove_draft_charge_item(p_charge_id uuid,p_item_id uuid,p_row_type text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $edit$
BEGIN
  PERFORM bereshit_billing_private.check_current_item(p_charge_id,p_item_id,p_row_type,false);
  PERFORM bereshit_billing_private.remove_draft_charge_item(p_charge_id,p_item_id,p_row_type);
  IF EXISTS(SELECT FROM bereshit_farm.v_parent_charges WHERE id=p_charge_id AND remaining_agorot<0)
    THEN RAISE EXCEPTION 'Negative balance'; END IF;
  RETURN bereshit_farm.recalc_charge_amount(p_charge_id);
END;
$edit$;
CREATE OR REPLACE FUNCTION bereshit_farm.restore_draft_charge_item(p_charge_id uuid,p_item_id uuid,p_row_type text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $edit$
BEGIN
  PERFORM bereshit_billing_private.check_current_item(p_charge_id,p_item_id,p_row_type,true);
  RETURN bereshit_billing_private.restore_draft_charge_item(p_charge_id,p_item_id,p_row_type);
END;
$edit$;

-- מסירים חתימה ישנה כדי שלא יישאר מסלול שמירה ללא בדיקות.
DROP FUNCTION IF EXISTS bereshit_farm.reconcile_parent_month(text,date,text,text);
CREATE OR REPLACE FUNCTION bereshit_farm.reconcile_parent_month(
  p_parent_uid text, p_billing_date date, p_mode text DEFAULT 'preview',
  p_expected text DEFAULT NULL, p_approve_history boolean DEFAULT false
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog,pg_temp
SET timezone='UTC'
SET lock_timeout='2s'
AS $billing$
DECLARE
  claims jsonb := nullif(current_setting('request.jwt.claims',true),'')::jsonb;
  caller text := coalesce(nullif(current_setting('role',true),'none'),session_user);
  today date := (statement_timestamp() AT TIME ZONE 'Asia/Jerusalem')::date;
  target_month date := date_trunc('month',p_billing_date)::date;
  routine_only boolean := p_mode IN ('scheduled','single');
  plan_data jsonb;
  v_fingerprint bytea;
  token text;
  action jsonb;
  special_plan jsonb;
  actual_special jsonb;
  dst bereshit_farm.charges%rowtype;
  entry record;
  source record;
  report jsonb;
  amount int;
  missing_id uuid;
  missing_month date;
  destination uuid;
  initial_id uuid;
  new_amount int;
  writable boolean;
  prior_items jsonb;
  kept_lines jsonb;
  kept_extras jsonb;
  old_exclusions jsonb;
  protected_rows jsonb;
  reserved bigint;
BEGIN
  IF p_mode IS NULL OR p_mode NOT IN ('preview','apply','scheduled','single')
     OR p_billing_date IS NULL OR p_parent_uid IS NULL OR (p_mode<>'apply' AND
       (p_expected IS NOT NULL OR p_approve_history IS TRUE)) THEN
    RAISE EXCEPTION 'Invalid billing request';
  END IF;
  IF p_mode='scheduled' THEN
    IF caller IS DISTINCT FROM 'service_role' OR claims->>'role' IS DISTINCT FROM 'service_role'
       OR p_billing_date<>today THEN
      RAISE EXCEPTION 'Scheduled billing access denied' USING ERRCODE='42501';
    END IF;
  ELSE
    PERFORM bereshit_billing_private.check_secretary();
  END IF;
  IF target_month<>date_trunc('month',today)::date THEN
    RAISE EXCEPTION 'חודש היעד חייב להיות החודש הנוכחי בישראל';
  END IF;
  IF p_mode<>'preview' THEN
    PERFORM pg_advisory_xact_lock(hashtextextended('bereshit:billing:'||p_parent_uid,0));
    LOCK TABLE bereshit_farm.farm_settings,bereshit_farm.farm_days_off,bereshit_farm.lessons,
      bereshit_farm.children,bereshit_farm.lesson_occurrence_exceptions,bereshit_farm.lessons_occurrences,
      bereshit_farm.special_charges,bereshit_farm.secretarial_requests,
      bereshit_billing_private.lesson_evidence IN SHARE MODE;
    -- חסימה קצרה של כתיבה מקבילה, כולל זיכוי ידני חדש שאין עדיין שורה לנעול עבורו.
    LOCK TABLE bereshit_farm.child_special_charge_state,bereshit_farm.charges,bereshit_farm.charge_items,
      bereshit_farm.lesson_billing_items,bereshit_farm.payments,bereshit_farm.payment_invoices,
      bereshit_farm.parent_credits IN SHARE ROW EXCLUSIVE MODE;
    PERFORM bereshit_billing_private.lock_family(p_parent_uid);
  END IF;
  IF EXISTS (SELECT FROM pg_trigger g
     WHERE NOT g.tgisinternal AND g.tgenabled<>'D' AND (g.tgtype::int & 28)<>0
       AND g.tgrelid IN ('bereshit_farm.charges'::regclass,'bereshit_farm.charge_items'::regclass,
                          'bereshit_farm.lesson_billing_items'::regclass,
                          'bereshit_billing_private.review_ticket'::regclass,
                          'bereshit_farm.child_special_charge_state'::regclass)) THEN
    RAISE EXCEPTION 'Review billing triggers before simulating changes';
  END IF;

  -- פונקציות מחיר שלא ניתן לסמוך על קריאתן צריכות לעבור ביקורת בעותק מבודד.
  IF EXISTS(SELECT FROM pg_proc p JOIN pg_language l ON l.oid=p.prolang
      WHERE p.pronamespace='bereshit_farm'::regnamespace
        AND p.proname IN ('get_lesson_effective_price_agorot','get_lesson_payment_plan_id','get_lesson_price_agorot','get_default_lesson_price_agorot','day_name_to_offset')
        AND (p.provolatile='v' OR l.lanname NOT IN ('sql','plpgsql') OR p.prosecdef
          OR p.prosrc ~* '(http_|pg_notify|dblink|net[.]|nextval|setval|pg_sleep)'))
    OR EXISTS(SELECT FROM pg_rewrite r WHERE r.ev_class='bereshit_billing_private.review_ticket'::regclass)
  THEN RAISE EXCEPTION 'Review pricing dependencies and ticket rules before preview'; END IF;

  plan_data:=bereshit_billing_private.plan(p_parent_uid,p_billing_date,routine_only,p_mode='single');
  report:=plan_data->'report';
  v_fingerprint:=decode(plan_data->>'fingerprint','hex');
  IF p_mode='preview' THEN
    -- הפעולה היחידה מעבר לקריאה היא כרטיס פנימי מתכלה. אין קריאה למחוללי שורות או לשירות חיצוני.
    DELETE FROM bereshit_billing_private.review_ticket WHERE expires_at<=clock_timestamp();
    INSERT INTO bereshit_billing_private.review_ticket(subject,tenant,parent_uid,billing_date,fingerprint,expires_at)
      VALUES(claims->>'sub',claims->>'tenant_id',p_parent_uid,p_billing_date,v_fingerprint,clock_timestamp()+interval '30 minutes')
      RETURNING id::text INTO token;
    RETURN report||jsonb_build_object('token',token,'expiresAt',
      (SELECT expires_at FROM bereshit_billing_private.review_ticket WHERE id=token::uuid));
  END IF;
  IF (report->>'requiresApproval')::boolean AND (p_mode<>'apply' OR p_approve_history IS NOT TRUE) THEN
    RAISE EXCEPTION 'נדרש אישור מפורש לתיקוני עבר' USING ERRCODE='42501';
  END IF;
  IF p_mode='apply' THEN
    DELETE FROM bereshit_billing_private.review_ticket t WHERE t.id::text=p_expected
      AND t.subject=claims->>'sub' AND t.tenant=claims->>'tenant_id'
      AND t.parent_uid=p_parent_uid AND t.billing_date=p_billing_date
      AND t.expires_at>clock_timestamp() AND t.fingerprint=v_fingerprint
      RETURNING t.id::text INTO token;
    IF NOT FOUND THEN RAISE EXCEPTION 'הנתונים השתנו או שהאישור פג. יש להציג תצוגה מקדימה חדשה'; END IF;
  ELSE
    token:='routine';
  END IF;
  initial_id:=(report->>'chargeId')::uuid;
  SELECT * INTO dst FROM bereshit_farm.charges WHERE id=initial_id FOR UPDATE;
  writable:=NOT (report->>'protected')::boolean;
  new_amount:=(report->>'after')::int;
  reserved:=new_amount-(report->>'remaining')::bigint;
  SELECT jsonb_agg(to_jsonb(i) ORDER BY i.id) INTO prior_items
    FROM bereshit_farm.charge_items i WHERE i.charge_id=dst.id;
  SELECT jsonb_agg(to_jsonb(c) ORDER BY c.id) INTO protected_rows
    FROM bereshit_farm.charges c WHERE c.parent_uid=p_parent_uid AND c.status<>'draft';
    IF initial_id IS NULL THEN
      INSERT INTO bereshit_farm.charges(parent_uid,billing_month,amount_agorot,currency,status,
        description,charge_kind,created_at,updated_at)
      VALUES(p_parent_uid,target_month,0,'ILS','draft','חיוב חודשי '||to_char(target_month,'YYYY-MM'),
        'monthly',now(),now()) RETURNING * INTO dst;
    END IF;


    FOR action IN SELECT value FROM jsonb_array_elements(report->'changes') WHERE value->>'kind'='reprice'
    LOOP
      UPDATE bereshit_farm.lesson_billing_items b
        SET unit_price_agorot=(action->>'newPrice')::int,amount_agorot=(action->>'newPrice')::int,
            is_cancelled_billable=(action->>'cancelled')::boolean
        WHERE writable AND b.charge_id=initial_id AND b.id=(action->>'source')::uuid
          AND b.amount_agorot=(action->>'oldPrice')::int AND b.quantity=1;
      IF NOT FOUND THEN RAISE EXCEPTION 'Draft price changed'; END IF;
    END LOOP;
    FOR action IN SELECT value FROM jsonb_array_elements(plan_data->'actions') LOOP
      SELECT * INTO entry FROM jsonb_to_record(action->'entry') AS e(
        lesson_id uuid,occur_date date,child_id uuid,instructor_id text,start_datetime timestamp,
        end_datetime timestamp,status text,note text,m date);
      amount:=(action->>'amount')::int;
      IF NOT (action->>'historical')::boolean THEN
        destination:=dst.id;
      ELSE
        IF amount=0 THEN CONTINUE; END IF;
        IF missing_month IS DISTINCT FROM entry.m THEN
          INSERT INTO bereshit_farm.charges(parent_uid,billing_month,amount_agorot,currency,status,
              description,charge_kind,created_at,updated_at)
          VALUES(p_parent_uid,entry.m,0,'ILS','draft','השלמת שיעורים '||to_char(entry.m,'YYYY-MM'),
              'missing_lessons',now(),now()) RETURNING id INTO missing_id;
          missing_month:=entry.m;
        END IF;
        destination:=missing_id;
      END IF;
      INSERT INTO bereshit_farm.lesson_billing_items(charge_id,lesson_id,occur_date,child_id,
         instructor_id,start_datetime,end_datetime,unit_price_agorot,quantity,amount_agorot,
         billing_source,is_cancelled_billable)
      VALUES(destination,entry.lesson_id,entry.occur_date,entry.child_id,entry.instructor_id,
         entry.start_datetime,entry.end_datetime,amount,1,amount,
         CASE WHEN entry.status='בוטל' THEN coalesce(entry.note,'ביטול בתשלום')
              WHEN destination<>dst.id THEN 'חיוב השלמה עבור שיעור שלא חויב'
              ELSE 'שיעור '||entry.status END,entry.status='בוטל');
      IF destination<>dst.id THEN
        UPDATE bereshit_farm.charges SET amount_agorot=amount_agorot+amount
          WHERE id=destination AND status='draft';
      END IF;

      IF destination<>dst.id AND (SELECT amount_agorot FROM bereshit_farm.charges WHERE id=destination)
        IS DISTINCT FROM bereshit_farm.recalc_charge_amount(destination)
      THEN RAISE EXCEPTION 'Unexpected supplement total'; END IF;
    END LOOP;

    IF initial_id IS NULL THEN
      SELECT jsonb_agg(jsonb_build_array(j->>'child',j->>'source',j->>'day',(j->>'amount')::int)
        ORDER BY j->>'child',j->>'source',j->>'day',(j->>'amount')::int)
        INTO special_plan FROM jsonb_array_elements(report->'changes') j WHERE j->>'kind'='special';
      PERFORM bereshit_farm.create_special_charge_items_for_parent(p_parent_uid,dst.id,p_billing_date);
      SELECT jsonb_agg(jsonb_build_array(i.child_id,i.source_id,i.item_date,i.amount_agorot)
        ORDER BY i.child_id::text,i.source_id::text,i.item_date,i.amount_agorot)
        INTO actual_special FROM bereshit_farm.charge_items i WHERE i.charge_id=dst.id;
      IF actual_special IS DISTINCT FROM special_plan OR EXISTS(
        SELECT FROM jsonb_array_elements(report->'changes') j WHERE j->>'kind'='special'
          AND NOT EXISTS(SELECT FROM bereshit_farm.child_special_charge_state t WHERE t.id=(j->>'source')::uuid
            AND t.child_id=(j->>'child')::uuid AND t.last_charge_date=(j->>'day')::date
            AND t.next_charge_date=(j->>'nextDate')::date AND t.updated_at IS NOT NULL))
        OR EXISTS(
        SELECT FROM bereshit_farm.charge_items i WHERE i.charge_id=dst.id
          AND (i.parent_uid IS DISTINCT FROM p_parent_uid OR i.item_code IS DISTINCT FROM 'special_child_charge'
            OR i.source_table IS DISTINCT FROM 'child_special_charge_state'
            OR i.item_date IS NULL OR i.item_date<target_month OR i.item_date>=target_month+interval '1 month'
            OR NOT EXISTS(SELECT FROM jsonb_array_elements(report->'changes') j WHERE j->>'kind'='special'
              AND j->>'source'=i.source_id::text AND j->>'child'=i.child_id::text
              AND j->>'day'=i.item_date::text AND (j->>'amount')::int=i.amount_agorot)))
      THEN RAISE EXCEPTION 'החיובים המיוחדים שונים מהתצוגה. השמירה בוטלה'; END IF;
    END IF;
    FOR action IN SELECT value FROM jsonb_array_elements(report->'changes') WHERE value->>'kind' IN ('remove','offset')
    LOOP
      SELECT b.id AS item,b.charge_id,b.child_id,b.lesson_id,b.occur_date,b.amount_agorot,
          c.billing_month,e.id AS eid,e.note INTO STRICT source
        FROM bereshit_farm.lesson_billing_items b JOIN bereshit_farm.charges c ON c.id=b.charge_id
        JOIN bereshit_farm.lesson_occurrence_exceptions e ON e.lesson_id=b.lesson_id AND e.occur_date=b.occur_date
        WHERE b.id=(action->>'source')::uuid AND e.id=(action->>'exception')::uuid AND e.is_billable IS FALSE
          AND c.parent_uid=p_parent_uid AND b.amount_agorot=-(action->>'amount')::int;
      IF action->>'kind'='remove' THEN
          -- פונקציית ההסרה מחילה את כל ההחרגות. יש לוודא שלא נפלה שורה נוספת.
          SELECT jsonb_agg(to_jsonb(b) ORDER BY b.id) INTO kept_lines
            FROM bereshit_farm.lesson_billing_items b WHERE b.charge_id=source.charge_id AND b.id<>source.item;
          SELECT jsonb_agg(to_jsonb(i) ORDER BY i.id) INTO kept_extras
            FROM bereshit_farm.charge_items i WHERE i.charge_id=source.charge_id;
          SELECT h.excluded_draft_items INTO STRICT old_exclusions FROM bereshit_farm.charges h WHERE h.id=source.charge_id;
          amount:=bereshit_farm.recalc_charge_amount(source.charge_id)-source.amount_agorot;
          IF bereshit_billing_private.remove_draft_charge_item(source.charge_id,source.item,'lesson') IS DISTINCT FROM amount
            THEN RAISE EXCEPTION 'Unexpected removal total'; END IF;
          IF kept_lines IS DISTINCT FROM (SELECT jsonb_agg(to_jsonb(b) ORDER BY b.id)
                 FROM bereshit_farm.lesson_billing_items b WHERE b.charge_id=source.charge_id)
             OR kept_extras IS DISTINCT FROM (SELECT jsonb_agg(to_jsonb(i) ORDER BY i.id)
                 FROM bereshit_farm.charge_items i WHERE i.charge_id=source.charge_id)
             OR NOT EXISTS(SELECT FROM bereshit_farm.charges h CROSS JOIN LATERAL jsonb_array_elements(h.excluded_draft_items) j
                  WHERE h.id=source.charge_id AND j->>'id'=source.item::text AND j->>'row_type'='lesson'
                    AND h.excluded_draft_items=old_exclusions||jsonb_build_array(j)
                    AND h.status='draft' AND h.amount_agorot=amount)
          THEN RAISE EXCEPTION 'Missing draft exclusion'; END IF;
      ELSE
        INSERT INTO bereshit_farm.charge_items(charge_id,parent_uid,item_type,item_code,description,
          amount_agorot,quantity,item_date,child_id,related_lesson_id,source_table,source_id,metadata)
        VALUES(dst.id,p_parent_uid,'adjustment','prior_month_lesson_credit',
          'קיזוז שיעור שבוטל בתאריך '||to_char(source.occur_date,'DD.MM.YYYY'),
          -source.amount_agorot,1,source.occur_date,source.child_id,source.lesson_id,'lesson_billing_items',
          source.item,jsonb_build_object('source_charge_id',source.charge_id,'source_billing_month',source.billing_month,
             'exception_id',source.eid,'reason',source.note));
      END IF;
    END LOOP;
    IF writable THEN
      IF new_amount IS DISTINCT FROM bereshit_farm.recalc_charge_amount(dst.id)
      THEN RAISE EXCEPTION 'Draft differs from reviewed amount'; END IF;
      IF new_amount<reserved THEN RAISE EXCEPTION 'Negative draft balance'; END IF;
      UPDATE bereshit_farm.charges SET amount_agorot=new_amount,updated_at=now()
      WHERE id=dst.id AND status='draft' AND amount_agorot IS DISTINCT FROM new_amount;
      IF NOT EXISTS(SELECT FROM bereshit_farm.v_parent_charges v WHERE v.id=dst.id AND v.paid_agorot=0
           AND v.remaining_agorot=new_amount-reserved AND v.charge_amount_agorot=new_amount)
        OR EXISTS(SELECT FROM jsonb_array_elements(prior_items) j
             WHERE NOT EXISTS(SELECT FROM bereshit_farm.charge_items i WHERE i.id::text=j->>'id' AND to_jsonb(i)=j))
      THEN RAISE EXCEPTION 'Unexpected draft, discount or extra change'; END IF;
    END IF;
    IF protected_rows IS DISTINCT FROM (SELECT jsonb_agg(to_jsonb(c) ORDER BY c.id)
          FROM bereshit_farm.charges c WHERE c.parent_uid=p_parent_uid AND c.status<>'draft')
    THEN RAISE EXCEPTION 'Closed charge changed'; END IF;

    RETURN report||jsonb_build_object('token',token,'chargeId',dst.id);
END;
$billing$;

-- מסלול כתיבה יחיד לפעולות ידניות. אסור לקבל מהלקוח מזהי מקור או שורות קיזוז.
CREATE OR REPLACE FUNCTION bereshit_farm.edit_parent_billing(
  p_action text, p_parent_uid text, p_charge_id uuid DEFAULT NULL, p_child_id uuid DEFAULT NULL,
  p_amount integer DEFAULT NULL, p_reason text DEFAULT NULL, p_credit_id uuid DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $manual$
DECLARE
  today date:=(statement_timestamp() AT TIME ZONE 'Asia/Jerusalem')::date;
  m date:=date_trunc('month',today)::date;
  cid uuid:=p_charge_id;
  result jsonb;
BEGIN
  PERFORM bereshit_billing_private.check_secretary();
  PERFORM bereshit_billing_private.lock_family(p_parent_uid);
  IF p_child_id IS NOT NULL AND NOT EXISTS(SELECT FROM bereshit_farm.children
      WHERE child_uuid=p_child_id AND parent_uid=p_parent_uid)
    THEN RAISE EXCEPTION 'Child does not belong to parent'; END IF;
  IF p_action<>'delete_credit' AND (coalesce(p_amount,0)<=0 OR nullif(btrim(p_reason),'') IS NULL)
    THEN RAISE EXCEPTION 'Missing amount or reason'; END IF;
  IF p_action='extra' THEN
    IF p_child_id IS NULL THEN RAISE EXCEPTION 'Missing child'; END IF;
    cid:=(SELECT id FROM bereshit_farm.charges WHERE parent_uid=p_parent_uid AND billing_month=m AND charge_kind='monthly');
    IF cid IS NULL THEN
      IF EXISTS(SELECT FROM bereshit_farm.child_special_charge_state t
        JOIN bereshit_farm.children k ON t.child_id=k.child_uuid
        JOIN bereshit_farm.special_charges s ON t.special_charge_id=s.id
        WHERE k.parent_uid=p_parent_uid AND s.is_active AND s.amount>0 AND t.next_charge_date<=
          (m+interval '1 month - 1 day')::date)
      THEN RAISE EXCEPTION 'יש לחשב תחילה טיוטה חודשית עם החיובים המיוחדים'; END IF;
      INSERT INTO bereshit_farm.charges(parent_uid,billing_month,amount_agorot,currency,status,description,charge_kind,created_at,updated_at)
        VALUES(p_parent_uid,m,0,'ILS','draft','חיוב נוסף','monthly',now(),now()) RETURNING id INTO cid;
    END IF;
  END IF;
  IF cid IS NOT NULL THEN
    PERFORM 1 FROM bereshit_farm.charges c WHERE c.id=cid AND c.parent_uid=p_parent_uid
      AND c.status='draft' AND c.billing_month=m AND c.currency='ILS' AND c.charge_kind='monthly'
      AND c.amount_agorot=bereshit_farm.recalc_charge_amount(cid)
      AND NOT EXISTS(SELECT FROM bereshit_farm.payments WHERE charge_id=cid)
      AND NOT EXISTS(SELECT FROM bereshit_farm.payment_invoices WHERE charge_id=cid) FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'נדרשת טיוטה חודשית שוטפת ללא תשלום'; END IF;
  END IF;
  IF p_action='extra' THEN
    INSERT INTO bereshit_farm.charge_items(charge_id,parent_uid,child_id,item_type,item_code,description,
      amount_agorot,quantity,unit_price_agorot,item_date,metadata)
      VALUES(cid,p_parent_uid,p_child_id,'extra','extra_manual',p_reason,p_amount,1,p_amount,today,
      jsonb_build_object('source','manual_additional_charge','created_by',current_setting('request.jwt.claims')::jsonb->>'sub','child_id',p_child_id));
    UPDATE bereshit_farm.charges SET amount_agorot=amount_agorot+p_amount,updated_at=now() WHERE id=cid;
    RETURN jsonb_build_object('id',cid);
  ELSIF p_action='credit' THEN
    IF cid IS NOT NULL AND NOT EXISTS(SELECT FROM bereshit_farm.v_parent_charges
       WHERE id=cid AND remaining_agorot>=p_amount) THEN RAISE EXCEPTION 'הזיכוי גדול מהיתרה'; END IF;
    INSERT INTO bereshit_farm.parent_credits AS pc(parent_uid,child_id,amount_agorot,reason,related_charge_id,created_by,created_at)
      VALUES(p_parent_uid,p_child_id,p_amount,p_reason,cid,current_setting('request.jwt.claims')::jsonb->>'sub',now())
      RETURNING to_jsonb(pc) INTO result;
  ELSIF p_action='delete_credit' AND cid IS NOT NULL THEN
    DELETE FROM bereshit_farm.parent_credits pc WHERE pc.id=p_credit_id
      AND pc.related_charge_id=cid AND pc.parent_uid=p_parent_uid RETURNING to_jsonb(pc) INTO STRICT result;
  ELSE RAISE EXCEPTION 'Invalid manual action';
  END IF;
  RETURN result;
END;
$manual$;

-- ה-RPC הישן דרש UPDATE על הטבלה גם לצורך נעילה בלבד.
CREATE OR REPLACE FUNCTION bereshit_farm.recalculate_draft_charge(p_charge_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $single$
DECLARE c bereshit_farm.charges%rowtype; result uuid;
BEGIN
  PERFORM bereshit_billing_private.check_secretary();
  SELECT * INTO STRICT c FROM bereshit_farm.charges WHERE id=p_charge_id AND status='draft' AND charge_kind='monthly';
  result:=(bereshit_farm.reconcile_parent_month(c.parent_uid,c.billing_month,'single')->>'chargeId')::uuid;
  IF result IS DISTINCT FROM p_charge_id THEN RAISE EXCEPTION 'Draft changed'; END IF;
  RETURN result;
END;
$single$;

-- חסימת נתיבי יצירה ישנים וכל חתימה קודמת, כולל הרשאות מפורשות של תפקידי API.
DO $acl$
DECLARE fn regprocedure; grantee text; rel regclass;
BEGIN
  IF EXISTS(SELECT FROM pg_roles WHERE rolname='anon') THEN
    REVOKE ALL ON SCHEMA bereshit_billing_private FROM anon;
    REVOKE ALL ON ALL TABLES IN SCHEMA bereshit_billing_private FROM anon;
    REVOKE ALL ON ALL FUNCTIONS IN SCHEMA bereshit_billing_private FROM anon;
  END IF;
  FOREACH rel IN ARRAY ARRAY['bereshit_farm.charges'::regclass,'bereshit_farm.charge_items'::regclass,
    'bereshit_farm.lesson_billing_items'::regclass,'bereshit_farm.parent_credits'::regclass] LOOP
    EXECUTE format('REVOKE INSERT,UPDATE,DELETE,TRUNCATE ON %s FROM PUBLIC',rel);
    FOR grantee IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon','authenticated') LOOP
      EXECUTE format('REVOKE INSERT,UPDATE,DELETE,TRUNCATE ON %s FROM %I',rel,grantee);
      IF has_any_column_privilege(grantee,rel,'INSERT,UPDATE') OR has_table_privilege(grantee,rel,'DELETE,TRUNCATE')
        THEN RAISE EXCEPTION 'Unexpected inherited write access on % for %',rel,grantee; END IF;
    END LOOP;
  END LOOP;
  FOR fn IN SELECT p.oid::regprocedure FROM pg_proc p
    WHERE p.pronamespace='bereshit_farm'::regnamespace AND p.proname IN (
      'remove_draft_charge_item','restore_draft_charge_item','apply_draft_item_exclusions',
      'guard_parent_payment','edit_parent_billing','recalculate_draft_charge',
      'create_missing_lessons_charge_for_parent','create_lesson_billing_items_for_parent',
      'create_special_charge_items_for_parent','create_monthly_charge_for_parent','reconcile_parent_month')
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC',fn);
    FOR grantee IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role') LOOP
      EXECUTE format('REVOKE ALL ON FUNCTION %s FROM %I',fn,grantee);
      IF has_function_privilege(grantee,fn,'EXECUTE') THEN
        RAISE EXCEPTION 'Inherited billing access must be resolved for % on %',grantee,fn;
      END IF;
    END LOOP;
  END LOOP;
END;
$acl$;
GRANT EXECUTE ON FUNCTION bereshit_farm.guard_parent_payment(text,uuid,integer,uuid) TO service_role;
GRANT EXECUTE ON FUNCTION bereshit_farm.recalculate_draft_charge(uuid),
  bereshit_farm.edit_parent_billing(text,text,uuid,uuid,integer,text,uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION bereshit_farm.remove_draft_charge_item(uuid,uuid,text),
  bereshit_farm.restore_draft_charge_item(uuid,uuid,text) TO authenticated;
GRANT EXECUTE ON FUNCTION bereshit_farm.reconcile_parent_month(text,date,text,text,boolean) TO authenticated,service_role;
-- גם חישוב חוזר דרך recalculate_draft_charge עובר באותם כללי מניעת כפל.
CREATE OR REPLACE FUNCTION bereshit_farm.create_monthly_charge_for_parent(p_parent_uid text,p_billing_date date)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog,pg_temp
AS $monthly$
BEGIN
  RETURN (bereshit_farm.reconcile_parent_month(p_parent_uid,p_billing_date,'single')->>'chargeId')::uuid;
END;
$monthly$;
REVOKE ALL ON FUNCTION bereshit_farm.create_monthly_charge_for_parent(text,date) FROM PUBLIC,service_role;
GRANT EXECUTE ON FUNCTION bereshit_farm.create_monthly_charge_for_parent(text,date) TO authenticated;
NOTIFY pgrst, 'reload schema';
COMMIT;
