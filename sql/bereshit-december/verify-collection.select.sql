-- Read-only inventory. Unknown signatures require review, even if the arguments match.
WITH versions AS (
 SELECT
   (SELECT md5(translate(prosrc,chr(13),'')) FROM pg_catalog.pg_proc
    WHERE oid=to_regprocedure('bereshit_farm.reconcile_parent_month(text,date,text,text,boolean)')) AS billing_rpc,
   (SELECT count(*)=1 AND bool_and(proargnames=ARRAY['p_rows'] AND prosecdef AND provolatile='s'
      AND oid=to_regprocedure('bereshit_farm.preview_collection(jsonb)') AND prorettype='jsonb'::regtype
      AND md5(translate(prosrc,chr(13),'')) IN ('8ef2e4dff3656637f727733b49a2d91d','9e14d71c75c183c09f3e03e1f1204475',
        'f6b9a20a2c81a1a3a1ee8e2608dc60e1','191c5c0210510ef2270d29bea4786ebe')
      AND has_function_privilege('authenticated',oid,'EXECUTE')
      AND NOT has_function_privilege('anon',oid,'EXECUTE')
      AND NOT has_function_privilege('service_role',oid,'EXECUTE'))
    FROM pg_catalog.pg_proc WHERE pronamespace='bereshit_farm'::regnamespace
      AND proname='preview_collection') AS preview_contract,
   (SELECT md5(translate(prosrc,chr(13),'')) FROM pg_catalog.pg_proc
    WHERE oid=to_regprocedure('bereshit_billing_private.plan(text,date,boolean,boolean)')) AS planner,
   (SELECT md5(translate(prosrc,chr(13),'')) FROM pg_catalog.pg_proc
    WHERE oid=to_regprocedure('bereshit_billing_private.check_collection(bereshit_billing_private.collection_attempt)')) AS guard,
   (SELECT md5(translate(prosrc,chr(13),'')) FROM pg_catalog.pg_proc
    WHERE oid=to_regprocedure('bereshit_farm.approve_collection(jsonb)')) AS approval,
   (SELECT count(*)=1 AND bool_and(proargnames=ARRAY['p_rows'] AND prosecdef
      AND oid=to_regprocedure('bereshit_farm.approve_collection(jsonb)') AND prorettype='jsonb'::regtype
      AND has_function_privilege('authenticated',oid,'EXECUTE')
      AND NOT has_function_privilege('anon',oid,'EXECUTE')
      AND NOT has_function_privilege('service_role',oid,'EXECUTE'))
    FROM pg_catalog.pg_proc WHERE pronamespace='bereshit_farm'::regnamespace
      AND proname='approve_collection') AS rpc_contract,
   (SELECT count(*)=1 AND bool_and(prosecdef AND
      oid=to_regprocedure('bereshit_farm.authorize_collection_override(jsonb,text,text,boolean)')
      AND md5(translate(prosrc,chr(13),''))='ed416ae43d8f694a2349c0781b808413'
      AND has_function_privilege('authenticated',oid,'EXECUTE')
      AND NOT has_function_privilege('anon',oid,'EXECUTE')
      AND NOT has_function_privilege('service_role',oid,'EXECUTE'))
    FROM pg_catalog.pg_proc WHERE pronamespace='bereshit_farm'::regnamespace
      AND proname='authorize_collection_override') AS override_contract,
   (SELECT md5(translate(prosrc,chr(13),'')) FROM pg_catalog.pg_proc
    WHERE oid=to_regprocedure('bereshit_farm.preview_collection(jsonb)')) AS preview_hash,
   (SELECT md5(translate(prosrc,chr(13),'')) FROM pg_catalog.pg_proc
    WHERE oid=to_regprocedure('bereshit_billing_private.override_snapshot(uuid,text)')) AS snapshot_hash
), releases AS (
 SELECT *,coalesce(planner='64623fecf306a65b264c058ce6ddc064'
   AND billing_rpc IN ('8b953c8cfea967d7da6e132c21626f25','c59b805387bf625bae6ec02a6ef5446f')
   AND ((guard='b68b62f805ae5767747ba8420f781d1d' AND preview_hash='f6b9a20a2c81a1a3a1ee8e2608dc60e1' AND approval='492c56809cbdcd8c991dcae38b5e4823')
     OR (guard='8a367ba5db5bf28981505ad9623c9dad' AND preview_hash='191c5c0210510ef2270d29bea4786ebe' AND approval='d07c19318fb207fd1ec84dad6a4acac7'))
   AND preview_contract AND rpc_contract,false) AS month_occurrences_installed
 FROM versions
), checked AS (
 SELECT *,coalesce(override_contract AND preview_contract AND rpc_contract
    AND snapshot_hash='07362db6119897e16777d83a5c998b72' AND approval='d07c19318fb207fd1ec84dad6a4acac7'
    AND (month_occurrences_installed OR (guard='7ab715c24e01ade0843d42eda71ef684' AND preview_hash='9e14d71c75c183c09f3e03e1f1204475'
      AND planner='e9866bd7b7343796b5cf56677f6cf23f' AND billing_rpc='4d7a32e1a4b52d3c77308a4684c2f4bf'))
    AND to_regclass('bereshit_billing_private.collection_override') IS NOT NULL,false) AS override_installed
 FROM releases
), inventory AS (
SELECT *,coalesce(month_occurrences_installed AND billing_rpc='c59b805387bf625bae6ec02a6ef5446f'
   AND to_regclass('bereshit_billing_private.closing_transfer') IS NOT NULL
   AND to_regclass('bereshit_billing_private.reported_transfer') IS NOT NULL
   AND (SELECT count(*)=2 AND bool_and(prosecdef AND has_function_privilege('authenticated',oid,'EXECUTE')
      AND NOT has_function_privilege('anon',oid,'EXECUTE') AND NOT has_function_privilege('service_role',oid,'EXECUTE'))
     FROM pg_catalog.pg_proc WHERE oid IN (to_regprocedure('bereshit_farm.record_closing_transfer(text,uuid,uuid,int,text,date)'),
       to_regprocedure('bereshit_farm.closing_receipts(text,uuid)'))),false) AS closing_offsets_installed,
 coalesce((month_occurrences_installed OR (billing_rpc='4d7a32e1a4b52d3c77308a4684c2f4bf' AND planner='e9866bd7b7343796b5cf56677f6cf23f'
    AND ((guard='3fbdb1134909775280afb5ad630fe4c3' AND approval='492c56809cbdcd8c991dcae38b5e4823'
      AND preview_hash='8ef2e4dff3656637f727733b49a2d91d') OR override_installed)))
    AND preview_contract AND rpc_contract AND to_regclass('bereshit_billing_private.draft_repair_history') IS NOT NULL,
    false) AS repair_installed,
 CASE approval WHEN '492c56809cbdcd8c991dcae38b5e4823' THEN '02'
                       WHEN 'd07c19318fb207fd1ec84dad6a4acac7' THEN '12'
                       ELSE 'unknown' END AS approval_version,
 CASE guard WHEN '0ed9fa84f2fc9aae1dea43aad7054f31' THEN '05'
            WHEN 'ab7719a992e84b92e7d6707a2bdb31e9' THEN '06 MOVE'
            WHEN '3fbdb1134909775280afb5ad630fe4c3' THEN '07 MOVE + series end'
            WHEN '7ab715c24e01ade0843d42eda71ef684' THEN '12 reviewed overrides'
            WHEN 'b68b62f805ae5767747ba8420f781d1d' THEN '13 month occurrences'
            WHEN '8a367ba5db5bf28981505ad9623c9dad' THEN '13 month occurrences + overrides'
            ELSE 'unknown' END AS guard_version,
 coalesce(month_occurrences_installed OR guard=CASE
    WHEN override_installed THEN '7ab715c24e01ade0843d42eda71ef684'
    WHEN planner='d06196a1eeb5286ba86b9b1c5aa9a31d' THEN '0ed9fa84f2fc9aae1dea43aad7054f31'
    WHEN planner IN ('93601c8a2b00d3671d606c00b9cad344','f24f3886eadcabd255a46d8434031d8d') THEN 'ab7719a992e84b92e7d6707a2bdb31e9'
    WHEN planner IN ('d2c1778d85ca98d6347b6ef7a8104fc1','51dfe35073ae6a698bf2dea55f2b3ba7',
                     'e9866bd7b7343796b5cf56677f6cf23f') THEN '3fbdb1134909775280afb5ad630fe4c3'
 END,false) AS guard_matches_planner
FROM checked
), safety AS (
 SELECT count(p.oid)=4 AND bool_and(md5(translate(p.prosrc,chr(13),''))=e.digest
   AND NOT has_function_privilege('anon',p.oid,'EXECUTE')
   AND NOT has_function_privilege('authenticated',p.oid,'EXECUTE')
   AND has_function_privilege('service_role',p.oid,'EXECUTE')=(e.access_role='service_role'))
   AND t.n=3 AS invoice_installed, count(p.oid)>0 OR t.n>0 AS invoice_present
 FROM (VALUES
 ('bereshit_billing_private.invoice_staff(text)','069c7fe7eb5071860cd13ae9d5882859','private'),
 ('bereshit_billing_private.invoice_snapshot(uuid)','6419efee24972cb03ca4b215b70274b3','private'),
 ('bereshit_farm.invoice_context(text,uuid[])','8de61cb1d813a8624207fe4b28183007','service_role'),
 ('bereshit_farm.invoice_transition(text,uuid,text,text,uuid,jsonb)','2578bdf91a92343570bcb18e1e3a7951','service_role')
 ) e(signature,digest,access_role) LEFT JOIN pg_proc p ON p.oid=to_regprocedure(e.signature)
 CROSS JOIN (SELECT count(*) n FROM pg_class WHERE relnamespace='bereshit_billing_private'::regnamespace
   AND relname IN ('invoice_legacy','invoice_slot','invoice_event')) t GROUP BY t.n
), preflight AS (
 SELECT i.*, safety.*, (SELECT count(*)=4 FROM pg_proc WHERE oid IN (
      to_regprocedure('bereshit_farm.hold_card_collection(uuid,uuid,text,text,text)'),
      to_regprocedure('bereshit_farm.can_review_collections()'),
      to_regprocedure('bereshit_farm.collection_review_queue()'),
      to_regprocedure('bereshit_farm.resolve_card_collection(uuid,uuid,integer,integer,text,text,text,boolean)'))
    AND md5(translate(prosrc,chr(13),'')) IN ('5a20720b33a360bf98328884fd3b2be7','26417a5a095041b363235b74c2dc7dcf','e9b323b7d37344bcd9aefa1bcd01d701','a7ef0a56f969ad1bf89abda2c2b9d858')) AS review_installed,
    to_regclass('bereshit_billing_private.collection_review_log') IS NOT NULL AS review_log,
    NOT EXISTS(SELECT FROM bereshit_billing_private.payment_in_progress)
   AND NOT EXISTS(SELECT FROM bereshit_billing_private.collection_attempt WHERE state IN ('processing','uncertain')) AS idle,
   EXISTS(SELECT FROM pg_proc WHERE oid=to_regprocedure('bereshit_farm.reconcile_parent_month(text,date,text,text,boolean)')
     AND prosecdef AND proargnames=ARRAY['p_parent_uid','p_billing_date','p_mode','p_expected','p_approve_history']
     AND pg_get_expr(proargdefaults,0)='''preview''::text, NULL::text, false'
     AND has_function_privilege('authenticated',oid,'EXECUTE') AND NOT has_function_privilege('anon',oid,'EXECUTE')
     AND proconfig && ARRAY['statement_timeout=60s','statement_timeout=60000ms','statement_timeout=60000','statement_timeout=1min'])
    AS billing_contract
 FROM inventory i CROSS JOIN safety
)
SELECT CASE
  WHEN NOT idle THEN 'STOP: active or uncertain collection'
  WHEN NOT (billing_contract AND guard_matches_planner AND rpc_contract) THEN 'STOP: unexpected contract'
  WHEN invoice_present AND NOT (invoice_installed AND review_installed) THEN 'STOP: inconsistent invoice release'
  WHEN (review_installed OR review_log) AND NOT (review_installed AND review_log AND closing_offsets_installed
    AND override_installed AND repair_installed) THEN 'STOP: inconsistent review release'
  WHEN closing_offsets_installed AND override_installed AND repair_installed THEN
    CASE WHEN invoice_installed THEN 'NONE' WHEN review_installed THEN '16' ELSE '15,16' END
  WHEN month_occurrences_installed AND override_installed AND repair_installed
    AND billing_rpc='8b953c8cfea967d7da6e132c21626f25' THEN '14,15,16'
  WHEN month_occurrences_installed THEN 'STOP: unexpected 13/14 combination'
  WHEN repair_installed AND override_installed THEN '13,14,15,16'
  WHEN repair_installed AND approval_version='02' THEN '12,13,14,15,16'
  WHEN planner IN ('f24f3886eadcabd255a46d8434031d8d','51dfe35073ae6a698bf2dea55f2b3ba7')
    AND approval_version='02' AND billing_rpc IN ('0363503f402aaaf367bbd4d13937fac5','5022e8ba6edc03c08c813447fd55266c')
    AND (preview_hash IS NULL OR (preview_contract AND preview_hash='8ef2e4dff3656637f727733b49a2d91d'))
    THEN concat(CASE WHEN billing_rpc='5022e8ba6edc03c08c813447fd55266c' THEN '08,' END,
      CASE WHEN preview_hash IS NULL THEN '10,' END,'11,12,13,14,15,16')
  ELSE 'STOP: unexpected version'
 END AS pending_sql,preflight.*
FROM preflight;
