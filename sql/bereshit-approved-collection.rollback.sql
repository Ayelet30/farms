-- Install after monthly billing 17. No changes to existing charges or corrections.
BEGIN;
SET LOCAL lock_timeout='3s';
SET LOCAL search_path=pg_catalog,pg_temp;

CREATE TABLE IF NOT EXISTS bereshit_billing_private.collection_attempt (
  attempt_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  approval_id uuid NOT NULL,
  subject text NOT NULL, tenant text NOT NULL, parent_uid text NOT NULL, charge_id uuid NOT NULL,
  expected integer NOT NULL CHECK(expected>0), source_status text NOT NULL, view_status text NOT NULL,
  method text NOT NULL CHECK(method IN ('credit_card','cash','check','bank_transfer')),
  approved_at timestamptz NOT NULL DEFAULT now(),
  state text NOT NULL DEFAULT 'approved' CHECK(state IN ('approved','invalidated','processing','uncertain','paid','declined')),
  started_at timestamptz, finished_at timestamptz, payment_id uuid, provider_id text,
  UNIQUE(approval_id,charge_id)
);
REVOKE ALL ON bereshit_billing_private.collection_attempt FROM PUBLIC,anon,authenticated,service_role;
CREATE INDEX IF NOT EXISTS collection_approved_by_charge
 ON bereshit_billing_private.collection_attempt(charge_id) WHERE state='approved';
CREATE UNIQUE INDEX IF NOT EXISTS collection_one_live_charge
 ON bereshit_billing_private.collection_attempt(charge_id) WHERE state IN ('processing','uncertain');
CREATE UNIQUE INDEX IF NOT EXISTS collection_one_provider_payment
 ON bereshit_billing_private.collection_attempt(provider_id) WHERE provider_id IS NOT NULL;

-- Authoritative status and balance, including any prior credits and partial payments.
CREATE OR REPLACE FUNCTION bereshit_billing_private.check_collection(a bereshit_billing_private.collection_attempt)
RETURNS void LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp AS $check$
BEGIN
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

