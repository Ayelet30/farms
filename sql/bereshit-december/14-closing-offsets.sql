-- Bereshit only, after 13. No changes to existing financial or schedule rows.
BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL lock_timeout='3s';

-- Reported transfers, awaiting bank evidence. One line per covered lesson
-- (one transfer can cover several lessons). Keep private identifiers and
-- references out of the repository. No assumed transfer dates or cash entries.
CREATE TABLE bereshit_billing_private.reported_transfer (
  line_key text PRIMARY KEY, receipt_key text NOT NULL
);
-- Closing worklist 27 Dec, sheet 1. sha256(item UUID), sha256(item UUID || ':' || reference).
INSERT INTO bereshit_billing_private.reported_transfer VALUES
 ('b11855821d3a4325937eae48084398416d3a68feacf7d981a67d422f693b7471','ad33f9cf23ce4b4e11229670f7e62c40f7d43d87e2ab867c93e2bba64cb7b1b2'),
 ('444613ad5af3f8322d49062b9981507528c1b74094ec49cbafd004e91b049fee','844b6c65b6420c37c33cf42bd9a6759fe01f86811d25b062c6a52ff0e71c49a4'),
 ('4985074121df7704228e9c0db45500829f565b16561bdb56f1735321231c6a6a','126b62387c913e00fcc276eb9a53fee79e4ab2023ebdb53ac6b36ace821badea'),
 ('d1ea35fe7fb91f9010f1541f365a2ddcdaa1b2b9246f91d770e164c6b2e40d4a','211058e10669325f2df1b8244011ec2d7eccc482972565e32204afece323c606');

CREATE TABLE bereshit_billing_private.closing_transfer (
  item uuid PRIMARY KEY, charge_id uuid NOT NULL, parent_uid text NOT NULL,
  child_id uuid NOT NULL, lesson_id uuid NOT NULL, occur_date date NOT NULL,
  amount_agorot int NOT NULL CHECK (amount_agorot>0),
  receipt text NOT NULL, transferred date NOT NULL, recorded_by text NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE (lesson_id,occur_date)
);
REVOKE ALL ON bereshit_billing_private.reported_transfer,bereshit_billing_private.closing_transfer
 FROM PUBLIC,anon,authenticated,service_role;

-- A free-text credit is never dismissed just because it was applied to a
-- different bill. Recognise only the office's unambiguous, dated templates.
CREATE FUNCTION bereshit_billing_private.other_credit_day(memo text, day date)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=pg_catalog,pg_temp AS $$
  SELECT coalesce(d[1]::int BETWEEN 1 AND 31 AND d[2]::int BETWEEN 1 AND 12
    AND (d[1]::int<>extract(day FROM day) OR d[2]::int<>extract(month FROM day)
         OR coalesce(d[3]::int,extract(year FROM day))<>extract(year FROM day)),false)
  FROM (SELECT regexp_match(trim(memo),
    '^(?:זיכוי על חשבון שיעור שהתבטל ב-?|(?:זיכוי|קיזוז) (?:בגין |עבור )?שיעור שבוטל בתאריך )([0-9]{1,2})[./]([0-9]{1,2})(?:[./]([0-9]{4}))?$') d) x
$$;

-- The same checks serve the preview, locked apply and receipt entry. Use the
-- source item, not the destination child or the family invoice, as identity.
CREATE FUNCTION bereshit_billing_private.closing_lines(p_family_uid text)
RETURNS SETOF jsonb LANGUAGE plpgsql STABLE SET search_path=pg_catalog,bereshit_farm,pg_temp AS $$
DECLARE
  r record;
  reason text;
  prior int;
  pending boolean;
  bank bereshit_billing_private.closing_transfer%ROWTYPE;
