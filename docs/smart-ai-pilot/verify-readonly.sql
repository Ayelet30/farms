-- 1. Catalog only. No application rows, no invocation of application functions.
-- Review locally in the SQL Editor. Do not share raw policy expressions or source.
WITH wanted(ns,rel,cols) AS (VALUES
 ('public','farms','id schema_name'),
 ('public','tenant_users','tenant_id uid is_active role_in_tenant'),
 ('bereshit_farm','farm_settings','cancel_before_hours parent_cancel_charge_before_deadline parent_cancel_charge_after_deadline parent_cancel_charge_timing farm_cancel_is_billable farm_cancel_charge_target updated_at'),
 ('bereshit_farm','children','child_uuid parent_uid first_name last_name'),
 ('bereshit_farm','parents','uid first_name last_name'),
 ('bereshit_farm','lessons_occurrences','lesson_id child_id instructor_id lesson_type status occur_date start_time is_cancellation is_makeup_target canceller_role is_billable is_makeup_allowed is_single_occurrence_move original_occur_date'),
 ('bereshit_farm','lesson_attendance','lesson_id child_id occur_date attendance_status'),
 ('bereshit_farm','lesson_occurrence_exceptions','id lesson_id occur_date canceller_role status is_billable is_makeup_allowed'),
 ('bereshit_farm','lesson_payroll_covers','lesson_id occur_date'),
 ('bereshit_farm','instructors','uid id_number first_name last_name'),
 ('bereshit_farm','charges','id parent_uid billing_month status currency amount_agorot charge_kind'),
 ('bereshit_farm','v_parent_charges','id parent_uid charge_amount_agorot paid_agorot credits_agorot remaining_agorot'),
 ('bereshit_farm','lesson_billing_items','id charge_id child_id lesson_id occur_date amount_agorot is_cancelled_billable'),
 ('bereshit_farm','charge_items','id charge_id parent_uid child_id item_code item_type amount_agorot source_table source_id quantity item_date'),
 ('bereshit_farm','lessons','id child_id start_date payment_docs_url payment_docs_history'),
 ('bereshit_farm','health_approvals','id child_id valid_from valid_to status'),
 ('bereshit_farm','v_child_approval_balances','approval_id child_id remaining_lessons'),
 ('bereshit_farm','claims_lessons_clalit_v','lesson_id child_id occur_date claim_status claim_opened claim_submitted claim_id manually_submitted_at clalit_claim_number'),
 ('bereshit_farm','claims_lessons_maccabi_v','lesson_id child_id occur_date claim_status claim_opened claim_submitted display_status'),
 ('bereshit_farm','claims_lessons_meuhedet_v','lesson_id child_id occur_date claim_status claim_opened claim_submitted display_status'),
 ('bereshit_farm','lesson_claims','id reporting_revision'),
 ('bereshit_farm','automation_jobs','id status provider payload result created_at')
)
SELECT ns,rel,c.relkind,pg_get_userbyid(c.relowner) AS owner_name,c.relrowsecurity AS rls,
 c.relforcerowsecurity AS force_rls,c.reloptions,
 has_schema_privilege('authenticated',n.oid,'USAGE') AS schema_ok,
 has_table_privilege('authenticated',c.oid,'SELECT') AS readable,
 has_any_column_privilege('anon',c.oid,'SELECT') AS anon_read,
 has_table_privilege('authenticated',c.oid,'INSERT,UPDATE,DELETE') AS any_write,
 has_any_column_privilege('authenticated',c.oid,'INSERT,UPDATE') AS column_write,
 (SELECT jsonb_object_agg(k, jsonb_build_object('present',a.attnum IS NOT NULL,
  'type',format_type(a.atttypid,a.atttypmod),'read',has_column_privilege('authenticated',c.oid,a.attnum,'SELECT')))
  FROM unnest(string_to_array(cols,' ')) AS col(k)
  LEFT JOIN pg_attribute a ON a.attrelid=c.oid AND a.attname=k AND a.attnum>0 AND NOT a.attisdropped) AS expected,
 (SELECT jsonb_agg(jsonb_build_object('name',policyname,'roles',roles,'cmd',cmd,'using',qual,'check',with_check,'type',permissive))
  FROM pg_policies WHERE schemaname=ns AND tablename=rel) AS policies,
 CASE WHEN c.relkind IN ('v','m') THEN md5(pg_get_viewdef(c.oid,true)) END AS view_hash,
 (SELECT array_agg(DISTINCT d.refobjid::regclass::text)
   FROM pg_rewrite r JOIN pg_depend d ON d.objid=r.oid AND d.classid='pg_rewrite'::regclass
   WHERE r.ev_class=c.oid AND d.refclassid='pg_class'::regclass AND d.refobjid<>c.oid) AS dependencies
