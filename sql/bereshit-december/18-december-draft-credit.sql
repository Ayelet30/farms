-- Bereshit only. Default is a read-only preflight. Change the operation in one place.
-- install and rollback require a quiet billing window and separate approval.
-- Never call the writer or update financial records here.
BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL lock_timeout='3s';
DO $migration$
DECLARE
  operation constant text := 'preflight'; -- preflight | install | verify | rollback
  fn constant regprocedure := 'bereshit_billing_private.plan(text,date,boolean,boolean)'::regprocedure;
  v17 constant text := '441325ac8929e605af0a8d6c6bd20bedaaf6131f4cad84a1498e77c07cceabcc';
  v18 constant text := 'f7b8c126674bcc5c09943119b7c6774f2b1515ad81dbb8667639cd10c4a944d7';
  anchor constant text := $anchor$              WHEN r.ledger='parent_credits' AND r.related_charge_id IS NOT NULL$anchor$;
  -- Insert AFTER the existing same-event and original-date checks, before UNKNOWN_SOURCE.
  -- June's billing line survives even if its old schedule has since been removed.
  -- The digest pins both source and destination identities. It never proves settlement.
  addition constant text := replace($branch$              WHEN NOT routine_only AND target_month=DATE '2026-12-01'
                AND source.current_cancel AND NOT source.ended AND source.origin IS NULL
                AND source.event_status='בוטל' AND source.amount_agorot=4500
                AND writable AND dst.id=r.charge_id AND dst.status='draft'
                AND dst.amount_agorot IN (13500,22500) AND reserved=0
                AND r.ledger='parent_credits' AND r.same_parent AND r.credit_child=r.child_id
                AND r.credit_amount=4500 AND r.used_month=DATE '2026-06-01'
                AND (r.attrs->>'created_at')::timestamptz >= TIMESTAMPTZ '2026-06-01 00:00+03'
                AND (r.attrs->>'created_at')::timestamptz < TIMESTAMPTZ '2026-07-01 00:00+03'
                AND r.series IS NULL AND r.event_day IS NULL AND r.line_ref IS NULL AND r.event_ref IS NULL
                AND r.attrs->>'source_id' IS NULL AND cardinality(r.ids)=0 AND k.matches=0
                AND EXISTS (
                  SELECT FROM bereshit_farm.charges june
                  JOIN bereshit_farm.v_parent_charges v ON v.id=june.id AND v.parent_uid=june.parent_uid
                  JOIN bereshit_farm.lesson_billing_items b ON b.charge_id=june.id AND b.child_id=r.child_id
                  WHERE june.id=r.related_charge_id AND june.parent_uid=r.parent_uid
                    AND june.status='draft' AND june.charge_kind='monthly' AND june.currency='ILS'
                    AND june.billing_month=date_trunc('month',b.occur_date)::date
                    AND june.amount_agorot=bereshit_farm.recalc_charge_amount(june.id)
                    AND v.charge_amount_agorot=june.amount_agorot AND v.paid_agorot=0
                    AND v.remaining_agorot=june.amount_agorot-v.credits_agorot AND v.remaining_agorot>0
                    AND v.credits_agorot>=r.credit_amount
                    AND (SELECT sum(x.amount_agorot)=v.credits_agorot
                           AND bool_and((x.parent_uid=r.parent_uid AND x.amount_agorot>0) IS TRUE)
                           AND count(*) FILTER (WHERE x.child_id=r.child_id OR x.child_id IS NULL)=1
                         FROM bereshit_farm.parent_credits x WHERE x.related_charge_id=june.id)
                    AND b.quantity=1 AND b.amount_agorot=r.credit_amount AND b.unit_price_agorot=b.amount_agorot
                    AND (SELECT count(*)=1 FROM bereshit_farm.lesson_billing_items x
                         WHERE x.child_id=b.child_id AND x.occur_date=b.occur_date)
                    AND NOT EXISTS (SELECT FROM bereshit_farm.lessons l
                         WHERE l.id=b.lesson_id AND l.child_id IS DISTINCT FROM b.child_id)
                    AND NOT EXISTS (SELECT FROM bereshit_farm.payments p WHERE p.charge_id=june.id)
                    AND NOT EXISTS (SELECT FROM bereshit_farm.payment_invoices i WHERE i.charge_id=june.id)
                    AND NOT EXISTS (SELECT FROM bereshit_farm.charge_items i
                         WHERE i.charge_id=june.id OR i.source_id=b.id
                           OR (i.related_lesson_id=b.lesson_id AND i.item_date=b.occur_date))
                    AND NOT EXISTS (SELECT FROM bereshit_billing_private.closing_transfer t
                         WHERE t.item IN (b.id,r.item) OR (t.lesson_id=r.lesson_id AND t.occur_date=r.occur_date))
                    AND NOT EXISTS (SELECT FROM bereshit_billing_private.reported_transfer t
                         WHERE t.line_key IN (encode(sha256(convert_to(b.id::text,'UTF8')),'hex'),
                           encode(sha256(convert_to(r.item::text,'UTF8')),'hex')))
                    AND btrim(r.reason) IN ('לא נקבע שיעור לתאריך זה '||to_char(b.occur_date,'DD.MM'),
                                            'לא נקבע שיעור כלל בתאריך זה '||to_char(b.occur_date,'DD.MM'))
                    AND encode(sha256(convert_to(concat_ws('|',r.parent_uid,r.child_id,r.credit_id,june.id,
                      b.id,b.lesson_id,to_char(b.occur_date,'YYYY-MM-DD'),r.credit_amount,btrim(r.reason),
                      r.charge_id,r.item,r.lesson_id,to_char(r.occur_date,'YYYY-MM-DD'),r.eid),'UTF8')),'hex') IN (
                      '6b83b98d43ef99f5680560b1d320465c95e0c25470a4f4d441e3b801901b0e48',
                      '37f5bb8fd2dfc364e578be0e8bd6c59043c0852d71487e8418a5ef08ee95f5f9')
                ) THEN 'OTHER_OCCURRENCE'
$branch$,chr(13),'');
  ddl text;
  metadata jsonb;
  current_hash text;
  desired text;
