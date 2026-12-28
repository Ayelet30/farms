-- Bereshit, December 2026. After 11-16, with billing paused.
-- Only replace the private source check. No ledger DML or changes to grants.
BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL lock_timeout='3s';

DO $install$
DECLARE
  fn constant regprocedure:='bereshit_billing_private.closing_lines(text)'::regprocedure;
  expected constant text:='9dc690bf8d4f69f202160e8671da9432';
  previous text;
  meta jsonb;
  ddl text;
BEGIN
  IF EXISTS (SELECT FROM (VALUES
    ('bereshit_farm.reconcile_parent_month(text,date,text,text,boolean)','c59b805387bf625bae6ec02a6ef5446f'),
    ('bereshit_billing_private.closing_preview(text,jsonb)','a96ff23b7056378d9a83c4b74b7a3b85'),
    ('bereshit_billing_private.other_credit_day(text,date)','6f64538a16cac75a4bc8e98e03ccb646'),
    ('bereshit_farm.resolve_card_collection(uuid,uuid,integer,integer,text,text,text,boolean)','a7ef0a56f969ad1bf89abda2c2b9d858'),
    ('bereshit_farm.invoice_transition(text,uuid,text,text,uuid,jsonb)','2578bdf91a92343570bcb18e1e3a7951')
  ) v(signature,digest) LEFT JOIN pg_proc p ON p.oid=to_regprocedure(v.signature)
  WHERE md5(translate(p.prosrc,chr(13),'')) IS DISTINCT FROM v.digest)
  THEN RAISE EXCEPTION 'Expected Bereshit closing release 16'; END IF;

  SELECT md5(translate(prosrc,chr(13),'')),to_jsonb(p)-'prosrc',translate(pg_get_functiondef(fn),chr(13),'')
    INTO STRICT previous,meta,ddl FROM pg_proc p WHERE oid=fn;
  IF previous=expected THEN RETURN; END IF;
  IF previous<>'534087888069d937b38931c6495bdb59' OR
     EXISTS(SELECT FROM bereshit_billing_private.payment_in_progress) OR
     EXISTS(SELECT FROM bereshit_billing_private.collection_attempt WHERE state IN ('processing','uncertain'))
  THEN RAISE EXCEPTION 'Unexpected closing_lines or active collection'; END IF;

  -- Keep the original two is_billable IS FALSE checks, independent of canceller_role.
  -- Source/exception links and transfers always take precedence over dates in text.
  ddl:=replace(ddl,$old$pc.related_charge_id IS NULL OR NOT bereshit_billing_private.other_credit_day(pc.reason,r.occur_date)$old$,
  $new$NOT EXISTS (
          SELECT FROM charges h JOIN v_parent_charges v ON v.id=h.id
          CROSS JOIN LATERAL (SELECT trim(regexp_replace(pc.reason,'[[:space:]]+',' ','g')) AS memo) m
          CROSS JOIN LATERAL (SELECT regexp_replace(m.memo,
            '[0-9]{1,2}[./][0-9]{1,2}(?:[./][0-9]{4})?','#','g') AS pattern) fmt
          WHERE h.id=pc.related_charge_id AND h.parent_uid=p_family_uid AND h.id<>r.charge_id
            AND h.billing_month IS NOT NULL AND isfinite(h.billing_month)
            AND h.currency='ILS' AND h.status IN ('paid','succeeded') AND h.charge_kind='monthly'
            AND v.parent_uid=h.parent_uid AND v.remaining_agorot=0 AND v.charge_amount_agorot=h.amount_agorot
            AND pc.amount_agorot>0 AND v.credits_agorot>=pc.amount_agorot
            AND v.paid_agorot>=0 AND v.paid_agorot+v.credits_agorot=h.amount_agorot
            AND (SELECT bool_and((x.parent_uid=h.parent_uid AND x.amount_agorot>0) IS TRUE)
                    AND sum(x.amount_agorot)=v.credits_agorot FROM parent_credits x WHERE x.related_charge_id=h.id)
            AND (SELECT coalesce(sum(round(p.amount*100)),0)=v.paid_agorot
                   AND count(*) FILTER(WHERE (p.parent_uid=h.parent_uid AND p.amount>0) IS NOT TRUE)=0
                 FROM payments p WHERE p.charge_id=h.id)
            AND NOT EXISTS(SELECT FROM payment_invoices d WHERE d.charge_id=h.id
              AND (d.parent_uid IS DISTINCT FROM h.parent_uid OR d.amount_agorot IS NULL OR d.amount_agorot<=0
                OR d.status::text ~* 'refund|revers|credit|void|cancel|זיכוי|החזר'
                OR (d.payment_id IS NOT NULL AND NOT EXISTS(SELECT FROM payments p
                  WHERE p.id=d.payment_id AND p.charge_id=h.id AND p.parent_uid=h.parent_uid))))
            AND NOT EXISTS(SELECT FROM payment_invoices d WHERE d.charge_id=h.id
              HAVING count(*)>0 AND sum(d.amount_agorot)<>v.paid_agorot)
            -- Match the entire office template, including the number of dates.
            AND position('#' IN m.memo)=0
            AND (fmt.pattern ~ '^(זיכוי על חשבון שיעור שהתבטל[ -]*[בה]?-? *#( *- *עקב היעדרות מדריך)?|(זיכוי|קיזוז) (בגין |עבור )?שיעור שבוטל בתאריך #)$'
              OR fmt.pattern ~ '^זיכוי (עבור |על חשבון )?שני השיעורים שהתבטלו ב-? *# *(, *|ו-? *)#$'
              OR fmt.pattern ~ '^זיכוי על חשבון (ה?# *\((שיעור שהתבטל|שלא היה שיעור)\)|שיעור ב# *\((שיעור )?שהתבטל-וחוייב\))$')
            -- No year means the settlement year. Never infer a different year
            -- to dismiss a matching day/month. Invalid or repeated dates fail closed.
            AND (SELECT count(*)>0 AND count(*)=count(DISTINCT (yy,mm,dd))
                    AND bool_and(CASE WHEN yy BETWEEN 1900 AND 9999 AND mm BETWEEN 1 AND 12 AND dd BETWEEN 1 AND 31
                      THEN extract(month FROM make_date(yy,mm,1)+(dd-1))=mm
                        AND make_date(yy,mm,1)+(dd-1)<date_trunc('month',h.billing_month)+interval '1 month'
                        AND (dd<>extract(day FROM r.occur_date) OR mm<>extract(month FROM r.occur_date)
                          OR explicit_year AND yy<>extract(year FROM r.occur_date))
                      ELSE false END)
                  FROM (SELECT a[1]::int dd,a[2]::int mm,coalesce(a[3]::int,extract(year FROM h.billing_month)::int) yy,
                          a[3] IS NOT NULL explicit_year
                        FROM regexp_matches(m.memo,'([0-9]{1,2})[./]([0-9]{1,2})(?:[./]([0-9]{4}))?','g') a) dates)
        )$new$);
  ddl:=replace(ddl,$old$    ELSIF EXISTS(SELECT FROM parent_credits pc WHERE pc.related_charge_id=r.charge_id$old$,
  $new$    ELSIF EXISTS(SELECT FROM payments p WHERE p.parent_uid=p_family_uid
        AND (p.amount IS NULL OR p.amount<=0 OR concat_ws(' ',p.method,p.invoice_status)
          ~* 'refund|revers|chargeback|void|cancel|זיכוי|החזר|פיצוי|קיזוז'
          OR (p.office_note ~* 'refund|revers|chargeback|void|cancel|זיכוי|החזר|פיצוי|קיזוז'
            AND NOT bereshit_billing_private.other_credit_day(p.office_note,r.occur_date))
          OR position(r.id::text IN p.office_note)>0 OR position(r.eid::text IN p.office_note)>0))
      OR EXISTS(SELECT FROM payment_invoices d WHERE d.parent_uid=p_family_uid
        AND (d.child_id IS NULL OR d.child_id=r.child_id)
        AND (d.amount_agorot IS NULL OR d.amount_agorot<=0 OR d.status::text ~* 'refund|revers|credit|void|cancel|זיכוי|החזר'))
      OR EXISTS(SELECT FROM charge_items i WHERE i.parent_uid=p_family_uid
        AND (position(r.id::text IN concat_ws(' ',i.metadata,to_jsonb(i)->>'office_note'))>0
          OR position(r.eid::text IN concat_ws(' ',i.metadata,to_jsonb(i)->>'office_note'))>0)
        AND i.source_id IS DISTINCT FROM r.id)
      OR EXISTS(SELECT FROM charges c WHERE c.parent_uid=p_family_uid AND
        (position(r.id::text IN concat_ws(' ',c.description,c.excluded_draft_items))>0
         OR position(r.eid::text IN concat_ws(' ',c.description,c.excluded_draft_items))>0))
    THEN reason:='יש לברר החזר או פיצוי נוסף לפני קיזוז';
    ELSIF EXISTS(SELECT FROM parent_credits pc WHERE pc.related_charge_id=r.charge_id$new$);
  EXECUTE ddl;
  IF NOT EXISTS (SELECT FROM pg_proc p WHERE oid=fn AND to_jsonb(p)-'prosrc'=meta
                 AND md5(translate(prosrc,chr(13),''))=expected)
  THEN RAISE EXCEPTION 'Unexpected closing_lines after 17'; END IF;
END $install$;
COMMIT;
