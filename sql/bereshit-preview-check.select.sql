-- Bereshit. Read-only. No RPC execution, names, parent IDs, query text or ticket contents.
-- Run in SQL Editor during an existing run and/or afterwards. Capture twice for counter deltas.
BEGIN READ ONLY;
WITH targets AS (
  SELECT p.* FROM pg_proc p
  WHERE p.pronamespace IN ('bereshit_farm'::regnamespace,'bereshit_billing_private'::regnamespace)
    AND p.proname IN ('plan','reconcile_parent_month','check_secretary','recalc_charge_amount',
      'get_default_lesson_price_agorot','get_lesson_price_agorot','get_lesson_effective_price_agorot','get_lesson_payment_plan_id')
), keys(rel,cols) AS (VALUES
  ('charges','parent_uid,billing_month'), ('children','parent_uid'), ('lessons','child_id'),
  ('lesson_occurrence_exceptions','lesson_id,occur_date'), ('lesson_billing_items','lesson_id,occur_date'),
  ('lesson_billing_items','charge_id'), ('payments','charge_id'), ('payments','parent_uid'),
  ('payment_invoices','payment_id'), ('payment_invoices','charge_id'), ('payment_invoices','parent_uid'),
  ('charge_items','charge_id'), ('charge_items','parent_uid'), ('charge_items','related_lesson_id'),
  ('parent_credits','parent_uid'), ('parent_credits','related_charge_id'), ('child_special_charge_state','child_id')
), idx AS (
  SELECT t.relname rel, i.indexrelid::regclass::text idx_name, am.amname,
    ARRAY(SELECT a.attname::text FROM unnest(i.indkey) WITH ORDINALITY k(num,pos)
      LEFT JOIN pg_attribute a ON a.attrelid=t.oid AND a.attnum=k.num
      WHERE k.pos<=i.indnkeyatts ORDER BY k.pos) cols
  FROM pg_index i JOIN pg_class t ON t.oid=i.indrelid
  JOIN pg_class ix ON ix.oid=i.indexrelid JOIN pg_am am ON am.oid=ix.relam
  WHERE t.relnamespace='bereshit_farm'::regnamespace AND i.indisvalid AND i.indisready
    AND i.indpred IS NULL AND am.amname='btree'
), missing AS (
  SELECT k.* FROM keys k JOIN pg_class t ON t.relname=k.rel AND t.relnamespace='bereshit_farm'::regnamespace
  WHERE t.relkind='r' AND NOT EXISTS(SELECT FROM idx i WHERE i.rel=k.rel
     AND i.cols[1:cardinality(string_to_array(k.cols,','))]=string_to_array(k.cols,','))
), output AS (
  SELECT '01 environment' section, jsonb_build_object('sample',clock_timestamp(),
    'editor_timeout_only',current_setting('statement_timeout'),'track_functions',current_setting('track_functions'),
    'statistics_since',(SELECT stats_reset FROM pg_stat_database WHERE datname=current_database()),
    'pg_stat_statements_schema',(SELECT extnamespace::regnamespace::text FROM pg_extension WHERE extname='pg_stat_statements')) info
  UNION ALL
  SELECT '02 role settings',jsonb_build_object('role',r.rolname,'global',r.rolconfig_filtered,
    'database_override',d.settings)
  FROM (SELECT rolname,oid,ARRAY(SELECT x FROM unnest(rolconfig) x
    WHERE split_part(x,'=',1) IN ('statement_timeout','lock_timeout','pgrst.db_pre_request')) rolconfig_filtered
    FROM pg_roles WHERE rolname IN ('authenticated','authenticator')) r
  LEFT JOIN LATERAL (SELECT ARRAY(SELECT x FROM unnest(s.setconfig) x
    WHERE split_part(x,'=',1) IN ('statement_timeout','lock_timeout','pgrst.db_pre_request')) settings
    FROM pg_db_role_setting s WHERE s.setrole=r.oid AND s.setdatabase=(SELECT oid FROM pg_database WHERE datname=current_database())) d ON true
  UNION ALL
  SELECT '03 database defaults',jsonb_build_object('setting',x)
  FROM pg_db_role_setting s CROSS JOIN LATERAL unnest(s.setconfig) x
  WHERE setrole=0 AND setdatabase=(SELECT oid FROM pg_database WHERE datname=current_database())
    AND split_part(x,'=',1) IN ('statement_timeout','lock_timeout','pgrst.db_pre_request')
  UNION ALL
  SELECT '04 functions',jsonb_build_object('function',p.oid::regprocedure::text,
    'version',md5(replace(p.prosrc,chr(13),'')), 'timeouts',ARRAY(SELECT x FROM unnest(p.proconfig) x
       WHERE split_part(x,'=',1) IN ('statement_timeout','lock_timeout')),
    'calls',s.calls,'total_ms',round(s.total_time::numeric,2),'self_ms',round(s.self_time::numeric,2),
    'mean_ms',round((s.total_time/nullif(s.calls,0))::numeric,3))
  FROM targets p LEFT JOIN pg_stat_user_functions s ON s.funcid=p.oid
  UNION ALL
  SELECT '05 live requests',jsonb_build_object('role',a.usename,'age_ms',round(extract(epoch FROM clock_timestamp()-a.query_start)*1000),
    'wait_type',a.wait_event_type,'wait',a.wait_event,'blockers',cardinality(pg_blocking_pids(a.pid)))
  FROM pg_stat_activity a WHERE a.datname=current_database() AND a.pid<>pg_backend_pid()
    AND a.state='active' AND a.query ILIKE '%reconcile_parent_month%'
    AND (a.query ILIKE '%bereshit_farm%' OR EXISTS (
      SELECT FROM pg_locks l JOIN pg_class c ON l.relation=c.oid
      WHERE l.pid=a.pid AND l.database=a.datid AND c.relnamespace IN ('bereshit_farm'::regnamespace,'bereshit_billing_private'::regnamespace)))
  UNION ALL
  SELECT '06 cumulative scans',jsonb_build_object('relation',relname,'rows_est',n_live_tup,'seq_scan',seq_scan,
    'seq_rows',seq_tup_read,'idx_scan',idx_scan,'idx_rows',idx_tup_fetch,'analyzed',greatest(last_analyze,last_autoanalyze))
  FROM pg_stat_user_tables WHERE (schemaname='bereshit_farm' AND relname IN (SELECT rel FROM keys))
    OR (schemaname='bereshit_billing_private' AND relname IN ('review_ticket','lesson_evidence'))
  UNION ALL
  SELECT '07 missing btree prefix (review only)',jsonb_build_object('table',rel,'keys',cols,
    'candidate_only',format('CREATE INDEX CONCURRENTLY %I ON bereshit_farm.%I (%s);',
    'bp26_'||rel||'_'||replace(cols,',','_'),rel,cols)) FROM missing
  UNION ALL
  SELECT '08 occurrence source',jsonb_build_object('relation',c.relname,'kind',c.relkind,
    'definition_hash',CASE WHEN c.relkind IN ('v','m') THEN md5(pg_get_viewdef(c.oid)) END)
  FROM pg_class c WHERE c.relnamespace='bereshit_farm'::regnamespace AND c.relname IN ('lessons_occurrences','v_parent_charges')
)
SELECT section,info FROM output ORDER BY section,info::text;
ROLLBACK;
