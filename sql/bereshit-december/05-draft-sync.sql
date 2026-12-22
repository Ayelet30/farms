-- Bereshit only. Apply in migration order outside billing and collection.
BEGIN;
SET LOCAL search_path = pg_catalog,pg_temp;
SET LOCAL lock_timeout = '2s';
DO $sync$
DECLARE
  planner constant regprocedure := 'bereshit_billing_private.plan(text,date,boolean,boolean)'::regprocedure;
  rpc constant regprocedure := 'bereshit_farm.reconcile_parent_month(text,date,text,text,boolean)'::regprocedure;
  prev_plan pg_proc%ROWTYPE;
  prev_rpc pg_proc%ROWTYPE;
  prev_guard pg_proc%ROWTYPE;
BEGIN
  SELECT * INTO STRICT prev_guard FROM pg_proc WHERE oid=
    'bereshit_billing_private.check_collection(bereshit_billing_private.collection_attempt)'::regprocedure;
  IF EXISTS (SELECT FROM bereshit_billing_private.payment_in_progress) THEN
    RAISE EXCEPTION 'STOP: Bereshit has a pending collection. Do not change validation during collection.';
  END IF;
  SELECT * INTO STRICT prev_plan FROM pg_proc WHERE oid=planner;
  SELECT * INTO STRICT prev_rpc FROM pg_proc WHERE oid=rpc;
  IF md5(translate(prev_plan.prosrc,chr(13),''))<>'85b59171abffd45ba86b9b1c5aa9a31d'
     OR md5(translate(prev_rpc.prosrc,chr(13),''))<>'b25481fd0bad58f7d53127426ec1b583'
     OR prev_plan.prosecdef OR prev_plan.provolatile<>'s' OR NOT prev_rpc.prosecdef
     OR NOT EXISTS (SELECT FROM unnest(prev_rpc.proconfig) cfg
                    WHERE cfg IN ('statement_timeout=60s','statement_timeout=60000ms',
                                  'statement_timeout=60000','statement_timeout=1min'))
     OR NOT EXISTS (SELECT FROM pg_proc WHERE oid='bereshit_farm.recalculate_draft_charge(uuid)'::regprocedure
          AND prosecdef AND md5(translate(prosrc,chr(13),''))='3e0dc195f9a178ea4fbb661810bad45e')
     OR NOT EXISTS (SELECT FROM pg_proc WHERE oid=
          'bereshit_billing_private.check_collection(bereshit_billing_private.collection_attempt)'::regprocedure
          AND md5(translate(prosrc,chr(13),''))='760121e8d4c250e4864c74012e809971')
  THEN RAISE EXCEPTION 'STOP: unexpected Bereshit December release or timeout'; END IF;