BEGIN
  IF operation NOT IN ('preflight','install','verify','rollback') THEN RAISE EXCEPTION 'Invalid operation'; END IF;
  IF operation IN ('install','rollback') THEN
    LOCK TABLE bereshit_billing_private.payment_in_progress,bereshit_billing_private.collection_attempt,
      bereshit_farm.charges,bereshit_farm.parent_credits,bereshit_farm.lesson_billing_items IN SHARE MODE;
    IF EXISTS (SELECT FROM bereshit_billing_private.payment_in_progress)
      OR EXISTS (SELECT FROM bereshit_billing_private.collection_attempt WHERE state IN ('processing','uncertain'))
    THEN RAISE EXCEPTION 'Active or uncertain collection. Stop and reconcile first'; END IF;
  END IF;
  IF EXISTS (SELECT FROM (VALUES
    ('bereshit_billing_private.closing_lines(text)','6434b1458efc54db8c498b95578f551519bb950fa03db0169078bc664a22ea06'),
    ('bereshit_billing_private.closing_preview(text,jsonb)','f895940b5ae809796eb2ab34f5fd0bb5e63a024e3b80513d98ae728665c74c73'),
    ('bereshit_farm.reconcile_parent_month(text,date,text,text,boolean)','1aa22386563f672f0cd9c66561d69622e60fbe51297b04dde9a9fe75627a4474')
  ) x(sig,digest) LEFT JOIN pg_proc p ON p.oid=to_regprocedure(x.sig)
    WHERE encode(sha256(convert_to(replace(pg_get_functiondef(p.oid),chr(13),''),'UTF8')),'hex') IS DISTINCT FROM x.digest)
  THEN RAISE EXCEPTION 'Expected Bereshit closing release 17'; END IF;

  SELECT pg_get_functiondef(fn),to_jsonb(p)-'prosrc' INTO STRICT ddl,metadata FROM pg_proc p
    WHERE p.oid=fn AND NOT p.prosecdef AND p.provolatile='s'
      AND NOT has_function_privilege('authenticated',p.oid,'EXECUTE');
  current_hash:=encode(sha256(convert_to(replace(ddl,chr(13),''),'UTF8')),'hex');
  IF current_hash NOT IN (v17,v18) OR cardinality(string_to_array(ddl,anchor))<>2
  THEN RAISE EXCEPTION 'Unexpected plan definition or insertion point'; END IF;
  desired:=CASE WHEN operation='rollback' THEN v17 WHEN operation='preflight' THEN current_hash ELSE v18 END;
  IF operation='install' AND current_hash=v17 THEN
    EXECUTE replace(ddl,anchor,addition||anchor);
  ELSIF operation='rollback' AND current_hash=v18 THEN
    EXECUTE replace(ddl,addition||anchor,anchor);
  END IF;
  IF NOT EXISTS (SELECT FROM pg_proc p WHERE p.oid=fn AND to_jsonb(p)-'prosrc'=metadata
    AND encode(sha256(convert_to(replace(pg_get_functiondef(fn),chr(13),''),'UTF8')),'hex')=desired)
  THEN RAISE EXCEPTION 'Plan verification failed. Aborting'; END IF;
END $migration$;

SELECT CASE WHEN position('6b83b98d43ef99f5' IN prosrc)>0 THEN 18 ELSE 17 END AS installed_release,
  encode(sha256(convert_to(replace(pg_get_functiondef(oid),chr(13),''),'UTF8')),'hex') AS plan_sha256,
  (SELECT count(*) FROM bereshit_billing_private.payment_in_progress) AS reservations,
  (SELECT count(*) FROM bereshit_billing_private.collection_attempt WHERE state IN ('processing','uncertain')) AS holds
FROM pg_proc WHERE oid='bereshit_billing_private.plan(text,date,boolean,boolean)'::regprocedure;
COMMIT;
