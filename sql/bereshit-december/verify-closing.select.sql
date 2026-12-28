-- Postflight for the unified Bereshit release only. SELECT, no billing RPC.
WITH offsets AS (
 SELECT md5(translate(prosrc,chr(13),''))='9dc690bf8d4f69f202160e8671da9432' AS offsets_17
 FROM pg_catalog.pg_proc WHERE oid=to_regprocedure('bereshit_billing_private.closing_lines(text)')
), expected(signature,digest,access_role) AS (VALUES
 ('bereshit_farm.hold_card_collection(uuid,uuid,text,text,text)','5a20720b33a360bf98328884fd3b2be7','service_role'),
 ('bereshit_billing_private.invoice_staff(text)','069c7fe7eb5071860cd13ae9d5882859','private'),
 ('bereshit_billing_private.invoice_snapshot(uuid)','6419efee24972cb03ca4b215b70274b3','private'),
 ('bereshit_farm.invoice_context(text,uuid[])','8de61cb1d813a8624207fe4b28183007','service_role'),
 ('bereshit_farm.invoice_transition(text,uuid,text,text,uuid,jsonb)','2578bdf91a92343570bcb18e1e3a7951','service_role'),
 ('bereshit_farm.can_review_collections()','26417a5a095041b363235b74c2dc7dcf','authenticated'),
 ('bereshit_farm.collection_review_queue()','e9b323b7d37344bcd9aefa1bcd01d701','authenticated'),
 ('bereshit_farm.resolve_card_collection(uuid,uuid,integer,integer,text,text,text,boolean)','a7ef0a56f969ad1bf89abda2c2b9d858','authenticated'),
 ('bereshit_billing_private.plan(text,date,boolean,boolean)','64623fecf306a65b264c058ce6ddc064','private'),
 ('bereshit_billing_private.check_collection(bereshit_billing_private.collection_attempt)','8a367ba5db5bf28981505ad9623c9dad','private'),
 ('bereshit_billing_private.check_secretary()','7ca82d79936886d3af921ff4cd7fe4c3','private'),
 ('bereshit_billing_private.lock_family(text)','cda30cb004804aedbfd2d5e4395b04a3','private'),
 ('bereshit_billing_private.protect_collection()','67e7ea83c0ff371708a68b875470b40f','private'),
 ('bereshit_billing_private.override_snapshot(uuid,text)','07362db6119897e16777d83a5c998b72','private'),
 ('bereshit_billing_private.other_credit_day(text,date)','6f64538a16cac75a4bc8e98e03ccb646','private'),
 ('bereshit_billing_private.closing_lines(text)',CASE WHEN (SELECT offsets_17 FROM offsets)
   THEN '9dc690bf8d4f69f202160e8671da9432' ELSE '534087888069d937b38931c6495bdb59' END,'private'),
 ('bereshit_billing_private.closing_preview(text,jsonb)','a96ff23b7056378d9a83c4b74b7a3b85','private'),
 ('bereshit_farm.reconcile_parent_month(text,date,text,text,boolean)','c59b805387bf625bae6ec02a6ef5446f','interactive_and_scheduled'),
 ('bereshit_farm.preview_collection(jsonb)','191c5c0210510ef2270d29bea4786ebe','authenticated'),
 ('bereshit_farm.approve_collection(jsonb)','d07c19318fb207fd1ec84dad6a4acac7','authenticated'),
 ('bereshit_farm.authorize_collection_override(jsonb,text,text,boolean)','ed416ae43d8f694a2349c0781b808413','authenticated'),
 ('bereshit_farm.closing_receipts(text,uuid)','aea0a64ffae765bd0c7b07dfa5c96368','authenticated'),
 ('bereshit_farm.record_closing_transfer(text,uuid,uuid,integer,text,date)','bc610432fbf5ae7c4c9cb5f9657d6fd1','authenticated'),
 ('bereshit_farm.claim_collection(uuid,uuid,text,text,text,uuid,integer,text)','885003ebc179d93f83f2a2c1ac68ee8b','service_role'),
 ('bereshit_farm.finish_collection(uuid,text,text,uuid,text,boolean)','d74c50d5012e3f56bdc558ce9c6babc9','service_role')
), mismatches AS (
 SELECT signature FROM expected e LEFT JOIN pg_catalog.pg_proc p ON p.oid=to_regprocedure(e.signature)
 WHERE md5(translate(p.prosrc,chr(13),'')) IS DISTINCT FROM e.digest
   OR has_function_privilege('anon',p.oid,'EXECUTE')
   OR has_function_privilege('authenticated',p.oid,'EXECUTE')<>(access_role IN ('authenticated','interactive_and_scheduled'))
   OR has_function_privilege('service_role',p.oid,'EXECUTE')<>(access_role IN ('service_role','interactive_and_scheduled'))
   OR (access_role<>'private' AND (NOT p.prosecdef OR EXISTS(SELECT FROM pg_proc other
     WHERE other.pronamespace=p.pronamespace AND other.proname=p.proname AND other.oid<>p.oid)))
), checks AS (
 SELECT ARRAY(SELECT signature FROM mismatches ORDER BY 1) AS unexpected_functions,
   (SELECT count(*)=4 AND bool_and(length(line_key)=64 AND length(receipt_key)=64)
      FROM bereshit_billing_private.reported_transfer) AS bank_holds,
   (SELECT count(*)=10 AND bool_and(NOT has_table_privilege('authenticated',oid,'SELECT,INSERT,UPDATE,DELETE')
      AND NOT has_table_privilege('anon',oid,'SELECT,INSERT,UPDATE,DELETE'))
    FROM pg_class WHERE relnamespace='bereshit_billing_private'::regnamespace AND relname IN
      ('closing_transfer','reported_transfer','draft_repair_history','collection_override',
       'collection_reviewers','collection_review_log','card_hold','invoice_slot','invoice_event','invoice_legacy')) AS private_tables,
   NOT EXISTS(SELECT FROM bereshit_billing_private.payment_in_progress)
     AND NOT EXISTS(SELECT FROM bereshit_billing_private.collection_attempt WHERE state IN ('processing','uncertain')) AS idle
)
SELECT cardinality(unexpected_functions)=0 AND bank_holds AND private_tables AND idle AS ready_for_hosting,
       coalesce((SELECT offsets_17 FROM offsets),false) AS offsets_17, checks.* FROM checks;
