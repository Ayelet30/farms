-- Bereshit only. Read-only review. No changes to approval, claim, settlement or planner.
BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL lock_timeout='2s';
DO $verify$
DECLARE
  rpc constant regprocedure:='bereshit_farm.approve_collection(jsonb)'::regprocedure;
  guard_hash text;
  plan_hash text;
BEGIN
  SELECT md5(translate(prosrc,chr(13),'')) INTO STRICT guard_hash FROM pg_proc WHERE oid=
    'bereshit_billing_private.check_collection(bereshit_billing_private.collection_attempt)'::regprocedure;
  SELECT md5(translate(prosrc,chr(13),'')) INTO STRICT plan_hash FROM pg_proc WHERE oid=
    'bereshit_billing_private.plan(text,date,boolean,boolean)'::regprocedure;
  IF (guard_hash,plan_hash) NOT IN (
    ('ab7719a992e84b92e7d6707a2bdb31e9','93601c8a2b00d3671d606c00b9cad344'),
    ('ab7719a992e84b92e7d6707a2bdb31e9','f24f3886eadcabd255a46d8434031d8d'),
    ('3fbdb1134909775280afb5ad630fe4c3','d2c1778d85ca98d6347b6ef7a8104fc1'),
    ('3fbdb1134909775280afb5ad630fe4c3','51dfe35073ae6a698bf2dea55f2b3ba7'))
    OR EXISTS (SELECT FROM pg_proc WHERE pronamespace='bereshit_farm'::regnamespace AND proname='preview_collection')
    OR (SELECT count(*) FROM pg_proc WHERE pronamespace='bereshit_farm'::regnamespace
        AND proname='approve_collection')<>1
    OR NOT EXISTS (SELECT FROM pg_proc WHERE oid=rpc AND prosecdef AND proargnames=ARRAY['p_rows']
      AND md5(translate(prosrc,chr(13),''))='492c56809cbdcd8c991dcae38b5e4823'
      AND has_function_privilege('authenticated',oid,'EXECUTE')
      AND NOT has_function_privilege('anon',oid,'EXECUTE')
      AND NOT has_function_privilege('service_role',oid,'EXECUTE'))
  THEN RAISE EXCEPTION 'STOP: unexpected Bereshit collection release, grants or existing preview'; END IF;
END;
$verify$;

-- No approval tickets or locks. Only check_collection decides lesson eligibility.
-- Mirror check_secretary and the open-payment predicate of lock_family without FOR SHARE/UPDATE.
CREATE FUNCTION bereshit_farm.preview_collection(p_rows jsonb)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $preview$
DECLARE
  candidate bereshit_billing_private.collection_attempt;
  failures jsonb:='{}';
  problem text;
  result jsonb;
  claims jsonb := nullif(current_setting('request.jwt.claims',true),'')::jsonb;
  caller text := coalesce(nullif(current_setting('role',true),'none'),session_user);