BEGIN
  FOR r IN
    SELECT b.*,c.billing_month,c.amount_agorot total,c.currency,
      concat_ws(' ',k.first_name,k.last_name) child_name,e.id eid,e.note
    FROM charges c JOIN lesson_billing_items b ON b.charge_id=c.id
    JOIN children k ON k.child_uuid=b.child_id AND k.parent_uid=c.parent_uid
    JOIN LATERAL (SELECT x.id,x.note FROM lesson_occurrence_exceptions x
      WHERE x.lesson_id=b.lesson_id AND x.occur_date=b.occur_date
        AND x.status::text='בוטל' AND x.is_billable IS FALSE ORDER BY x.id LIMIT 1) e ON true
    WHERE c.parent_uid=p_family_uid AND c.status IN ('paid','succeeded') AND c.charge_kind='monthly'
      AND c.billing_month<DATE '2026-12-01' AND b.occur_date<DATE '2026-12-01' AND b.amount_agorot>0
    ORDER BY b.occur_date,b.id
  LOOP
    reason:=NULL;
    SELECT * INTO bank FROM bereshit_billing_private.closing_transfer t
      WHERE t.item=r.id OR (t.lesson_id=r.lesson_id AND t.occur_date=r.occur_date);
    pending:=EXISTS(SELECT FROM bereshit_billing_private.reported_transfer
      WHERE line_key=encode(sha256(convert_to(r.id::text,'UTF8')),'hex'));
    SELECT coalesce(-sum(i.amount_agorot),0) INTO prior
      FROM charge_items i JOIN charges h ON h.id=i.charge_id
      WHERE i.item_code='prior_month_lesson_credit' AND i.source_table='lesson_billing_items'
        AND i.source_id=r.id AND i.related_lesson_id=r.lesson_id AND i.item_date=r.occur_date
        AND i.child_id=r.child_id AND i.parent_uid=p_family_uid AND h.parent_uid=p_family_uid
        AND h.status IN ('paid','succeeded','draft') AND i.amount_agorot<0 AND i.quantity=1
        AND (i.amount_agorot=-r.amount_agorot OR (i.metadata->>'closing'='true'
          AND i.metadata->>'exception_id'=r.eid::text AND i.metadata->>'original'=r.amount_agorot::text));
    IF r.currency IS DISTINCT FROM 'ILS' OR r.quantity IS DISTINCT FROM 1
       OR r.unit_price_agorot IS DISTINCT FROM r.amount_agorot
       OR r.billing_month<>date_trunc('month',r.occur_date)::date
       OR NOT EXISTS(SELECT FROM lessons l WHERE l.id=r.lesson_id AND l.child_id=r.child_id AND l.base_lesson_uid IS NULL)
       OR EXISTS(SELECT FROM lesson_billing_items x WHERE x.lesson_id=r.lesson_id
         AND x.occur_date=r.occur_date AND x.id<>r.id)
       OR EXISTS(SELECT FROM lesson_occurrence_exceptions x WHERE x.lesson_id=r.lesson_id
         AND x.occur_date=r.occur_date AND x.id<>r.eid)
       OR (SELECT count(*)=1 AND bool_and(o.child_id=r.child_id AND o.status::text='בוטל'
          AND o.is_billable IS FALSE AND coalesce(o.original_occur_date,o.occur_date)=r.occur_date)
          FROM lessons_occurrences o WHERE o.lesson_id=r.lesson_id
            AND r.occur_date IN (o.occur_date,o.original_occur_date)) IS NOT TRUE
    THEN reason:='יש לבדוק את התאמת הביטול לשורת המקור ולמופע בלוח';
    ELSIF NOT EXISTS(SELECT FROM v_parent_charges v WHERE v.id=r.charge_id
        AND v.remaining_agorot=0 AND v.credits_agorot=0 AND v.paid_agorot=r.total
        AND v.charge_amount_agorot=r.total AND r.total>=r.amount_agorot)
      OR (SELECT coalesce(sum(x.amount_agorot),0) FROM lesson_billing_items x WHERE x.charge_id=r.charge_id)
         +(SELECT coalesce(sum(i.amount_agorot),0) FROM charge_items i WHERE i.charge_id=r.charge_id)<>r.total
      OR (SELECT sum(round(p.amount*100)) FROM payments p WHERE p.charge_id=r.charge_id) IS DISTINCT FROM r.total
      OR EXISTS(SELECT FROM payments p WHERE (p.charge_id=r.charge_id OR (p.charge_id IS NULL AND p.parent_uid=p_family_uid))
        AND (p.parent_uid IS DISTINCT FROM p_family_uid OR p.amount IS NULL OR p.amount<=0
          OR concat_ws(' ',p.method,to_jsonb(p)->>'invoice_status',to_jsonb(p)->>'office_note')
             ~* 'refund|revers|chargeback|void|cancel|זיכוי|החזר'))
      OR EXISTS(SELECT FROM payment_invoices d WHERE (d.charge_id=r.charge_id
          OR d.payment_id IN (SELECT p.id FROM payments p WHERE p.charge_id=r.charge_id)
          OR (d.charge_id IS NULL AND d.parent_uid=p_family_uid))
        AND (d.amount_agorot IS NULL OR d.amount_agorot<=0 OR d.parent_uid IS DISTINCT FROM p_family_uid
          OR (d.payment_id IS NOT NULL AND NOT EXISTS(SELECT FROM payments p
            WHERE p.charge_id=r.charge_id AND p.id=d.payment_id AND p.parent_uid=p_family_uid))
          OR d.charge_id IS DISTINCT FROM r.charge_id OR d.status::text ~* 'refund|revers|credit|void|cancel|זיכוי|החזר'))
      OR EXISTS(SELECT FROM payment_invoices d WHERE d.charge_id=r.charge_id HAVING count(*)>0 AND sum(d.amount_agorot)<>r.total)
    THEN reason:='יש להתאים את תשלומי המקור, ההחזרים והמסמכים לפני קיזוז';
    ELSIF prior>r.amount_agorot OR EXISTS(SELECT FROM charge_items i JOIN charges h ON h.id=i.charge_id
      WHERE (i.source_id IN (r.id,r.eid) OR i.metadata->>'exception_id'=r.eid::text
        OR i.metadata->>'billing_item_id'=r.id::text OR position(r.id::text IN i.description)>0
        OR position(r.eid::text IN i.description)>0
        OR (i.related_lesson_id=r.lesson_id AND i.item_date=r.occur_date)
        OR ((i.parent_uid=p_family_uid OR h.parent_uid=p_family_uid) AND (i.child_id=r.child_id OR i.child_id IS NULL)
          AND (i.amount_agorot<0 OR concat_ws(' ',i.item_code,i.description) ~* 'refund|credit|זיכוי|קיזוז|החזר|פיצוי')
          AND (i.item_code IS DISTINCT FROM 'prior_month_lesson_credit' OR i.related_lesson_id IS NULL OR i.item_date IS NULL)
          AND NOT bereshit_billing_private.other_credit_day(i.description,r.occur_date)))
        AND (prior=0 OR i.source_id IS DISTINCT FROM r.id OR i.item_code IS DISTINCT FROM 'prior_month_lesson_credit'))
      OR EXISTS(SELECT FROM charges h CROSS JOIN LATERAL jsonb_array_elements(h.excluded_draft_items) j
        WHERE h.parent_uid=p_family_uid AND (j->>'source_id'=r.id::text OR j->'metadata'->>'exception_id'=r.eid::text
          OR (j->>'related_lesson_id'=r.lesson_id::text AND j->>'item_date'=r.occur_date::text)
          OR (j->>'item_code'='prior_month_lesson_credit' AND j->>'source_id' IS NULL)))
    THEN reason:='קיזוז או החרגה קיימים דורשים בדיקת מקור';
    ELSIF EXISTS(SELECT FROM parent_credits pc WHERE pc.related_charge_id=r.charge_id
      OR position(r.id::text IN to_jsonb(pc)::text)>0 OR position(r.eid::text IN to_jsonb(pc)::text)>0
      OR (pc.parent_uid=p_family_uid AND (pc.child_id IS NULL OR pc.child_id=r.child_id)
        AND (pc.related_charge_id IS NULL OR NOT bereshit_billing_private.other_credit_day(pc.reason,r.occur_date))))
    THEN reason:='קיים זיכוי לאותו שיעור או זיכוי שמקורו אינו ברור';
    ELSIF EXISTS(SELECT FROM lessons l WHERE l.base_lesson_uid=r.eid)
      OR EXISTS(SELECT FROM lesson_payroll_covers x WHERE x.lesson_id=r.lesson_id AND x.occur_date=r.occur_date)
      OR EXISTS(SELECT FROM lesson_attendance a WHERE a.lesson_id=r.lesson_id AND a.occur_date=r.occur_date
        AND coalesce(a.attendance_status::text,'') NOT IN ('absent','excused'))
      OR EXISTS(SELECT FROM lesson_occurrence_changes x WHERE x.lesson_id=r.lesson_id AND x.occur_date=r.occur_date)
    THEN reason:='יש לבדוק נוכחות, החלפה, הזזה או השלמה לפני קיזוז';
    ELSIF coalesce(r.note,'') ~ 'זיכוי|קיזוז|החזר|פיצוי|זוכה|קוזז|הוחזר'
      OR EXISTS(SELECT FROM lesson_notes_simple n WHERE n.child_id=r.child_id AND n.category::text='office'
      AND n.note ~ 'זיכוי|קיזוז|החזר|פיצוי|זוכה|קוזז|הוחזר'
      AND (n.occur_date=r.occur_date OR n.note ~ ('(^|[^0-9])0?'||extract(day FROM r.occur_date)::int||
        '[./]0?'||extract(month FROM r.occur_date)::int||'([^0-9]|$)'))
      AND NOT (n.occur_date>r.occur_date AND n.note ~ '^לא לחייב זיכוי על ה[0-9]{1,2}/[0-9]{1,2}$'
        AND EXISTS(SELECT FROM lesson_billing_items x JOIN charges h ON h.id=x.charge_id
          WHERE x.lesson_id=n.lesson_id AND x.occur_date=n.occur_date AND x.child_id=r.child_id
            AND x.amount_agorot>0 AND h.parent_uid=p_family_uid AND h.status='draft' AND h.billing_month=DATE '2026-12-01')))
    THEN reason:='יש לבדוק פיצוי או החזר שכבר הוזכר בהערת משרד';
    END IF;
    RETURN NEXT jsonb_build_object('source',r.id,'sourceCharge',r.charge_id,'month',r.billing_month,
      'child',r.child_id,'childName',r.child_name,'lesson',r.lesson_id,'day',r.occur_date,
      'exception',r.eid,'original',r.amount_agorot,'prior',prior,'note',r.note,
      'bankRef',bank.receipt,'bankDate',bank.transferred,'pending',pending AND bank.item IS NULL,
      'reason',reason,'bankAmount',coalesce(bank.amount_agorot,0));
  END LOOP;
