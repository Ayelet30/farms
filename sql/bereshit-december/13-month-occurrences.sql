-- Bereshit December drafts only. Install after 11 (or after 12 when enabled).
-- No billing data is changed by this migration.
BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL lock_timeout='3s';
DO $upgrade$
DECLARE
  planner constant regprocedure:='bereshit_billing_private.plan(text,date,boolean,boolean)'::regprocedure;
  rpc constant regprocedure:='bereshit_farm.reconcile_parent_month(text,date,text,text,boolean)'::regprocedure;
  guard constant regprocedure:='bereshit_billing_private.check_collection(bereshit_billing_private.collection_attempt)'::regprocedure;
  preview constant regprocedure:='bereshit_farm.preview_collection(jsonb)'::regprocedure;
  approval constant regprocedure:='bereshit_farm.approve_collection(jsonb)'::regprocedure;
  f regprocedure;
  original pg_proc%ROWTYPE;
  body text;
  prior_guard text;
  new_guard text;
  hashes text[];
  anchor constant text:='WHERE sibling.series_id=s.series_id AND sibling.child_id=s.child_id AND sibling.id<>s.id';
  -- A shared series_id alone cannot establish a duplicate. Allow only a unique
  -- slot strictly beyond the old interval. This evidence is rechecked for every
  -- saved ZERO by the guard. Positive orphaned lines still fail unconditionally.
  disjoint constant text:=translate($proof$
                  AND (sibling.appointment_kind='therapy_series' AND sibling.base_lesson_uid IS NULL
                    AND sibling.lesson_type::text IN ('סידרה','סדרה','רגיל')
                    AND sibling.anchor_week_start+bereshit_farm.day_name_to_offset(sibling.day_of_week)
                        BETWEEN s.series_end_date+1 AND b.occur_date
                    AND (sibling.series_end_date IS NULL OR sibling.series_end_date>=b.occur_date)
                    AND (SELECT count(*)=1 AND bool_and(z.lesson_id=sibling.id AND z.child_id=s.child_id
                           AND z.occur_date=b.occur_date AND coalesce(z.original_occur_date,z.occur_date)=b.occur_date)
                         FROM bereshit_farm.lessons t JOIN bereshit_farm.lessons_occurrences z ON z.lesson_id=t.id
                         WHERE t.series_id=s.series_id AND t.child_id=s.child_id
                           AND b.occur_date IN (z.occur_date,z.original_occur_date))
                    AND (SELECT count(*)<=1 AND coalesce(bool_and(z.charge_id=b.charge_id AND z.child_id=s.child_id),true)
                         FROM bereshit_farm.lesson_billing_items z
                         WHERE z.lesson_id=sibling.id AND z.occur_date=b.occur_date)) IS NOT TRUE$proof$,chr(13),'');
