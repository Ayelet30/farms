-- Bereshit only, after 14. No existing attempts, reservations or payments are changed.
BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL lock_timeout='3s';
LOCK TABLE bereshit_billing_private.collection_attempt,bereshit_billing_private.payment_in_progress IN SHARE MODE;
DO $release$
BEGIN
 IF EXISTS (SELECT FROM bereshit_billing_private.payment_in_progress)
    OR EXISTS (SELECT FROM bereshit_billing_private.collection_attempt WHERE state IN ('processing','uncertain'))
    OR to_regclass('bereshit_billing_private.closing_transfer') IS NULL
    OR (SELECT md5(translate(prosrc,chr(13),'')) FROM pg_proc WHERE oid=
     'bereshit_billing_private.check_collection(bereshit_billing_private.collection_attempt)'::regprocedure)
        IS DISTINCT FROM '8a367ba5db5bf28981505ad9623c9dad'
    OR (SELECT md5(translate(prosrc,chr(13),'')) FROM pg_proc WHERE oid=
      'bereshit_farm.finish_collection(uuid,text,text,uuid,text,boolean)'::regprocedure)
        IS DISTINCT FROM 'd74c50d5012e3f56bdc558ce9c6babc9'
 THEN RAISE EXCEPTION 'Expected idle Bereshit release 14 with reviewed overrides'; END IF;
END $release$;