END $$;

CREATE FUNCTION bereshit_billing_private.closing_preview(p_family_uid text, report jsonb)
RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path=pg_catalog,pg_temp AS $$
DECLARE
  row_data jsonb;
  lines jsonb:='[]';
  available int:=(report->>'remaining')::int;
  total int:=0;
  applied int;
  manual int;
BEGIN
  IF report->>'chargeId' IS NULL OR (report->>'protected')::boolean IS NOT FALSE
    OR report->>'blockedCancellation' IS NOT NULL THEN RETURN report; END IF;
  FOR row_data IN SELECT value FROM bereshit_billing_private.closing_lines(p_family_uid) AS x(value)
    ORDER BY value->>'day',value->>'source'
  LOOP
    applied:=0;
    manual:=0;
    -- An office instruction may be fulfilled by a repricing in this very preview.
    -- Do not also offset the paid lesson if the intended destination is changing.
    IF EXISTS(SELECT FROM bereshit_farm.lesson_notes_simple n
      JOIN bereshit_farm.lesson_billing_items b ON b.child_id=n.child_id AND b.lesson_id=n.lesson_id
        AND b.occur_date=n.occur_date AND b.charge_id=(report->>'chargeId')::uuid
      JOIN jsonb_array_elements(report->'changes') j ON j->>'source'=b.id::text
      WHERE n.child_id=(row_data->>'child')::uuid AND n.category::text='office'
        AND n.note ~ 'זיכוי|קיזוז|החזר|פיצוי' AND n.occur_date>(row_data->>'day')::date
        AND n.note ~ ('(^|[^0-9])0?'||extract(day FROM (row_data->>'day')::date)::int||
          '[./]0?'||extract(month FROM (row_data->>'day')::date)::int||'([^0-9]|$)'))
    THEN row_data:=row_data||jsonb_build_object('reason','שורת הפיצוי משתנה באותו חישוב. יש לבדוק שוב לאחר השמירה'); END IF;
    IF row_data->>'reason' IS NULL AND row_data->>'bankRef' IS NULL AND NOT (row_data->>'pending')::boolean THEN
      -- Once a partial offset was saved its residual is manual only.
      IF (row_data->>'prior')::int=0 THEN
        applied:=least(greatest(available,0),(row_data->>'original')::int);
      END IF;
      manual:=(row_data->>'original')::int-(row_data->>'prior')::int-applied;
    END IF;
    total:=total+applied;
    available:=available-applied;
    lines:=lines||(row_data||jsonb_build_object('amount',applied,'manual',manual));
  END LOOP;
  RETURN report||jsonb_build_object('closing',lines,'closingTotal',total,
    'remaining',available,'after',(report->>'after')::int-total,
    'requiresApproval',total>0 OR (report->>'requiresApproval')::boolean);
