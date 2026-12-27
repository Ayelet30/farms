-- Bereshit, December 2026. Run once after 08 and 10, outside billing and collection.
-- No row repair at install time. Both UI paths require a new review ticket.
BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL lock_timeout='2s';
DO $upgrade$
DECLARE
  planner constant regprocedure:='bereshit_billing_private.plan(text,date,boolean,boolean)'::regprocedure;
  guard constant regprocedure:='bereshit_billing_private.check_collection(bereshit_billing_private.collection_attempt)'::regprocedure;
  rpc constant regprocedure:='bereshit_farm.reconcile_parent_month(text,date,text,text,boolean)'::regprocedure;
  original_plan pg_proc%ROWTYPE;
  original_guard pg_proc%ROWTYPE;
  original_rpc pg_proc%ROWTYPE;
  body text;
  guard_body text;
  plan_hash text;
  rpc_hash text;
BEGIN
  SELECT * INTO STRICT original_plan FROM pg_proc WHERE oid=planner;
  SELECT * INTO STRICT original_guard FROM pg_proc WHERE oid=guard;
  SELECT * INTO STRICT original_rpc FROM pg_proc WHERE oid=rpc;
  plan_hash:=md5(translate(original_plan.prosrc,chr(13),''));
  IF (plan_hash,md5(translate(original_guard.prosrc,chr(13),''))) NOT IN
    (('f24f3886eadcabd255a46d8434031d8d','ab7719a992e84b92e7d6707a2bdb31e9'),
     ('51dfe35073ae6a698bf2dea55f2b3ba7','3fbdb1134909775280afb5ad630fe4c3'))
    OR md5(translate(original_rpc.prosrc,chr(13),''))<>'0363503f402aaaf367bbd4d13937fac5'
    OR original_plan.prosecdef OR original_guard.prosecdef OR NOT original_rpc.prosecdef
    OR original_plan.provolatile<>'s' OR NOT has_function_privilege('authenticated',rpc,'EXECUTE')
    OR has_function_privilege('anon',rpc,'EXECUTE')
    OR NOT EXISTS (SELECT FROM unnest(original_rpc.proconfig) cfg
      WHERE cfg IN ('statement_timeout=60s','statement_timeout=60000ms','statement_timeout=60000','statement_timeout=1min'))
    OR EXISTS (SELECT FROM pg_proc WHERE pronamespace='bereshit_farm'::regnamespace
      AND proname IN ('preview_collection','approve_collection','reconcile_parent_month') GROUP BY proname HAVING count(*)<>1)
    OR EXISTS (SELECT FROM (VALUES
      ('bereshit_farm.preview_collection(jsonb)'::regprocedure,'8ef2e4dff3656637f727733b49a2d91d'),
      ('bereshit_farm.approve_collection(jsonb)'::regprocedure,'492c56809cbdcd8c991dcae38b5e4823')
    ) required(fn,h) JOIN pg_proc p ON p.oid=required.fn
      WHERE md5(translate(p.prosrc,chr(13),''))<>required.h OR NOT p.prosecdef OR p.proargnames<>ARRAY['p_rows']
        OR NOT has_function_privilege('authenticated',p.oid,'EXECUTE')
        OR has_function_privilege('anon',p.oid,'EXECUTE') OR has_function_privilege('service_role',p.oid,'EXECUTE'))
    OR EXISTS (SELECT FROM bereshit_billing_private.payment_in_progress)
  THEN RAISE EXCEPTION 'STOP: unexpected Bereshit release, grants or active collection'; END IF;

  body:=translate(pg_get_functiondef(planner),chr(13),'');
  IF plan_hash='f24f3886eadcabd255a46d8434031d8d' THEN
    -- Port only the exact 06 -> 07 series-end diff onto 08, retaining retro plans.
    -- The collection guard must match the published 07 body byte for byte.
    guard_body:=translate(pg_get_functiondef(guard),chr(13),'');
    body := replace(body,translate($old$  family_occurrences bereshit_farm.lessons_occurrences[];
BEGIN$old$,chr(13),''),
      translate($new$  family_occurrences bereshit_farm.lessons_occurrences[];
  ended_items uuid[] := '{}';
BEGIN$new$,chr(13),''));
    body := replace(body,translate($old$    IF target_month=DATE '2026-12-01' AND writable AND initial_id IS NOT NULL THEN
      FOR entry IN
        SELECT b.id,b.lesson_id,b.occur_date,b.child_id FROM bereshit_farm.lesson_billing_items b
        WHERE b.charge_id=initial_id AND
        (b.occur_date IS NULL OR b.occur_date<DATE '2026-12-01' OR b.occur_date>=DATE '2027-01-01'$old$,chr(13),''),
      translate($new$    IF target_month=DATE '2026-12-01' AND writable AND initial_id IS NOT NULL THEN
      -- The end date is inclusive. Resolve only the exact original series and
      -- an unambiguous weekly slot. Like lessons_occurrences, apply the explicit
      -- end even for series originally generated with is_open_ended=true.
      -- A replacement lesson for the same child/day has a different lesson_id.
      ended_items:=ARRAY(
        SELECT b.id FROM bereshit_farm.lesson_billing_items b
        WHERE b.charge_id=initial_id AND b.occur_date>=target_month
          AND b.occur_date<target_month+interval '1 month'
          AND NOT EXISTS (SELECT FROM unnest(family_occurrences) o
            WHERE o.lesson_id=b.lesson_id AND o.occur_date=b.occur_date)
          AND EXISTS (
            SELECT FROM bereshit_farm.lessons s
            JOIN bereshit_farm.children k ON k.child_uuid=s.child_id
            CROSS JOIN LATERAL (SELECT s.anchor_week_start+
              bereshit_farm.day_name_to_offset(s.day_of_week) AS first_day) cal
            WHERE s.id=b.lesson_id AND s.child_id=b.child_id AND k.parent_uid=p_parent_uid
              AND s.appointment_kind='therapy_series' AND s.lesson_type::text IN ('סידרה','סדרה','רגיל')
              AND s.base_lesson_uid IS NULL
              AND s.series_end_date IS NOT NULL AND s.series_end_date<b.occur_date
              AND cal.first_day<=s.series_end_date AND (b.occur_date-cal.first_day)%7=0
              AND b.quantity=1 AND b.unit_price_agorot=b.amount_agorot AND b.is_cancelled_billable IS FALSE
              AND ((b.amount_agorot>0 AND (b.billing_source IS NULL OR b.billing_source IN ('שיעור שאושר','שיעור אושר')))
                OR (b.amount_agorot=0 AND b.billing_source='סיום סדרה · ללא חיוב'))
              AND NOT EXISTS (SELECT FROM bereshit_farm.lesson_occurrence_changes m
                WHERE m.lesson_id=s.id AND (m.occur_date=b.occur_date OR m.new_start_datetime::date=b.occur_date))
              AND NOT EXISTS (SELECT FROM bereshit_farm.lesson_occurrence_exceptions e
                WHERE e.lesson_id=s.id AND e.occur_date=b.occur_date)
              AND NOT EXISTS (SELECT FROM bereshit_farm.lessons_occurrences z
                WHERE z.lesson_id=s.id AND (z.occur_date=b.occur_date OR z.original_occur_date=b.occur_date
                  OR coalesce(z.original_occur_date,z.occur_date)>s.series_end_date))
              AND NOT EXISTS (SELECT FROM bereshit_farm.lesson_billing_items sibling
                WHERE sibling.lesson_id=s.id AND sibling.occur_date=b.occur_date AND sibling.id<>b.id)
              AND NOT EXISTS (SELECT FROM bereshit_farm.lessons sibling
                WHERE sibling.series_id=s.series_id AND sibling.child_id=s.child_id AND sibling.id<>s.id
                  AND (EXISTS (SELECT FROM bereshit_farm.lessons_occurrences z WHERE z.lesson_id=sibling.id
                         AND b.occur_date IN (z.occur_date,z.original_occur_date))
                    OR EXISTS (SELECT FROM bereshit_farm.lesson_billing_items z
                         WHERE z.lesson_id=sibling.id AND z.occur_date=b.occur_date)))
              AND NOT EXISTS (SELECT FROM bereshit_farm.charges h
                CROSS JOIN LATERAL jsonb_array_elements(h.excluded_draft_items) j
                WHERE h.excluded_draft_items<>'[]'::jsonb AND j->>'row_type'='lesson'
                  AND (j->>'id'=b.id::text OR (j->>'lesson_id'=s.id::text AND j->>'occur_date'=b.occur_date::text)))
          )
      );
      FOR entry IN
        SELECT b.id,b.lesson_id,b.occur_date,b.child_id FROM bereshit_farm.lesson_billing_items b
        WHERE b.charge_id=initial_id AND NOT (b.id=ANY(ended_items)) AND
        (b.occur_date IS NULL OR b.occur_date<DATE '2026-12-01' OR b.occur_date>=DATE '2027-01-01'$new$,chr(13),''));
    body := replace(body,translate($old$      -- in their original record and are not newly disclosed on a family bill.
      saved_memo:=CASE WHEN entry.old_source IN
        ('שיעור שאושר','שיעור שבוצע','שיעור שהושלם','שיעור אושר','שיעור בוצע','שיעור הושלם',$old$,chr(13),''),
      translate($new$      -- in their original record and are not newly disclosed on a family bill.
      saved_memo:=CASE WHEN entry.old_source='סיום סדרה · ללא חיוב' THEN NULL WHEN entry.old_source IN
        ('שיעור שאושר','שיעור שבוצע','שיעור שהושלם','שיעור אושר','שיעור בוצע','שיעור הושלם',$new$,chr(13),''));
    body := replace(body,translate($old$           OR (entry.old_amount IS DISTINCT FROM amount AND entry.old_source IS NOT NULL
              AND entry.old_source NOT LIKE 'שיעור שבוטל ללא חיוב · %'$old$,chr(13),''),
      translate($new$           OR (entry.old_amount IS DISTINCT FROM amount AND entry.old_source IS NOT NULL
              AND entry.old_source<>'סיום סדרה · ללא חיוב'
              AND entry.old_source NOT LIKE 'שיעור שבוטל ללא חיוב · %'$new$,chr(13),''));
    body := replace(body,translate($old$      SELECT b.id AS item,b.charge_id,b.child_id,b.lesson_id,b.occur_date,b.amount_agorot,b.quantity,
        moved.original_occur_date AS origin,
        c.status::text AS state,c.billing_month,c.currency,e.id AS eid,e.note,e.status::text AS event_status,$old$,chr(13),''),
      translate($new$      SELECT b.id AS item,b.charge_id,b.child_id,b.lesson_id,b.occur_date,b.amount_agorot,b.quantity,
        moved.original_occur_date AS origin,b.id=ANY(ended_items) AS ended,
        c.status::text AS state,c.billing_month,c.currency,e.id AS eid,e.note,e.status::text AS event_status,$new$,chr(13),''));
    body := replace(body,translate($old$        (c.id=initial_id AND writable AND b.occur_date>=target_month
          AND e.status::text='בוטל') IS TRUE AS current_cancel,
        count(*) OVER(PARTITION BY b.lesson_id,b.occur_date) AS copies$old$,chr(13),''),
      translate($new$        (c.id=initial_id AND writable AND b.occur_date>=target_month
          AND (e.status::text='בוטל' OR b.id=ANY(ended_items))) IS TRUE AS current_cancel,
        count(*) OVER(PARTITION BY b.lesson_id,b.occur_date) AS copies$new$,chr(13),''));
    body := replace(body,translate($old$        AND moved.occur_date=b.occur_date AND moved.original_occur_date<>b.occur_date
      JOIN bereshit_farm.lesson_occurrence_exceptions e ON e.lesson_id=b.lesson_id
        AND (e.occur_date=b.occur_date OR (e.occur_date=moved.original_occur_date AND e.status::text='בוטל'))$old$,chr(13),''),
      translate($new$        AND moved.occur_date=b.occur_date AND moved.original_occur_date<>b.occur_date
      LEFT JOIN bereshit_farm.lesson_occurrence_exceptions e ON e.lesson_id=b.lesson_id
        AND (e.occur_date=b.occur_date OR (e.occur_date=moved.original_occur_date AND e.status::text='בוטל'))$new$,chr(13),''));
    body := replace(body,translate($old$        -- Never include historical or paid sources in routine calculations.
        AND (NOT draft_scope OR (c.id=initial_id AND writable AND b.occur_date>=target_month
                                  AND e.status::text='בוטל'))$old$,chr(13),''),
      translate($new$        -- Never include historical or paid sources in routine calculations.
        -- An ended slot has no exception. Route only its outstanding price
        -- through the same credit checks and the existing draft reprice writer.
        AND ((b.id=ANY(ended_items) AND b.amount_agorot>0) OR (
        (NOT draft_scope OR (c.id=initial_id AND writable AND b.occur_date>=target_month
                                  AND e.status::text='בוטל'))$new$,chr(13),''));
    body := replace(body,translate($old$          OR (c.id=initial_id AND writable AND b.occur_date>=target_month AND e.status::text IN ('בוצע','אושר')))
      -- Reserve the current cancellations before considering historical offsets.$old$,chr(13),''),
      translate($new$          OR (c.id=initial_id AND writable AND b.occur_date>=target_month AND e.status::text IN ('בוצע','אושר')))
        ))
      -- Reserve the current cancellations before considering historical offsets.$new$,chr(13),''));
    body := replace(body,translate($old$          'source',source.item,'exception',source.eid,'amount',-source.amount_agorot,
          'status',source.event_status,'role',source.actor,'childName',
          (SELECT concat_ws(' ',ch.first_name,ch.last_name) FROM bereshit_farm.children ch WHERE ch.child_uuid=source.child_id));$old$,chr(13),''),
      translate($new$          'source',source.item,'exception',source.eid,'amount',-source.amount_agorot,
          'status',CASE WHEN source.ended THEN 'סיום סדרה' ELSE source.event_status END,'role',source.actor,'childName',
          (SELECT concat_ws(' ',ch.first_name,ch.last_name) FROM bereshit_farm.children ch WHERE ch.child_uuid=source.child_id));$new$,chr(13),''));
    body := replace(body,translate($old$          '^(שיעור שבוטל ללא חיוב|שיעור שבוטל בתשלום|שיעור שאושר|שיעור שבוצע|שיעור שהושלם|שיעור השלמה ללא חיוב) · ',''),'') END;
      label_text:=concat_ws(' · ','שיעור שבוטל ללא חיוב',saved_memo);
      credit_block:=NULL;$old$,chr(13),''),
      translate($new$          '^(שיעור שבוטל ללא חיוב|שיעור שבוטל בתשלום|שיעור שאושר|שיעור שבוצע|שיעור שהושלם|שיעור השלמה ללא חיוב) · ',''),'') END;
      label_text:=CASE WHEN source.ended THEN 'סיום סדרה · ללא חיוב'
        ELSE concat_ws(' · ','שיעור שבוטל ללא חיוב',saved_memo) END;
      credit_block:=NULL;$new$,chr(13),''));
    body := replace(body,translate($old$        IF source.current_cancel THEN
          blocked_cancel:=format('לא ניתן לעדכן שיעור שבוטל בתאריך %s. %s',source.occur_date,reason);
          IF routine_only THEN RAISE EXCEPTION '%',blocked_cancel; END IF;$old$,chr(13),''),
      translate($new$        IF source.current_cancel THEN
          blocked_cancel:=format(CASE WHEN source.ended THEN 'לא ניתן לאפס חיוב לאחר סיום סדרה בתאריך %s. %s'
            ELSE 'לא ניתן לעדכן שיעור שבוטל בתאריך %s. %s' END,source.occur_date,reason);
          IF routine_only THEN RAISE EXCEPTION '%',blocked_cancel; END IF;$new$,chr(13),''));
    guard_body := replace(guard_body,translate($old$          WHERE l.id=b.lesson_id AND l.child_id=b.child_id AND k.parent_uid=c.parent_uid)
      OR (SELECT count(*)<>1 OR bool_or(o.child_id IS DISTINCT FROM b.child_id OR o.status IS NULL
            OR (CASE WHEN o.original_occur_date IS NOT NULL AND o.original_occur_date<>o.occur_date THEN$old$,chr(13),''),
      translate($new$          WHERE l.id=b.lesson_id AND l.child_id=b.child_id AND k.parent_uid=c.parent_uid)
      -- Only a saved zero with still-valid end evidence may pass. If the
      -- series changes again, require a new calculation even if a slot returns.
      OR CASE WHEN b.billing_source='סיום סדרה · ללא חיוב' THEN
        (c.charge_kind='monthly' AND b.amount_agorot=0 AND
          EXISTS (
            SELECT FROM bereshit_farm.lessons s
            JOIN bereshit_farm.children k ON k.child_uuid=s.child_id
            CROSS JOIN LATERAL (SELECT s.anchor_week_start+
              bereshit_farm.day_name_to_offset(s.day_of_week) AS first_day) cal
            WHERE s.id=b.lesson_id AND s.child_id=b.child_id AND k.parent_uid=c.parent_uid
              AND s.appointment_kind='therapy_series' AND s.lesson_type::text IN ('סידרה','סדרה','רגיל')
              AND s.base_lesson_uid IS NULL
              AND s.series_end_date IS NOT NULL AND s.series_end_date<b.occur_date
              AND cal.first_day<=s.series_end_date AND (b.occur_date-cal.first_day)%7=0
              AND b.quantity=1 AND b.unit_price_agorot=b.amount_agorot AND b.is_cancelled_billable IS FALSE
              AND ((b.amount_agorot>0 AND (b.billing_source IS NULL OR b.billing_source IN ('שיעור שאושר','שיעור אושר')))
                OR (b.amount_agorot=0 AND b.billing_source='סיום סדרה · ללא חיוב'))
              AND NOT EXISTS (SELECT FROM bereshit_farm.lesson_occurrence_changes m
                WHERE m.lesson_id=s.id AND (m.occur_date=b.occur_date OR m.new_start_datetime::date=b.occur_date))
              AND NOT EXISTS (SELECT FROM bereshit_farm.lesson_occurrence_exceptions e
                WHERE e.lesson_id=s.id AND e.occur_date=b.occur_date)
              AND NOT EXISTS (SELECT FROM bereshit_farm.lessons_occurrences z
                WHERE z.lesson_id=s.id AND (z.occur_date=b.occur_date OR z.original_occur_date=b.occur_date
                  OR coalesce(z.original_occur_date,z.occur_date)>s.series_end_date))
              AND NOT EXISTS (SELECT FROM bereshit_farm.lesson_billing_items sibling
                WHERE sibling.lesson_id=s.id AND sibling.occur_date=b.occur_date AND sibling.id<>b.id)
              AND NOT EXISTS (SELECT FROM bereshit_farm.lessons sibling
                WHERE sibling.series_id=s.series_id AND sibling.child_id=s.child_id AND sibling.id<>s.id
                  AND (EXISTS (SELECT FROM bereshit_farm.lessons_occurrences z WHERE z.lesson_id=sibling.id
                         AND b.occur_date IN (z.occur_date,z.original_occur_date))
                    OR EXISTS (SELECT FROM bereshit_farm.lesson_billing_items z
                         WHERE z.lesson_id=sibling.id AND z.occur_date=b.occur_date)))
              AND NOT EXISTS (SELECT FROM bereshit_farm.charges h
                CROSS JOIN LATERAL jsonb_array_elements(h.excluded_draft_items) j
                WHERE h.excluded_draft_items<>'[]'::jsonb AND j->>'row_type'='lesson'
                  AND (j->>'id'=b.id::text OR (j->>'lesson_id'=s.id::text AND j->>'occur_date'=b.occur_date::text)))
          )) IS NOT TRUE
      ELSE (SELECT count(*)<>1 OR bool_or(o.child_id IS DISTINCT FROM b.child_id OR o.status IS NULL
            OR (CASE WHEN o.original_occur_date IS NOT NULL AND o.original_occur_date<>o.occur_date THEN$new$,chr(13),''));
    guard_body := replace(guard_body,translate($old$                  AND e.is_billable IS FALSE)))
          FROM bereshit_farm.lessons_occurrences o WHERE o.lesson_id=b.lesson_id AND o.occur_date=b.occur_date)
      OR (SELECT count(*)>1 FROM bereshit_farm.lesson_occurrence_exceptions e$old$,chr(13),''),
      translate($new$                  AND e.is_billable IS FALSE)))
          FROM bereshit_farm.lessons_occurrences o WHERE o.lesson_id=b.lesson_id AND o.occur_date=b.occur_date) END
      OR (SELECT count(*)>1 FROM bereshit_farm.lesson_occurrence_exceptions e$new$,chr(13),''));
    EXECUTE guard_body;
    EXECUTE body;
    IF (SELECT md5(translate(prosrc,chr(13),'')) FROM pg_proc WHERE oid=planner)<>'51dfe35073ae6a698bf2dea55f2b3ba7'
    THEN RAISE EXCEPTION 'STOP: expected exactly 08 from 07'; END IF;
  END IF;
  IF (SELECT md5(translate(prosrc,chr(13),'')) FROM pg_proc WHERE oid=guard)<>'3fbdb1134909775280afb5ad630fe4c3'
  THEN RAISE EXCEPTION 'STOP: expected exactly guard 07'; END IF;

  body := replace(body,translate($old$  ended_items uuid[] := '{}';$old$,chr(13),''),
    translate($new$  ended_items uuid[] := '{}';
  repairs jsonb := '{}';$new$,chr(13),''));
  body := replace(body,translate($old$      -- The end date is inclusive. Resolve only the exact original series and$old$,chr(13),''),
    translate($new$      -- Only reviewed computations can propose a change of billing date.
      -- Map by the actual billing row, never by family, amounts or proximity.
      IF NOT routine_only THEN
        SELECT coalesce(jsonb_object_agg(b.id,jsonb_build_object(
          'fromDay',b.occur_date,'day',o.occur_date,'moveId',mv.id,
          'description',format('הזזת שיעור מ־%s ל־%s',to_char(b.occur_date,'DD.MM'),to_char(o.occur_date,'DD.MM')))), '{}')
        INTO repairs
        FROM bereshit_farm.lesson_billing_items b
        JOIN unnest(family_occurrences) o ON o.lesson_id=b.lesson_id AND o.child_id=b.child_id
          AND o.original_occur_date=b.occur_date AND o.occur_date<>b.occur_date
        JOIN bereshit_farm.lesson_occurrence_changes mv ON mv.id=o.occurrence_change_id
          AND mv.lesson_id=b.lesson_id AND mv.change_type='MOVE' AND mv.occur_date=b.occur_date
          AND mv.new_start_datetime::date=o.occur_date
        WHERE b.charge_id=initial_id AND b.occur_date BETWEEN target_month AND DATE '2026-12-31'
          AND o.occur_date BETWEEN target_month AND DATE '2026-12-31'
          AND b.quantity=1 AND b.amount_agorot=b.unit_price_agorot AND b.amount_agorot>=0
          AND (SELECT count(*) FROM bereshit_farm.lessons_occurrences z
            WHERE z.lesson_id=b.lesson_id AND (z.original_occur_date=b.occur_date
               OR z.occur_date IN (b.occur_date,o.occur_date)))=1
          AND NOT EXISTS (SELECT FROM bereshit_farm.charges h
            CROSS JOIN LATERAL jsonb_array_elements(h.excluded_draft_items) j
            WHERE h.excluded_draft_items<>'[]'::jsonb AND
              (j->>'id'=b.id::text OR j->>'source_id'=b.id::text
                OR (coalesce(j->>'lesson_id',j->>'related_lesson_id')=b.lesson_id::text
                  AND coalesce(j->>'occur_date',j->>'item_date') IN (b.occur_date::text,o.occur_date::text))))
          AND NOT EXISTS (SELECT FROM bereshit_farm.charge_items i
            WHERE i.source_id=b.id OR (i.related_lesson_id=b.lesson_id
              AND (i.item_date IS NULL OR i.item_date IN (b.occur_date,o.occur_date))));
      END IF;
      -- The end date is inclusive. Resolve only the exact original series and$new$,chr(13),''));
  body := replace(body,translate($old$        SELECT b.id,b.lesson_id,b.occur_date,b.child_id FROM bereshit_farm.lesson_billing_items b$old$,chr(13),''),
    translate($new$        SELECT b.id,b.lesson_id,b.stored_day AS occur_date,b.child_id,
          (SELECT concat_ws(' ',k.first_name,k.last_name) FROM bereshit_farm.children k
            WHERE k.child_uuid=b.child_id AND k.parent_uid=p_parent_uid) AS child_name
        FROM (SELECT r.id,r.charge_id,r.lesson_id,r.child_id,r.amount_agorot,r.quantity,
             r.unit_price_agorot,r.billing_source,r.is_cancelled_billable,r.occur_date AS stored_day,
             coalesce((repairs->r.id::text->>'day')::date,r.occur_date) AS occur_date
           FROM bereshit_farm.lesson_billing_items r) b$new$,chr(13),''));
  body := replace(body,translate($old$        (b.occur_date IS NULL OR b.occur_date<DATE '2026-12-01' OR b.occur_date>=DATE '2027-01-01'$old$,chr(13),''),
    translate($new$        (b.occur_date IS NULL OR b.occur_date<DATE '2026-12-01' OR b.occur_date>=DATE '2027-01-01'
         OR (b.stored_day=b.occur_date AND EXISTS (SELECT FROM bereshit_farm.lesson_occurrence_changes mv
             WHERE mv.lesson_id=b.lesson_id AND mv.change_type='MOVE' AND mv.occur_date=b.stored_day
               AND mv.new_start_datetime::date<>b.stored_day))$new$,chr(13),''));
  body := replace(body,translate($old$        blocked_cancel:='אין התאמה ודאית בין שורת הטיוטה למופע בלוח. החיוב חסום לבירור';
        issues:=issues||jsonb_build_object('reason',blocked_cancel,'source',jsonb_build_object(
          'source',entry.id,'lesson',entry.lesson_id,'day',entry.occur_date,'child',entry.child_id));$old$,chr(13),''),
    translate($new$        reason:=CASE
          WHEN EXISTS (SELECT FROM bereshit_farm.lesson_occurrence_changes mv
            WHERE mv.lesson_id=entry.lesson_id AND mv.occur_date=entry.occur_date AND mv.change_type='MOVE')
          THEN 'לא ניתן לאמת הזזה יחידה. יש להשוות בלוח את מועד המקור והיעד ולבדוק כפילות, ביטול, קיזוז או החרגה בפירוט החיוב.'
          WHEN EXISTS (SELECT FROM bereshit_farm.lessons s WHERE s.id=entry.lesson_id AND s.series_end_date<entry.occur_date)
          THEN 'סיום הסדרה אינו ודאי. יש לבדוק את מועד הסיום, שיוך הילד, תדירות הסדרה וחריגות בלוח.'
          ELSE 'לא נמצא מופע יחיד תואם. יש לבדוק בלוח את הילד, השיעור והתאריך ולהשוות לשורות החיוב והביטולים.' END;
        blocked_cancel:=format('%s · %s · %s',entry.child_name,to_char(entry.occur_date,'DD.MM.YYYY'),reason);
        issues:=issues||jsonb_build_object('reason',reason,'source',jsonb_build_object(
          'source',entry.id,'lesson',entry.lesson_id,'day',entry.occur_date,'child',entry.child_id,'childName',entry.child_name));$new$,chr(13),''));
  body := replace(body,translate($old$        AND old.lesson_id=o.lesson_id AND old.occur_date=o.occur_date AND o.occur_date>=target_month$old$,chr(13),''),
    translate($new$        AND old.lesson_id=o.lesson_id AND o.occur_date>=target_month
        AND coalesce((repairs->old.id::text->>'day')::date,old.occur_date)=o.occur_date$new$,chr(13),''));
  body := replace(body,translate($old$        IF entry.old_amount=amount AND entry.old_price=amount$old$,chr(13),''),
    translate($new$        IF NOT (repairs ? entry.old_id::text) AND entry.old_amount=amount AND entry.old_price=amount$new$,chr(13),''));
  body := replace(body,translate($old$      JOIN bereshit_farm.lesson_billing_items b ON b.charge_id=c.id
      -- Use the billed date as the write key, even when the cancellation was$old$,chr(13),''),
    translate($new$      JOIN (SELECT r.id,r.charge_id,r.lesson_id,r.child_id,r.amount_agorot,r.quantity,
             r.unit_price_agorot,r.billing_source,r.is_cancelled_billable,r.occur_date AS stored_day,
             coalesce((repairs->r.id::text->>'day')::date,r.occur_date) AS occur_date
           FROM bereshit_farm.lesson_billing_items r) b ON b.charge_id=c.id
      -- Apply the same mapping to cancellations, including original-date exceptions.$new$,chr(13),''));
  body := replace(body,translate($old$    IF blocked_cancel IS NOT NULL THEN$old$,chr(13),''),
    translate($new$    -- An unpriced, excluded or ambiguous move must never become an implicit update.
    IF repairs<>'{}' AND blocked_cancel IS NULL THEN
      FOR entry IN SELECT key,value FROM jsonb_each(repairs) ORDER BY key LOOP
        IF (SELECT count(*) FROM jsonb_array_elements(changes) j WHERE j->>'kind'='reprice'
            AND j->>'source'=entry.key AND j->>'day'=entry.value->>'day')<>1 THEN
          blocked_cancel:=format('%s · לא ניתן לאמת מחיר או זכאות. יש לבדוק את המסלול, הביטולים וימי החופש במועד החדש.',
            entry.value->>'description');
          issues:=issues||jsonb_build_object('reason',blocked_cancel,'source',entry.value);
        END IF;
      END LOOP;
      SELECT jsonb_agg(CASE WHEN j->>'kind'='reprice' AND repairs ? (j->>'source')
        THEN j||(repairs->(j->>'source')) ELSE j END ORDER BY ord) INTO changes
        FROM jsonb_array_elements(changes) WITH ORDINALITY t(j,ord);
    END IF;
    IF routine_only AND EXISTS (SELECT FROM jsonb_array_elements(changes) j WHERE j->>'status'='סיום סדרה')
      THEN RAISE EXCEPTION 'איפוס לאחר סיום סדרה דורש תצוגה מקדימה ואישור'; END IF;
    IF blocked_cancel IS NOT NULL THEN$new$,chr(13),''));
  EXECUTE body;
  SELECT md5(translate(prosrc,chr(13),'')) INTO plan_hash FROM pg_proc WHERE oid=planner;

  -- Write only the server-recomputed plan after consuming its matching ticket.
  CREATE TABLE bereshit_billing_private.draft_repair_history (
    ticket uuid NOT NULL, item_id uuid NOT NULL, charge_id uuid NOT NULL, lesson_id uuid NOT NULL,
    move_id uuid, previous_day date NOT NULL, new_day date NOT NULL, old_price integer NOT NULL,
    new_price integer NOT NULL, actor text NOT NULL, saved_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    PRIMARY KEY(ticket,item_id)
  );
  REVOKE ALL ON bereshit_billing_private.draft_repair_history FROM PUBLIC,anon,authenticated,service_role;

  body:=translate(pg_get_functiondef(rpc),chr(13),'');
  body := replace(body,translate($old$'retro-v1'$old$,chr(13),''),
    translate($new$'draft-repair-v11'$new$,chr(13),''));
  body := replace(body,translate($old$    FOR action IN SELECT value FROM jsonb_array_elements(report->'changes') WHERE value->>'kind'='reprice'
    LOOP$old$,chr(13),''),
    translate($new$    FOR action IN SELECT value FROM jsonb_array_elements(report->'changes') WHERE value->>'kind'='reprice'
    LOOP
      IF action ? 'moveId' OR action->>'status'='סיום סדרה' THEN
        IF NOT writable OR p_mode<>'apply' OR initial_id IS NULL OR dst.status<>'draft' THEN
          RAISE EXCEPTION 'תיקון טיוטה דורש אישור חדש';
        END IF;
        INSERT INTO bereshit_billing_private.draft_repair_history
          (ticket,item_id,charge_id,lesson_id,move_id,previous_day,new_day,old_price,new_price,actor)
        VALUES(token::uuid,(action->>'source')::uuid,initial_id,(action->>'lesson')::uuid,
          (action->>'moveId')::uuid,coalesce(action->>'fromDay',action->>'day')::date,
          (action->>'day')::date,(action->>'oldPrice')::int,(action->>'newPrice')::int,claims->>'sub');
      END IF;
      IF action ? 'moveId' THEN
        UPDATE bereshit_farm.lesson_billing_items b
          SET occur_date=o.occur_date,start_datetime=o.start_datetime,end_datetime=o.end_datetime,
              instructor_id=o.instructor_id
          FROM bereshit_farm.lessons_occurrences o
          WHERE b.charge_id=initial_id AND b.id=(action->>'source')::uuid
            AND b.lesson_id=o.lesson_id AND b.child_id=o.child_id
            AND o.occurrence_change_id=(action->>'moveId')::uuid
            AND o.occur_date=(action->>'day')::date AND b.occur_date=(action->>'fromDay')::date
            AND b.occur_date=o.original_occur_date AND b.occur_date<>o.occur_date
            AND NOT EXISTS (SELECT FROM bereshit_farm.lesson_billing_items other
              WHERE other.lesson_id=b.lesson_id AND other.id<>b.id AND other.occur_date IN (b.occur_date,o.occur_date));
        IF NOT FOUND THEN RAISE EXCEPTION 'פרטי ההזזה השתנו. יש לבדוק מחדש את מועד המקור והיעד'; END IF;
      END IF;$new$,chr(13),''));
  body := replace(body,translate($old$    RETURN report||jsonb_build_object('token',token,'chargeId',dst.id);$old$,chr(13),''),
    translate($new$    -- Verify the saved balance in this transaction, without approval or payment.
    -- preview_collection itself invokes check_collection for payable rows.
    IF p_mode='apply' AND writable AND (single_review OR EXISTS (
      SELECT FROM jsonb_array_elements(report->'changes') j WHERE j ? 'moveId' OR j->>'status'='סיום סדרה'
    )) THEN
      IF (report->>'remaining')::bigint>0 THEN
        SELECT bereshit_farm.preview_collection(jsonb_build_array(jsonb_build_object(
          'chargeId',dst.id,'parentUid',p_parent_uid,'sourceStatus','draft','viewStatus',v.status,
          'expectedRemainingAgorot',(report->>'remaining')::integer)))->0 INTO STRICT action
        FROM bereshit_farm.v_parent_charges v WHERE v.id=dst.id AND v.parent_uid=p_parent_uid;
        report:=report||jsonb_build_object('collectionReview',action);
      ELSE
        report:=report||jsonb_build_object('collectionReview',jsonb_build_object('noBalance',true));
      END IF;
    END IF;
    RETURN report||jsonb_build_object('token',token,'chargeId',dst.id);$new$,chr(13),''));
  EXECUTE body;
  SELECT md5(translate(prosrc,chr(13),'')) INTO rpc_hash FROM pg_proc WHERE oid=rpc;
  IF plan_hash<>'e9866bd7b7343796b5cf56677f6cf23f' OR rpc_hash<>'4d7a32e1a4b52d3c77308a4684c2f4bf'
     OR (SELECT to_jsonb(p)-'prosrc' FROM pg_proc p WHERE oid=rpc)<>to_jsonb(original_rpc)-'prosrc'
     OR (SELECT to_jsonb(p)-'prosrc' FROM pg_proc p WHERE oid=planner)<>to_jsonb(original_plan)-'prosrc'
     OR (SELECT to_jsonb(p)-'prosrc' FROM pg_proc p WHERE oid=guard)<>to_jsonb(original_guard)-'prosrc'
  THEN RAISE EXCEPTION 'STOP: unexpected repair functions or privileges (%, %)',plan_hash,rpc_hash; END IF;
END;
$upgrade$;
COMMIT;
