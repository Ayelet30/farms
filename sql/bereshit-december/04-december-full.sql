-- Bereshit only. Apply in migration order outside billing and collection.
BEGIN;
SET LOCAL search_path = pg_catalog, pg_temp;
SET LOCAL lock_timeout = '2s';

DO $bereshit_install$
DECLARE
  planner constant regprocedure := 'bereshit_billing_private.plan(text,date,boolean,boolean)'::regprocedure;
  rpc constant regprocedure := 'bereshit_farm.reconcile_parent_month(text,date,text,text,boolean)'::regprocedure;
  single_rpc constant regprocedure := 'bereshit_farm.recalculate_draft_charge(uuid)'::regprocedure;
  balance_check constant regprocedure := 'bereshit_billing_private.check_collection(bereshit_billing_private.collection_attempt)'::regprocedure;
  source_hash constant text := '8b6e0ac388f2543718bc290c85594ff1';
  final_hash constant text := '85b59171abffd45ba86b9b1c5aa9a31d';
  rpc_hash constant text := 'b25481fd0bad58f7d53127426ec1b583';
  plan_before pg_proc%ROWTYPE;
  rpc_before pg_proc%ROWTYPE;
  check_before pg_proc%ROWTYPE;
  row_key record;
  key_count int := 0;
  built int := 0;
  index_name text;
  tables_to_analyze text[] := ARRAY[]::text[];
  table_name text;
