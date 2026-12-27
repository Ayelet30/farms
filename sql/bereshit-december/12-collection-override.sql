-- Bereshit only. Install after 11 outside collection. The existing service RPCs
-- keep their signatures. claim_collection still takes the charge and family locks.
BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL lock_timeout='3s';
DO $preflight$
BEGIN
  IF EXISTS (SELECT FROM (VALUES
    ('bereshit_billing_private.plan(text,date,boolean,boolean)'::regprocedure,'e9866bd7b7343796b5cf56677f6cf23f'),
    ('bereshit_billing_private.check_collection(bereshit_billing_private.collection_attempt)'::regprocedure,'3fbdb1134909775280afb5ad630fe4c3'),
    ('bereshit_billing_private.check_secretary()'::regprocedure,'7ca82d79936886d3af921ff4cd7fe4c3'),
    ('bereshit_billing_private.lock_family(text)'::regprocedure,'cda30cb004804aedbfd2d5e4395b04a3'),
    ('bereshit_billing_private.protect_collection()'::regprocedure,'67e7ea83c0ff371708a68b875470b40f'),
    ('bereshit_farm.reconcile_parent_month(text,date,text,text,boolean)'::regprocedure,'4d7a32e1a4b52d3c77308a4684c2f4bf'),
    ('bereshit_farm.preview_collection(jsonb)'::regprocedure,'8ef2e4dff3656637f727733b49a2d91d'),
    ('bereshit_farm.approve_collection(jsonb)'::regprocedure,'492c56809cbdcd8c991dcae38b5e4823'),
    ('bereshit_farm.claim_collection(uuid,uuid,text,text,text,uuid,integer,text)'::regprocedure,'885003ebc179d93f83f2a2c1ac68ee8b'),
    ('bereshit_farm.finish_collection(uuid,text,text,uuid,text,boolean)'::regprocedure,'d74c50d5012e3f56bdc558ce9c6babc9')
  ) x(fn,h) JOIN pg_proc p ON p.oid=x.fn WHERE md5(translate(p.prosrc,chr(13),''))<>x.h)
  OR EXISTS (SELECT FROM pg_proc p WHERE p.pronamespace='bereshit_farm'::regnamespace AND
    (proname='authorize_collection_override' OR (proname IN ('approve_collection','preview_collection','claim_collection','finish_collection')
      AND (NOT prosecdef OR has_function_privilege('anon',oid,'EXECUTE')
        OR has_function_privilege('authenticated',oid,'EXECUTE')<>(proname IN ('approve_collection','preview_collection'))
        OR has_function_privilege('service_role',oid,'EXECUTE')<>(proname IN ('claim_collection','finish_collection'))))))
  OR EXISTS (SELECT FROM bereshit_billing_private.payment_in_progress)
  OR EXISTS (SELECT FROM bereshit_billing_private.collection_attempt WHERE state IN ('processing','uncertain'))
  THEN RAISE EXCEPTION 'STOP: unexpected Bereshit release, grants or unresolved collection'; END IF;
END;
$preflight$;

-- Each decision is durable, even if the user later cancels the payment dialog.
-- The unique reference is consumed atomically with the final batch approval.
CREATE TABLE bereshit_billing_private.collection_override (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject text NOT NULL, tenant text NOT NULL, parent_uid text NOT NULL, charge_id uuid NOT NULL,
  expected integer NOT NULL CHECK(expected>0), source_status text NOT NULL, view_status text NOT NULL,
  original_issues jsonb NOT NULL CHECK(jsonb_array_length(original_issues)>0),
  reason text NOT NULL CHECK(reason ~ '[^[:space:]]' AND length(reason)<=1000),
  fingerprint text NOT NULL, authorized_at timestamptz NOT NULL, expires_at timestamptz NOT NULL,
  CHECK(expires_at=authorized_at+interval '10 minutes')
);
REVOKE ALL ON bereshit_billing_private.collection_override FROM PUBLIC,anon,authenticated,service_role;
ALTER TABLE bereshit_billing_private.collection_attempt ADD COLUMN override_id uuid UNIQUE
  REFERENCES bereshit_billing_private.collection_override(id);

