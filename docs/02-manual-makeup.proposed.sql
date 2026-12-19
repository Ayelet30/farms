-- OPTIONAL DESIGN ONLY. Requires explicit approval and review of 00. No backfill.
-- A separate restricted table avoids allowing a parent to escalate privileges
-- by editing a flag or inserting a request. Match the real exception id type first.
BEGIN;
CREATE TABLE bereshit_farm.makeup_decisions (
  exception_id uuid PRIMARY KEY REFERENCES bereshit_farm.lesson_occurrence_exceptions(id) ON DELETE CASCADE,
  allowed boolean NOT NULL,
  decided_by_uid text NOT NULL,
  decided_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE bereshit_farm.makeup_decisions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON bereshit_farm.makeup_decisions FROM PUBLIC, anon, authenticated;

-- Service only. Call with the verified Firebase UID from the tenant access guard.
-- Also call within the INSERT transaction for a new manual grant, including a
-- farm closure. A grant of true when automatic eligibility is already true
-- must still be recordable. Matching id/date/status alone cannot prove intent.
CREATE FUNCTION bereshit_farm.set_manual_makeup(
  p_exception uuid, p_lesson uuid, p_date date, p_expected boolean,
  p_allowed boolean, p_actor text
) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
BEGIN
  IF p_allowed IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.tenant_users u JOIN public.farms f ON f.id = u.tenant_id
    WHERE f.schema_name = 'bereshit_farm' AND u.uid = p_actor AND u.is_active
    AND u.role_in_tenant IN ('secretary','admin')
  ) THEN RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501'; END IF;

  UPDATE bereshit_farm.lesson_occurrence_exceptions
    SET is_makeup_allowed = p_allowed
    WHERE id = p_exception AND lesson_id = p_lesson AND occur_date = p_date
      AND status = 'בוטל' AND is_makeup_allowed IS NOT DISTINCT FROM p_expected;
  IF NOT FOUND THEN RAISE EXCEPTION 'Stale or consumed occurrence'; END IF;
  INSERT INTO bereshit_farm.makeup_decisions(exception_id, allowed, decided_by_uid)
    VALUES (p_exception, p_allowed, p_actor)
  ON CONFLICT (exception_id) DO UPDATE SET allowed = excluded.allowed,
    decided_by_uid = excluded.decided_by_uid, decided_at = clock_timestamp();
END;
$$;
REVOKE ALL ON FUNCTION bereshit_farm.set_manual_makeup(uuid,uuid,date,boolean,boolean,text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION bereshit_farm.set_manual_makeup(uuid,uuid,date,boolean,boolean,text) TO service_role;
GRANT SELECT, INSERT, UPDATE ON bereshit_farm.makeup_decisions TO service_role;
COMMIT;

-- Integration sketch for the existing validated candidate / booking functions only.
-- Resolve the manual decision in trusted SQL after authenticating the caller,
-- verifying child ownership and locking the exact source on booking.
--   e.is_makeup_allowed IS TRUE AND e.status = 'בוטל'
--   AND (EXISTS (SELECT 1 FROM bereshit_farm.makeup_decisions d
--                WHERE d.exception_id = e.id AND d.allowed)
--        OR (within_automatic_quota AND within_automatic_date_window))
-- A recorded denial must also exclude a source. Preserve the marker on rejection.
-- Invalidate on restore/reuse of an exception id. Never infer old approvals
-- from today's settings. Preserve existing grants pending explicit review.
-- Pass source id to searches that currently accept child id only, validate the
-- supplied search interval and ownership. Availability, capacity, no overlaps,
-- child/instructor eligibility, farm closure, pending and prior consumption
-- remain unconditional. Searches must never mutate the cancellation.
-- Review RLS/ACLs before allowing existing clients to change eligibility:
-- direct updates must not bypass or forge the authenticated manual decision.
