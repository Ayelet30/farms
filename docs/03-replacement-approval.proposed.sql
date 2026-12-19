-- REVIEW ONLY. Do not deploy until 00 establishes real types, locks, return
-- contracts, and confirms both book_* RPCs revalidate the requested slot.
-- This example assumes UUID keys, JSON/JSONB payload, and scalar lesson UUID
-- results. Verify which fields the existing validators update, and whether
-- they support an already-pending request. Replace casts as needed.
-- The same transaction handles MAKEUP_LESSON and FILL_IN. No client schema.
BEGIN;
CREATE FUNCTION bereshit_farm.approve_replacement(
  p_request uuid, p_actor text, p_note text DEFAULT NULL
) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, bereshit_farm AS $$
DECLARE
  r bereshit_farm.secretarial_requests%ROWTYPE;
  e bereshit_farm.lesson_occurrence_exceptions%ROWTYPE;
  orig bereshit_farm.lessons%ROWTYPE;
  teacher bereshit_farm.instructors%ROWTYPE;
  new_id bereshit_farm.lessons.id%TYPE;
  riding bereshit_farm.lessons.riding_type_id%TYPE;
  payload jsonb;
  from_time time;
  to_time time;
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
  payload := r.payload::jsonb;
  pending := CASE WHEN r.request_type = 'MAKEUP_LESSON'
    THEN 'נשלחה בקשה להשלמה' ELSE 'נשלחה בקשה למילוי מקום' END;
  SELECT * INTO STRICT e FROM bereshit_farm.lesson_occurrence_exceptions
    WHERE id = (payload->>'base_lesson_uid')::uuid AND lesson_id = r.lesson_occ_id
      AND status::text = pending AND is_makeup_allowed IS TRUE FOR UPDATE;
  IF (payload->>'original_lesson_date') IS NOT NULL AND
     (payload->>'original_lesson_date')::date IS DISTINCT FROM e.occur_date
    THEN RAISE EXCEPTION 'Wrong occurrence'; END IF;
  SELECT * INTO STRICT orig FROM bereshit_farm.lessons
    WHERE id = e.lesson_id AND child_id = r.child_id FOR SHARE;
  SELECT * INTO STRICT teacher FROM bereshit_farm.instructors
    WHERE id_number = r.instructor_id AND status = 'Active' FOR UPDATE;
  from_time := (payload->>'requested_start_time')::time;
  to_time := (payload->>'requested_end_time')::time;
  riding := payload->>'riding_type_id';
  IF from_time IS NULL OR to_time IS NULL OR from_time >= to_time
     OR r.from_date IS NULL OR riding IS NULL THEN RAISE EXCEPTION 'Invalid slot'; END IF;

  -- Use one locking protocol across all booking paths (including direct
  -- bookings). The validators must derive real capacity from the target slot
  -- under lock, reject overlaps for this child and instructor, and honor 02.
  -- Never trust the source capacity or a client-provided current_booked.
  PERFORM pg_advisory_xact_lock(hashtextextended(
    'bereshit_farm:child:' || r.child_id::text || ':' || r.from_date::text, 0));
  IF EXISTS (SELECT 1 FROM bereshit_farm.lessons
             WHERE base_lesson_uid = e.id AND status IS DISTINCT FROM 'בוטל')
    THEN RAISE EXCEPTION 'Already consumed'; END IF;

  -- Only if the two existing booking RPCs expect a cancelled source.
  -- This transition remains uncommitted. Any exception rolls back all writes.
  UPDATE bereshit_farm.lesson_occurrence_exceptions SET status = 'בוטל' WHERE id = e.id;
  IF r.request_type = 'MAKEUP_LESSON' THEN
    new_id := bereshit_farm.book_makeup_lesson_with_validation(
      p_child_id => r.child_id, p_instructor_id_number => teacher.id_number,
      p_instructor_uid => teacher.uid, p_occur_date => r.from_date,
      p_start_time => from_time, p_end_time => to_time, p_base_lesson_uid => e.id,
      p_payment_source => orig.payment_source, p_approval_id => orig.approval_id,
      p_payment_plan_id => orig.payment_plan_id, p_riding_type_id => riding,
      p_capacity => NULL, p_current_booked => 1);
  ELSE
    new_id := bereshit_farm.book_occupancy_lesson_with_validation(
      p_child_id => r.child_id, p_instructor_id_number => teacher.id_number,
      p_instructor_uid => teacher.uid, p_occur_date => r.from_date,
      p_start_time => from_time, p_end_time => to_time, p_base_lesson_uid => e.id,
      p_base_lesson_date => e.occur_date, p_payment_source => orig.payment_source,
      p_approval_id => orig.approval_id, p_payment_plan_id => orig.payment_plan_id,
      p_riding_type_id => riding, p_capacity => NULL, p_current_booked => 1);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM bereshit_farm.lessons l
    WHERE l.id = new_id AND l.base_lesson_uid = e.id AND l.child_id = r.child_id
      AND l.instructor_uid = teacher.uid AND l.status = 'אושר'
      AND l.start_time = from_time AND l.end_time = to_time)
    THEN RAISE EXCEPTION 'Booking failed'; END IF;

  UPDATE bereshit_farm.lesson_occurrence_exceptions SET status = 'הושלם', is_makeup_allowed = false
    WHERE id = e.id AND status IN ('בוטל','הושלם')
      AND is_billable IS NOT DISTINCT FROM e.is_billable;
  IF NOT FOUND THEN RAISE EXCEPTION 'Source changed'; END IF;
  UPDATE bereshit_farm.secretarial_requests SET status = 'APPROVED',
    decided_at = clock_timestamp(), decided_by_uid = p_actor, decision_note = p_note
    WHERE id = r.id AND status = 'PENDING';
  IF NOT FOUND THEN RAISE EXCEPTION 'Request changed'; END IF;
  RETURN new_id;
END;
$$;
REVOKE ALL ON FUNCTION bereshit_farm.approve_replacement(uuid,text,text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION bereshit_farm.approve_replacement(uuid,text,text) TO service_role;
COMMIT;
-- Call once from verified Firebase handlers instead of their three writes.
-- Notify only after commit. Rejection should take the same locks in the same
-- order, update only the source status and request, and preserve both flags.