-- DBA-managed opt-in. Staff cannot grant themselves permission.
CREATE TABLE bereshit_billing_private.collection_reviewers (
  subject text PRIMARY KEY CHECK (btrim(subject)<>''),
  granted_at timestamptz NOT NULL DEFAULT clock_timestamp(), granted_by text NOT NULL DEFAULT current_user
);
CREATE TABLE bereshit_billing_private.card_hold (
  attempt_id uuid PRIMARY KEY REFERENCES bereshit_billing_private.collection_attempt(attempt_id),
  stage text NOT NULL CHECK (stage IN ('send','timeout','response','save_paid','save_decline')),
  processor_code text CHECK(processor_code ~ '^[0-9]{3}$'),
  provider_id text CHECK(provider_id ~ '^[1-9][0-9]{0,10}$'),
  profile_id uuid NOT NULL, held_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE bereshit_billing_private.collection_review_log (
  attempt_id uuid NOT NULL REFERENCES bereshit_billing_private.collection_attempt(attempt_id),
  revision int NOT NULL CHECK(revision>0), PRIMARY KEY(attempt_id,revision),
  charge_id uuid NOT NULL, parent_uid text NOT NULL, amount_agorot int NOT NULL,
  actor text NOT NULL, reviewed_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  outcome text NOT NULL CHECK(outcome IN ('investigating','paid','not_charged')),
  evidence text NOT NULL, provider_id text, payment_id uuid UNIQUE,
  original_attempt jsonb NOT NULL, original_lock jsonb NOT NULL,
  CHECK((outcome='paid')=(payment_id IS NOT NULL))
);
CREATE UNIQUE INDEX collection_review_final ON bereshit_billing_private.collection_review_log(attempt_id)
 WHERE outcome<>'investigating';
REVOKE ALL ON bereshit_billing_private.collection_reviewers,bereshit_billing_private.card_hold,
 bereshit_billing_private.collection_review_log FROM PUBLIC,anon,authenticated,service_role;

-- Capture only an internal profile key and bounded result fields. No token or raw gateway response.
CREATE FUNCTION bereshit_farm.hold_card_collection(p_attempt uuid,p_profile uuid,p_stage text,p_code text,p_provider text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='3s' AS $hold$
BEGIN
 IF current_setting('role',true) IS DISTINCT FROM 'service_role' THEN RAISE insufficient_privilege; END IF;
 PERFORM 1 FROM bereshit_billing_private.collection_attempt a
   JOIN bereshit_billing_private.payment_in_progress r
    ON r.request_id=a.attempt_id AND r.parent_uid=a.parent_uid AND r.charge_id=a.charge_id
   JOIN bereshit_farm.payment_profiles p ON p.id=p_profile AND p.parent_uid=a.parent_uid
   WHERE a.attempt_id=p_attempt AND a.state='processing' AND a.method='credit_card'
   FOR UPDATE OF a,r;
 IF NOT FOUND THEN RAISE EXCEPTION 'Missing active card reservation'; END IF;
 INSERT INTO bereshit_billing_private.card_hold(attempt_id,stage,processor_code,provider_id,profile_id)
 VALUES(p_attempt,p_stage,p_code,p_provider,p_profile);
 RETURN bereshit_farm.finish_collection(p_attempt,'uncertain');
END $hold$;
REVOKE ALL ON FUNCTION bereshit_farm.hold_card_collection(uuid,uuid,text,text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION bereshit_farm.hold_card_collection(uuid,uuid,text,text,text) TO service_role;

CREATE FUNCTION bereshit_farm.can_review_collections()
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $allowed$
BEGIN
 PERFORM bereshit_billing_private.check_secretary();
 PERFORM 1 FROM bereshit_billing_private.collection_reviewers
   WHERE subject=current_setting('request.jwt.claims')::jsonb->>'sub' FOR SHARE;
 RETURN FOUND;
END $allowed$;

CREATE FUNCTION bereshit_farm.collection_review_queue()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $queue$
BEGIN
 IF NOT bereshit_farm.can_review_collections() THEN RAISE insufficient_privilege; END IF;
 RETURN (SELECT coalesce(jsonb_agg(jsonb_build_object(
    'attemptId',a.attempt_id,'chargeId',a.charge_id,'amountAgorot',a.expected,
    'parentName',concat_ws(' ',p.first_name,p.last_name),
    'started',to_char(a.started_at AT TIME ZONE 'Asia/Jerusalem','DD.MM.YYYY HH24:MI:SS'),
    'processorCode',h.processor_code,'transactionId',h.provider_id,'stage',h.stage,
    'history',coalesce(history.actions,'[]'::jsonb)
   ) ORDER BY a.started_at,a.attempt_id),'[]'::jsonb)
   FROM bereshit_billing_private.collection_attempt a
   JOIN bereshit_farm.parents p ON p.uid=a.parent_uid
   LEFT JOIN bereshit_billing_private.card_hold h ON h.attempt_id=a.attempt_id
   LEFT JOIN LATERAL (SELECT jsonb_agg(jsonb_build_object('reference',l.evidence,
     'at',to_char(l.reviewed_at AT TIME ZONE 'Asia/Jerusalem','DD.MM.YYYY HH24:MI')) ORDER BY revision)
       AS actions FROM bereshit_billing_private.collection_review_log l WHERE l.attempt_id=a.attempt_id) history ON true
   WHERE a.tenant=current_setting('request.jwt.claims')::jsonb->>'tenant_id'
     AND a.state='uncertain' AND a.method='credit_card');
END $queue$;

CREATE FUNCTION bereshit_farm.resolve_card_collection(
 p_attempt uuid,p_charge uuid,p_amount integer,p_revision integer,p_outcome text,
 p_evidence text,p_provider text,p_confirmed boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='3s' AS $resolve$
DECLARE
 a bereshit_billing_private.collection_attempt;
 guard_row bereshit_billing_private.collection_attempt;
 r bereshit_billing_private.payment_in_progress;
 h bereshit_billing_private.card_hold;
 claims jsonb:=current_setting('request.jwt.claims',true)::jsonb;
 pid uuid;
 idx text:=nullif(btrim(p_provider),'');
 ref text:=btrim(p_evidence);
BEGIN
 IF NOT bereshit_farm.can_review_collections() THEN RAISE insufficient_privilege; END IF;
 IF p_confirmed IS DISTINCT FROM true OR p_outcome IS NULL OR p_outcome NOT IN ('paid','not_charged','investigating')
    OR ref IS NULL OR ref !~ '^[A-Za-z0-9][A-Za-z0-9./_-]{2,47}$' OR ref ~ '[0-9]{12}'
    OR (idx IS NOT NULL AND idx !~ '^[1-9][0-9]{0,10}$')
    OR (p_outcome='paid' AND idx IS NULL) OR (p_outcome='investigating' AND idx IS NOT NULL)
 THEN RAISE EXCEPTION 'Invalid evidence or missing confirmation' USING ERRCODE='22023'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('collection:'||p_charge,0));
 SELECT * INTO a FROM bereshit_billing_private.collection_attempt
   WHERE attempt_id=p_attempt AND charge_id=p_charge AND expected=p_amount AND method='credit_card'
     AND state='uncertain' AND tenant=claims->>'tenant_id' AND started_at IS NOT NULL
     AND finished_at IS NULL AND payment_id IS NULL AND provider_id IS NULL FOR UPDATE;
 IF NOT FOUND OR p_revision IS DISTINCT FROM (SELECT count(*)::int
      FROM bereshit_billing_private.collection_review_log WHERE attempt_id=p_attempt)
 THEN RAISE EXCEPTION 'Stale review' USING ERRCODE='P2502'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('bereshit:billing:'||a.parent_uid,0));
 SELECT * INTO STRICT r FROM bereshit_billing_private.payment_in_progress
   WHERE request_id=a.attempt_id AND charge_id=a.charge_id AND parent_uid=a.parent_uid FOR UPDATE;
 SELECT * INTO h FROM bereshit_billing_private.card_hold WHERE attempt_id=p_attempt;
 IF p_outcome<>'investigating' THEN
   IF (h.provider_id IS NOT NULL AND h.provider_id IS DISTINCT FROM idx)
      OR (p_outcome='not_charged' AND (h.stage='save_paid' OR h.processor_code='000'))
      OR (p_outcome='paid' AND (h.stage='save_decline' OR h.profile_id IS NULL OR NOT EXISTS (
        SELECT FROM bereshit_farm.payment_profiles WHERE id=h.profile_id AND parent_uid=a.parent_uid)))
   THEN RAISE EXCEPTION 'Review conflicting gateway evidence' USING ERRCODE='P2503'; END IF;
   -- Coordinate with other settlements, including legacy records without an attempt.
   LOCK TABLE bereshit_farm.payments,bereshit_farm.parent_credits,bereshit_farm.payment_invoices
     IN SHARE ROW EXCLUSIVE MODE;
   PERFORM 1 FROM bereshit_farm.charges WHERE id=a.charge_id AND parent_uid=a.parent_uid FOR UPDATE;
   IF NOT FOUND OR EXISTS(SELECT FROM bereshit_billing_private.collection_attempt b
        WHERE b.attempt_id<>a.attempt_id AND (b.provider_id=idx OR
          (b.parent_uid=a.parent_uid AND b.state IN ('processing','uncertain'))))
      OR EXISTS(SELECT FROM bereshit_billing_private.card_hold WHERE attempt_id<>p_attempt AND provider_id=idx)
      OR EXISTS(SELECT FROM bereshit_farm.charges WHERE btrim(provider_id::text)=idx)
      OR EXISTS(SELECT FROM bereshit_farm.payments p WHERE
          idx IN (to_jsonb(p)->>'provider_id',to_jsonb(p)->>'provider_transaction_id',to_jsonb(p)->>'transaction_id')
          OR (p.parent_uid=a.parent_uid AND p.charge_id IS NULL AND round(p.amount*100)=a.expected
            AND p.date=(a.started_at AT TIME ZONE 'Asia/Jerusalem')::date))
      OR EXISTS(SELECT FROM bereshit_farm.payment_invoices i WHERE i.charge_id=a.charge_id AND NOT EXISTS
         (SELECT FROM bereshit_farm.payments p WHERE p.id=i.payment_id AND p.charge_id=i.charge_id))
   THEN RAISE EXCEPTION 'Conflicting payment evidence' USING ERRCODE='P2503'; END IF;
   -- Revalidate the already claimed tuple including its original override and live reservation.
   -- No re-approval, no stored transition to processing and no provider call.
   guard_row:=a;
   guard_row.state:='processing';
   PERFORM bereshit_billing_private.check_collection(guard_row);
   UPDATE bereshit_billing_private.collection_attempt SET state=CASE WHEN p_outcome='paid' THEN 'paid' ELSE 'declined' END,
     provider_id=idx,finished_at=clock_timestamp() WHERE attempt_id=p_attempt AND state='uncertain';
   IF NOT FOUND THEN RAISE EXCEPTION 'Attempt changed'; END IF;
   DELETE FROM bereshit_billing_private.payment_in_progress WHERE request_id=p_attempt
     AND parent_uid=a.parent_uid AND charge_id=a.charge_id;
   IF NOT FOUND THEN RAISE EXCEPTION 'Missing reservation'; END IF;
   PERFORM bereshit_billing_private.lock_family(a.parent_uid);
   IF p_outcome='paid' THEN
     UPDATE bereshit_farm.charges SET status='paid',provider_id=idx,profile_id=h.profile_id,
       failure_reason=NULL,updated_at=clock_timestamp() WHERE id=a.charge_id;
     INSERT INTO bereshit_farm.payments(parent_uid,amount,date,method,payment_method,payment_profile_id,charge_id)
       VALUES(a.parent_uid,a.expected/100.0,(a.started_at AT TIME ZONE 'Asia/Jerusalem')::date,
         'charge','credit_card',h.profile_id,a.charge_id) RETURNING id INTO STRICT pid;
     UPDATE bereshit_billing_private.collection_attempt SET payment_id=pid WHERE attempt_id=p_attempt;
   ELSE
     UPDATE bereshit_farm.charges SET status='failed',failure_reason='אומת מול טרנזילה שלא בוצעה גבייה',
       updated_at=clock_timestamp() WHERE id=a.charge_id;
   END IF;
   IF NOT EXISTS(SELECT FROM bereshit_farm.v_parent_charges v JOIN bereshit_farm.charges c ON c.id=v.id
      WHERE v.id=a.charge_id AND v.parent_uid=a.parent_uid
        AND ((p_outcome='paid' AND c.status='paid' AND v.remaining_agorot=0 AND pid IS NOT NULL)
          OR (p_outcome='not_charged' AND c.status='failed' AND v.remaining_agorot=a.expected)))
   THEN RAISE EXCEPTION 'Post-resolution balance mismatch'; END IF;
 END IF;
 INSERT INTO bereshit_billing_private.collection_review_log
   (attempt_id,revision,charge_id,parent_uid,amount_agorot,actor,outcome,evidence,provider_id,payment_id,
     original_attempt,original_lock)
 VALUES(p_attempt,p_revision+1,a.charge_id,a.parent_uid,a.expected,claims->>'sub',p_outcome,ref,idx,pid,to_jsonb(a),to_jsonb(r));
 RETURN jsonb_build_object('attemptId',p_attempt,'outcome',p_outcome,'revision',p_revision+1,'paymentId',pid);
END $resolve$;

REVOKE ALL ON FUNCTION bereshit_farm.can_review_collections(),bereshit_farm.collection_review_queue(),
 bereshit_farm.resolve_card_collection(uuid,uuid,integer,integer,text,text,text,boolean) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION bereshit_farm.can_review_collections(),bereshit_farm.collection_review_queue(),
 bereshit_farm.resolve_card_collection(uuid,uuid,integer,integer,text,text,text,boolean) TO authenticated;
NOTIFY pgrst,'reload schema';
COMMIT;
