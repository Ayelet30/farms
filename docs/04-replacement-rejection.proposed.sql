-- REVIEW ONLY. Do not run as part of a deploy. Confirm actual column types,
-- triggers and active-request uniqueness using 00 before wiring the handlers.
-- As in 03, assumes uuid keys and an object payload. Authenticated staff only.
-- System rejections initiated by staff still supply the verified staff UID.
-- Never take the actor, schema or permission from an unverified payload.
BEGIN;
CREATE FUNCTION bereshit_farm.reject_replacement(
  p_request uuid, p_actor text, p_note text DEFAULT NULL, p_system boolean DEFAULT false
) RETURNS date LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
DECLARE
  r bereshit_farm.secretarial_requests%ROWTYPE;
  e bereshit_farm.lesson_occurrence_exceptions%ROWTYPE;
  saved bereshit_farm.lesson_occurrence_exceptions%ROWTYPE;
  pending text;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.tenant_users u JOIN public.farms f ON f.id = u.tenant_id
    WHERE f.schema_name = 'bereshit_farm' AND u.uid = p_actor AND u.is_active
      AND u.role_in_tenant IN ('secretary','admin')
  ) THEN RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501'; END IF;

  SELECT * INTO STRICT r FROM bereshit_farm.secretarial_requests
    WHERE id = p_request AND status = 'PENDING'
      AND request_type IN ('MAKEUP_LESSON','FILL_IN') FOR UPDATE;
  pending := CASE WHEN r.request_type = 'MAKEUP_LESSON'
    THEN 'נשלחה בקשה להשלמה' ELSE 'נשלחה בקשה למילוי מקום' END;
  SELECT * INTO STRICT e FROM bereshit_farm.lesson_occurrence_exceptions
    WHERE id = (r.payload::jsonb->>'base_lesson_uid')::uuid AND lesson_id = r.lesson_occ_id
      AND status::text = pending FOR UPDATE;
  IF r.payload::jsonb->>'original_lesson_date' IS NOT NULL AND
     (r.payload::jsonb->>'original_lesson_date')::date IS DISTINCT FROM e.occur_date
    THEN RAISE EXCEPTION 'Wrong occurrence'; END IF;
  PERFORM 1 FROM bereshit_farm.lessons WHERE id = e.lesson_id AND child_id = r.child_id FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Wrong child'; END IF;
  IF EXISTS (
    SELECT 1 FROM bereshit_farm.secretarial_requests other
    WHERE other.id <> r.id AND other.status = 'PENDING'
      AND other.request_type IN ('MAKEUP_LESSON','FILL_IN')
      AND other.payload::jsonb->>'base_lesson_uid' = e.id::text
  ) THEN RAISE EXCEPTION 'More than one pending request'; END IF;

  UPDATE bereshit_farm.lesson_occurrence_exceptions SET status = 'בוטל'
    WHERE id = e.id AND status::text = pending RETURNING * INTO STRICT saved;
  IF saved.is_makeup_allowed IS DISTINCT FROM e.is_makeup_allowed OR
     saved.is_billable IS DISTINCT FROM e.is_billable OR saved.status IS DISTINCT FROM 'בוטל'
    THEN RAISE EXCEPTION 'Unexpected source change'; END IF;

  UPDATE bereshit_farm.secretarial_requests SET status = CASE WHEN p_system
      THEN 'REJECTED_BY_SYSTEM' ELSE 'REJECTED' END,
    decided_at = clock_timestamp(), decided_by_uid = p_actor, decision_note = p_note
    WHERE id = r.id AND status = 'PENDING';
  IF NOT FOUND THEN RAISE EXCEPTION 'Request changed'; END IF;
  RETURN e.occur_date;
END;
$$;
REVOKE ALL ON FUNCTION bereshit_farm.reject_replacement(uuid,text,text,boolean)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION bereshit_farm.reject_replacement(uuid,text,text,boolean) TO service_role;
COMMIT;
-- Apply the same lock ordering to creation and approval, and enforce one pending
-- request per source. Notify only after commit. For enum status, cast the CASE
-- to the actual enum type established by 00. No service-only bypass of staff UID.