END $$;

-- Read-only receipt lookup for paid lesson details (also without a December draft).
CREATE FUNCTION bereshit_farm.closing_receipts(p_parent_uid text,p_charge_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
BEGIN
  PERFORM bereshit_billing_private.check_secretary();
  RETURN coalesce((SELECT jsonb_agg(x) FROM bereshit_billing_private.closing_lines(p_parent_uid) x
    WHERE x->>'sourceCharge'=p_charge_id::text),'[]');
END $$;

CREATE FUNCTION bereshit_farm.record_closing_transfer(p_parent_uid text,p_charge_id uuid,p_item uuid,
  p_amount int,p_reference text,p_date date)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='3s' AS $$
DECLARE
  x jsonb;
  ref text:=btrim(p_reference);
BEGIN
  PERFORM bereshit_billing_private.check_secretary();
  IF ref IS NULL OR ref !~ '^[[:alnum:]/_.-]{1,64}$' OR p_date IS NULL OR NOT isfinite(p_date)
    OR p_date>(statement_timestamp() AT TIME ZONE 'Asia/Jerusalem')::date THEN
    RAISE EXCEPTION 'יש להזין אסמכתה ותאריך העברה שכבר בוצעה';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('bereshit:billing:'||p_parent_uid,0));
  LOCK TABLE bereshit_farm.lessons,bereshit_farm.children,bereshit_farm.lesson_occurrence_exceptions,
    bereshit_farm.lessons_occurrences,bereshit_farm.charges,bereshit_farm.charge_items,
    bereshit_farm.lesson_billing_items,bereshit_farm.payments,bereshit_farm.payment_invoices,
    bereshit_farm.parent_credits,bereshit_farm.lesson_occurrence_changes,bereshit_farm.lesson_notes_simple,
    bereshit_farm.lesson_attendance,bereshit_farm.lesson_payroll_covers IN SHARE MODE;
  LOCK TABLE bereshit_billing_private.closing_transfer IN SHARE ROW EXCLUSIVE MODE;
  PERFORM bereshit_billing_private.lock_family(p_parent_uid);
  SELECT v INTO x FROM bereshit_billing_private.closing_lines(p_parent_uid) v
    WHERE v->>'source'=p_item::text AND v->>'sourceCharge'=p_charge_id::text;
  IF x IS NULL OR x->>'bankRef' IS NOT NULL OR x->>'reason' IS NOT NULL
    OR p_amount IS NULL OR p_amount<=0 OR p_amount<>(x->>'original')::int-(x->>'prior')::int
    OR p_date<(x->>'day')::date
    OR EXISTS(SELECT FROM bereshit_billing_private.reported_transfer
      WHERE line_key=encode(sha256(convert_to(p_item::text,'UTF8')),'hex')
        AND receipt_key<>encode(sha256(convert_to(p_item::text||':'||ref,'UTF8')),'hex'))
    OR EXISTS(SELECT FROM bereshit_billing_private.payment_in_progress)
  THEN RAISE EXCEPTION 'יש לבדוק את שורת המקור, הסכום, האסמכתה והתיעוד הקיים. דבר לא נרשם'; END IF;
  INSERT INTO bereshit_billing_private.closing_transfer
    (item,charge_id,parent_uid,child_id,lesson_id,occur_date,amount_agorot,receipt,transferred,recorded_by)
    VALUES (p_item,p_charge_id,p_parent_uid,(x->>'child')::uuid,(x->>'lesson')::uuid,
      (x->>'day')::date,p_amount,ref,p_date,current_setting('request.jwt.claims')::jsonb->>'sub');
