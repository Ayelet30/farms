-- Local inspection only. Run sections separately in a trusted SQL editor.
-- Catalog visibility depends on the inspecting role. Review definitions locally
-- and redact secrets before sharing. No JWTs or membership identifiers needed.
-- 1. Columns, nullability, defaults and generated fields.
SELECT table_schema, table_name, column_name, data_type, udt_name, is_nullable,
       column_default, is_generated
FROM information_schema.columns
WHERE (table_schema = 'public' AND table_name IN ('tenant_users','farms','users')
       AND column_name IN ('uid','id','tenant_id','is_active','role','role_id','role_in_tenant','schema_name'))
   OR (table_name IN ('secretarial_requests','v_secretarial_requests')
       AND column_name IN ('requested_by_uid','requested_by_role','decided_by_uid','status','tenant_id'))
ORDER BY 1,2,ordinal_position;

-- 2. Check for stricter keys as well as the expected triplet, partial unique
-- indexes, validity and secondary restrictions on the farm/schema mapping.
SELECT conrelid::regclass AS relation, conname, contype, convalidated,
       pg_get_constraintdef(oid) AS definition
FROM pg_constraint
WHERE conrelid IN ('public.tenant_users'::regclass,'public.farms'::regclass)
ORDER BY 1,2;

SELECT indrelid::regclass AS relation, indexrelid::regclass AS index_name,
       indisunique, indisprimary, indisvalid, indisready, indimmediate,
       pg_get_indexdef(indexrelid) AS definition
FROM pg_index
WHERE indrelid IN ('public.tenant_users'::regclass,'public.farms'::regclass)
ORDER BY 1,2;

-- 3. Optional aggregate evidence. Zero observed cases cannot prove a constraint.
WITH pairs AS (
  SELECT tenant_id, uid, count(*) AS n, count(DISTINCT role_in_tenant) AS roles
  FROM public.tenant_users WHERE is_active IS TRUE GROUP BY tenant_id, uid
)
SELECT count(*) FILTER (WHERE roles > 1) AS active_multi_role_pairs,
       count(*) FILTER (WHERE n > roles) AS duplicates_or_null_role,
       (SELECT count(*) FROM (SELECT uid FROM pairs GROUP BY uid HAVING count(*) > 1) t)
         AS active_multi_farm_users
FROM pairs;

-- 4. RLS, owner rights, view definition, security_invoker, effective table grants.
SELECT n.nspname, c.relname, c.relkind, pg_get_userbyid(c.relowner) AS owner,
       c.relrowsecurity, c.relforcerowsecurity, c.reloptions,
       CASE WHEN c.relkind IN ('v','m') THEN pg_get_viewdef(c.oid,true) END AS view_sql,
       r.rolname, r.rolbypassrls, has_schema_privilege(r.oid,n.oid,'USAGE') AS schema_usage,
       has_table_privilege(r.oid,c.oid,'SELECT') AS can_read,
       has_table_privilege(r.oid,c.oid,'INSERT') AS can_insert,
       has_table_privilege(r.oid,c.oid,'UPDATE') AS can_update,
       has_table_privilege(r.oid,c.oid,'DELETE') AS can_delete
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
CROSS JOIN pg_roles r
WHERE r.rolname IN ('anon','authenticated','service_role')
  AND c.relkind IN ('r','v','m','p')
  AND ((n.nspname='public' AND c.relname IN ('users','tenant_users','farms'))
       OR c.relname IN ('secretarial_requests','v_secretarial_requests'))
ORDER BY 1,2,9;

SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE (schemaname='public' AND tablename IN ('users','tenant_users','farms'))
   OR tablename='secretarial_requests'
   OR concat_ws(' ',qual,with_check) ~* '(tenant_users|role_in_tenant|is_secretary|is_parent|is_instructor|is_staff|my_role|has_role_in_tenant)'
ORDER BY 1,2,3;

SELECT n.nspname,c.relname,a.attname,r.rolname,
       has_column_privilege(r.oid,c.oid,a.attnum,'INSERT') AS can_insert,
       has_column_privilege(r.oid,c.oid,a.attnum,'UPDATE') AS can_update
FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid
JOIN pg_namespace n ON n.oid=c.relnamespace CROSS JOIN pg_roles r
WHERE c.relname IN ('secretarial_requests','v_secretarial_requests','tenant_users')
  AND c.relkind IN ('r','v','p') AND NOT a.attisdropped
  AND a.attname IN ('requested_by_uid','requested_by_role','decided_by_uid','status','uid','tenant_id','role_in_tenant','is_active')
  AND r.rolname IN ('anon','authenticated')
ORDER BY 1,2,3,4;

-- 5. Triggers, including checks for immutable authorship.
SELECT n.nspname,c.relname,t.tgname,t.tgenabled,pg_get_triggerdef(t.oid,true) AS trigger_sql,
       t.tgfoid::regprocedure AS handler
FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE NOT t.tgisinternal AND c.relname IN ('tenant_users','farms','secretarial_requests','v_secretarial_requests')
ORDER BY 1,2,3;

-- 6. All overloads, including functions in private schemas. Include definer
-- routines in the public and registered farm schemas even if they use dynamic SQL.
-- Only inspect source in a protected environment. Do not export raw secrets.
SELECT n.nspname, p.proname, pg_get_function_identity_arguments(p.oid) AS args,
       p.prosecdef AS security_definer, pg_get_userbyid(p.proowner) AS owner,
       (SELECT setting FROM unnest(p.proconfig) setting WHERE setting LIKE 'search_path=%' LIMIT 1) AS search_path,
       has_function_privilege('anon',p.oid,'EXECUTE') AS anon_execute,
       has_function_privilege('authenticated',p.oid,'EXECUTE') AS authenticated_execute,
       has_function_privilege('service_role',p.oid,'EXECUTE') AS service_execute,
       pg_get_functiondef(p.oid) AS definition
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
WHERE p.prokind IN ('f','p') AND n.nspname NOT IN ('pg_catalog','information_schema')
  AND (lower(p.proname) IN ('is_secretary','is_parent','is_instructor','is_staff','my_role','has_role_in_tenant',
       'parent_request_cancel_lesson','request_occupancy_lesson','approve_new_series_request',
       'reject_new_series_request','reject_secretarial_request','get_add_child_request_details','get_cancel_occurrence_details')
    OR p.prosrc ~* '(tenant_users|secretarial_requests|requested_by_role|requested_by_uid|role_in_tenant|has_role_in_tenant|is_secretary|is_parent|is_instructor|is_staff|my_role)'
    OR (p.prosecdef AND (n.nspname='public' OR n.nspname IN (SELECT schema_name FROM public.farms)))
    OR EXISTS (SELECT 1 FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid
               WHERE NOT t.tgisinternal AND t.tgfoid=p.oid
                 AND c.relname IN ('tenant_users','farms','secretarial_requests','v_secretarial_requests')))
ORDER BY 1,2,3;
