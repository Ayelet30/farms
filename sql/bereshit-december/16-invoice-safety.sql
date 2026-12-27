-- Bereshit only. Additive release after 15. Install with invoice workers and collections paused.
BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL lock_timeout='4s';
LOCK TABLE bereshit_billing_private.collection_attempt,bereshit_billing_private.payment_in_progress,
 bereshit_farm.payments,bereshit_farm.payment_invoices IN SHARE MODE;
DO $install$
BEGIN
 IF EXISTS (SELECT FROM bereshit_billing_private.payment_in_progress)
   OR EXISTS(SELECT FROM bereshit_billing_private.collection_attempt WHERE state IN ('processing','uncertain'))
   OR to_regclass('bereshit_billing_private.collection_review_log') IS NULL
   OR (SELECT md5(translate(prosrc,chr(13),'')) FROM pg_proc WHERE oid=
    to_regprocedure('bereshit_farm.resolve_card_collection(uuid,uuid,integer,integer,text,text,text,boolean)'))
      IS DISTINCT FROM 'a7ef0a56f969ad1bf89abda2c2b9d858'
 THEN RAISE EXCEPTION 'Expected idle Bereshit release 15'; END IF;
END $install$;

-- Old attempts have no reliable send marker. A missing row is not proof of non-issuance.
CREATE TABLE bereshit_billing_private.invoice_legacy(payment_id uuid PRIMARY KEY);
INSERT INTO bereshit_billing_private.invoice_legacy SELECT id FROM bereshit_farm.payments;
CREATE TABLE bereshit_billing_private.invoice_slot(
 payment_id uuid NOT NULL, child_id uuid NOT NULL, charge_id uuid NOT NULL, parent_uid text NOT NULL,
 slot_id uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(), PRIMARY KEY(payment_id,child_id),
 agorot integer NOT NULL CHECK(agorot>0), state text NOT NULL
   CHECK(state IN ('planned','sending','issued','ready','cleared','mismatch')),
 attempt uuid, sent_at timestamptz, terminal text, document_id text UNIQUE, document_number text,
 reported_agorot bigint, retrieval_key text, updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 CHECK(state NOT IN ('issued','ready','mismatch') OR document_id IS NOT NULL)
);
CREATE TABLE bereshit_billing_private.invoice_event(
 event_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), logged_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 actor text NOT NULL, payment_id uuid NOT NULL, child_id uuid NOT NULL, slot_id uuid NOT NULL,
 attempt uuid, action text NOT NULL, amount_agorot integer NOT NULL, document_id text, evidence text,
 plan jsonb, revision text NOT NULL
);
REVOKE ALL ON bereshit_billing_private.invoice_legacy,bereshit_billing_private.invoice_slot,
 bereshit_billing_private.invoice_event FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION bereshit_billing_private.invoice_staff(actor text)
RETURNS boolean LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp AS $staff16$
BEGIN
 IF current_setting('role',true) IS DISTINCT FROM 'service_role' THEN RAISE insufficient_privilege; END IF;
 PERFORM 1 FROM public.farms f JOIN public.tenant_users u ON u.tenant_id=f.id
   WHERE f.schema_name='bereshit_farm' AND u.uid::text=actor AND u.is_active
     AND u.role_in_tenant::text IN ('secretary','admin') FOR SHARE OF f,u;
 IF NOT FOUND THEN RAISE insufficient_privilege; END IF;
 PERFORM 1 FROM bereshit_billing_private.collection_reviewers WHERE subject=actor FOR SHARE;
 RETURN FOUND;
END $staff16$;

