-- Read-only. Includes overloads. No preview tickets or business data.
WITH f AS (
  SELECT n.nspname, p.proname, p.oid, p.prosrc,
         md5(translate(p.prosrc,chr(13),'')) AS body_hash
  FROM pg_catalog.pg_proc p
  JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
  WHERE (n.nspname='bereshit_farm' AND p.proname='reconcile_parent_month')
     OR (n.nspname='bereshit_billing_private' AND p.proname IN
         ('plan','retro_rows','retro_review','save_retro','check_collection'))
)
SELECT proname, body_hash,
       CASE WHEN proname='reconcile_parent_month' THEN pg_catalog.pg_get_function_arguments(oid) END AS rpc_arguments,
       CASE WHEN proname='reconcile_parent_month' THEN
         strpos(prosrc,'''single_preview''')>0 AND strpos(prosrc,'''single_apply''')>0
         AND strpos(prosrc,'save_retro(')>0 END AS single_history,
       CASE WHEN proname='reconcile_parent_month' THEN
         pg_catalog.has_function_privilege('authenticated',oid,'EXECUTE') END AS authenticated_execute
FROM f ORDER BY proname, oid;