-- Called with the secretary JWT only after the final confirmation. All or none.
CREATE OR REPLACE FUNCTION bereshit_farm.approve_collection(p_rows jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $approve$
DECLARE
 claims jsonb:=current_setting('request.jwt.claims',true)::jsonb;
 batch uuid:=gen_random_uuid();
 result jsonb;
 a bereshit_billing_private.collection_attempt;
BEGIN
 PERFORM bereshit_billing_private.check_secretary();
 IF jsonb_typeof(p_rows) IS DISTINCT FROM 'array' OR jsonb_array_length(p_rows) NOT BETWEEN 1 AND 2000
 THEN RAISE EXCEPTION 'Invalid collection'; END IF;
 FOR a IN
   INSERT INTO bereshit_billing_private.collection_attempt
    (approval_id,subject,tenant,parent_uid,charge_id,expected,source_status,view_status,method)
   SELECT batch,claims->>'sub',claims->>'tenant_id',r."parentUid",r."chargeId",r."expectedRemainingAgorot",
          r."sourceStatus",r."viewStatus",r."paymentMethod"
   FROM jsonb_to_recordset(p_rows) AS r("parentUid" text,"chargeId" uuid,"expectedRemainingAgorot" integer,
     "sourceStatus" text,"viewStatus" text,"paymentMethod" text)
   RETURNING *
 LOOP
   PERFORM bereshit_billing_private.check_collection(a);
   IF EXISTS(SELECT FROM bereshit_billing_private.payment_in_progress WHERE parent_uid=a.parent_uid)
   THEN RAISE EXCEPTION 'Payment pending reconciliation'; END IF;
 END LOOP;
 SELECT jsonb_agg(jsonb_build_object('attemptId',attempt_id,'chargeId',charge_id,'parentUid',parent_uid,
    'expectedRemainingAgorot',expected,'paymentMethod',method,'sourceStatus',source_status,'viewStatus',view_status))
 INTO result FROM bereshit_billing_private.collection_attempt WHERE approval_id=batch;
 RETURN jsonb_build_object('approvalId',batch,'rows',result);
END;
$approve$;

-- Protect the approved balance even when another writer uses an older RPC.
CREATE OR REPLACE FUNCTION bereshit_billing_private.protect_collection()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='2s' AS $protect$
DECLARE cid uuid;
BEGIN
 FOR cid IN SELECT DISTINCT v FROM unnest(ARRAY[
   CASE WHEN TG_OP<>'INSERT' THEN (to_jsonb(OLD)->>TG_ARGV[0])::uuid END,
   CASE WHEN TG_OP<>'DELETE' THEN (to_jsonb(NEW)->>TG_ARGV[0])::uuid END
 ]) v WHERE v IS NOT NULL ORDER BY v
 LOOP
   PERFORM pg_advisory_xact_lock(hashtextextended('collection:'||cid,0));
   IF EXISTS(SELECT FROM bereshit_billing_private.collection_attempt
      WHERE charge_id=cid AND state IN ('processing','uncertain'))
   THEN RAISE EXCEPTION 'Payment pending reconciliation'; END IF;
   -- An approved ticket must not become usable again if the old amount returns.
   UPDATE bereshit_billing_private.collection_attempt SET state='invalidated',finished_at=clock_timestamp()
     WHERE charge_id=cid AND state='approved';
 END LOOP;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END;
$protect$;
DO $triggers$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['charges','payments','parent_credits','charge_items','lesson_billing_items']
 LOOP
  EXECUTE format('CREATE OR REPLACE TRIGGER protect_collection BEFORE INSERT OR UPDATE OR DELETE ON bereshit_farm.%I
    FOR EACH ROW EXECUTE FUNCTION bereshit_billing_private.protect_collection(%L)',t,
   CASE t WHEN 'charges' THEN 'id' WHEN 'parent_credits' THEN 'related_charge_id' ELSE 'charge_id' END);
 END LOOP;
END;
$triggers$;

-- v17 rejects unreviewed triggers. Recognize only the exact private guard installed above.
DO $compat$
DECLARE
 body text := pg_get_functiondef('bereshit_farm.reconcile_parent_month(text,date,text,text,boolean)'::regprocedure);
 needle text := 'WHERE NOT g.tgisinternal AND g.tgenabled<>''D'' AND (g.tgtype::int & 28)<>0';
 reviewed text := $predicate$
       AND NOT (g.tgname='protect_collection' AND g.tgtype=31 AND g.tgenabled='O'
          AND g.tgfoid='bereshit_billing_private.protect_collection()'::regprocedure
          AND g.tgqual IS NULL AND g.tgnargs=1
          AND ((g.tgrelid='bereshit_farm.charges'::regclass AND g.tgargs=decode('696400','hex'))
            OR (g.tgrelid IN ('bereshit_farm.charge_items'::regclass,'bereshit_farm.lesson_billing_items'::regclass)
                AND g.tgargs=decode('6368617267655f696400','hex'))))$predicate$;
BEGIN
 IF strpos(body,needle||reviewed)>0 THEN RETURN; END IF;
 IF strpos(body,needle)=0 OR strpos(body,'Review billing triggers before simulating changes')=0
    OR strpos(body,'protect_collection')>0
 THEN RAISE EXCEPTION 'Expected v17 trigger review guard'; END IF;
 EXECUTE replace(body,needle,needle||reviewed);
END;
$compat$;

CREATE OR REPLACE FUNCTION bereshit_farm.claim_collection(
 p_approval uuid,p_attempt uuid,p_subject text,p_tenant text,p_parent text,p_charge uuid,p_amount integer,p_method text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='2s' AS $claim$
DECLARE a bereshit_billing_private.collection_attempt;
BEGIN
 IF current_setting('role',true) IS DISTINCT FROM 'service_role' THEN RAISE insufficient_privilege; END IF;
 PERFORM 1 FROM public.farms f JOIN public.tenant_users u ON u.tenant_id=f.id
  WHERE f.schema_name='bereshit_farm' AND f.id::text=p_tenant AND u.uid::text=p_subject
    AND u.is_active AND u.role_in_tenant::text='secretary' FOR SHARE OF f,u;
 IF NOT FOUND THEN RAISE insufficient_privilege; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('collection:'||p_charge,0));
 SELECT * INTO a FROM bereshit_billing_private.collection_attempt
  WHERE approval_id=p_approval AND attempt_id=p_attempt AND subject=p_subject AND tenant=p_tenant
    AND parent_uid=p_parent AND charge_id=p_charge AND expected=p_amount AND method=p_method
    AND state='approved' AND approved_at>clock_timestamp()-interval '30 minutes' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Invalid, expired or consumed approval' USING ERRCODE='P2502'; END IF;
 PERFORM bereshit_billing_private.lock_family(p_parent);
 PERFORM bereshit_billing_private.check_collection(a);
 INSERT INTO bereshit_billing_private.payment_in_progress(parent_uid,charge_id,request_id)
 VALUES(p_parent,p_charge,p_attempt);
 UPDATE bereshit_billing_private.collection_attempt SET state='processing',started_at=clock_timestamp()
 WHERE attempt_id=p_attempt;
 RETURN p_attempt;
END;
$claim$;

-- No automatic expiry for an attempted charge. A crash leaves it blocked.
CREATE OR REPLACE FUNCTION bereshit_farm.finish_collection(
 p_attempt uuid,p_outcome text,p_provider text DEFAULT NULL,p_profile uuid DEFAULT NULL,
 p_note text DEFAULT NULL,p_invoice boolean DEFAULT false)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='2s' AS $finish$
DECLARE a bereshit_billing_private.collection_attempt; pid uuid;
 pm bereshit_farm.payments.payment_method%TYPE;
BEGIN
 IF current_setting('role',true) IS DISTINCT FROM 'service_role' THEN RAISE insufficient_privilege; END IF;
 SELECT * INTO STRICT a FROM bereshit_billing_private.collection_attempt
 WHERE attempt_id=p_attempt AND state='processing' FOR UPDATE;
 IF p_outcome='uncertain' THEN
   UPDATE bereshit_billing_private.collection_attempt SET state='uncertain' WHERE attempt_id=p_attempt;
   RETURN p_attempt;
 END IF;
 IF p_outcome IS NULL OR p_outcome NOT IN ('paid','declined')
   OR (p_outcome='declined' AND a.method<>'credit_card')
   OR (p_outcome='paid' AND a.method='credit_card' AND (nullif(btrim(p_provider),'') IS NULL OR p_profile IS NULL))
 THEN RAISE EXCEPTION 'Invalid payment outcome'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('collection:'||a.charge_id,0));
 PERFORM bereshit_billing_private.check_collection(a);
 DELETE FROM bereshit_billing_private.payment_in_progress
   WHERE parent_uid=a.parent_uid AND charge_id=a.charge_id AND request_id=p_attempt;
 IF NOT FOUND THEN RAISE EXCEPTION 'Missing payment reservation'; END IF;
 UPDATE bereshit_billing_private.collection_attempt SET state=p_outcome,finished_at=clock_timestamp(),provider_id=p_provider
   WHERE attempt_id=p_attempt;
 IF p_outcome='declined' THEN
   UPDATE bereshit_farm.charges SET status='failed',failure_reason=p_note,updated_at=now() WHERE id=a.charge_id;
   RETURN p_attempt;
 END IF;
 UPDATE bereshit_farm.charges SET status='paid',provider_id=p_provider,profile_id=p_profile,
    failure_reason=NULL,updated_at=now() WHERE id=a.charge_id;
 IF a.method='credit_card' THEN
   INSERT INTO bereshit_farm.payments(parent_uid,amount,date,method,payment_method,payment_profile_id,charge_id)
   VALUES(a.parent_uid,a.expected/100.0,(now() AT TIME ZONE 'Asia/Jerusalem')::date,'charge','credit_card',p_profile,a.charge_id)
   RETURNING id INTO pid;
 ELSE
   pm:=a.method;
   INSERT INTO bereshit_farm.payments(parent_uid,amount,date,method,payment_method,charge_id,office_note,invoice_status)
   VALUES(a.parent_uid,a.expected/100.0,(now() AT TIME ZONE 'Asia/Jerusalem')::date,a.method,
      pm,a.charge_id,p_note,CASE WHEN p_invoice THEN 'pending' ELSE 'none' END)
   RETURNING id INTO pid;
 END IF;
 IF pid IS NULL OR NOT EXISTS(SELECT FROM bereshit_farm.charges WHERE id=a.charge_id AND status='paid')
    OR (SELECT remaining_agorot FROM bereshit_farm.v_parent_charges WHERE id=a.charge_id) IS DISTINCT FROM 0
 THEN RAISE EXCEPTION 'Payment balance mismatch'; END IF;
 UPDATE bereshit_billing_private.collection_attempt SET payment_id=pid WHERE attempt_id=p_attempt;
 RETURN pid;
END;
$finish$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA bereshit_billing_private FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION bereshit_farm.approve_collection(jsonb),
 bereshit_farm.claim_collection(uuid,uuid,text,text,text,uuid,integer,text),
 bereshit_farm.finish_collection(uuid,text,text,uuid,text,boolean) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION bereshit_farm.approve_collection(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION bereshit_farm.claim_collection(uuid,uuid,text,text,text,uuid,integer,text),
 bereshit_farm.finish_collection(uuid,text,text,uuid,text,boolean) TO service_role;
NOTIFY pgrst,'reload schema';
ROLLBACK;