-- Only trusted Firebase workers can read this projection. No card token or provider credentials.
CREATE FUNCTION bereshit_billing_private.invoice_snapshot(pid uuid)
RETURNS jsonb LANGUAGE sql STABLE SET search_path=pg_catalog,pg_temp AS $snapshot16$
 SELECT jsonb_build_object(
    'id',p.id,'parent',p.parent_uid,'charge',p.charge_id,'day',p.date,'amount',p.amount*100,
    'method',p.payment_method,'paymentKind',p.method,'profile',p.payment_profile_id,'note',p.office_note,
    'status',p.invoice_status,'currency',c.currency,'gross',c.amount_agorot,'chargeStatus',c.status,
    'legacy',EXISTS(SELECT FROM bereshit_billing_private.invoice_legacy WHERE payment_id=p.id)
      OR EXISTS(SELECT FROM bereshit_billing_private.collection_review_log WHERE payment_id=p.id AND outcome='paid'),
    'lines',coalesce((SELECT jsonb_agg(jsonb_build_object('child',l.child_id,'amount',l.amt,
       'label',l.label,'kind',l.kind,'owner',l.owner,'valid',l.valid,'name',concat_ws(' ',k.first_name,k.last_name))
       ORDER BY l.kind,l.line_id)
     FROM (
       SELECT b.id line_id,b.child_id,b.amount_agorot amt,'lesson' kind,'שיעור '||b.occur_date::text label,
          p.parent_uid owner,true valid
         FROM bereshit_farm.lesson_billing_items b WHERE b.charge_id=c.id
       UNION ALL
       SELECT i.id,i.child_id,i.amount_agorot,CASE WHEN i.item_type::text='discount' THEN 'discount' ELSE coalesce(i.item_code,'item') END,i.description,i.parent_uid,
          CASE WHEN i.item_code='prior_month_lesson_credit' THEN i.amount_agorot<0 AND EXISTS(
            SELECT FROM bereshit_farm.lesson_billing_items src JOIN bereshit_farm.charges old ON old.id=src.charge_id
            WHERE src.id=i.source_id AND src.child_id=i.child_id AND old.parent_uid=p.parent_uid
              AND src.amount_agorot>=-i.amount_agorot) ELSE true END
         FROM bereshit_farm.charge_items i WHERE i.charge_id=c.id
       UNION ALL
       SELECT cr.id,cr.child_id,-abs(cr.amount_agorot),'parent_credit','זיכוי',cr.parent_uid,true
         FROM bereshit_farm.parent_credits cr WHERE cr.related_charge_id=c.id
     ) l LEFT JOIN bereshit_farm.children k ON k.child_uuid=l.child_id AND k.parent_uid=p.parent_uid
     WHERE l.amt IS DISTINCT FROM 0),'[]'::jsonb),
    'payments',(SELECT jsonb_agg(jsonb_build_object('id',q.id,'parent',q.parent_uid,'amount',q.amount*100,
       'method',q.method) ORDER BY q.id) FROM bereshit_farm.payments q WHERE q.charge_id=c.id),
    'docs',coalesce((SELECT jsonb_agg(jsonb_build_object('id',i.id,'payment',i.payment_id,'child',i.child_id,
       'parent',i.parent_uid,'charge',i.charge_id,'amount',i.amount_agorot,'status',i.status,
       'document',i.document_id,'number',i.document_number,'key',i.retrieval_key,
        'hasFile',EXISTS(SELECT FROM storage.objects o WHERE o.bucket_id='payments-invoices'
         AND o.bucket_id=i.invoice_storage_bucket AND o.name=i.invoice_storage_path AND o.name LIKE 'bereshit\_farm/%'),
       'bucket',i.invoice_storage_bucket,'path',i.invoice_storage_path,'url',i.invoice_url)
       ORDER BY i.id) FROM bereshit_farm.payment_invoices i
       WHERE i.payment_id=p.id OR i.charge_id=c.id),'[]'::jsonb),
    'slots',coalesce((SELECT jsonb_agg(to_jsonb(s) ORDER BY s.payment_id,s.child_id)
       FROM bereshit_billing_private.invoice_slot s WHERE s.charge_id=c.id OR s.payment_id=p.id),'[]'::jsonb))
 FROM bereshit_farm.payments p LEFT JOIN bereshit_farm.charges c ON c.id=p.charge_id AND c.parent_uid=p.parent_uid
 WHERE p.id=pid
$snapshot16$;

CREATE FUNCTION bereshit_farm.invoice_context(p_actor text,p_ids uuid[])
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='3s' AS $context16$
DECLARE reviewer boolean:=bereshit_billing_private.invoice_staff(p_actor);
BEGIN
 IF cardinality(p_ids) NOT BETWEEN 1 AND 50 THEN RAISE invalid_parameter_value; END IF;
 RETURN (SELECT coalesce(jsonb_agg(x||jsonb_build_object('version',md5(x::text),'reviewer',reviewer)),'[]'::jsonb)
    FROM (SELECT bereshit_billing_private.invoice_snapshot(pid) x FROM unnest(p_ids) pid OFFSET 0) snapshots
    WHERE x IS NOT NULL);