BEGIN
    IF caller IS DISTINCT FROM 'authenticated' OR claims->>'role' IS DISTINCT FROM 'authenticated'
      OR claims->>'role_in_tenant' IS DISTINCT FROM 'secretary' OR nullif(claims->>'sub','') IS NULL
    THEN RAISE EXCEPTION 'Billing access denied' USING ERRCODE='42501'; END IF;
    PERFORM 1 FROM public.farms f JOIN public.tenant_users u ON u.tenant_id=f.id
      WHERE f.schema_name='bereshit_farm' AND f.id::text=claims->>'tenant_id'
        AND u.uid::text=claims->>'sub' AND u.is_active AND u.role_in_tenant::text=claims->>'role_in_tenant';
    IF NOT FOUND THEN RAISE EXCEPTION 'Billing access denied' USING ERRCODE='42501'; END IF;
  IF jsonb_typeof(p_rows) IS DISTINCT FROM 'array' OR jsonb_array_length(p_rows) NOT BETWEEN 1 AND 2000
    OR (SELECT count(DISTINCT (x->>'chargeId')::uuid) FROM jsonb_array_elements(p_rows) x)<>jsonb_array_length(p_rows)
  THEN RAISE EXCEPTION 'Invalid selection'; END IF;

  FOR candidate.charge_id,candidate.parent_uid,candidate.expected,candidate.source_status,candidate.view_status IN
    SELECT r."chargeId",r."parentUid",r."expectedRemainingAgorot",r."sourceStatus",r."viewStatus"
    FROM jsonb_to_recordset(p_rows) r("chargeId" uuid,"parentUid" text,"expectedRemainingAgorot" integer,
      "sourceStatus" text,"viewStatus" text)
  LOOP
    IF nullif(candidate.parent_uid,'') IS NULL OR candidate.expected IS NULL OR candidate.expected<=0
      OR candidate.source_status IS NULL OR candidate.view_status IS NULL
    THEN RAISE EXCEPTION 'Invalid selection'; END IF;
    problem:=NULL;
    IF NOT EXISTS(SELECT FROM bereshit_farm.charges c JOIN bereshit_farm.parents p ON p.uid=c.parent_uid
                  WHERE c.id=candidate.charge_id AND c.parent_uid=candidate.parent_uid) THEN
      problem:='missing';
    ELSIF EXISTS(SELECT FROM bereshit_billing_private.payment_in_progress a WHERE a.parent_uid=candidate.parent_uid)
    OR EXISTS(SELECT FROM bereshit_farm.charges c WHERE c.parent_uid=candidate.parent_uid AND
        (lower(c.status::text) IN ('pending','processing','in_progress','authorized','submitted')
         OR (c.status='draft' AND nullif(to_jsonb(c)->>'provider_id','') IS NOT NULL)))
    OR EXISTS(SELECT FROM bereshit_farm.payments p WHERE p.parent_uid=candidate.parent_uid AND
        lower(to_jsonb(p)->>'status') IN ('pending','processing','in_progress','authorized','submitted'))
    OR EXISTS(SELECT FROM bereshit_farm.secretarial_requests r
      WHERE r.request_type::text ~* '^(payment|charge|billing|collection|תשלום|גבייה)(_|$)'
        AND r.status::text ~* 'pending|open|process|wait|ממתין'
        AND (r.requested_by_uid=candidate.parent_uid OR r.payload->>'parent_uid'=candidate.parent_uid OR r.payload->>'parentUid'=candidate.parent_uid
          OR EXISTS(SELECT FROM bereshit_farm.children k WHERE k.parent_uid=candidate.parent_uid AND k.child_uuid=r.child_id)
          OR EXISTS(SELECT FROM bereshit_farm.charges c WHERE c.parent_uid=candidate.parent_uid
            AND c.id::text IN (r.payload->>'chargeId',r.payload->>'charge_id')))) THEN
      problem:='pending';
    ELSE
      BEGIN
        PERFORM bereshit_billing_private.check_collection(candidate);
      EXCEPTION WHEN SQLSTATE 'P2501' THEN
        problem:=CASE WHEN SQLERRM='Charge changed. New approval required' THEN 'balance' ELSE 'lesson' END;
      END;
    END IF;
    IF problem IS NOT NULL THEN
      failures:=failures||jsonb_build_object(candidate.charge_id::text,problem);
    END IF;
  END LOOP;

  WITH requests AS MATERIALIZED (
    SELECT (x->>'chargeId')::uuid charge_id,x->>'parentUid' parent_uid,x,ord,
      failures->>((x->>'chargeId')::uuid)::text AS problem
    FROM jsonb_array_elements(p_rows) WITH ORDINALITY items(x,ord)
  ), scope AS (
    SELECT charge_id FROM requests WHERE requests.problem='lesson'
  ),