BEGIN
  SELECT * INTO STRICT plan_before FROM pg_proc WHERE oid=planner;
  SELECT * INTO STRICT rpc_before FROM pg_proc WHERE oid=rpc;
  SELECT * INTO STRICT check_before FROM pg_proc WHERE oid=balance_check;
  -- Accept only the audited original or the earlier performance-only release.
  IF md5(translate(plan_before.prosrc,chr(13),'')) NOT IN (source_hash,'a4bc457628c77821fb1ec95380d25312')
     OR plan_before.prosecdef OR plan_before.provolatile <> 's' THEN
    RAISE EXCEPTION 'STOP: expected original Bereshit plan %, found %',
      source_hash,md5(translate(plan_before.prosrc,chr(13),''));
  END IF;
  IF md5(translate(check_before.prosrc,chr(13),'')) <> '819661a0bb7a69e22741c9eef3e2d85b'
     OR NOT EXISTS (SELECT FROM pg_proc WHERE oid=single_rpc AND prosecdef
       AND md5(translate(prosrc,chr(13),''))='3e0dc195f9a178ea4fbb661810bad45e') THEN
    RAISE EXCEPTION 'STOP: unexpected Bereshit single draft or balance validator version';
  END IF;
  IF md5(translate(rpc_before.prosrc,chr(13),'')) <> rpc_hash OR NOT rpc_before.prosecdef THEN
    RAISE EXCEPTION 'STOP: unexpected Bereshit reconcile_parent_month version';
  END IF;
  IF NOT EXISTS (SELECT FROM unnest(rpc_before.proconfig) AS cfg(setting)
    WHERE lower(setting) IN ('statement_timeout=60s','statement_timeout=60000ms',
                             'statement_timeout=60000','statement_timeout=1min')) THEN
    RAISE EXCEPTION 'STOP: expected RPC statement_timeout of 60s';
  END IF;

  -- Full, verified definition. Keep the whitespace inside the dollar quotes intact.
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
        e.canceller_role::text AS actor,b.unit_price_agorot,
        (c.id=initial_id AND writable AND b.occur_date>=target_month
          AND e.status::text='בוטל') IS TRUE AS current_cancel,
        count(*) OVER(PARTITION BY b.lesson_id,b.occur_date) AS copies
      FROM bereshit_farm.charges c
      JOIN bereshit_farm.lesson_billing_items b ON b.charge_id=c.id
      JOIN bereshit_farm.lesson_occurrence_exceptions e ON e.lesson_id=b.lesson_id AND e.occur_date=b.occur_date
      WHERE c.parent_uid=p_parent_uid AND b.amount_agorot>0 AND c.billing_month<=target_month
        AND b.occur_date<target_month+interval '1 month'
        AND c.status NOT IN ('void','cancelled','canceled')
        -- A current unpaid cancellation is a price correction even in single mode.
        -- Never include historical or paid sources in routine calculations.
        AND (NOT routine_only OR (c.id=initial_id AND writable AND b.occur_date>=target_month
                                  AND e.status::text='בוטל'))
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

      ELSIF refunded THEN
        reason:='סימן להחזר כספי מחייב התאמה';
      ELSIF EXISTS (SELECT FROM bereshit_farm.parent_credits pc WHERE
          position(source.item::text IN pc.reason)>0 OR position(source.eid::text IN pc.reason)>0
          OR (source.current_cancel AND position(source.lesson_id::text IN pc.reason)>0)
          OR ((NOT source.current_cancel OR pc.related_charge_id IS DISTINCT FROM source.charge_id)
            AND (pc.related_charge_id=source.charge_id OR (pc.parent_uid=p_parent_uid
              AND (pc.child_id IS NULL OR pc.child_id=source.child_id))))) THEN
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
             AND (j->>'child_id'=source.child_id::text OR j->>'child_id' IS NULL)))) THEN
        reason:='קיזוז שהוחרג ידנית';
      ELSIF source.current_cancel THEN
        -- Reuse the locked reprice writer. It checks the old amount and quantity,
        -- updates both prices and verifies the resulting total and reserved credits.
        -- A zero line cannot become a second offset or a permanent manual exclusion.
        IF source.unit_price_agorot IS DISTINCT FROM source.amount_agorot THEN
          reason:='מחיר יחידה חריג בשיעור שבוטל';
        ELSIF new_amount-reserved < source.amount_agorot THEN
          reason:='איפוס השיעור ייצור יתרה שלילית. יש לבדוק את הזיכויים וההנחות';
        ELSE
          changes:=changes||(detail||jsonb_build_object('kind','reprice','cancelled',false,
                     'oldPrice',source.amount_agorot,'newPrice',0));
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
      ELSIF NOT writable OR source.billing_month>=target_month OR source.occur_date>=target_month
         OR new_amount-reserved<source.amount_agorot THEN
        reason:='ממתין לטיוטה עתידית עם יתרה מספקת';
      ELSE

        new_amount:=new_amount-source.amount_agorot;
        changes:=changes||(detail||jsonb_build_object('kind','offset'));
        approved_only:=true;
      END IF;
      IF reason IS NOT NULL THEN
        IF source.current_cancel AND routine_only THEN
          RAISE EXCEPTION 'לא ניתן לאפס שיעור שבוטל בתאריך %: %',source.occur_date,reason;
        END IF;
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

