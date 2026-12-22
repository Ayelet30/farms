-- Read-only. One result set, no personal details, no calls to billing or payment RPCs.
WITH families AS (
  SELECT uid FROM bereshit_farm.parents WHERE billing_day_of_month=10
), api AS (
  SELECT oid,rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')
), checks(section,detail) AS (
  SELECT 'population',jsonb_build_object('parents',(SELECT count(*) FROM bereshit_farm.parents),
    'day10',(SELECT count(*) FROM families),'israel_date',(now() AT TIME ZONE 'Asia/Jerusalem')::date)
  UNION ALL
  SELECT 'unresolved_charges',jsonb_build_object('status',c.status,'month',c.billing_month,
    'count',count(*),'day10',count(*) FILTER(WHERE c.parent_uid IN (SELECT uid FROM families)))
  FROM bereshit_farm.charges c
  WHERE lower(c.status) NOT IN ('draft','paid','succeeded','cancelled','void','canceled')
     OR (c.status='draft' AND c.provider_id IS NOT NULL)
  GROUP BY c.status,c.billing_month
  UNION ALL
  SELECT 'pending_documents',jsonb_build_object('status',d.status,'count',count(*))
  FROM bereshit_farm.payment_invoices d WHERE lower(d.status::text) IN ('pending','processing','queued','in_progress')
  GROUP BY d.status
  UNION ALL
  SELECT 'payment_flags',jsonb_build_object('status',to_jsonb(p)->>'status','invoice',p.invoice_status,'count',count(*))
  FROM bereshit_farm.payments p
  WHERE lower(coalesce(to_jsonb(p)->>'status','')) IN ('pending','processing','queued','submitted','authorized','in_progress')
     OR lower(p.invoice_status) IN ('pending','processing','queued')
  GROUP BY to_jsonb(p)->>'status',p.invoice_status
  UNION ALL
  SELECT 'staff_requests',jsonb_build_object('type',r.request_type,'status',r.status,'count',count(*))
  FROM bereshit_farm.secretarial_requests r
  WHERE r.request_type::text ~* 'pay|charge|bill|credit|תשלום|חיוב|גבייה|זיכוי'
    AND r.status::text ~* 'pending|open|process|wait|ממתין'
  GROUP BY r.request_type,r.status
  UNION ALL
  SELECT 'possible_payment_queues',jsonb_build_object('relation',table_name,'columns',jsonb_agg(column_name ORDER BY ordinal_position))
  FROM information_schema.columns WHERE table_schema='bereshit_farm'
    AND table_name ~* '(payment|charge|tranzila|transaction|checkout|request|queue|gateway|attempt|collection|intent)'
    AND table_name !~* '(rider|payroll|payment_plan|profile|special_charge)'
  GROUP BY table_name
  UNION ALL
  SELECT 'triggers',jsonb_build_object('table',t.tgrelid::regclass::text,'definition',pg_get_triggerdef(t.oid))
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid WHERE c.relnamespace='bereshit_farm'::regnamespace
    AND c.relname IN ('charges','charge_items','lesson_billing_items','parent_credits','payments','payment_invoices','child_special_charge_state')
    AND NOT t.tgisinternal AND t.tgenabled<>'D'
  UNION ALL
  SELECT 'api_writers',jsonb_build_object('role',r.rolname,'object',c.relname,'rls',c.relrowsecurity,
    'insert',has_any_column_privilege(r.oid,c.oid,'INSERT'),'update',has_any_column_privilege(r.oid,c.oid,'UPDATE'),
    'delete',has_table_privilege(r.oid,c.oid,'DELETE'))
  FROM pg_class c CROSS JOIN api r WHERE c.relnamespace='bereshit_farm'::regnamespace
    AND c.relkind IN ('r','p','v') AND c.relname ~ '(charge|lesson_billing|parent_credit|payment)'
    AND c.relname !~ '(rider|payroll|payment_plan|profile|special_charge)'
    AND (has_any_column_privilege(r.oid,c.oid,'INSERT,UPDATE') OR has_table_privilege(r.oid,c.oid,'DELETE'))
  UNION ALL
  SELECT 'rpc',jsonb_build_object('name',p.oid::regprocedure::text,'definer',p.prosecdef,'volatility',p.provolatile,
    'settings',p.proconfig,'roles',(SELECT jsonb_agg(rolname) FROM api r WHERE has_function_privilege(r.oid,p.oid,'EXECUTE')),
    'definition',CASE WHEN p.proname IN ('create_special_charge_items_for_parent','recalc_charge_amount')
      THEN pg_get_functiondef(p.oid) END)
  FROM pg_proc p WHERE p.pronamespace='bereshit_farm'::regnamespace AND p.prokind='f'
    AND (p.proname ~ '(charge|lesson_price|lesson_effective_price|lesson_payment_plan|parent_credit|reconcile_parent_month|edit_parent_billing|guard_parent_payment)'
      OR (p.prosecdef AND p.prosrc ~* '(charges|charge_items|lesson_billing_items|parent_credits|payments)'))
    AND p.proname !~ '(rider|payroll)'
  UNION ALL
  SELECT 'isolation',jsonb_build_object('role',r.rolname,
    'private_usage',has_schema_privilege(r.oid,n.oid,'USAGE'))
  FROM pg_namespace n CROSS JOIN api r WHERE n.nspname='bereshit_billing_private'
  UNION ALL
  SELECT 'specials_due',jsonb_build_object('overdue',count(*) FILTER(WHERE t.next_charge_date<date '2026-12-01'),
    'due_by_10',count(*) FILTER(WHERE t.next_charge_date<=date '2026-12-10'),
    'frequency_missing',count(*) FILTER(WHERE coalesce(s.charge_times_per_year,0)<=0))
  FROM bereshit_farm.child_special_charge_state t JOIN bereshit_farm.special_charges s ON s.id=t.special_charge_id
    JOIN bereshit_farm.children k ON k.child_uuid=t.child_id JOIN families f ON k.parent_uid=f.uid
  WHERE s.is_active AND s.amount>0
)
SELECT section,detail FROM checks ORDER BY section,detail::text;
