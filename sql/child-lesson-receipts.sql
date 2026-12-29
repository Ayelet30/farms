-- Optional read-only adapter for the private ledger installed by 14–17.
-- Run only after approval, in a database with the Bereshit closing module.
BEGIN;
CREATE OR REPLACE FUNCTION bereshit_farm.child_lesson_receipts(p_child_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path=pg_catalog,pg_temp AS $fn$
DECLARE
  claims jsonb := nullif(current_setting('request.jwt.claims',true),'')::jsonb;
  family text;
BEGIN
  -- Same membership conditions as check_secretary(), without its FOR SHARE
  -- locks, so the whole read can also run in a read-only transaction.
  IF current_setting('role',true) IS DISTINCT FROM 'authenticated'
     OR claims->>'role' IS DISTINCT FROM 'authenticated'
     OR claims->>'role_in_tenant' IS DISTINCT FROM 'secretary'
     OR nullif(claims->>'sub','') IS NULL
     OR NOT EXISTS (
       SELECT FROM public.farms f JOIN public.tenant_users u ON u.tenant_id=f.id
       WHERE f.schema_name='bereshit_farm' AND f.id::text=claims->>'tenant_id'
         AND u.uid::text=claims->>'sub' AND u.is_active AND u.role_in_tenant::text='secretary'
     )
  THEN RAISE insufficient_privilege; END IF;

  SELECT parent_uid INTO family FROM bereshit_farm.children WHERE child_uuid=p_child_id;
  IF family IS NULL THEN RAISE insufficient_privilege; END IF;
  -- closing_lines can report a transfer matched on lesson/day only. Require
  -- the exact source item as well. Never return comments, receipts or siblings.
  RETURN (
    WITH closing AS MATERIALIZED (
      SELECT x FROM bereshit_billing_private.closing_lines(family) x
      WHERE x->>'child'=p_child_id::text
    )
    SELECT coalesce(jsonb_agg(jsonb_build_object(
      'source',b.id,'sourceCharge',b.charge_id,'child',b.child_id,'lesson',b.lesson_id,
      'day',b.occur_date,'original',b.amount_agorot,'exception',c.x->>'exception',
      'prior',c.x->'prior','reason',c.x->>'reason',
      'bankAmount',t.amount_agorot,'bankDate',t.transferred,
      'pending',t.item IS NULL AND r.line_key IS NOT NULL,
      'conflict',(coalesce((c.x->>'bankAmount')::int,0)>0 AND t.item IS NULL)
    )), '[]'::jsonb)
    FROM bereshit_farm.lesson_billing_items b
    JOIN bereshit_farm.charges h ON h.id=b.charge_id AND h.parent_uid=family
    LEFT JOIN closing c ON c.x->>'source'=b.id::text
    LEFT JOIN bereshit_billing_private.closing_transfer t
      ON t.item=b.id AND t.charge_id=b.charge_id AND t.parent_uid=family
      AND t.child_id=b.child_id AND t.lesson_id=b.lesson_id AND t.occur_date=b.occur_date
      AND nullif(btrim(t.receipt),'') IS NOT NULL
    LEFT JOIN bereshit_billing_private.reported_transfer r
      ON r.line_key=encode(sha256(convert_to(b.id::text,'UTF8')),'hex')
    WHERE b.child_id=p_child_id AND (c.x IS NOT NULL OR t.item IS NOT NULL OR r.line_key IS NOT NULL)
  );
END
$fn$;
REVOKE ALL ON FUNCTION bereshit_farm.child_lesson_receipts(uuid) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION bereshit_farm.child_lesson_receipts(uuid) TO authenticated;
COMMIT;