-- Return NULL on a non-overridable condition. Never infer ownership or uniqueness
-- from an error string. Include the original and destination of each moved lesson.
CREATE FUNCTION bereshit_billing_private.override_snapshot(cid uuid, family text)
RETURNS text LANGUAGE sql STABLE SET search_path=pg_catalog,pg_temp SET timezone='UTC' AS $snapshot$
WITH lines AS MATERIALIZED (
  SELECT b.*,b.xmin::text AS revision,l.series_id
  FROM bereshit_farm.lesson_billing_items b
  LEFT JOIN bereshit_farm.lessons l ON l.id=b.lesson_id
  WHERE b.charge_id=cid
), moves AS MATERIALIZED (
  SELECT m.*,m.xmin::text AS revision FROM bereshit_farm.lesson_occurrence_changes m
  WHERE m.lesson_id IN (SELECT lesson_id FROM lines)
), slots AS MATERIALIZED (
  SELECT id,lesson_id,child_id,series_id,occur_date AS day FROM lines
  UNION
  SELECT b.id,b.lesson_id,b.child_id,b.series_id,d.day FROM lines b JOIN moves m
    ON m.lesson_id=b.lesson_id AND m.change_type='MOVE'
    AND b.occur_date IN (m.occur_date,m.new_start_datetime::date,(m.new_start_datetime AT TIME ZONE 'Asia/Jerusalem')::date)
  CROSS JOIN LATERAL (VALUES (m.occur_date),(m.new_start_datetime::date),
    ((m.new_start_datetime AT TIME ZONE 'Asia/Jerusalem')::date)) d(day)
), occurrences AS MATERIALIZED (
  SELECT o.* FROM bereshit_farm.lessons_occurrences o
  WHERE o.lesson_id IN (SELECT lesson_id FROM lines)
    AND EXISTS (SELECT FROM slots s WHERE s.lesson_id=o.lesson_id AND s.day IN (o.occur_date,o.original_occur_date))
), extras AS MATERIALIZED (
  SELECT i.*,i.xmin::text AS revision FROM bereshit_farm.charge_items i WHERE i.charge_id=cid
), paid AS MATERIALIZED (
  SELECT p.*,p.xmin::text AS revision FROM bereshit_farm.payments p WHERE p.charge_id=cid
), credits AS MATERIALIZED (
  SELECT p.*,p.xmin::text AS revision FROM bereshit_farm.parent_credits p WHERE p.related_charge_id=cid
)
SELECT encode(sha256(convert_to(jsonb_build_array(
  to_jsonb(c),c.xmin::text,to_jsonb(v),p.xmin::text,
  (SELECT jsonb_agg(to_jsonb(b) ORDER BY b.id) FROM lines b),
  (SELECT jsonb_agg(to_jsonb(i) ORDER BY i.id) FROM extras i),
  (SELECT jsonb_agg(to_jsonb(m) ORDER BY m.id) FROM moves m),
  (SELECT jsonb_agg(to_jsonb(o) ORDER BY to_jsonb(o)) FROM occurrences o),
  (SELECT jsonb_agg(jsonb_build_array(l.xmin::text,to_jsonb(l),k.xmin::text) ORDER BY l.id)
    FROM bereshit_farm.lessons l JOIN bereshit_farm.children k ON k.child_uuid=l.child_id
    WHERE l.id IN (SELECT lesson_id FROM lines)),
  (SELECT jsonb_agg(jsonb_build_array(e.xmin::text,to_jsonb(e)) ORDER BY e.id)
    FROM bereshit_farm.lesson_occurrence_exceptions e WHERE e.lesson_id IN (SELECT lesson_id FROM lines)),
  (SELECT jsonb_agg(to_jsonb(x) ORDER BY x.id) FROM paid x),
  (SELECT jsonb_agg(to_jsonb(x) ORDER BY x.id) FROM credits x)
)::text,'UTF8')),'hex')
FROM bereshit_farm.charges c JOIN bereshit_farm.v_parent_charges v ON v.id=c.id AND v.parent_uid=family
JOIN bereshit_farm.parents p ON p.uid=c.parent_uid
WHERE c.id=cid AND c.parent_uid=family AND EXISTS(SELECT FROM lines)
  AND v.remaining_agorot>0 AND v.paid_agorot>=0 AND v.credits_agorot>=0
  AND v.paid_agorot=coalesce((SELECT sum(round(amount*100)) FROM paid),0)
  AND v.credits_agorot=coalesce((SELECT sum(amount_agorot) FROM credits),0)
  AND c.amount_agorot=bereshit_farm.recalc_charge_amount(cid)
  AND NOT EXISTS (SELECT FROM paid WHERE parent_uid IS DISTINCT FROM family OR amount IS NULL OR amount<=0)
  AND NOT EXISTS (SELECT FROM credits x WHERE x.parent_uid IS DISTINCT FROM family OR x.amount_agorot IS NULL
    OR x.amount_agorot<=0 OR (x.child_id IS NOT NULL AND NOT EXISTS (
      SELECT FROM bereshit_farm.children k WHERE k.child_uuid=x.child_id AND k.parent_uid=family)))
  AND NOT EXISTS (SELECT FROM extras i WHERE i.parent_uid IS DISTINCT FROM family
    OR (i.child_id IS NOT NULL AND NOT EXISTS(SELECT FROM bereshit_farm.children k
      WHERE k.child_uuid=i.child_id AND k.parent_uid=family)))
  AND NOT EXISTS (SELECT FROM lines b WHERE b.occur_date IS NULL OR b.amount_agorot IS NULL
    OR b.quantity IS DISTINCT FROM 1 OR b.unit_price_agorot IS DISTINCT FROM b.amount_agorot
    OR NOT EXISTS (SELECT FROM bereshit_farm.lessons l JOIN bereshit_farm.children k ON k.child_uuid=l.child_id
      WHERE l.id=b.lesson_id AND l.child_id=b.child_id AND k.parent_uid=family))
  AND NOT EXISTS (SELECT FROM occurrences o JOIN lines b ON b.lesson_id=o.lesson_id
    WHERE o.child_id IS DISTINCT FROM b.child_id)
  AND NOT EXISTS (SELECT FROM occurrences GROUP BY lesson_id,occur_date HAVING count(*)>1)
  AND NOT EXISTS (SELECT FROM occurrences GROUP BY lesson_id,coalesce(original_occur_date,occur_date) HAVING count(*)>1)
  AND NOT EXISTS (SELECT FROM slots s JOIN moves m ON m.lesson_id=s.lesson_id AND m.change_type='MOVE'
    AND s.day IN (m.occur_date,m.new_start_datetime::date)
    GROUP BY s.id HAVING count(DISTINCT m.id)>1)
  AND NOT EXISTS (SELECT FROM slots s JOIN bereshit_farm.lesson_billing_items b ON b.occur_date=s.day
    LEFT JOIN bereshit_farm.lessons l ON l.id=b.lesson_id
    WHERE b.id<>s.id AND (b.lesson_id=s.lesson_id OR (l.series_id=s.series_id AND b.child_id=s.child_id)))
  AND NOT EXISTS (SELECT FROM slots s JOIN occurrences o ON o.lesson_id=s.lesson_id
    AND s.day IN (o.occur_date,o.original_occur_date)
    JOIN bereshit_farm.lesson_billing_items b ON b.lesson_id=o.lesson_id
      AND b.occur_date IN (o.occur_date,o.original_occur_date) AND b.id<>s.id)
  AND NOT EXISTS (SELECT FROM slots s JOIN bereshit_farm.charge_items i
    ON i.source_id=s.id OR (i.related_lesson_id=s.lesson_id AND (i.item_date IS NULL OR i.item_date=s.day)))
  AND NOT EXISTS (SELECT FROM bereshit_farm.charges h CROSS JOIN LATERAL jsonb_array_elements(h.excluded_draft_items) x
    JOIN slots s ON x->>'id'=s.id::text OR x->>'source_id'=s.id::text OR
      (coalesce(x->>'lesson_id',x->>'related_lesson_id')=s.lesson_id::text
        AND coalesce(x->>'occur_date',x->>'item_date')=s.day::text)
    WHERE h.excluded_draft_items<>'[]'::jsonb)
  AND NOT EXISTS (SELECT FROM bereshit_billing_private.collection_attempt a
    WHERE (a.parent_uid=family AND a.state IN ('processing','uncertain')) OR (a.charge_id=cid AND a.state='paid'))
  AND NOT EXISTS (SELECT FROM bereshit_farm.payments x WHERE x.parent_uid=family
    AND lower(to_jsonb(x)->>'status') IN ('uncertain','unknown','pending','processing','in_progress','authorized','submitted'))
  AND NOT EXISTS (SELECT FROM bereshit_farm.charges x WHERE x.parent_uid=family
    AND lower(x.status::text) IN ('uncertain','unknown','pending','processing','in_progress','authorized','submitted'));