-- BEGIN shared line diagnostics. Only explain a failure, never authorize payment.
guard_version AS (
  SELECT CASE md5(translate(prosrc,chr(13),''))
    WHEN '0ed9fa84f2fc9aae1dea43aad7054f31' THEN 5
    WHEN 'ab7719a992e84b92e7d6707a2bdb31e9' THEN 6
    WHEN '3fbdb1134909775280afb5ad630fe4c3' THEN 7
  END AS version
  FROM pg_catalog.pg_proc WHERE oid=
    'bereshit_billing_private.check_collection(bereshit_billing_private.collection_attempt)'::regprocedure
),
lines AS MATERIALIZED (
  SELECT b.id,b.charge_id,b.child_id,b.lesson_id,b.occur_date,b.amount_agorot,b.quantity,
    b.unit_price_agorot,b.is_cancelled_billable,b.billing_source,c.parent_uid,c.charge_kind,g.version,l.series_end_date,
    (c.status='draft' AND c.billing_month=DATE '2026-12-01') AS december_draft,
    (l.id IS NOT NULL AND k.child_uuid IS NOT NULL) AS owned,
    ex.n AS exceptions,ex.cancelled,ex.free,
    mv.target_date,
    o.n AS occurrences,o.child_id AS actual_child,o.status AS actual_status,
    o.is_billable,o.original_occur_date,o.occurrence_change_id
  FROM scope q JOIN bereshit_farm.charges c ON c.id=q.charge_id
  JOIN bereshit_farm.lesson_billing_items b ON b.charge_id=c.id
  CROSS JOIN guard_version g
  LEFT JOIN bereshit_farm.lessons l ON l.id=b.lesson_id AND l.child_id=b.child_id
  LEFT JOIN bereshit_farm.children k ON k.child_uuid=l.child_id AND k.parent_uid=c.parent_uid
  CROSS JOIN LATERAL (
    SELECT count(*) n,bool_or(e.is_billable IS FALSE) free,
      bool_or(e.status::text='בוטל' AND e.is_billable IS FALSE) cancelled
    FROM bereshit_farm.lesson_occurrence_exceptions e
    WHERE e.lesson_id=b.lesson_id AND e.occur_date=b.occur_date
  ) ex
  LEFT JOIN LATERAL (
    SELECT count(*) OVER () n,z.child_id,z.status::text,z.is_billable,z.original_occur_date,z.occurrence_change_id
    FROM bereshit_farm.lessons_occurrences z
    WHERE z.lesson_id=b.lesson_id AND z.occur_date=b.occur_date LIMIT 1
  ) o ON true
  LEFT JOIN LATERAL (
    SELECT min(m.new_start_datetime::date) AS target_date
    FROM bereshit_farm.lesson_occurrence_changes m
    WHERE m.lesson_id=b.lesson_id AND m.occur_date=b.occur_date AND m.change_type='MOVE'
  ) mv ON true
),
diagnosis AS (
 SELECT b.*,CASE
  WHEN b.amount_agorot>0 AND b.cancelled THEN 'ביטול · השיעור בוטל ללא חיוב אך נשאר סכום חיובי'
  WHEN b.december_draft IS NOT TRUE THEN NULL
  WHEN b.version IS NULL THEN 'גרסת בדיקה לא מוכרת · נדרש אימות'
  WHEN b.occur_date IS NULL THEN 'תאריך השיעור חסר'
  WHEN b.occur_date NOT BETWEEN DATE '2026-12-01' AND DATE '2026-12-31' THEN 'התאריך מחוץ לדצמבר'
  WHEN NOT b.owned THEN 'אין התאמה בין השיעור, הילד וההורה בחיוב'
  WHEN b.exceptions>1 THEN 'יותר מחריגה אחת לשיעור באותו תאריך'
  WHEN b.version=7 AND b.billing_source='סיום סדרה · ללא חיוב' THEN
    CASE WHEN (b.charge_kind='monthly' AND b.amount_agorot=0 AND
          EXISTS (
            SELECT FROM bereshit_farm.lessons s
            JOIN bereshit_farm.children k ON k.child_uuid=s.child_id
            CROSS JOIN LATERAL (SELECT s.anchor_week_start+
              bereshit_farm.day_name_to_offset(s.day_of_week) AS first_day) cal
            WHERE s.id=b.lesson_id AND s.child_id=b.child_id AND k.parent_uid=b.parent_uid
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
      THEN 'סיום סדרה · שורת האפס אינה עומדת עוד בתנאי הסיום המאומת' END
  WHEN b.occurrences IS NULL THEN CASE
    WHEN b.target_date IS NOT NULL THEN 'הזזה · אין מופע בתאריך החיוב. יעד ההזזה '||to_char(b.target_date,'DD/MM/YYYY')
    WHEN b.series_end_date<b.occur_date THEN 'סיום סדרה · אין מופע אחרי '||to_char(b.series_end_date,'DD/MM/YYYY')
    ELSE 'מופע חסר בתאריך החיוב' END
  WHEN b.occurrences<>1 THEN 'נמצאו כמה מופעים לשיעור באותו תאריך'
  WHEN b.actual_child IS DISTINCT FROM b.child_id THEN 'הילד במופע שונה מהילד בחיוב'
  WHEN b.actual_status IS NULL THEN 'חסר מצב למופע'
  WHEN b.original_occur_date<>b.occur_date AND b.version=5 THEN 'הזזה · גרסה 05 חוסמת מופע שהוזז'
  WHEN b.original_occur_date<>b.occur_date THEN CASE
    WHEN NOT EXISTS (SELECT FROM bereshit_farm.lesson_occurrence_changes mv
      WHERE mv.id=b.occurrence_change_id AND mv.lesson_id=b.lesson_id AND mv.change_type='MOVE'
        AND mv.occur_date=b.original_occur_date AND mv.new_start_datetime::date=b.occur_date)
      THEN 'הזזה · אין רשומת הזזה התואמת למזהה ולשני התאריכים'
    WHEN EXISTS (SELECT FROM bereshit_farm.lesson_occurrence_changes z
      WHERE z.lesson_id=b.lesson_id AND z.change_type='MOVE' AND z.id<>b.occurrence_change_id
        AND (z.occur_date IN (b.original_occur_date,b.occur_date)
             OR z.new_start_datetime::date IN (b.original_occur_date,b.occur_date)))
      OR EXISTS (SELECT FROM bereshit_farm.lessons_occurrences z
        WHERE z.lesson_id=b.lesson_id AND z.occur_date=b.original_occur_date)
      THEN 'הזזה · הזזה נוספת או מופע מקביל בתאריך המקורי'
    WHEN EXISTS (SELECT FROM bereshit_farm.lesson_billing_items other
      WHERE other.lesson_id=b.lesson_id AND other.occur_date IN (b.original_occur_date,b.occur_date)
        AND other.id IS DISTINCT FROM b.id)
      THEN 'הזזה · יש שורת חיוב נוספת במקור או ביעד'
    WHEN (SELECT count(*) FROM bereshit_farm.lesson_occurrence_exceptions ex
      WHERE ex.lesson_id=b.lesson_id AND ex.occur_date IN (b.original_occur_date,b.occur_date))>1
      THEN 'הזזה · יותר מחריגה אחת במקור וביעד'
    WHEN EXISTS (SELECT FROM bereshit_farm.charges h
      CROSS JOIN LATERAL jsonb_array_elements(h.excluded_draft_items) x
      WHERE h.excluded_draft_items<>'[]'::jsonb AND x->>'row_type'='lesson'
        AND x->>'lesson_id'=b.lesson_id::text
        AND x->>'occur_date' IN (b.original_occur_date::text,b.occur_date::text))
      THEN 'הזזה · השיעור הוחרג מטיוטה במקור או ביעד'
    WHEN b.amount_agorot>0 AND EXISTS (SELECT FROM bereshit_farm.lesson_occurrence_exceptions e
      WHERE e.lesson_id=b.lesson_id AND e.occur_date=b.original_occur_date
        AND e.status::text='בוטל' AND e.is_billable IS FALSE)
      THEN 'ביטול · המועד המקורי של השיעור שהוזז בוטל ללא חיוב'
    WHEN b.actual_status='בוטל' AND b.amount_agorot>0 AND (b.is_billable IS FALSE OR b.free)
      THEN 'ביטול · המופע שהוזז בוטל ללא חיוב ונשאר סכום חיובי'
    END
  WHEN b.actual_status='בוטל' AND b.amount_agorot>0 AND (b.is_billable IS FALSE OR b.free)
    THEN 'ביטול · המופע בוטל ללא חיוב ונשאר סכום חיובי'
 END AS reason
 FROM lines b
)
-- END shared line diagnostics
  , explanations AS (
    SELECT d.charge_id,jsonb_agg(jsonb_build_object(
      'childName',nullif(concat_ws(' ',k.first_name,k.last_name),''),
      'day',to_char(d.occur_date,'DD/MM/YYYY'),
      'reason',CASE
        WHEN d.reason LIKE 'הזזה · אין מופע בתאריך החיוב%' THEN
          'השיעור הוזז ל־'||to_char(d.target_date,'DD/MM/YYYY')||' ותאריך החיוב עדיין לא עודכן'
        WHEN d.reason LIKE 'סיום סדרה · אין מופע אחרי%' THEN
          'הסדרה הסתיימה ב־'||to_char(d.series_end_date,'DD/MM/YYYY')||' והשיעור עדיין כלול בחיוב'
        ELSE d.reason END
    ) ORDER BY d.occur_date,d.id) issues
    FROM diagnosis d LEFT JOIN bereshit_farm.children k ON k.child_uuid=d.child_id AND k.parent_uid=d.parent_uid
    WHERE d.reason IS NOT NULL GROUP BY d.charge_id
  ), names AS (
    SELECT q.charge_id,string_agg(DISTINCT nullif(concat_ws(' ',k.first_name,k.last_name),''),', ') AS children
    FROM requests q
    JOIN bereshit_farm.charges c ON c.id=q.charge_id AND c.parent_uid=q.parent_uid
    JOIN bereshit_farm.lesson_billing_items b ON b.charge_id=c.id
    JOIN bereshit_farm.children k ON k.child_uuid=b.child_id AND k.parent_uid=c.parent_uid
    WHERE q.problem IS DISTINCT FROM 'missing' GROUP BY q.charge_id
  ), balances AS (
    SELECT q.charge_id,CASE
      WHEN c.currency IS DISTINCT FROM 'ILS' THEN 'מטבע החיוב אינו שקל ישראלי'
      WHEN nullif(btrim(c.provider_id::text),'') IS NOT NULL THEN 'כבר קיים מזהה עסקה. יש לברר את התשלום עם הספק'
      WHEN v.id IS NULL THEN 'לא נמצאה יתרה מאומתת לחיוב אצל ההורה שנבחר'
      WHEN v.remaining_agorot<=0 OR c.status::text='paid' OR v.status::text='paid' THEN 'לא נותרה יתרה לתשלום'
      WHEN c.status::text IS DISTINCT FROM q.x->>'sourceStatus' OR v.status::text IS DISTINCT FROM q.x->>'viewStatus'
        THEN 'מצב החיוב השתנה מאז הבחירה'
      WHEN v.remaining_agorot IS DISTINCT FROM (q.x->>'expectedRemainingAgorot')::integer
        THEN 'היתרה השתנתה מאז הבחירה'
      ELSE 'סכום החיוב אינו תואם לפירוט התשלומים והזיכויים' END AS reason
    FROM requests q JOIN bereshit_farm.charges c ON c.id=q.charge_id AND c.parent_uid=q.parent_uid
    LEFT JOIN bereshit_farm.v_parent_charges v ON v.id=c.id AND v.parent_uid=c.parent_uid
    WHERE q.problem='balance'
  )
  SELECT jsonb_agg(jsonb_build_object(
    'chargeId',q.charge_id,'parentUid',q.parent_uid,'expectedRemainingAgorot',(q.x->>'expectedRemainingAgorot')::integer,
    'sourceStatus',q.x->>'sourceStatus','viewStatus',q.x->>'viewStatus',
    'eligible',q.problem IS NULL,'problem',q.problem,'children',n.children,
    'issues',coalesce(e.issues,CASE WHEN q.problem IS NULL THEN '[]'::jsonb ELSE
      jsonb_build_array(jsonb_build_object('childName',n.children,'reason',CASE q.problem
        WHEN 'pending' THEN 'קיימת בקשת תשלום פתוחה למשפחה או עסקה שממתינה לבירור'
        WHEN 'missing' THEN 'החיוב לא נמצא אצל ההורה שנבחר'
        WHEN 'balance' THEN b.reason
        ELSE 'פרטי השיעור בחיוב אינם תואמים ללוח השיעורים' END)) END)
    ) ORDER BY q.ord) INTO result
  FROM requests q LEFT JOIN explanations e ON e.charge_id=q.charge_id
  LEFT JOIN names n ON n.charge_id=q.charge_id
  LEFT JOIN balances b ON b.charge_id=q.charge_id;
  RETURN result;
END;
$preview$;
REVOKE ALL ON FUNCTION bereshit_farm.preview_collection(jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION bereshit_farm.preview_collection(jsonb) TO authenticated;
COMMIT;