END $$;
REVOKE ALL ON FUNCTION bereshit_billing_private.other_credit_day(text,date),
  bereshit_billing_private.closing_lines(text),bereshit_billing_private.closing_preview(text,jsonb),
  bereshit_farm.closing_receipts(text,uuid),
  bereshit_farm.record_closing_transfer(text,uuid,uuid,int,text,date)
  FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION bereshit_farm.closing_receipts(text,uuid),
  bereshit_farm.record_closing_transfer(text,uuid,uuid,int,text,date) TO authenticated;

DO $install$
DECLARE
  rpc constant regprocedure:='bereshit_farm.reconcile_parent_month(text,date,text,text,boolean)'::regprocedure;
  old_meta jsonb;
  body text;
  result_hash text;
BEGIN
  SELECT to_jsonb(p)-'prosrc' INTO STRICT old_meta FROM pg_proc p WHERE oid=rpc
    AND md5(translate(prosrc,chr(13),''))='8b953c8cfea967d7da6e132c21626f25';
  IF (SELECT md5(translate(prosrc,chr(13),'')) FROM pg_proc WHERE oid=
      'bereshit_billing_private.plan(text,date,boolean,boolean)'::regprocedure)<>'64623fecf306a65b264c058ce6ddc064'
    THEN RAISE EXCEPTION 'Install 13 before closing offsets'; END IF;
  body:=translate(pg_get_functiondef(rpc),chr(13),'');
  -- A generic approval of older retro corrections must not authorise these offsets.
  body:=replace(body,$a$  single_review boolean := p_mode IN ('single_preview','single_apply');$a$,
    $b$  single_review boolean := p_mode IN ('single_preview','single_apply','single_apply_closing');
  closing_approved boolean := p_mode IN ('apply_closing','single_apply_closing');$b$);
  body:=replace(body,'  IF single_review THEN',$b$  IF closing_approved THEN
    IF target_month<>date '2026-12-01' OR p_approve_history IS NOT TRUE THEN
      RAISE EXCEPTION 'נדרש אישור מפורש לקיזוזי דצמבר';
    END IF;
    p_mode:='apply';
  END IF;
  IF single_review THEN$b$);
  body:=replace(body,'    PERFORM bereshit_billing_private.lock_family(p_parent_uid);',
    $b$    IF target_month=date '2026-12-01' AND NOT routine_only THEN
      LOCK TABLE bereshit_farm.lesson_notes_simple,bereshit_farm.lesson_attendance,
        bereshit_farm.lesson_payroll_covers,bereshit_billing_private.closing_transfer,
        bereshit_billing_private.reported_transfer IN SHARE MODE;
    END IF;
    PERFORM bereshit_billing_private.lock_family(p_parent_uid);$b$);
  body:=replace(body,$a$  v_fingerprint:=sha256(convert_to(jsonb_build_array('month-occurrences-v13',single_review,plan_data->>'fingerprint')::text,'UTF8'));$a$,
    $b$  IF NOT routine_only AND target_month=date '2026-12-01' THEN
    report:=bereshit_billing_private.closing_preview(p_parent_uid,report);
  END IF;
  v_fingerprint:=sha256(convert_to(jsonb_build_array('closing-v14',single_review,plan_data->>'fingerprint',report->'closing')::text,'UTF8'));$b$);
  body:=replace(body,$a$    FOR action IN SELECT value FROM jsonb_array_elements(report->'changes') WHERE value->>'kind' IN ('remove','offset')$a$,
    $b$    IF (report->>'closingTotal')::int>0 THEN
      IF NOT writable OR p_mode<>'apply' OR closing_approved IS NOT TRUE OR p_approve_history IS NOT TRUE
        OR dst.id IS DISTINCT FROM initial_id OR dst.parent_uid<>p_parent_uid OR dst.billing_month<>date '2026-12-01'
        THEN RAISE EXCEPTION 'נדרש אישור מפורש לקיזוזים בטיוטת דצמבר'; END IF;
      FOR action IN SELECT value FROM jsonb_array_elements(report->'closing') WHERE (value->>'amount')::int>0 LOOP
        amount:=(action->>'amount')::int;
        INSERT INTO bereshit_farm.charge_items(charge_id,parent_uid,item_type,item_code,description,
          amount_agorot,quantity,item_date,child_id,related_lesson_id,source_table,source_id,metadata)
        SELECT dst.id,p_parent_uid,'adjustment','prior_month_lesson_credit',
          'קיזוז שיעור שבוטל בתאריך '||to_char(b.occur_date,'DD.MM.YYYY'),-amount,1,b.occur_date,b.child_id,
          b.lesson_id,'lesson_billing_items',b.id,jsonb_build_object('source_charge_id',b.charge_id,
          'source_billing_month',action->>'month','exception_id',action->>'exception','reason',action->>'note',
          'closing',true,'original',b.amount_agorot,'manual_remaining_agorot',b.amount_agorot-amount,
          'approved_by',claims->>'sub','approved_at',clock_timestamp(),'ticket',token)
        FROM bereshit_farm.lesson_billing_items b WHERE b.id=(action->>'source')::uuid
          AND b.charge_id=(action->>'sourceCharge')::uuid AND b.amount_agorot>=amount;
        IF NOT FOUND THEN RAISE EXCEPTION 'מקור הקיזוז השתנה'; END IF;
      END LOOP;
    END IF;
    FOR action IN SELECT value FROM jsonb_array_elements(report->'changes') WHERE value->>'kind' IN ('remove','offset')$b$);
  body:=replace(body,'AND writable AND (single_review OR EXISTS (',
    'AND writable AND (single_review OR closing_approved OR EXISTS (');
  IF position('closing-v14' IN body)=0 OR position('manual_remaining_agorot' IN body)=0
     OR position('closing_approved boolean' IN body)=0 THEN RAISE EXCEPTION 'Unexpected RPC anchors'; END IF;
  EXECUTE translate(body,chr(13),'');
  SELECT md5(translate(prosrc,chr(13),'')) INTO result_hash FROM pg_proc WHERE oid=rpc;
  IF result_hash<>'c59b805387bf625bae6ec02a6ef5446f' OR (SELECT to_jsonb(p)-'prosrc' FROM pg_proc p WHERE oid=rpc)<>old_meta
    THEN RAISE EXCEPTION 'Unexpected RPC or privileges %',result_hash; END IF;
END $install$;
NOTIFY pgrst,'reload schema';
COMMIT;