$snapshot$;
REVOKE ALL ON FUNCTION bereshit_billing_private.override_snapshot(uuid,text) FROM PUBLIC,anon,authenticated,service_role;

-- Preserve 07's financial predicate verbatim and run it FIRST. Only the two
-- business exceptions can be skipped, by a matching durable decision.
DO $guard$
DECLARE
  fn constant regprocedure:='bereshit_billing_private.check_collection(bereshit_billing_private.collection_attempt)'::regprocedure;
  src text:=translate(pg_get_functiondef(fn),chr(13),'');
  business integer:=strpos(src,' IF EXISTS (');
  money integer:=strpos(src,' IF a.source_status NOT IN');
  tail integer:=strpos(src,E'\nEND;\n');
BEGIN
  IF business=0 OR money<=business OR tail<=money THEN RAISE EXCEPTION 'STOP: unexpected guard'; END IF;
  EXECUTE left(src,business-1)||substr(src,money,tail-money)||translate($override$
 IF a.override_id IS NOT NULL THEN
   IF NOT EXISTS (
     SELECT FROM bereshit_billing_private.collection_override d
     WHERE d.id=a.override_id AND d.subject=a.subject AND d.tenant=a.tenant
       AND d.charge_id=a.charge_id AND d.parent_uid=a.parent_uid AND d.expected=a.expected
       AND d.source_status=a.source_status AND d.view_status=a.view_status
       AND CASE WHEN a.state='processing' THEN
          -- A provider response may arrive after the deadline. Only settle
          -- the exact request already claimed while the decision was valid.
          a.started_at IS NOT NULL AND EXISTS (
            SELECT FROM bereshit_billing_private.payment_in_progress r
            WHERE r.request_id=a.attempt_id AND r.charge_id=a.charge_id AND r.parent_uid=a.parent_uid)
         ELSE a.state='approved' AND CASE
           WHEN d.fingerprint=bereshit_billing_private.override_snapshot(a.charge_id,a.parent_uid)
           THEN d.expires_at>clock_timestamp() ELSE false END
         END
   ) THEN RAISE EXCEPTION 'אישור החריגה פג או שהנתונים השתנו. יש לבדוק ולאשר מחדש' USING ERRCODE='P2502'; END IF;
   RETURN;
 END IF;
$override$,chr(13),'')||substr(src,business,money-business)||substr(src,tail+1);
END;
$guard$;