-- Reject stale amounts during both approval and the subsequent balance recheck.
-- No attempt, provider call or payment is created by this validator.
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

  -- Compare the full catalog records, including owner, ACL, security mode and SET options.
  IF NOT EXISTS (SELECT FROM pg_proc p WHERE p.oid=balance_check
     AND md5(translate(p.prosrc,chr(13),''))='760121e8d4c250e4864c74012e809971'
     AND (to_jsonb(p)-'prosrc')=(to_jsonb(check_before)-'prosrc')) THEN
    RAISE EXCEPTION 'STOP: balance validator verification failed';
  END IF;
  IF NOT EXISTS (SELECT FROM pg_proc p WHERE p.oid=planner
     AND md5(translate(p.prosrc,chr(13),''))=final_hash
     AND (to_jsonb(p)-'prosrc')=(to_jsonb(plan_before)-'prosrc')) THEN
    RAISE EXCEPTION 'STOP: plan body or function metadata verification failed';
  END IF;
  IF NOT EXISTS (SELECT FROM pg_proc p WHERE p.oid=rpc AND to_jsonb(p)=to_jsonb(rpc_before)) THEN
    RAISE EXCEPTION 'STOP: RPC or its settings changed';
  END IF;

  -- Match the 17 B-tree prefixes in bereshit-preview-check.select.sql, including
  -- indexes built under other names. An interrupted concurrent build is not valid.
  FOR row_key IN
    WITH wanted(rel,cols) AS (VALUES
      ('charges','parent_uid,billing_month'), ('children','parent_uid'), ('lessons','child_id'),
      ('lesson_occurrence_exceptions','lesson_id,occur_date'), ('lesson_billing_items','lesson_id,occur_date'),
      ('lesson_billing_items','charge_id'), ('payments','charge_id'), ('payments','parent_uid'),
      ('payment_invoices','payment_id'), ('payment_invoices','charge_id'), ('payment_invoices','parent_uid'),
      ('charge_items','charge_id'), ('charge_items','parent_uid'), ('charge_items','related_lesson_id'),
      ('parent_credits','parent_uid'), ('parent_credits','related_charge_id'), ('child_special_charge_state','child_id')
    )
    SELECT w.rel,w.cols,t.oid AS table_oid,
      EXISTS (
        SELECT FROM pg_index i JOIN pg_class ix ON ix.oid=i.indexrelid
          JOIN pg_am am ON am.oid=ix.relam
        WHERE i.indrelid=t.oid AND i.indisvalid AND i.indisready AND i.indpred IS NULL
          AND am.amname='btree'
          AND ARRAY(SELECT a.attname::text FROM unnest(i.indkey) WITH ORDINALITY k(num,pos)
              LEFT JOIN pg_attribute a ON a.attrelid=t.oid AND a.attnum=k.num
              WHERE k.pos<=least(i.indnkeyatts,cardinality(string_to_array(w.cols,',')))
              ORDER BY k.pos) = string_to_array(w.cols,',')
      ) AS covered
    FROM wanted w JOIN pg_class t ON t.relnamespace='bereshit_farm'::regnamespace
      AND t.relname=w.rel AND t.relkind='r'
    ORDER BY w.rel,w.cols
  LOOP
    key_count := key_count+1;
    IF row_key.covered THEN CONTINUE; END IF;
    IF built>=7 THEN RAISE EXCEPTION 'STOP: more than seven missing indexes'; END IF;
    index_name := 'bp26_'||row_key.rel||'_'||array_to_string(string_to_array(row_key.cols,','),'_');
    IF to_regclass(format('bereshit_farm.%I',index_name)) IS NOT NULL THEN
      RAISE EXCEPTION 'STOP: name conflict or incomplete index build: %',index_name;
    END IF;
    -- cols comes exclusively from the fixed VALUES list above.
    EXECUTE format('CREATE INDEX %I ON bereshit_farm.%I USING btree (%s)',index_name,row_key.rel,row_key.cols);
    built := built+1;
    tables_to_analyze := array_append(tables_to_analyze,row_key.rel);
  END LOOP;
  IF key_count<>17 THEN RAISE EXCEPTION 'STOP: unexpected Bereshit table layout'; END IF;

  FOR table_name IN
    SELECT s.relname FROM pg_stat_user_tables s
    WHERE s.schemaname='bereshit_farm' AND s.relname IN (
      'charges','children','lessons','lesson_occurrence_exceptions','lesson_billing_items',
      'payments','payment_invoices','charge_items','parent_credits','child_special_charge_state')
    AND (s.relname::text=ANY(tables_to_analyze)
      OR (s.last_analyze IS NULL AND s.last_autoanalyze IS NULL)
      OR s.n_mod_since_analyze > 50 + 0.1*s.n_live_tup
      OR EXISTS (SELECT FROM pg_index i JOIN pg_class ix ON ix.oid=i.indexrelid
                 WHERE i.indrelid=s.relid AND i.indisvalid AND left(ix.relname,5)='bp26_'))
    ORDER BY s.relname
  LOOP
    EXECUTE format('ANALYZE bereshit_farm.%I',table_name);
  END LOOP;
  RAISE NOTICE 'Bereshit: % new indexes, % covered prefixes',built,key_count;
END;
$bereshit_install$;
COMMIT;