CREATE OR REPLACE FUNCTION bereshit_billing_private.plan(p_parent_uid text, p_billing_date date, routine_only boolean, single_draft boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
 SET "TimeZone" TO 'UTC'
AS $function$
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
  label_text text;
  draft_scope boolean;
  saved_memo text;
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
  blocked_cancel text;
  credit_block text;
  other_adjustments uuid[];
  credit_to_preserve bigint := 0;
  refunded boolean;
  family_occurrences bereshit_farm.lessons_occurrences[];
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
  -- One snapshot of the whole family's occurrences, including all historical rows.
  -- Keep the independent, unbounded moved-lesson safety check below.
  family_occurrences := ARRAY(
    SELECT o FROM bereshit_farm.lessons_occurrences o
    WHERE o.lesson_id = ANY(ARRAY(
      SELECT l.id FROM bereshit_farm.lessons l
      JOIN bereshit_farm.children k ON k.child_uuid=l.child_id
      WHERE k.parent_uid=p_parent_uid
    )) AND o.occur_date<target_month+interval '1 month'
  );
  WITH kids AS (SELECT * FROM bereshit_farm.children WHERE parent_uid=p_parent_uid),
    ls AS (SELECT * FROM bereshit_farm.lessons WHERE child_id IN (SELECT child_uuid FROM kids)),
    cs AS (SELECT * FROM bereshit_farm.charges WHERE parent_uid=p_parent_uid),
    ps AS (SELECT * FROM bereshit_farm.payments WHERE parent_uid=p_parent_uid OR charge_id = ANY(ARRAY(SELECT id FROM cs))),
    docs AS (SELECT * FROM bereshit_farm.payment_invoices WHERE parent_uid=p_parent_uid
             OR charge_id = ANY(ARRAY(SELECT id FROM cs)) OR payment_id = ANY(ARRAY(SELECT id FROM ps)))
  SELECT jsonb_build_array(settings,
    (SELECT to_jsonb(p) FROM bereshit_farm.parents p WHERE p.uid=p_parent_uid),
    (SELECT jsonb_agg(to_jsonb(k) ORDER BY k.child_uuid) FROM kids k),
    (SELECT jsonb_agg(to_jsonb(l) ORDER BY l.id) FROM ls l),
    (SELECT jsonb_agg(to_jsonb(o) ORDER BY to_jsonb(o)) FROM unnest(family_occurrences) o),
    (SELECT jsonb_agg(to_jsonb(e) ORDER BY e.id) FROM bereshit_farm.lesson_occurrence_exceptions e
      WHERE e.lesson_id = ANY(ARRAY(SELECT id FROM ls)) OR e.id = ANY(ARRAY(SELECT base_lesson_uid FROM ls))),
    (SELECT jsonb_agg(to_jsonb(d) ORDER BY to_jsonb(d)) FROM bereshit_farm.farm_days_off d),
    (SELECT jsonb_agg(to_jsonb(x) ORDER BY x.lesson_id,x.occur_date)
      FROM bereshit_billing_private.lesson_evidence x WHERE x.lesson_id = ANY(ARRAY(SELECT id FROM ls))),
    (SELECT jsonb_agg(to_jsonb(c) ORDER BY c.id) FROM cs c),
    (SELECT jsonb_agg(to_jsonb(v) ORDER BY v.id) FROM bereshit_farm.v_parent_charges v WHERE v.id = ANY(ARRAY(SELECT id FROM cs))),
    (SELECT jsonb_agg(to_jsonb(pc) ORDER BY pc.id) FROM bereshit_farm.parent_credits pc
      WHERE pc.parent_uid=p_parent_uid OR pc.related_charge_id = ANY(ARRAY(SELECT id FROM cs))),
    (SELECT jsonb_agg(to_jsonb(i) ORDER BY i.id) FROM bereshit_farm.charge_items i
      WHERE i.parent_uid=p_parent_uid OR i.charge_id = ANY(ARRAY(SELECT id FROM cs)) OR i.related_lesson_id = ANY(ARRAY(SELECT id FROM ls))),
    (SELECT jsonb_agg(to_jsonb(b) ORDER BY b.id) FROM bereshit_farm.lesson_billing_items b
      WHERE b.charge_id = ANY(ARRAY(SELECT id FROM cs)) OR b.lesson_id = ANY(ARRAY(SELECT id FROM ls))),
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

    -- Existing December drafts use the current-month path in both entry points.
    -- Keep the history snapshot for stale-review protection. No historical
    -- removal, supplemental charge or new historical offset in this repair.
    draft_scope:=routine_only OR (target_month=DATE '2026-12-01' AND writable AND initial_id IS NOT NULL);
    IF target_month=DATE '2026-12-01' AND writable AND initial_id IS NOT NULL THEN
      FOR entry IN
        SELECT b.id,b.lesson_id,b.occur_date,b.child_id FROM bereshit_farm.lesson_billing_items b
        WHERE b.charge_id=initial_id AND
        (b.occur_date IS NULL OR b.occur_date<DATE '2026-12-01' OR b.occur_date>=DATE '2027-01-01'
         OR NOT EXISTS (SELECT FROM bereshit_farm.lessons l JOIN bereshit_farm.children k ON k.child_uuid=l.child_id
             WHERE l.id=b.lesson_id AND l.child_id=b.child_id AND k.parent_uid=p_parent_uid)
         OR (SELECT count(*)<>1 OR bool_or(o.child_id IS DISTINCT FROM b.child_id OR o.status IS NULL
               OR (o.original_occur_date IS NOT NULL AND o.original_occur_date<>o.occur_date)
               OR (o.status::text='בוטל' AND b.amount_agorot>0
                 AND (o.is_billable IS FALSE OR EXISTS (SELECT FROM bereshit_farm.lesson_occurrence_exceptions x
                   WHERE x.lesson_id=b.lesson_id AND x.occur_date=b.occur_date AND x.is_billable IS FALSE))
                 AND NOT EXISTS (SELECT FROM bereshit_farm.lesson_occurrence_exceptions e
                   WHERE e.lesson_id=b.lesson_id AND e.occur_date=b.occur_date AND e.status::text='בוטל'
                     AND e.is_billable IS FALSE)))
             FROM unnest(family_occurrences) o WHERE o.lesson_id=b.lesson_id AND o.occur_date=b.occur_date)
         OR (SELECT count(*)>1 FROM bereshit_farm.lesson_occurrence_exceptions e
              WHERE e.lesson_id=b.lesson_id AND e.occur_date=b.occur_date))
        ORDER BY b.id
      LOOP
        blocked_cancel:='אין התאמה ודאית בין שורת הטיוטה למופע בלוח. החיוב חסום לבירור';
        issues:=issues||jsonb_build_object('reason',blocked_cancel,'source',jsonb_build_object(
          'source',entry.id,'lesson',entry.lesson_id,'day',entry.occur_date,'child',entry.child_id));
      END LOOP;
    END IF;
    -- רק שורה יחידה בטיוטת היעד ניתנת לתמחור מחדש. אין בנייה מחדש של פריטים.
    -- אין בנייה מחדש של טיוטה ישנה. חוסרים מחוץ לטיוטת היעד מקבלים חיוב השלמה נפרד.
    FOR entry IN
      SELECT o.lesson_id,o.occur_date,o.child_id,o.instructor_id,o.start_datetime,o.end_datetime,
        CASE WHEN e.status::text='בוטל' AND e.is_billable IS TRUE
          AND writable AND o.occur_date>=target_month THEN 'בוטל' ELSE o.status::text END AS status,o.original_occur_date,o.lesson_price_agorot,o.is_billable AS occurrence_billable,
        l.base_lesson_uid,l.lesson_type::text AS kind,base.id AS base_id,base.canceller_role::text AS actor,base.note AS base_note,
        base_lesson.child_id AS original_child,e.is_billable AS explicit_billable,
        l.payment_source,l.approval_id,l.payment_plan_id,l.payment_docs_url,l.payment_docs_history,
        o.approval_id AS day_approval,o.payment_plan_id AS day_plan,
        x.price_agorot AS verified_price,x.private_unpaid,x.billable AS verified_billable,
        old.id AS old_id,old.amount_agorot AS old_amount,old.unit_price_agorot AS old_price,
        old.quantity AS old_quantity,old.billing_source AS old_source,old.is_cancelled_billable AS old_cancelled,
        ch.kupah_remaining_lessons,e.id AS exception_id,e.note,
        concat_ws(' ',ch.first_name,ch.last_name) AS child_name,
        date_trunc('month',o.occur_date)::date AS m,
        count(*) OVER(PARTITION BY o.lesson_id,o.occur_date) AS copies
      FROM unnest(family_occurrences) o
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
        AND (NOT draft_scope OR (writable AND o.occur_date>=target_month))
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
        IF replacement_billable IS FALSE AND entry.old_id IS NULL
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

      -- A status-only change is a reviewed zero-delta reprice, not a new line.
      label_text:=CASE
        WHEN entry.status='בוטל' THEN 'שיעור שבוטל בתשלום'
        WHEN entry.kind='השלמה' AND amount=0 AND replacement_billable IS FALSE THEN 'שיעור השלמה ללא חיוב'
        WHEN entry.status='אושר' THEN 'שיעור שאושר'
        WHEN entry.status='בוצע' THEN 'שיעור שבוצע'
        WHEN entry.status='הושלם' THEN 'שיעור שהושלם'
        ELSE 'שיעור '||entry.status END;
      -- Retain notes already printed on the bill. Internal exception notes stay
      -- in their original record and are not newly disclosed on a family bill.
      saved_memo:=CASE WHEN entry.old_source IN
        ('שיעור שאושר','שיעור שבוצע','שיעור שהושלם','שיעור אושר','שיעור בוצע','שיעור הושלם',
         'ביטול בתשלום','שיעור בוטל','שיעור השלמה ללא חיוב','שיעור שבוטל בתשלום','שיעור שבוטל ללא חיוב') THEN NULL
        ELSE nullif(regexp_replace(entry.old_source,
          '^(שיעור שבוטל ללא חיוב|שיעור שבוטל בתשלום|שיעור שאושר|שיעור שבוצע|שיעור שהושלם|שיעור השלמה ללא חיוב) · ',''),'') END;
      IF saved_memo IS NOT NULL THEN label_text:=label_text||' · '||saved_memo; END IF;
      IF entry.old_id IS NOT NULL THEN
        IF entry.old_amount=amount AND entry.old_price=amount
           AND coalesce(entry.old_cancelled,false)=(entry.status='בוטל')
           AND (entry.old_source=label_text OR (entry.status<>'בוטל' AND entry.old_source='שיעור '||entry.status))
        THEN CONTINUE; END IF;
        IF entry.old_quantity IS DISTINCT FROM 1 OR entry.old_price IS DISTINCT FROM entry.old_amount
           OR entry.old_amount IS NULL OR entry.old_amount<0
           OR (entry.old_amount IS DISTINCT FROM amount AND entry.old_source IS NOT NULL
              AND entry.old_source NOT LIKE 'שיעור שבוטל ללא חיוב · %'
              AND entry.old_source NOT LIKE 'שיעור שבוטל בתשלום · %'
              AND entry.old_source NOT IN
              ('שיעור שאושר','שיעור שבוצע','שיעור שהושלם','שיעור אושר','שיעור בוצע','שיעור הושלם',
               'ביטול בתשלום','שיעור בוטל','שיעור השלמה ללא חיוב',
               'שיעור שבוטל בתשלום','שיעור שבוטל ללא חיוב')
              AND NOT (entry.status='בוטל' AND entry.old_source IS NOT DISTINCT FROM entry.note))
        THEN
          issues:=issues||jsonb_build_object('reason','מחיר או כמות מיוחדים בטיוטה','source',detail);
          CONTINUE;
        END IF;
        changes:=changes||(detail||jsonb_build_object('kind','reprice','source',entry.old_id,
          'billingSource',label_text,'cancelled',entry.status='בוטל','oldPrice',entry.old_amount,'newPrice',amount,'amount',amount-entry.old_amount));
        new_amount:=new_amount+amount-entry.old_amount;
        CONTINUE;
      END IF;
      changes:=changes||(detail||jsonb_build_object('kind',CASE WHEN historical THEN 'missing' ELSE 'lesson' END,'amount',amount));
      actions:=actions||jsonb_build_object('entry',to_jsonb(entry),'billingSource',label_text,'historical',historical,'amount',amount);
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
        e.canceller_role::text AS actor,b.unit_price_agorot,b.billing_source,b.is_cancelled_billable,
        (c.id=initial_id AND writable AND b.occur_date>=target_month
          AND e.status::text='בוטל') IS TRUE AS current_cancel,
        count(*) OVER(PARTITION BY b.lesson_id,b.occur_date) AS copies
      FROM bereshit_farm.charges c
      JOIN bereshit_farm.lesson_billing_items b ON b.charge_id=c.id
      JOIN bereshit_farm.lesson_occurrence_exceptions e ON e.lesson_id=b.lesson_id AND e.occur_date=b.occur_date
      WHERE c.parent_uid=p_parent_uid AND c.billing_month<=target_month
        AND (b.amount_agorot>0 OR (b.amount_agorot=0 AND c.id=initial_id AND writable
          AND b.occur_date>=target_month AND e.status::text='בוטל'
          AND ((b.billing_source IS DISTINCT FROM 'שיעור שבוטל ללא חיוב'
             AND coalesce(b.billing_source,'') NOT LIKE 'שיעור שבוטל ללא חיוב · %')
            OR b.is_cancelled_billable IS DISTINCT FROM false OR b.unit_price_agorot IS DISTINCT FROM 0)))
        AND b.occur_date<target_month+interval '1 month'
        AND c.status NOT IN ('void','cancelled','canceled')
        -- A current unpaid cancellation is a price correction even in single mode.
        -- Never include historical or paid sources in routine calculations.
        AND (NOT draft_scope OR (c.id=initial_id AND writable AND b.occur_date>=target_month
                                  AND e.status::text='בוטל'))
        AND e.is_billable IS FALSE
        AND (e.status::text IN ('בוטל','הושלם','נשלחה בקשה להשלמה','נשלחה בקשה למילוי מקום')
          OR (c.id=initial_id AND writable AND b.occur_date>=target_month AND e.status::text IN ('בוצע','אושר')))
      -- Reserve the current cancellations before considering historical offsets.
      ORDER BY current_cancel DESC,(c.status='draft') DESC,b.occur_date,b.id
    LOOP
      EXIT WHEN blocked_cancel IS NOT NULL AND NOT source.current_cancel;
      -- Farm closure. A later billing run may not remove a closing-period
      -- source or turn it into a carry-forward adjustment.
      IF target_month>=DATE '2027-01-01' AND (source.billing_month<DATE '2027-01-01'
          OR source.occur_date<DATE '2027-01-01') THEN CONTINUE; END IF;
      detail:=jsonb_build_object('lesson',source.lesson_id,'day',source.occur_date,'child',source.child_id,
          'source',source.item,'exception',source.eid,'amount',-source.amount_agorot,
          'status',source.event_status,'role',source.actor,'childName',
          (SELECT concat_ws(' ',ch.first_name,ch.last_name) FROM bereshit_farm.children ch WHERE ch.child_uuid=source.child_id));
      reason:=NULL;
      saved_memo:=CASE WHEN source.billing_source IN
        ('שיעור שאושר','שיעור שבוצע','שיעור שהושלם','שיעור אושר','שיעור בוצע','שיעור הושלם',
         'ביטול בתשלום','שיעור בוטל','שיעור השלמה ללא חיוב','שיעור שבוטל בתשלום','שיעור שבוטל ללא חיוב') THEN NULL
        ELSE nullif(regexp_replace(source.billing_source,
          '^(שיעור שבוטל ללא חיוב|שיעור שבוטל בתשלום|שיעור שאושר|שיעור שבוצע|שיעור שהושלם|שיעור השלמה ללא חיוב) · ',''),'') END;
      label_text:=concat_ws(' · ','שיעור שבוטל ללא חיוב',saved_memo);
      credit_block:=NULL;
      other_adjustments:=NULL;
      IF source.current_cancel AND source.amount_agorot>0 THEN
        WITH targets AS (
          SELECT source.item AS item,source.eid AS eid,source.lesson_id AS lesson_id,
            source.occur_date AS occur_date,source.child_id AS child_id,
            source.charge_id AS charge_id,p_parent_uid AS parent_uid
        ),
        -- A related_charge_id identifies where money was applied, not which lesson
        -- earned it. Resolve only recorded references, never the amount or charge month.
        credit_rows AS (
          SELECT t.*,pc.id AS credit_id,pc.related_charge_id,pc.child_id AS credit_child,
            'parent_credits'::text AS ledger,pc.amount_agorot AS credit_amount,pc.reason,
            coalesce(nullif(to_jsonb(pc)->'metadata','null'::jsonb),'{}'::jsonb) || jsonb_strip_nulls(to_jsonb(pc)) AS attrs,
            pc.parent_uid IS NOT DISTINCT FROM t.parent_uid AS same_parent,
            (position(t.item::text IN pc.reason)>0 OR position(t.eid::text IN pc.reason)>0
              OR position(t.lesson_id::text IN pc.reason)>0 OR
              (pc.related_charge_id IS DISTINCT FROM t.charge_id AND pc.parent_uid=t.parent_uid
                AND (pc.child_id IS NULL OR pc.child_id=t.child_id))) IS TRUE AS old_guard
          FROM targets t JOIN bereshit_farm.parent_credits pc ON
            (pc.parent_uid=t.parent_uid AND (pc.child_id IS NULL OR pc.child_id=t.child_id))
            OR position(t.item::text IN lower(pc.reason))>0 OR position(t.eid::text IN lower(pc.reason))>0
            OR position(t.lesson_id::text IN lower(pc.reason))>0
          UNION ALL
          -- An adjustment without a complete lesson/date pair needs the same check.
          SELECT t.*,i.id,i.charge_id,i.child_id,'charge_items',i.amount_agorot,i.description,
            coalesce(nullif(i.metadata,'null'::jsonb),'{}'::jsonb) || jsonb_strip_nulls(to_jsonb(i)),
            (i.parent_uid=t.parent_uid AND h.parent_uid=t.parent_uid),false
          FROM targets t JOIN bereshit_farm.charge_items i ON i.parent_uid=t.parent_uid
          JOIN bereshit_farm.charges h ON h.id=i.charge_id
          WHERE (i.child_id IS NULL OR i.child_id=t.child_id)
            AND (i.related_lesson_id IS NULL OR i.item_date IS NULL)
            AND coalesce(i.item_code,'')<>'discount'
            AND (i.amount_agorot<0 OR i.item_code='prior_month_lesson_credit'
              OR concat_ws(' ',i.item_code,i.description) ~* 'refund|revers|credit|זיכוי|החזר')
        ), refs AS (
          SELECT cr.*,
            lower(coalesce(attrs->>'lesson_id',attrs->>'related_lesson_id')) AS series,
            coalesce(attrs->>'occur_date',attrs->>'item_date') AS event_day,
            lower(coalesce(attrs->>'lesson_billing_item_id',attrs->>'billing_item_id',
              CASE WHEN attrs->>'source_table'='lesson_billing_items' THEN attrs->>'source_id' END)) AS line_ref,
            lower(coalesce(attrs->>'exception_id',
              CASE WHEN attrs->>'source_table'='lesson_occurrence_exceptions' THEN attrs->>'source_id' END)) AS event_ref,
            ARRAY(SELECT lower(m[1]) FROM regexp_matches(cr.reason,
              '([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})','gi') m) AS ids,
            -- Dates in notes with identifiers must agree with the identified event.
            ARRAY(SELECT lpad(m[1],2,'0')||'.'||lpad(m[2],2,'0')||'.'||m[3]
              FROM regexp_matches(cr.reason,'([0-9]{1,2})[./]([0-9]{1,2})[./]([0-9]{4})','g') m) AS note_days,
            ARRAY(SELECT m[1] FROM regexp_matches(cr.reason,'([0-9]{4}-[0-9]{2}-[0-9]{2})','g') m) AS iso_days,
            -- Only an explicit cancellation label with a complete date can stand alone.
            regexp_match(btrim(cr.reason),
              '^(?:זיכוי|קיזוז) (?:בגין |עבור )?שיעור שבוטל בתאריך ([0-9]{1,2})[.]([0-9]{1,2})[.]([0-9]{4})$') AS dated
          FROM credit_rows cr
        ), allocations AS (
          -- Only the posted, reconciled amount proves use. The target charge is never
          -- considered an older settlement, even when its remaining balance is zero.
          SELECT r.*,h.billing_month AS used_month,
            (h.id IS NOT NULL AND h.parent_uid=r.parent_uid AND h.currency='ILS'
              AND h.status IN ('paid','succeeded') AND h.amount_agorot>0
              AND h.billing_month<date_trunc('month',r.occur_date)::date
              AND h.amount_agorot=bereshit_farm.recalc_charge_amount(h.id)
              AND (SELECT count(*)=1 AND bool_and(v.parent_uid=h.parent_uid AND v.status::text IN ('paid','succeeded')
                 AND v.charge_amount_agorot=h.amount_agorot AND v.remaining_agorot=0
                 AND v.credits_agorot>=r.credit_amount AND v.credits_agorot=credits.total
                 AND v.paid_agorot=money.total AND v.paid_agorot+v.credits_agorot=h.amount_agorot)
                FROM bereshit_farm.v_parent_charges v WHERE v.id=h.id)
              AND credits.clean AND money.clean
              AND NOT EXISTS (SELECT FROM bereshit_farm.payment_invoices d WHERE d.charge_id=h.id
                AND (d.parent_uid IS DISTINCT FROM h.parent_uid OR d.amount_agorot IS NULL OR d.amount_agorot<=0
                  OR d.status::text ~* 'refund|revers|credit|void|cancel|זיכוי|החזר'))
              AND NOT EXISTS (SELECT FROM bereshit_farm.lesson_billing_items old
                WHERE old.charge_id=h.id AND old.lesson_id=r.lesson_id AND old.occur_date=r.occur_date)
              AND NOT EXISTS (SELECT FROM bereshit_farm.charge_items i WHERE i.charge_id=h.id
                AND (i.source_id IN (r.item,r.eid) OR i.metadata->>'exception_id'=r.eid::text
                  OR (i.related_lesson_id=r.lesson_id AND i.item_date=r.occur_date)))
            ) IS TRUE AS settled_elsewhere
          FROM refs r
          LEFT JOIN bereshit_farm.charges h ON r.ledger='parent_credits' AND h.id=r.related_charge_id
            AND h.id<>r.charge_id
          CROSS JOIN LATERAL (
            SELECT sum(pc.amount_agorot) AS total,
              bool_and(pc.parent_uid IS NOT DISTINCT FROM h.parent_uid AND pc.amount_agorot IS NOT NULL
                AND pc.amount_agorot>0) AS clean
            FROM bereshit_farm.parent_credits pc WHERE pc.related_charge_id=h.id
          ) credits
          CROSS JOIN LATERAL (
            SELECT coalesce(sum(round(pay.amount*100)),0) AS total,
              count(*) FILTER (WHERE pay.parent_uid IS DISTINCT FROM h.parent_uid OR pay.amount IS NULL
                OR pay.amount<=0 OR concat_ws(' ',pay.method,to_jsonb(pay)->>'payment_method',
                  to_jsonb(pay)->>'invoice_status',to_jsonb(pay)->>'office_note')
                    ~* 'refund|revers|chargeback|void|cancel|זיכוי|החזר')=0 AS clean
            FROM bereshit_farm.payments pay WHERE pay.charge_id=h.id
          ) money
        ), resolved AS (
          SELECT r.*,k.matches,
            CASE WHEN k.matches=1 THEN k.matched_lesson END AS matched_lesson,
            CASE WHEN k.matches=1 THEN k.matched_day END AS matched_day,
            CASE
              WHEN r.item::text=ANY(r.ids) OR r.eid::text=ANY(r.ids)
                OR r.line_ref=r.item::text OR r.event_ref=r.eid::text
                OR (r.series=r.lesson_id::text AND r.event_day=to_char(r.occur_date,'YYYY-MM-DD'))
                OR (k.matches=1 AND k.matched_lesson=r.lesson_id::text AND k.matched_day=r.occur_date)
                THEN 'SAME_OCCURRENCE'
              WHEN r.ledger='parent_credits' AND r.related_charge_id IS NOT NULL
                AND r.related_charge_id<>r.charge_id AND NOT r.settled_elsewhere THEN 'UNKNOWN_SOURCE'
              WHEN r.same_parent AND ((r.ledger='parent_credits' AND r.credit_amount>0)
                    OR (r.ledger='charge_items' AND r.credit_amount<0)) AND k.matches=1
                AND (k.matched_lesson,k.matched_day) IS DISTINCT FROM (r.lesson_id::text,r.occur_date)
                THEN 'OTHER_OCCURRENCE'
              -- A vague old memo alone is never sufficient. Require independent proof
              -- of full use before this billing month, with no unresolved occurrence key.
              WHEN r.same_parent AND r.credit_amount>0 AND r.settled_elsewhere AND r.occur_date>=DATE '2026-12-01' AND r.occur_date<DATE '2027-01-01'
                AND (r.attrs->>'created_at')::timestamptz < date_trunc('month',r.occur_date)::date
                AND NOT EXISTS (SELECT FROM bereshit_farm.lesson_occurrence_exceptions cancel_event
                  WHERE cancel_event.id=r.eid AND (to_jsonb(cancel_event)->>'created_at')::timestamptz
                      <=(r.attrs->>'created_at')::timestamptz)
                AND NOT EXISTS (SELECT FROM bereshit_farm.payments pay WHERE pay.charge_id=r.related_charge_id
                  AND left(to_jsonb(pay)->>'date',10)>=to_char(r.occur_date,'YYYY-MM-01'))
                AND r.series IS NULL AND r.line_ref IS NULL AND r.event_ref IS NULL AND r.event_day IS NULL
                AND r.attrs->>'source_id' IS NULL
                AND r.ids <@ ARRAY[r.related_charge_id::text]
                AND NOT EXISTS (SELECT FROM unnest(r.note_days) d
                  WHERE (right(d,4)||'-'||substr(d,4,2))>=to_char(r.occur_date,'YYYY-MM'))
                AND NOT EXISTS (SELECT FROM unnest(r.iso_days) d WHERE left(d,7)>=to_char(r.occur_date,'YYYY-MM'))
                AND coalesce(r.reason,'') !~ ('דצמבר|(^|[^0-9])0?[0-9]{1,2}[./-]12([^0-9]|$)')
                THEN 'USED_ON_EARLIER_CHARGE'
              ELSE 'UNKNOWN_SOURCE' END AS credit_match
          FROM allocations r
          CROSS JOIN LATERAL (
            SELECT count(*) AS matches,min(x.lesson_id::text) AS matched_lesson,min(x.occur_date) AS matched_day
            FROM (
              SELECT DISTINCT l.id AS lesson_id,v.occur_date
              FROM bereshit_farm.children ch
              JOIN bereshit_farm.lessons l ON l.child_id=ch.child_uuid
              CROSS JOIN LATERAL (
                SELECT b.occur_date,b.id AS bid,e.id AS exid,e.status::text='בוטל' AS was_cancelled
                FROM bereshit_farm.lesson_billing_items b
                JOIN bereshit_farm.charges h ON h.id=b.charge_id AND h.parent_uid=r.parent_uid
                LEFT JOIN bereshit_farm.lesson_occurrence_exceptions e
                  ON e.lesson_id=b.lesson_id AND e.occur_date=b.occur_date
                WHERE b.lesson_id=l.id AND b.child_id=ch.child_uuid
                UNION ALL
                SELECT e.occur_date,NULL::uuid,e.id,true FROM bereshit_farm.lesson_occurrence_exceptions e
                WHERE e.lesson_id=l.id AND e.status::text='בוטל'
              ) v
              WHERE ch.parent_uid=r.parent_uid AND (r.credit_child IS NULL OR r.credit_child=ch.child_uuid)
                AND (r.line_ref IS NOT NULL OR r.event_ref IS NOT NULL OR cardinality(r.ids)>0
                  OR r.dated IS NOT NULL OR (r.series IS NOT NULL AND r.event_day IS NOT NULL))
                AND to_char(v.occur_date,'DD.MM.YYYY')=ALL(r.note_days)
                AND to_char(v.occur_date,'YYYY-MM-DD')=ALL(r.iso_days)
                AND (r.series IS NULL OR r.series=l.id::text)
                AND (r.event_day IS NULL OR r.event_day=to_char(v.occur_date,'YYYY-MM-DD'))
                AND (r.line_ref IS NULL OR r.line_ref=v.bid::text)
                AND (r.event_ref IS NULL OR r.event_ref=v.exid::text)
                AND (r.dated IS NULL OR (v.was_cancelled AND to_char(v.occur_date,'DD.MM.YYYY')=
                  lpad(r.dated[1],2,'0')||'.'||lpad(r.dated[2],2,'0')||'.'||r.dated[3]))
                -- A series identifier alone is not a source, even if only one row survives.
                AND (r.line_ref IS NOT NULL OR r.event_ref IS NOT NULL OR r.dated IS NOT NULL
                  OR ((r.event_day IS NOT NULL OR cardinality(r.note_days)+cardinality(r.iso_days)>0)
                    AND (r.series IS NOT NULL OR l.id::text=ANY(r.ids)))
                  OR v.bid::text=ANY(r.ids) OR v.exid::text=ANY(r.ids))
                AND r.ids <@ array_remove(ARRAY[l.id::text,v.bid::text,v.exid::text],NULL)
            ) x
          ) k
        )
        SELECT CASE
            WHEN bool_or(credit_match='SAME_OCCURRENCE') THEN 'קיים זיכוי או קיזוז לאותו שיעור. יש למנוע כפל זיכוי'
            WHEN bool_or(credit_match='UNKNOWN_SOURCE') THEN 'מקור הזיכוי או הקיזוז אינו חד משמעי ונדרש בירור'
          END,
          array_agg(credit_id) FILTER (WHERE ledger='charge_items' AND credit_match='OTHER_OCCURRENCE')
        INTO credit_block,other_adjustments FROM resolved;
      END IF;
      IF source.copies<>1 OR source.quantity IS DISTINCT FROM 1 OR source.currency IS DISTINCT FROM 'ILS'
        OR (source.current_cancel AND (
          NOT EXISTS (SELECT FROM bereshit_farm.children ch
            WHERE ch.child_uuid=source.child_id AND ch.parent_uid=p_parent_uid)
          OR EXISTS (SELECT FROM bereshit_farm.lesson_occurrence_exceptions other
            WHERE other.lesson_id=source.lesson_id AND other.occur_date=source.occur_date AND other.id<>source.eid)
          OR EXISTS (SELECT FROM jsonb_array_elements(dst.excluded_draft_items) x
            WHERE x->>'row_type'='lesson' AND (x->>'id'=source.item::text
              OR (x->>'lesson_id'=source.lesson_id::text AND x->>'occur_date'=source.occur_date::text)))
        ))
        OR NOT EXISTS (SELECT FROM bereshit_farm.lessons l WHERE l.id=source.lesson_id AND l.child_id=source.child_id)
        OR EXISTS (SELECT FROM bereshit_farm.lesson_billing_items b WHERE b.lesson_id=source.lesson_id
          AND b.occur_date=source.occur_date AND b.amount_agorot>0 AND b.id<>source.item)
        OR EXISTS (SELECT FROM bereshit_farm.lessons_occurrences o WHERE o.lesson_id=source.lesson_id
          AND o.original_occur_date IS NOT NULL AND o.original_occur_date<>o.occur_date
          AND source.occur_date IN(o.occur_date,o.original_occur_date)) THEN
        reason:='מקור חיוב לא חד משמעי';

      ELSIF source.current_cancel AND source.amount_agorot=0 THEN
        -- The line already has no financial impact. Preserve every credit and exclusion.
        changes:=changes||(detail||jsonb_build_object('kind','reprice','cancelled',false,
          'billingSource',label_text,'oldPrice',0,'newPrice',0));
      ELSIF refunded AND (NOT source.current_cancel OR
        -- The current draft is already proven free of payments and invoices.
        -- Keep unallocated refunds ambiguous. An identified refund for an older
        -- charge is not evidence of compensation for this unpaid occurrence.
        EXISTS (SELECT FROM bereshit_farm.payments p
          WHERE (p.parent_uid=p_parent_uid OR p.charge_id IN (SELECT id FROM bereshit_farm.charges
            WHERE parent_uid=p_parent_uid)) AND (p.amount<=0 OR p.amount IS NULL OR
            concat_ws(' ',p.method,to_jsonb(p)->>'payment_method',to_jsonb(p)->>'invoice_status',
              to_jsonb(p)->>'office_note') ~* 'refund|revers|chargeback|זיכוי|החזר')
          AND (NOT EXISTS (SELECT FROM bereshit_farm.charges h WHERE h.id=p.charge_id
              AND h.parent_uid=p_parent_uid AND h.billing_month<target_month)
            OR position(source.item::text IN to_jsonb(p)::text)>0
            OR position(source.eid::text IN to_jsonb(p)::text)>0))
        OR EXISTS (SELECT FROM bereshit_farm.payment_invoices d
          WHERE (d.parent_uid=p_parent_uid OR d.charge_id IN (SELECT id FROM bereshit_farm.charges WHERE parent_uid=p_parent_uid)
            OR d.payment_id IN (SELECT p.id FROM bereshit_farm.payments p WHERE p.parent_uid=p_parent_uid
              OR p.charge_id IN (SELECT id FROM bereshit_farm.charges WHERE parent_uid=p_parent_uid)))
          AND (d.amount_agorot<=0 OR d.status::text ~* 'refund|revers|credit|void|cancel|זיכוי|החזר')
          AND (NOT EXISTS (SELECT FROM bereshit_farm.charges h WHERE h.id=d.charge_id
              AND h.parent_uid=p_parent_uid AND h.billing_month<target_month)
            OR position(source.item::text IN to_jsonb(d)::text)>0
            OR position(source.eid::text IN to_jsonb(d)::text)>0))) THEN
        reason:='סימן להחזר כספי מחייב התאמה';
      ELSIF source.current_cancel AND credit_block IS NOT NULL THEN
        reason:=credit_block;
      -- Historical eligibility remains intentionally conservative.
      ELSIF NOT source.current_cancel AND EXISTS (SELECT FROM bereshit_farm.parent_credits pc WHERE
          position(source.item::text IN pc.reason)>0 OR position(source.eid::text IN pc.reason)>0
          OR pc.related_charge_id=source.charge_id OR (pc.parent_uid=p_parent_uid
              AND (pc.child_id IS NULL OR pc.child_id=source.child_id))) THEN
        reason:='זיכוי ידני או פתוח מחייב התאמה';
      ELSIF EXISTS (SELECT FROM bereshit_farm.charge_items i LEFT JOIN bereshit_farm.charges h ON h.id=i.charge_id
        WHERE (i.amount_agorot<0 OR i.item_code='prior_month_lesson_credit'
           OR concat_ws(' ',i.item_code,i.description) ~* 'refund|revers|credit|זיכוי|החזר') AND
          (i.source_id=source.item OR i.metadata->>'exception_id'=source.eid::text
           OR (source.current_cancel AND (i.source_id=source.eid
             OR i.metadata->>'billing_item_id'=source.item::text
             OR position(source.item::text IN i.description)>0 OR position(source.eid::text IN i.description)>0))
           OR (i.related_lesson_id=source.lesson_id AND i.item_date=source.occur_date)
           OR ((i.parent_uid=p_parent_uid OR h.parent_uid=p_parent_uid)
             AND (i.child_id=source.child_id OR i.child_id IS NULL)
             -- A different, fully specified lesson/date is independent. Direct
             -- references above always win, including conflicting metadata.
             AND (NOT source.current_cancel OR ((i.related_lesson_id IS NULL OR i.item_date IS NULL)
               AND (i.id=ANY(other_adjustments)) IS NOT TRUE))
             AND (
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
        IF source.current_cancel THEN
          reason:='כבר קיים קיזוז עבור השיעור. יש לבדוק את מקור החיוב';
        ELSE
          CONTINUE;
        END IF;
      ELSIF EXISTS (SELECT FROM bereshit_farm.charges h CROSS JOIN LATERAL jsonb_array_elements(h.excluded_draft_items) j
         WHERE h.parent_uid=p_parent_uid AND (j->>'source_id'=source.item::text
           OR j->'metadata'->>'exception_id'=source.eid::text
           OR (j->>'related_lesson_id'=source.lesson_id::text AND j->>'item_date'=source.occur_date::text)
           OR (j->>'item_code'='prior_month_lesson_credit' AND j->>'source_id' IS NULL
             AND (NOT source.current_cancel OR j->>'related_lesson_id' IS NULL OR j->>'item_date' IS NULL)
             AND (j->>'child_id'=source.child_id::text OR j->>'child_id' IS NULL)))) THEN
        reason:='קיזוז שהוחרג ידנית';
      ELSIF source.current_cancel THEN
        -- Reuse the locked reprice writer. It checks the old amount and quantity,
        -- updates both prices and verifies the resulting total and reserved credits.
        -- A zero line cannot become a second offset or a permanent manual exclusion.
        IF source.unit_price_agorot IS DISTINCT FROM source.amount_agorot THEN
          reason:='מחיר יחידה חריג בשיעור שבוטל';
        ELSIF new_amount-reserved < source.amount_agorot THEN
          -- No clamping or disappearing balance. Keep the entire family intact
          -- until the excess can be allocated. Account for every cancelled line.
          credit_to_preserve:=credit_to_preserve+source.amount_agorot;
          reason:=format('יתרת זכות צפויה של %s ש״ח להסדרה ידנית בלבד. החיוב חסום לגבייה',
            round((credit_to_preserve+reserved-new_amount)::numeric/100,2));
        ELSE
          changes:=changes||(detail||jsonb_build_object('kind','reprice','cancelled',false,
                     'billingSource',label_text,'oldPrice',source.amount_agorot,'newPrice',0));
          new_amount:=new_amount-source.amount_agorot;
        END IF;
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
      ELSIF target_month>=DATE '2026-12-01' THEN
        reason:='סגירת החווה. נדרשת בדיקת זכות להחזר ידני בלבד';
      ELSIF NOT writable OR source.billing_month>=target_month OR source.occur_date>=target_month
         OR new_amount-reserved<source.amount_agorot THEN
        reason:='ממתין לטיוטה עתידית עם יתרה מספקת';
      ELSE

        new_amount:=new_amount-source.amount_agorot;
        changes:=changes||(detail||jsonb_build_object('kind','offset'));
        approved_only:=true;
      END IF;
      IF reason IS NOT NULL THEN
        IF source.current_cancel THEN
          blocked_cancel:=format('לא ניתן לעדכן שיעור שבוטל בתאריך %s. %s',source.occur_date,reason);
          IF routine_only THEN RAISE EXCEPTION '%',blocked_cancel; END IF;
        END IF;
        issues:=issues||jsonb_build_object('reason',reason,'source',detail);
      END IF;
    END LOOP;
    -- A family with an unsafe cancellation cannot be reported as saved while
    -- the single path would roll back. Preserve the detailed issues for preview.
    IF blocked_cancel IS NOT NULL THEN
      report:=jsonb_build_object('parentUid',p_parent_uid,'parentName',family_name,'date',p_billing_date,
        'chargeId',initial_id,'before',previous_amount,'after',previous_amount,'remaining',previous_amount-reserved,
        'created',false,'protected',true,'changes','[]'::jsonb,'issues',issues,
        'requiresApproval',false,'blockedCancellation',blocked_cancel,
        'creditToPreserve',CASE WHEN credit_to_preserve>0 THEN credit_to_preserve+reserved-new_amount END);
      RETURN jsonb_build_object('report',report,'actions','[]'::jsonb,'fingerprint',
        encode(sha256(convert_to(jsonb_build_array(signature,report)::text,'UTF8')),'hex'));
    END IF;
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
$function$;

CREATE OR REPLACE FUNCTION bereshit_farm.reconcile_parent_month(p_parent_uid text, p_billing_date date, p_mode text DEFAULT 'preview'::text, p_expected text DEFAULT NULL::text, p_approve_history boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
 SET "TimeZone" TO 'UTC'
 SET lock_timeout TO '2s'
 SET statement_timeout TO '60s'
AS $function$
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
       AND NOT (g.tgname='protect_collection' AND g.tgtype=31 AND g.tgenabled='O'
          AND g.tgfoid='bereshit_billing_private.protect_collection()'::regprocedure
          AND g.tgqual IS NULL AND g.tgnargs=1
          AND ((g.tgrelid='bereshit_farm.charges'::regclass AND g.tgargs=decode('696400','hex'))
            OR (g.tgrelid IN ('bereshit_farm.charge_items'::regclass,'bereshit_farm.lesson_billing_items'::regclass)
                AND g.tgargs=decode('6368617267655f696400','hex'))))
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
  IF report->>'blockedCancellation' IS NOT NULL THEN
    RAISE EXCEPTION '%',report->>'blockedCancellation';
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
            billing_source=action->>'billingSource',
            is_cancelled_billable=(action->>'cancelled')::boolean
        WHERE writable AND b.charge_id=initial_id AND b.id=(action->>'source')::uuid
          AND b.amount_agorot=(action->>'oldPrice')::int AND b.quantity=1
          AND b.lesson_id=(action->>'lesson')::uuid AND b.child_id=(action->>'child')::uuid
          AND b.occur_date=(action->>'day')::date AND nullif(action->>'billingSource','') IS NOT NULL;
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
         CASE WHEN destination=dst.id THEN action->>'billingSource'
              WHEN entry.status='בוטל' THEN coalesce(entry.note,'ביטול בתשלום')
              ELSE 'חיוב השלמה עבור שיעור שלא חויב' END,entry.status='בוטל');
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
      IF EXISTS (SELECT FROM bereshit_farm.lesson_billing_items b
        JOIN bereshit_farm.lesson_occurrence_exceptions e ON e.lesson_id=b.lesson_id AND e.occur_date=b.occur_date
        WHERE b.charge_id=dst.id AND b.occur_date>=target_month AND b.occur_date<target_month+interval '1 month'
          AND e.status::text='בוטל' AND e.is_billable IS FALSE
          AND (b.amount_agorot IS DISTINCT FROM 0 OR b.unit_price_agorot IS DISTINCT FROM 0
            OR b.is_cancelled_billable IS DISTINCT FROM false OR (b.billing_source IS DISTINCT FROM 'שיעור שבוטל ללא חיוב'
              AND coalesce(b.billing_source,'') NOT LIKE 'שיעור שבוטל ללא חיוב · %')))
      THEN RAISE EXCEPTION 'נותר שיעור מבוטל ללא חיוב עם מחיר או תיאור שגוי. השמירה בוטלה'; END IF;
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
$function$;

CREATE OR REPLACE FUNCTION bereshit_billing_private.check_collection(a bereshit_billing_private.collection_attempt)
RETURNS void LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp AS $check$
BEGIN
 IF EXISTS (
   SELECT FROM bereshit_farm.lesson_billing_items b
   JOIN bereshit_farm.lesson_occurrence_exceptions e
     ON e.lesson_id=b.lesson_id AND e.occur_date=b.occur_date
   WHERE b.charge_id=a.charge_id AND b.amount_agorot>0
     AND e.status::text='בוטל' AND e.is_billable IS FALSE
 ) THEN
   RAISE EXCEPTION 'החיוב כולל שיעור שבוטל ללא חיוב. יש לחשב מחדש ולבדוק את היתרה לפני גבייה'
     USING ERRCODE='P2501';
 END IF;
 -- Only the draft eligibility check changes. No collection or payment call.
 IF a.source_status='draft' AND EXISTS (
   SELECT FROM bereshit_farm.charges c JOIN bereshit_farm.lesson_billing_items b ON b.charge_id=c.id
   WHERE c.id=a.charge_id AND c.status='draft' AND c.billing_month=DATE '2026-12-01' AND
     (b.occur_date IS NULL OR b.occur_date<DATE '2026-12-01' OR b.occur_date>=DATE '2027-01-01'
      OR NOT EXISTS (SELECT FROM bereshit_farm.lessons l JOIN bereshit_farm.children k ON k.child_uuid=l.child_id
          WHERE l.id=b.lesson_id AND l.child_id=b.child_id AND k.parent_uid=c.parent_uid)
      OR (SELECT count(*)<>1 OR bool_or(o.child_id IS DISTINCT FROM b.child_id OR o.status IS NULL
            OR (o.original_occur_date IS NOT NULL AND o.original_occur_date<>o.occur_date)
            OR (o.status::text='בוטל' AND b.amount_agorot>0
              AND (o.is_billable IS FALSE OR EXISTS (SELECT FROM bereshit_farm.lesson_occurrence_exceptions x
                WHERE x.lesson_id=b.lesson_id AND x.occur_date=b.occur_date AND x.is_billable IS FALSE))
              AND NOT EXISTS (SELECT FROM bereshit_farm.lesson_occurrence_exceptions e
                WHERE e.lesson_id=b.lesson_id AND e.occur_date=b.occur_date AND e.status::text='בוטל'
                  AND e.is_billable IS FALSE)))
          FROM bereshit_farm.lessons_occurrences o WHERE o.lesson_id=b.lesson_id AND o.occur_date=b.occur_date)
      OR (SELECT count(*)>1 FROM bereshit_farm.lesson_occurrence_exceptions e
           WHERE e.lesson_id=b.lesson_id AND e.occur_date=b.occur_date))
 ) THEN
   RAISE EXCEPTION 'חיוב דצמבר חסום. יש לבדוק שורות ללא התאמה ודאית למופע' USING ERRCODE='P2501';
 END IF;
 IF a.source_status NOT IN ('draft','open','partial') OR a.view_status NOT IN ('draft','open','partial')
    OR a.expected IS NULL OR a.expected<=0 OR
    (SELECT count(*) FROM bereshit_farm.charges c JOIN bereshit_farm.v_parent_charges v ON v.id=c.id
      WHERE c.id=a.charge_id AND c.parent_uid=a.parent_uid AND v.parent_uid=a.parent_uid
      AND c.status::text=a.source_status AND v.status::text=a.view_status AND c.currency='ILS'
      AND nullif(btrim(c.provider_id::text),'') IS NULL AND v.remaining_agorot=a.expected
      AND c.amount_agorot=v.charge_amount_agorot
      AND c.amount_agorot-v.paid_agorot-v.credits_agorot=a.expected)<>1
 THEN RAISE EXCEPTION 'Charge changed. New approval required' USING ERRCODE='P2501'; END IF;
END;
$check$;

  -- Preserve the exact original SET list (including timeout spelling and order).
  IF (SELECT proconfig FROM pg_proc WHERE oid=rpc) IS DISTINCT FROM prev_rpc.proconfig THEN
    RAISE EXCEPTION 'STOP: unexpected Bereshit RPC settings, transaction cancelled';
  END IF;
  IF NOT EXISTS (SELECT FROM pg_proc t WHERE t.oid=prev_guard.oid
      AND md5(translate(t.prosrc,chr(13),''))='0ed9fa84f2fc9aae1dea43aad7054f31'
      AND to_jsonb(t)-'prosrc'=to_jsonb(prev_guard)-'prosrc')
    OR NOT EXISTS (SELECT FROM pg_proc t WHERE t.oid=planner
      AND md5(translate(t.prosrc,chr(13),''))='d06196a1eeb5286ba86c3008276e083f'
      AND to_jsonb(t)-'prosrc'=to_jsonb(prev_plan)-'prosrc')
    OR NOT EXISTS (SELECT FROM pg_proc t WHERE t.oid=rpc
      AND md5(translate(t.prosrc,chr(13),''))='5022e8ba6edc03c08c813447fd55266c'
      AND to_jsonb(t)-'prosrc'=to_jsonb(prev_rpc)-'prosrc')
  THEN RAISE EXCEPTION 'STOP: function body, privileges or settings differ'; END IF;
END;
$sync$;
COMMIT;