BEGIN
  SELECT md5(translate(prosrc,chr(13),'')) INTO STRICT prior_guard FROM pg_proc WHERE oid=guard;
  IF (prior_guard,(SELECT md5(translate(prosrc,chr(13),'')) FROM pg_proc WHERE oid=preview),
       (SELECT md5(translate(prosrc,chr(13),'')) FROM pg_proc WHERE oid=approval)) NOT IN (
    ('3fbdb1134909775280afb5ad630fe4c3','8ef2e4dff3656637f727733b49a2d91d','492c56809cbdcd8c991dcae38b5e4823'),
    ('7ab715c24e01ade0843d42eda71ef684','9e14d71c75c183c09f3e03e1f1204475','d07c19318fb207fd1ec84dad6a4acac7'))
    OR (SELECT md5(translate(prosrc,chr(13),'')) FROM pg_proc WHERE oid=planner)<>'e9866bd7b7343796b5cf56677f6cf23f'
    OR (SELECT md5(translate(prosrc,chr(13),'')) FROM pg_proc WHERE oid=rpc)<>'4d7a32e1a4b52d3c77308a4684c2f4bf'
    OR EXISTS (SELECT FROM pg_proc WHERE oid IN (rpc,preview,approval)
      AND (NOT prosecdef OR NOT has_function_privilege('authenticated',oid,'EXECUTE')
        OR has_function_privilege('anon',oid,'EXECUTE')))
    OR EXISTS (SELECT FROM pg_proc WHERE oid IN (planner,guard) AND prosecdef)
    OR EXISTS (SELECT FROM bereshit_billing_private.payment_in_progress)
    OR EXISTS (SELECT FROM bereshit_billing_private.collection_attempt WHERE state IN ('processing','uncertain'))
  THEN RAISE EXCEPTION 'STOP: expected Bereshit 11 or 12 with no unresolved collection'; END IF;

  FOREACH f IN ARRAY ARRAY[guard,preview,planner,rpc] LOOP
    SELECT * INTO STRICT original FROM pg_proc WHERE oid=f;
    body:=translate(pg_get_functiondef(f),chr(13),'');
    IF f IN (planner,guard,preview) THEN
      body:=replace(body,anchor,anchor||disjoint);
    END IF;
    IF f=preview THEN
      body:=replace(body,prior_guard,new_guard);
    ELSIF f=planner THEN
      -- family_occurrences contains every lesson for all children, regardless
      -- of the draft. The existing eligibility filters still apply independently
      -- to each (lesson_id,child_id,occur_date), including reviewed moves.
      body:=replace(body,'old.id AS old_id,old.amount_agorot AS old_amount,',
        $new$old.id AS old_id,old.amount_agorot AS old_amount,
        (target_month=DATE '2026-12-01' AND NOT routine_only AND old.id IS NOT NULL
         AND old.occur_date=o.occur_date AND o.start_datetime IS NOT NULL AND o.end_datetime IS NOT NULL
         AND o.instructor_id IS NOT NULL AND (old.instructor_id,old.start_datetime,old.end_datetime)
           IS DISTINCT FROM (o.instructor_id,o.start_datetime,o.end_datetime)) AS schedule_changed,$new$);
      body:=replace(body,'IF NOT (repairs ? entry.old_id::text) AND entry.old_amount=amount',
        'IF NOT entry.schedule_changed AND NOT (repairs ? entry.old_id::text) AND entry.old_amount=amount');
      body:=replace(body,'      IF entry.old_id IS NOT NULL THEN',
        $new$      IF entry.schedule_changed THEN
        detail:=detail||jsonb_build_object('scheduleChanged',true);
      END IF;
      IF entry.old_id IS NOT NULL THEN$new$);
      -- A partial plan must never silently remove two lines while dropping an
      -- ambiguous addition or charging a default price for a missing plan.
      body:=replace(body,'      historical:=entry.m<target_month OR NOT writable;',
        $new$      IF target_month=DATE '2026-12-01' AND writable AND initial_id IS NOT NULL AND NOT routine_only
         AND entry.kind IN ('סידרה','סדרה','רגיל') AND entry.base_lesson_uid IS NULL AND
          (entry.day_plan IS DISTINCT FROM bereshit_farm.get_lesson_payment_plan_id(entry.lesson_id,entry.occur_date)
           OR (entry.old_id IS NULL AND EXISTS (SELECT FROM bereshit_farm.charge_items i
                WHERE i.related_lesson_id=entry.lesson_id AND i.item_date IN (entry.occur_date,entry.original_occur_date))))
      THEN
        blocked_cancel:='יש לבדוק את מסלול התשלום ואת שורות החיוב הקיימות למופע לפני שמירה';
        issues:=issues||jsonb_build_object('reason',blocked_cancel,'source',detail);
        CONTINUE;
      END IF;
      historical:=entry.m<target_month OR NOT writable;$new$);
      body:=replace(body,'    IF routine_only AND EXISTS (SELECT FROM jsonb_array_elements(changes)',
        $new$    IF target_month=DATE '2026-12-01' AND writable AND initial_id IS NOT NULL AND NOT routine_only THEN
      IF cardinality(ended_items)>0 AND blocked_cancel IS NULL AND EXISTS (
        SELECT FROM jsonb_array_elements(issues) i JOIN bereshit_farm.lesson_billing_items b
          ON b.id=ANY(ended_items) AND b.child_id::text=i->'source'->>'child'
      ) THEN
        blocked_cancel:='יש לברר את המופעים והמחירים של הילד לפני איפוס השורות מהסדרה שהסתיימה';
      END IF;
      -- Compare the final set (including rows already present) with the live
      -- schedule. Never pair a new row with an old one by time, amount or date.
      IF blocked_cancel IS NULL THEN
        FOR entry IN
          WITH slots AS (
            SELECT b.lesson_id,b.child_id,coalesce((repairs->b.id::text->>'day')::date,b.occur_date) AS d
            FROM bereshit_farm.lesson_billing_items b WHERE b.charge_id=initial_id AND NOT b.id=ANY(ended_items)
            UNION ALL
            SELECT (j->>'lesson')::uuid,(j->>'child')::uuid,(j->>'day')::date
            FROM jsonb_array_elements(changes) j WHERE j->>'kind'='lesson'
          )
          SELECT s.child_id,s.d FROM slots s JOIN bereshit_farm.lessons l ON l.id=s.lesson_id
          GROUP BY s.child_id,s.d,coalesce(l.series_id,l.id) HAVING count(*)>1
        LOOP
          blocked_cancel:='יש יותר משורה אחת לאותו מועד בסדרה. יש לבדוק את השיבוץ ואת פירוט החיוב';
          issues:=issues||jsonb_build_object('reason',blocked_cancel,'source',jsonb_build_object(
            'day',entry.d,'child',entry.child_id,'childName',(SELECT concat_ws(' ',k.first_name,k.last_name)
              FROM bereshit_farm.children k WHERE k.child_uuid=entry.child_id)));
        END LOOP;
      END IF;
      IF blocked_cancel IS NULL AND changes<>'[]' THEN
        -- Snapshot the old time for a zero and the effective occurrence for
        -- each addition. The billing table stores the plan through lesson/day.
        SELECT jsonb_agg(CASE WHEN j->>'kind' IN ('lesson','reprice') THEN
            j||jsonb_build_object('paymentPlanId',x.plan_id,'slot',concat_ws(' · ',
              to_char(x.starts,'HH24:MI')||'–'||to_char(x.ends,'HH24:MI'),
              (SELECT CASE WHEN count(*)=1 THEN max(concat_ws(' ',t.first_name,t.last_name)) END
               FROM bereshit_farm.instructors t WHERE x.teacher IN (t.uid::text,t.id_number::text)),
              (SELECT pp.name FROM bereshit_farm.payment_plans pp WHERE pp.id=x.plan_id)))
          ELSE j END ORDER BY j->>'day',j->>'child',CASE WHEN j->>'status'='סיום סדרה' THEN 0 ELSE 1 END,ord)
        INTO changes
        FROM jsonb_array_elements(changes) WITH ORDINALITY c(j,ord)
        LEFT JOIN bereshit_farm.lesson_billing_items b ON b.id::text=j->>'source' AND b.charge_id=initial_id
        LEFT JOIN LATERAL (
          SELECT z.* FROM unnest(family_occurrences) z WHERE z.lesson_id::text=j->>'lesson'
            AND z.child_id::text=j->>'child' AND z.occur_date::text=j->>'day' LIMIT 1
        ) o ON true
        CROSS JOIN LATERAL (SELECT coalesce(o.start_datetime,b.start_datetime) starts,
          coalesce(o.end_datetime,b.end_datetime) ends,coalesce(o.instructor_id::text,b.instructor_id::text) teacher,
          coalesce(o.payment_plan_id,bereshit_farm.get_lesson_payment_plan_id(b.lesson_id,b.occur_date)) plan_id) x;
      END IF;
    END IF;
    IF routine_only AND EXISTS (SELECT FROM jsonb_array_elements(changes)$new$);
    ELSIF f=rpc THEN
      body:=replace(body,'draft-repair-v11','month-occurrences-v13');
      body:=replace(body,$old$      IF action ? 'moveId' THEN$old$,
        $new$      IF action ? 'scheduleChanged' THEN
        UPDATE bereshit_farm.lesson_billing_items b
          SET instructor_id=o.instructor_id,start_datetime=o.start_datetime,end_datetime=o.end_datetime
          FROM bereshit_farm.lessons_occurrences o
          WHERE writable AND p_mode='apply' AND b.id=(action->>'source')::uuid AND b.charge_id=initial_id
            AND b.lesson_id=o.lesson_id AND b.child_id=o.child_id AND b.occur_date=o.occur_date
            AND o.instructor_id IS NOT NULL AND o.start_datetime IS NOT NULL AND o.end_datetime IS NOT NULL;
        IF NOT FOUND THEN RAISE EXCEPTION 'פרטי המופע השתנו. יש לבדוק מחדש'; END IF;
      END IF;
      IF action ? 'moveId' THEN$new$);
      body:=replace(body,$old$j ? 'moveId' OR j->>'status'='סיום סדרה'$old$,
        $new$j ? 'moveId' OR j->>'status'='סיום סדרה' OR j ? 'scheduleChanged'
        OR (target_month=DATE '2026-12-01' AND initial_id IS NOT NULL AND j->>'kind'='lesson')$new$);
    END IF;
    EXECUTE translate(body,chr(13),'');
    IF (SELECT to_jsonb(p)-'prosrc' FROM pg_proc p WHERE oid=f)<>to_jsonb(original)-'prosrc'
    THEN RAISE EXCEPTION 'STOP: settings changed for %',f; END IF;
    IF f=guard THEN SELECT md5(translate(prosrc,chr(13),'')) INTO STRICT new_guard FROM pg_proc WHERE oid=f; END IF;
  END LOOP;
  SELECT array_agg(md5(translate(prosrc,chr(13),'')) ORDER BY ord) INTO hashes
    FROM unnest(ARRAY[planner,rpc,guard,preview]) WITH ORDINALITY v(fn,ord) JOIN pg_proc p ON p.oid=fn;
  IF hashes IS DISTINCT FROM (CASE WHEN prior_guard='3fbdb1134909775280afb5ad630fe4c3' THEN
    ARRAY['64623fecf306a65b264c058ce6ddc064','8b953c8cfea967d7da6e132c21626f25','b68b62f805ae5767747ba8420f781d1d','f6b9a20a2c81a1a3a1ee8e2608dc60e1']
    ELSE ARRAY['64623fecf306a65b264c058ce6ddc064','8b953c8cfea967d7da6e132c21626f25','8a367ba5db5bf28981505ad9623c9dad','191c5c0210510ef2270d29bea4786ebe'] END)
  THEN RAISE EXCEPTION 'STOP: unexpected month reconciliation definitions %',hashes; END IF;
END;
$upgrade$;
COMMIT;