FROM wanted LEFT JOIN pg_namespace n ON n.nspname=ns
LEFT JOIN pg_class c ON c.relnamespace=n.oid AND c.relname=rel
ORDER BY ns DESC,rel;

-- 2. All overloads. Missing signatures, writable/volatile paths or unreviewed definer functions block use.
WITH rpc(ns,fn) AS (VALUES
 ('public','get_enabled_features_for_schema'), ('bereshit_farm','get_quick_makeup_candidates'),
 ('bereshit_farm','control_center_activity'), ('bereshit_farm','payroll_month_data'))
SELECT ns,fn,pg_get_function_identity_arguments(p.oid) AS args,pg_get_function_result(p.oid) AS result,
 p.provolatile,p.prosecdef,pg_get_userbyid(p.proowner) AS owner_name,
 ARRAY(SELECT v FROM unnest(p.proconfig) AS v WHERE v LIKE 'search_path=%') AS paths,
 has_function_privilege('authenticated',p.oid,'EXECUTE') AS auth_execute,
 has_function_privilege('anon',p.oid,'EXECUTE') AS anon_execute,md5(pg_get_functiondef(p.oid)) AS definition_hash
FROM rpc LEFT JOIN pg_namespace n ON n.nspname=ns
LEFT JOIN pg_proc p ON p.pronamespace=n.oid AND p.proname=fn AND p.prokind='f';

-- 3. Local inspection only. Never paste the output into chat. Inspect nested calls and RLS helpers too.
SELECT n.nspname,p.proname,pg_get_functiondef(p.oid)
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
WHERE p.prokind='f' AND ((n.nspname='public' AND p.proname='get_enabled_features_for_schema')
 OR (n.nspname='bereshit_farm' AND p.proname IN ('get_quick_makeup_candidates','control_center_activity','payroll_month_data')));
SELECT c.relname,pg_get_viewdef(c.oid,true)
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='bereshit_farm' AND c.relkind IN ('v','m')
AND c.relname IN ('v_parent_charges','v_child_approval_balances','lessons_occurrences',
 'claims_lessons_clalit_v','claims_lessons_maccabi_v','claims_lessons_meuhedet_v','farm_settings');

-- 4. Verify role properties and effective privileges of feature dependencies, without fetching rows.
SELECT rolname,rolsuper,rolbypassrls FROM pg_roles WHERE rolname IN ('anon','authenticated');
SELECT target, c.relkind, c.relrowsecurity,c.relforcerowsecurity,
 has_table_privilege('anon',c.oid,'SELECT') AS anon_read,
 has_table_privilege('authenticated',c.oid,'SELECT') AS authenticated_read,
 (SELECT jsonb_agg(jsonb_build_object('policy',policyname,'command',cmd,'roles',roles,'using',qual,'check',with_check))
  FROM pg_policies WHERE schemaname='public' AND tablename=target) AS policies
FROM (VALUES ('farm_packages'),('feature_packages'),('features')) AS dependencies(target)
LEFT JOIN pg_class c ON c.relnamespace='public'::regnamespace AND c.relname=target;

-- 5. Optional after checking metadata & policies. Replace the placeholder only in SQL Editor.
-- Returns no names. Expect exactly one row and exactly one active secretary membership.
SELECT f.id AS farm_id, (SELECT count(*) FROM public.tenant_users t
 WHERE t.tenant_id=f.id AND t.uid::text='<FIREBASE_UID>' AND t.is_active IS TRUE
 AND t.role_in_tenant::text='secretary') AS matching_memberships
FROM public.farms f WHERE f.schema_name='bereshit_farm';
