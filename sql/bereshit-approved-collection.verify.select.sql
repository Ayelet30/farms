-- After installation only. Run as database owner. No tokens or personal details.
WITH acl AS (
 SELECT p.proname,count(*) AS definitions,
   bool_and(NOT has_function_privilege('anon',p.oid,'EXECUTE')
     AND has_function_privilege('authenticated',p.oid,'EXECUTE')=(p.proname='approve_collection')
     AND has_function_privilege('service_role',p.oid,'EXECUTE')=(p.proname<>'approve_collection')) AS ok
 FROM pg_proc p WHERE p.pronamespace='bereshit_farm'::regnamespace
   AND p.proname IN ('approve_collection','claim_collection','finish_collection')
 GROUP BY p.proname
), locks AS (
 SELECT count(*) AS protected_tables FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid
 WHERE c.relnamespace='bereshit_farm'::regnamespace
   AND c.relname IN ('charges','payments','parent_credits','charge_items','lesson_billing_items')
   AND t.tgname='protect_collection' AND t.tgenabled IN ('O','A')
   AND t.tgfoid='bereshit_billing_private.protect_collection()'::regprocedure
), checks AS (
 SELECT count(*)=3 AND coalesce(bool_and(ok AND definitions=1),false) AS expected_rpc_rights,
   (SELECT protected_tables FROM locks) AS protected_tables,
   NOT EXISTS(SELECT FROM (VALUES ('anon'),('authenticated'),('service_role')) roles(role_name)
     WHERE has_schema_privilege(role_name,'bereshit_billing_private','USAGE')
      OR has_table_privilege(role_name,'bereshit_billing_private.collection_attempt','SELECT,INSERT,UPDATE,DELETE,TRUNCATE'))
     AS private_access_closed,
   (SELECT count(*) FROM bereshit_billing_private.payment_in_progress) AS reservations,
   (SELECT count(*) FROM bereshit_billing_private.collection_attempt WHERE state='processing') AS processing,
   (SELECT count(*) FROM bereshit_billing_private.collection_attempt WHERE state='uncertain') AS uncertain,
   (SELECT count(*) FROM bereshit_billing_private.collection_attempt
     WHERE state='approved' AND approved_at>now()-interval '30 minutes') AS unused_valid
 FROM acl
)
SELECT *,expected_rpc_rights AND protected_tables=5 AND private_access_closed AND reservations=0
  AND processing=0 AND uncertain=0 AND unused_valid=0 AS clean_install
FROM checks;