END $context16$;

CREATE FUNCTION bereshit_farm.invoice_transition(p_actor text,p_payment uuid,p_version text,p_op text,p_child uuid,p_data jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='4s' AS $transition16$
DECLARE
 reviewer boolean:=bereshit_billing_private.invoice_staff(p_actor);
 p bereshit_farm.payments;
 s bereshit_billing_private.invoice_slot;
 snap jsonb;
 part record;
 parts jsonb:=p_data->'parts';
 evidence text:=nullif(btrim(p_data->>'evidence'),'');
 doc text:=nullif(p_data->>'document','');
 existing bereshit_farm.payment_invoices;
 total bigint;
 terminal_name text:=nullif(btrim(p_data->>'terminal'),'');
BEGIN
 SELECT * INTO STRICT p FROM bereshit_farm.payments WHERE id=p_payment FOR UPDATE;
 PERFORM pg_advisory_xact_lock(hashtextextended('bereshit:invoice:'||p.charge_id,0));
 PERFORM 1 FROM bereshit_farm.charges WHERE id=p.charge_id AND parent_uid=p.parent_uid AND currency='ILS' FOR SHARE;
 IF NOT FOUND OR p.amount IS NULL OR p.amount<=0 OR p.amount*100<>trunc(p.amount*100) THEN RAISE invalid_parameter_value; END IF;
 SELECT * INTO s FROM bereshit_billing_private.invoice_slot WHERE payment_id=p_payment AND child_id=p_child FOR UPDATE;
 snap:=bereshit_billing_private.invoice_snapshot(p_payment);
 -- A real receipt must remain recordable even if the source has since changed.
 IF p_op IS DISTINCT FROM 'issued' AND md5(snap::text) IS DISTINCT FROM p_version
 THEN RAISE EXCEPTION 'Invoice state changed' USING ERRCODE='P2601'; END IF;
 IF p_op IN ('link','clear','allocate') THEN
   IF NOT reviewer THEN RAISE insufficient_privilege; END IF;
   IF p_data->>'confirmed' IS DISTINCT FROM 'true' OR evidence IS NULL
     OR evidence !~ '^[A-Za-z0-9][A-Za-z0-9./_-]{2,47}$' OR evidence ~ '[0-9]{12}'
   THEN RAISE invalid_parameter_value; END IF;
 END IF;
 IF p_op IN ('claim','link','clear','allocate') THEN
   IF jsonb_typeof(parts) IS DISTINCT FROM 'array' OR jsonb_array_length(parts) NOT BETWEEN 1 AND 100
      OR terminal_name IS NULL THEN RAISE invalid_parameter_value; END IF;
   SELECT sum(amount) INTO total FROM jsonb_to_recordset(parts) AS t(child uuid,amount int);
   IF total IS DISTINCT FROM p.amount*100 OR NOT EXISTS(SELECT FROM jsonb_to_recordset(parts) AS t(child uuid,amount int) WHERE child=p_child)
     OR (SELECT count(DISTINCT child) FROM jsonb_to_recordset(parts) AS t(child uuid,amount int))<>jsonb_array_length(parts)
     OR EXISTS(SELECT FROM bereshit_farm.payment_invoices i WHERE i.payment_id=p.id AND
       (i.parent_uid IS DISTINCT FROM p.parent_uid OR i.charge_id IS DISTINCT FROM p.charge_id OR i.status::text IS DISTINCT FROM 'ready'
        OR NOT EXISTS(SELECT FROM jsonb_to_recordset(parts) AS t(child uuid,amount int) WHERE child=i.child_id AND amount=i.amount_agorot)))
     OR EXISTS(SELECT FROM bereshit_billing_private.invoice_slot j WHERE j.payment_id=p.id AND NOT EXISTS(
         SELECT FROM jsonb_to_recordset(parts) AS t(child uuid,amount int) WHERE t.child=j.child_id AND t.amount=j.agorot))
   THEN RAISE EXCEPTION 'Invoice allocation mismatch'; END IF;
   FOR part IN SELECT * FROM jsonb_to_recordset(parts) AS t(child uuid,amount int) LOOP
     IF part.amount IS NULL OR part.amount<=0 OR NOT EXISTS(SELECT FROM bereshit_farm.children k
        WHERE k.child_uuid=part.child AND k.parent_uid=p.parent_uid) THEN RAISE invalid_parameter_value; END IF;
     IF NOT EXISTS(SELECT FROM bereshit_farm.payment_invoices i WHERE i.payment_id=p.id AND i.child_id=part.child) THEN
       INSERT INTO bereshit_billing_private.invoice_slot(payment_id,child_id,parent_uid,charge_id,agorot,state,terminal)
        VALUES(p.id,part.child,p.parent_uid,p.charge_id,part.amount,'planned',terminal_name)
        ON CONFLICT(payment_id,child_id) DO NOTHING;
     END IF;
   END LOOP;
   SELECT * INTO STRICT s FROM bereshit_billing_private.invoice_slot WHERE payment_id=p.id AND child_id=p_child FOR UPDATE;
   IF s.terminal<>terminal_name OR s.state IN ('issued','ready','mismatch')
     OR EXISTS(SELECT FROM bereshit_farm.payment_invoices i WHERE i.payment_id=p.id AND i.child_id=p_child)
   THEN RAISE EXCEPTION 'Existing document or terminal mismatch'; END IF;
   IF p_op='claim' THEN
     IF s.state NOT IN ('planned','cleared') OR EXISTS(SELECT FROM bereshit_billing_private.invoice_slot j
        WHERE j.payment_id=p.id AND j.state IN ('sending','issued','mismatch'))
       OR (s.state<>'cleared' AND (snap->>'legacy')::boolean)
     THEN RAISE EXCEPTION 'Invoice pending reconciliation'; END IF;
     UPDATE bereshit_billing_private.invoice_slot SET state='sending',attempt=gen_random_uuid(),
       sent_at=clock_timestamp(),updated_at=clock_timestamp()
       WHERE slot_id=s.slot_id RETURNING * INTO s;
   ELSIF p_op='clear' THEN
     IF s.state='sending' AND s.sent_at>clock_timestamp()-interval '10 minutes'
     THEN RAISE EXCEPTION 'Active invoice attempt'; END IF;
     UPDATE bereshit_billing_private.invoice_slot SET state='cleared',updated_at=clock_timestamp()
      WHERE slot_id=s.slot_id RETURNING * INTO s;
   END IF;
 END IF;
 IF p_op IN ('issued','link') THEN
   IF s.slot_id IS NULL OR s.terminal IS DISTINCT FROM terminal_name OR doc IS NULL OR doc !~ '^[1-9][0-9]{0,17}$'
      OR (p_op='link' AND (p_data->>'amount')::bigint IS DISTINCT FROM s.agorot)
      OR (p_op='issued' AND (s.state<>'sending' OR s.attempt IS DISTINCT FROM (p_data->>'attempt')::uuid))
      OR (p_op='link' AND s.state='sending' AND s.sent_at>clock_timestamp()-interval '10 minutes')
      OR EXISTS(SELECT FROM bereshit_farm.payment_invoices WHERE document_id::text=doc)
   THEN RAISE EXCEPTION 'Conflicting document or attempt'; END IF;
   UPDATE bereshit_billing_private.invoice_slot SET state=CASE WHEN (p_data->>'amount')::bigint=s.agorot THEN 'issued' ELSE 'mismatch' END,
     reported_agorot=(p_data->>'amount')::bigint,updated_at=clock_timestamp(),
     document_id=doc,document_number=p_data->>'number',retrieval_key=p_data->>'key'
     WHERE slot_id=s.slot_id RETURNING * INTO s;
 ELSIF p_op='archive' THEN
   IF doc IS NULL OR nullif(p_data->>'path','') IS NULL OR nullif(p_data->>'url','') IS NULL
      OR (p_data->>'bucket') IS DISTINCT FROM 'payments-invoices'
   THEN RAISE invalid_parameter_value; END IF;
   SELECT * INTO existing FROM bereshit_farm.payment_invoices WHERE payment_id=p.id AND child_id=p_child FOR UPDATE;
   IF FOUND THEN
     IF existing.document_id::text IS DISTINCT FROM doc OR existing.charge_id<>p.charge_id
       OR existing.status::text IS DISTINCT FROM 'ready' OR existing.amount_agorot IS DISTINCT FROM (p_data->>'amount')::int
       OR existing.parent_uid IS DISTINCT FROM p.parent_uid THEN RAISE invalid_parameter_value; END IF;
     IF s.slot_id IS NULL THEN
       INSERT INTO bereshit_billing_private.invoice_slot(payment_id,child_id,charge_id,parent_uid,agorot,
        state,terminal,document_id,document_number,retrieval_key)
       VALUES(p.id,p_child,p.charge_id,p.parent_uid,existing.amount_agorot,'ready',terminal_name,doc,
         existing.document_number,existing.retrieval_key) RETURNING * INTO s;
     END IF;
     UPDATE bereshit_farm.payment_invoices SET invoice_storage_bucket=p_data->>'bucket',
       invoice_storage_path=p_data->>'path',invoice_url=p_data->>'url' WHERE id=existing.id;
   ELSE
     IF s.state IS DISTINCT FROM 'issued' OR s.document_id IS DISTINCT FROM doc
        OR s.agorot IS DISTINCT FROM (p_data->>'amount')::int OR s.terminal IS DISTINCT FROM terminal_name
        OR EXISTS(SELECT FROM bereshit_farm.payment_invoices WHERE document_id::text=doc)
     THEN RAISE EXCEPTION 'Receipt not recorded'; END IF;
     INSERT INTO bereshit_farm.payment_invoices(payment_id,charge_id,parent_uid,child_id,document_id,document_number,
       retrieval_key,tranzila_pdf_url,invoice_url,invoice_storage_bucket,invoice_storage_path,amount_agorot,status)
     VALUES(p.id,p.charge_id,p.parent_uid,p_child,doc,s.document_number,s.retrieval_key,
        'https://my.tranzila.com/api/get_financial_document/'||s.retrieval_key,p_data->>'url',
        p_data->>'bucket',p_data->>'path',s.agorot,'ready');
   END IF;
   IF s.document_id IS DISTINCT FROM doc OR s.terminal IS DISTINCT FROM terminal_name THEN RAISE invalid_parameter_value; END IF;
   UPDATE bereshit_billing_private.invoice_slot SET state='ready',updated_at=clock_timestamp() WHERE slot_id=s.slot_id;
   SELECT sum(amount_agorot) INTO total FROM bereshit_farm.payment_invoices WHERE payment_id=p.id;
   IF total>p.amount*100 OR EXISTS(SELECT FROM bereshit_farm.payment_invoices WHERE payment_id=p.id
         GROUP BY child_id HAVING count(*)>1)
   THEN RAISE EXCEPTION 'Duplicate or excess document'; END IF;
   IF total=p.amount*100 AND NOT EXISTS(SELECT FROM bereshit_farm.payment_invoices i WHERE i.payment_id=p.id
       AND (i.invoice_url IS NULL OR NOT EXISTS(SELECT FROM storage.objects o
        WHERE o.bucket_id=i.invoice_storage_bucket AND o.name=i.invoice_storage_path)))
     AND NOT EXISTS(SELECT FROM bereshit_billing_private.invoice_slot j
       WHERE j.payment_id=p.id AND j.state<>'ready')
   THEN UPDATE bereshit_farm.payments SET invoice_status='ready',invoice_updated_at=clock_timestamp() WHERE id=p.id; END IF;
 ELSIF p_op IS NULL OR p_op NOT IN ('claim','clear','allocate') THEN RAISE invalid_parameter_value;
 END IF;
 INSERT INTO bereshit_billing_private.invoice_event(actor,payment_id,child_id,slot_id,attempt,action,amount_agorot,
    document_id,evidence,plan,revision)
 VALUES(p_actor,p.id,p_child,s.slot_id,s.attempt,p_op,s.agorot,s.document_id,evidence,parts,p_version);
 RETURN jsonb_build_object('slot',s.slot_id,'attempt',s.attempt,'action',p_op);
END $transition16$;
REVOKE ALL ON FUNCTION bereshit_billing_private.invoice_staff(text),bereshit_billing_private.invoice_snapshot(uuid),
 bereshit_farm.invoice_context(text,uuid[]),bereshit_farm.invoice_transition(text,uuid,text,text,uuid,jsonb)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION bereshit_farm.invoice_context(text,uuid[]),
 bereshit_farm.invoice_transition(text,uuid,text,text,uuid,jsonb) TO service_role;
NOTIFY pgrst,'reload schema';
COMMIT;