-- Pin the 07 diagnostic rules to the new guard. An unrecognized error is
-- never an override candidate. The fingerprint is a review version, not a permit.
DO $preview_upgrade$
DECLARE
  src text:=translate(pg_get_functiondef('bereshit_farm.preview_collection(jsonb)'::regprocedure),chr(13),'');
BEGIN
  src:=replace(src,'3fbdb1134909775280afb5ad630fe4c3','7ab715c24e01ade0843d42eda71ef684');
  src:=replace(src,$old$problem:=CASE WHEN SQLERRM='Charge changed. New approval required' THEN 'balance' ELSE 'lesson' END;$old$,
    translate($new$IF SQLERRM='Charge changed. New approval required' THEN problem:='balance';
        ELSIF SQLERRM IN ('חיוב דצמבר חסום. יש לבדוק שורות ללא התאמה ודאית למופע',
          'החיוב כולל שיעור שבוטל ללא חיוב. יש לחשב מחדש ולבדוק את היתרה לפני גבייה') THEN problem:='lesson';
        ELSE RAISE; END IF;$new$,chr(13),''));
  src:=replace(src,$old$'eligible',q.problem IS NULL,$old$,translate($new$'overrideFingerprint',
      CASE WHEN q.problem='lesson' THEN bereshit_billing_private.override_snapshot(q.charge_id,q.parent_uid) END,
    'eligible',q.problem IS NULL,$new$,chr(13),''));
  EXECUTE src;
END;
$preview_upgrade$;

