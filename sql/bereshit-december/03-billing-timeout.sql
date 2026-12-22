-- Reproduce the RPC setting required by 04. Applies only to this Bereshit function.
BEGIN;
SET LOCAL search_path = pg_catalog,pg_temp;
SET LOCAL lock_timeout = '2s';
DO $guard$
BEGIN
  IF NOT EXISTS (
    SELECT FROM pg_proc
    WHERE oid='bereshit_farm.reconcile_parent_month(text,date,text,text,boolean)'::regprocedure
      AND prosecdef AND md5(translate(prosrc,chr(13),''))='b25481fd0bad58f7d53127426ec1b583'
  ) OR EXISTS (SELECT FROM bereshit_billing_private.payment_in_progress)
  THEN RAISE EXCEPTION 'Unexpected billing version or collection in progress'; END IF;
END;
$guard$;
ALTER FUNCTION bereshit_farm.reconcile_parent_month(text,date,text,text,boolean)
  SET statement_timeout = '60s';
COMMIT;