CREATE FUNCTION bereshit_farm.authorize_collection_override(
  p_row jsonb,p_fingerprint text,p_reason text,p_confirmed boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='2s' AS $authorize$
DECLARE
  claims jsonb:=current_setting('request.jwt.claims',true)::jsonb;
  review jsonb;
  stamp timestamptz;
  decision bereshit_billing_private.collection_override;
BEGIN
  PERFORM bereshit_billing_private.check_secretary();
  IF p_confirmed IS NOT TRUE OR p_reason IS NULL OR p_reason !~ '[^[:space:]]' OR length(p_reason)>1000
     OR p_fingerprint IS NULL OR jsonb_typeof(p_row) IS DISTINCT FROM 'object'
  THEN RAISE EXCEPTION 'נדרשים נימוק ואישור מפורש לחריגה'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('collection:'||(p_row->>'chargeId')::uuid,0));
  PERFORM bereshit_billing_private.lock_family(p_row->>'parentUid');
  review:=bereshit_farm.preview_collection(jsonb_build_array(p_row))->0;
  IF review->>'problem' IS DISTINCT FROM 'lesson'
     OR review->>'overrideFingerprint' IS DISTINCT FROM p_fingerprint
     OR review->'eligible' IS DISTINCT FROM 'false'::jsonb
  THEN RAISE EXCEPTION 'לא ניתן לאשר חריגה. יש לבדוק מחדש את החיוב' USING ERRCODE='P2502'; END IF;
  stamp:=clock_timestamp();
  INSERT INTO bereshit_billing_private.collection_override
    (subject,tenant,parent_uid,charge_id,expected,source_status,view_status,original_issues,reason,fingerprint,authorized_at,expires_at)
  VALUES (claims->>'sub',claims->>'tenant_id',review->>'parentUid',(review->>'chargeId')::uuid,
    (review->>'expectedRemainingAgorot')::integer,review->>'sourceStatus',review->>'viewStatus',
    review->'issues',btrim(p_reason),p_fingerprint,stamp,stamp+interval '10 minutes')
  RETURNING * INTO decision;
  RETURN jsonb_build_object('overrideId',decision.id,'chargeId',decision.charge_id,
    'expectedRemainingAgorot',decision.expected,'expiresAt',decision.expires_at);
END;
$authorize$;
REVOKE ALL ON FUNCTION bereshit_farm.authorize_collection_override(jsonb,text,text,boolean)
  FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION bereshit_farm.authorize_collection_override(jsonb,text,text,boolean) TO authenticated;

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
    (approval_id,subject,tenant,parent_uid,charge_id,expected,source_status,view_status,method,override_id)
   SELECT batch,claims->>'sub',claims->>'tenant_id',r."parentUid",r."chargeId",r."expectedRemainingAgorot",
          r."sourceStatus",r."viewStatus",r."paymentMethod",r."overrideId"
   FROM jsonb_to_recordset(p_rows) AS r("parentUid" text,"chargeId" uuid,"expectedRemainingAgorot" integer,
     "sourceStatus" text,"viewStatus" text,"paymentMethod" text,"overrideId" uuid)
   RETURNING *
 LOOP
   IF a.override_id IS NOT NULL THEN
     PERFORM bereshit_billing_private.lock_family(a.parent_uid);
   END IF;
   PERFORM bereshit_billing_private.check_collection(a);
   IF EXISTS(SELECT FROM bereshit_billing_private.payment_in_progress WHERE parent_uid=a.parent_uid)
   THEN RAISE EXCEPTION 'Payment pending reconciliation'; END IF;
 END LOOP;
 SELECT jsonb_agg(jsonb_build_object('attemptId',attempt_id,'chargeId',charge_id,'parentUid',parent_uid,
    'expectedRemainingAgorot',expected,'paymentMethod',method,'sourceStatus',source_status,'viewStatus',view_status)
    ||CASE WHEN override_id IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('overrideId',override_id) END)
 INTO result FROM bereshit_billing_private.collection_attempt WHERE approval_id=batch;
 RETURN jsonb_build_object('approvalId',batch,'rows',result);
END;
$approve$;

DO $verify$
DECLARE hashes text[];
BEGIN
  SELECT array_agg(md5(translate(p.prosrc,chr(13),'')) ORDER BY pos) INTO hashes
  FROM unnest(ARRAY[
    'bereshit_billing_private.check_collection(bereshit_billing_private.collection_attempt)'::regprocedure,
    'bereshit_farm.preview_collection(jsonb)'::regprocedure,
    'bereshit_farm.approve_collection(jsonb)'::regprocedure,
    'bereshit_farm.authorize_collection_override(jsonb,text,text,boolean)'::regprocedure,
    'bereshit_billing_private.override_snapshot(uuid,text)'::regprocedure
  ]) WITH ORDINALITY f(fn,pos) JOIN pg_proc p ON p.oid=f.fn;
  IF hashes IS DISTINCT FROM ARRAY['7ab715c24e01ade0843d42eda71ef684','9e14d71c75c183c09f3e03e1f1204475','d07c19318fb207fd1ec84dad6a4acac7','ed416ae43d8f694a2349c0781b808413','07362db6119897e16777d83a5c998b72']
  THEN RAISE EXCEPTION 'STOP: unexpected collection definitions %',hashes; END IF;
END;
$verify$;
NOTIFY pgrst,'reload schema';
COMMIT;
