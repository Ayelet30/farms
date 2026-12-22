-- Bereshit only. Install once, with scheduling and billing paused.
-- No retroactive data repair. Existing application functions keep their OIDs and ACLs.
BEGIN;
SET LOCAL search_path = pg_catalog,pg_temp;
SET LOCAL lock_timeout = '3s';
DO $release$
DECLARE f record;
BEGIN
  FOR f IN SELECT * FROM (VALUES
    ('cancel_child_lessons_from_date(uuid,date)','4a61274e688ddd45f4ddeb97cff0e699'),
    ('inactivate_child_lessons_from_date(uuid,date)','545decc8705f0cd1aedf916de6057de8'),
    ('end_lesson_series(uuid,date,text)','8af5896d68388ed6f166a5ff1c142b51'),
    ('move_lesson_occurrence(uuid,date,text,timestamp,timestamp,text,public.tenant_role,text)','3e2155874a9747b8bfb6b9c398b44c10'),
    ('schedule_child_inactivation(uuid,date,text)','2070ba5f6b6a8453ab80e6ec6d73d6b3'),
    ('schedule_child_inactivation(uuid,date)','b87d9954f842a4754c94d2c1070f482b'),
    ('process_due_child_deletions()','3a8229eb5a656179a12c60ba5be3485f'),
    ('find_makeup_slots_week_to_week(uuid,text,date)','88a46df1a4dec32d8a60e4db2cc43711')
  ) v(signature,digest) LOOP
    IF NOT EXISTS (SELECT FROM pg_proc WHERE oid=to_regprocedure('bereshit_farm.'||f.signature)
         AND md5(translate(prosrc,chr(13),''))=f.digest) THEN
      RAISE EXCEPTION 'Unexpected Bereshit version: %',f.signature;
    END IF;
  END LOOP;
  IF EXISTS (SELECT FROM bereshit_billing_private.payment_in_progress)
    THEN RAISE EXCEPTION 'Collection in progress'; END IF;
END;
$release$;

CREATE SCHEMA bereshit_schedule_private;
REVOKE ALL ON SCHEMA bereshit_schedule_private FROM PUBLIC,anon,authenticated,service_role;

CREATE TABLE bereshit_schedule_private.move_history (
  event_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  actor_uid text NOT NULL, source_day date NOT NULL, lesson_id uuid NOT NULL,
  old_move jsonb, new_move jsonb NOT NULL, override_reason text,
  conflicts text[] NOT NULL
);
CREATE TABLE bereshit_schedule_private.absence_log (
  absence_id uuid PRIMARY KEY, recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  actor_uid text, request_id uuid UNIQUE, affected jsonb NOT NULL, review jsonb NOT NULL
);
CREATE TABLE bereshit_schedule_private.retired_markers (
  note_id uuid PRIMARY KEY, retired_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  original_note jsonb NOT NULL
);

-- Date ranges with partial hours apply the same local window on every date.
CREATE FUNCTION bereshit_schedule_private.overlaps_absence(
  d date, s time, e time, lo timestamp, hi timestamp, full_day boolean
) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=pg_catalog,pg_temp AS $$
  -- Older all_day flags can disagree with stored hours. Never widen a partial interval.
  SELECT CASE WHEN full_day AND lo::time=time '00:00' AND (hi=lo OR hi::time>=time '23:59')
      THEN d BETWEEN lo::date AND hi::date
    WHEN full_day IS NOT TRUE AND hi::time>lo::time THEN d BETWEEN lo::date AND hi::date AND s<hi::time AND e>lo::time
    ELSE d+s<hi AND d+e>lo END;
$$;

CREATE FUNCTION bereshit_schedule_private.unavailable(who text,d date,s time,e time)
RETURNS boolean LANGUAGE sql STABLE SET search_path=pg_catalog,pg_temp AS $$
  SELECT EXISTS(SELECT FROM bereshit_farm.instructor_unavailability u
    WHERE u.instructor_id_number=who AND bereshit_schedule_private.overlaps_absence(
      d,s,e,u.from_ts,u.to_ts,u.all_day));
$$;

-- The same finite upper bound as lessons_occurrences. In particular a closed
-- repeat_weeks=1 series with no explicit end has exactly ONE slot. Giving it
-- an arbitrary later series_end_date would turn it into a repeating series.
CREATE FUNCTION bereshit_schedule_private.last_bound(l bereshit_farm.lessons)
RETURNS date LANGUAGE sql IMMUTABLE SET search_path=pg_catalog,pg_temp AS $$
  SELECT CASE WHEN l.is_open_ended OR (l.repeat_weeks=1 AND l.series_end_date IS NOT NULL)
    THEN l.series_end_date
    ELSE least(l.series_end_date,l.anchor_week_start+bereshit_farm.day_name_to_offset(l.day_of_week)
               +7*greatest(l.repeat_weeks-1,0)) END;
$$;

-- Do not delete office notes or free text. Preserve a copy of each redundant
-- automatic label, including its original timestamp.
CREATE FUNCTION bereshit_schedule_private.retire_marker(lid uuid,d date)
RETURNS void LANGUAGE sql SET search_path=pg_catalog,pg_temp AS $$
  WITH retired AS (
    DELETE FROM bereshit_farm.lesson_notes_simple q
    WHERE q.lesson_id=lid AND q.occur_date=d AND q.category='child_inactivation'
      AND q.note IN ('שיעור פרידה','שיעור אחד לפני האחרון')
    RETURNING q.*
  )
  INSERT INTO bereshit_schedule_private.retired_markers(note_id,original_note)
    SELECT r.id,to_jsonb(r) FROM retired r;
$$;

CREATE FUNCTION bereshit_schedule_private.mark_last_lessons(kid uuid,cutoff date)
RETURNS void LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp AS $$
DECLARE slot record; wanted jsonb; label text;
BEGIN
  -- Rank before testing historical evidence. An unknown last lesson must not
  -- cause a previous attended slot to be declared the farewell by default.
  WITH ranked AS (
    SELECT o.lesson_id,o.occur_date,o.start_time,evidence.present,
      row_number() OVER (ORDER BY o.occur_date DESC,o.start_time DESC,o.lesson_id) AS pos,
      count(*) OVER (PARTITION BY o.lesson_id,o.occur_date) AS copies
    FROM bereshit_farm.lessons_occurrences o
    CROSS JOIN LATERAL (SELECT EXISTS (
      SELECT FROM bereshit_farm.lesson_attendance a WHERE a.child_id=kid AND a.lesson_id=o.lesson_id
        AND a.occur_date=o.occur_date AND a.attendance_status='present') AS present) evidence
    WHERE o.child_id=kid AND o.occur_date<cutoff AND o.status IN ('אושר','בוצע','הושלם')
      AND o.is_cancellation IS FALSE
      AND (evidence.present OR NOT bereshit_schedule_private.unavailable(o.instructor_id,o.occur_date,o.start_time,o.end_time))
      AND NOT EXISTS (SELECT FROM bereshit_farm.lesson_occurrence_exceptions e
        WHERE e.lesson_id=o.lesson_id AND e.occur_date IN (o.occur_date,o.original_occur_date) AND e.status='בוטל')
      AND NOT EXISTS (SELECT FROM bereshit_farm.lesson_attendance a WHERE a.lesson_id=o.lesson_id
        AND a.child_id=kid AND a.occur_date IN (o.occur_date,o.original_occur_date)
        AND a.attendance_status IN ('absent','excused'))
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object('id',r.lesson_id,'d',r.occur_date,
    'label',CASE r.pos WHEN 1 THEN 'שיעור פרידה' ELSE 'שיעור אחד לפני האחרון' END)),'[]')
  INTO wanted FROM ranked r WHERE r.pos<=2 AND r.copies=1 AND (
    r.present OR r.occur_date+r.start_time>clock_timestamp() AT TIME ZONE 'Asia/Jerusalem');
  FOR slot IN SELECT q.lesson_id,q.occur_date FROM bereshit_farm.lesson_notes_simple q
    WHERE q.child_id=kid AND q.category='child_inactivation' AND q.note IN ('שיעור פרידה','שיעור אחד לפני האחרון')
      AND NOT EXISTS (SELECT FROM jsonb_array_elements(wanted) w
        WHERE w->>'id'=q.lesson_id::text AND (w->>'d')::date=q.occur_date AND w->>'label'=q.note)
  LOOP
    PERFORM bereshit_schedule_private.retire_marker(slot.lesson_id,slot.occur_date);
  END LOOP;
  INSERT INTO bereshit_farm.lesson_notes_simple(lesson_id,child_id,occur_date,note,category)
    SELECT (w->>'id')::uuid,kid,(w->>'d')::date,w->>'label','child_inactivation'
    FROM jsonb_array_elements(wanted) w
    WHERE NOT EXISTS (SELECT FROM bereshit_farm.lesson_notes_simple q
      WHERE q.lesson_id=(w->>'id')::uuid AND q.occur_date=(w->>'d')::date AND q.child_id=kid
        AND q.category='child_inactivation')
    ON CONFLICT DO NOTHING;
END;
$$;

-- Reuse one shortening operation for direct edits, inactivation and the nightly cutoff.
CREATE FUNCTION bereshit_schedule_private.shorten(lid uuid,requested date,allow_empty boolean)
RETURNS boolean LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp AS $$
DECLARE l bereshit_farm.lessons%ROWTYPE; first_day date; bound date; last_day date;
BEGIN
  SELECT * INTO STRICT l FROM bereshit_farm.lessons WHERE id=lid FOR UPDATE;
  first_day:=l.anchor_week_start+bereshit_farm.day_name_to_offset(l.day_of_week);
  IF requested IS NULL OR first_day IS NULL OR l.appointment_kind IS DISTINCT FROM 'therapy_series'
     OR (NOT allow_empty AND requested<first_day) THEN RAISE EXCEPTION 'תאריך סיום או סדרה לא תקינים'; END IF;
  bound:=bereshit_schedule_private.last_bound(l);
  IF l.status='בוטל' THEN RETURN false; END IF;
  last_day:=requested;
  -- Even a one-slot generator can have been moved beyond its nominal last day.
  IF EXISTS (SELECT FROM bereshit_farm.lesson_occurrence_changes m WHERE m.lesson_id=lid
       AND m.change_type='MOVE' AND (m.occur_date<=last_day) IS DISTINCT FROM
       ((m.new_start_datetime AT TIME ZONE 'Asia/Jerusalem')::date<=last_day))
    THEN RAISE EXCEPTION 'הזזה חוצה את מועד הסיום. יש לבדוק את המופע לפני קיצור הסדרה'; END IF;
  IF requested>=bound THEN RETURN false; END IF;
  -- A retrospective cutoff must not make an unverified lesson disappear.
  IF last_day <= (clock_timestamp() AT TIME ZONE 'Asia/Jerusalem')::date AND EXISTS (
    SELECT FROM bereshit_farm.lessons_occurrences o
    WHERE o.lesson_id=lid AND o.occur_date>last_day
      AND o.occur_date+o.start_time<=clock_timestamp() AT TIME ZONE 'Asia/Jerusalem'
      AND o.is_cancellation IS NOT TRUE AND NOT EXISTS (
        SELECT FROM bereshit_farm.lesson_attendance a WHERE a.lesson_id=lid AND a.child_id=l.child_id
          AND a.occur_date=o.occur_date AND a.attendance_status IN ('absent','excused')))
    THEN RAISE EXCEPTION 'שיעור היסטורי ללא הכרעה אחרי מועד הסיום. נדרש בירור'; END IF;
  IF EXISTS (SELECT FROM bereshit_farm.lesson_attendance a WHERE a.lesson_id=lid
      AND a.occur_date>last_day AND a.attendance_status='present')
    OR EXISTS (SELECT FROM bereshit_farm.lesson_occurrence_exceptions e WHERE e.lesson_id=lid
      AND e.occur_date>last_day AND e.status<>'בוטל')
    OR EXISTS (SELECT FROM bereshit_farm.lesson_notes_simple n WHERE n.lesson_id=lid
      AND n.occur_date>last_day AND n.category IS DISTINCT FROM 'child_inactivation' AND nullif(trim(n.note),'') IS NOT NULL)
    THEN RAISE EXCEPTION 'יש נוכחות, החלטה או הערה אחרי תאריך הסיום. נדרש בירור'; END IF;
  UPDATE bereshit_farm.lessons SET series_end_date=last_day,
    status=CASE WHEN last_day<first_day THEN 'בוטל' ELSE status END,
    -- Preserve the generator for open series. The inclusive end still caps it.
    repeat_weeks=CASE WHEN is_open_ended OR repeat_weeks=1 THEN repeat_weeks
      ELSE least(repeat_weeks,greatest(1,(last_day-first_day)/7+1)) END
  WHERE id=lid;
  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION bereshit_farm.end_lesson_series(
  p_lesson_id uuid,p_effective_occur_date date,p_note text DEFAULT NULL)
RETURNS TABLE(lesson_id uuid,series_end_date date,updated_repeat_weeks integer,is_open_ended boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE kid uuid; cutoff date;
BEGIN
  PERFORM pg_advisory_xact_lock(187061,291);
  LOCK TABLE bereshit_farm.lessons_occurrences,bereshit_farm.lesson_attendance,
    bereshit_farm.lesson_notes_simple IN SHARE MODE;
  IF bereshit_schedule_private.shorten(p_lesson_id,p_effective_occur_date,false) THEN
    SELECT l.child_id,k.scheduled_deletion_at::date INTO kid,cutoff
    FROM bereshit_farm.lessons l JOIN bereshit_farm.children k ON k.child_uuid=l.child_id WHERE l.id=p_lesson_id;
    IF cutoff IS NOT NULL THEN PERFORM bereshit_schedule_private.mark_last_lessons(kid,cutoff); END IF;
  END IF;
  RETURN QUERY SELECT l.id,l.series_end_date,l.repeat_weeks,l.is_open_ended FROM bereshit_farm.lessons l WHERE l.id=p_lesson_id;
END;
$$;

CREATE OR REPLACE FUNCTION bereshit_farm.inactivate_child_lessons_from_date(p_child_uuid uuid,p_from_date date)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE rec record;
BEGIN
  IF p_child_uuid IS NULL OR p_from_date IS NULL THEN RAISE EXCEPTION 'נדרשים ילד ותאריך השבתה'; END IF;
  PERFORM pg_advisory_xact_lock(187061,291);
  LOCK TABLE bereshit_farm.lessons_occurrences,bereshit_farm.lesson_attendance,
    bereshit_farm.lesson_notes_simple IN SHARE MODE;
  FOR rec IN SELECT id FROM bereshit_farm.lessons WHERE child_id=p_child_uuid
    AND appointment_kind='therapy_series' AND status<>'בוטל' ORDER BY id
  LOOP
    PERFORM bereshit_schedule_private.shorten(rec.id,p_from_date-1,true);
  END LOOP;

  -- Non-series: use the displayed date for eligibility and the source key for writing.
  -- A conflict never changes a previous decision, note, makeup entitlement or price.
  FOR rec IN
    SELECT o.*,coalesce(o.original_occur_date,o.occur_date) AS source_day
    FROM bereshit_farm.lessons_occurrences o
    WHERE o.child_id=p_child_uuid AND o.appointment_kind<>'therapy_series' AND o.occur_date>=p_from_date
      AND o.occur_date+o.start_time>clock_timestamp() AT TIME ZONE 'Asia/Jerusalem'
      AND o.status IN ('אושר','ממתין לאישור') AND o.is_cancellation IS FALSE
      AND NOT EXISTS (SELECT FROM bereshit_farm.lesson_occurrence_exceptions e
        WHERE e.lesson_id=o.lesson_id AND e.occur_date IN (o.occur_date,o.original_occur_date))
      AND NOT EXISTS (SELECT FROM bereshit_farm.lesson_attendance a
        WHERE a.lesson_id=o.lesson_id AND a.occur_date IN (o.occur_date,o.original_occur_date))
      AND NOT EXISTS (SELECT FROM bereshit_farm.lesson_notes_simple n
        WHERE n.lesson_id=o.lesson_id AND n.occur_date IN (o.occur_date,o.original_occur_date)
          AND n.category IS DISTINCT FROM 'child_inactivation')
  LOOP
    INSERT INTO bereshit_farm.lesson_occurrence_exceptions
      (lesson_id,occur_date,status,note,canceller_role,cancelled_at,is_makeup_allowed,is_billable)
    VALUES(rec.lesson_id,rec.source_day,'בוטל','בוטל עקב הפיכת ילד/ה ללא פעיל/ה','secretary',now(),false,false)
    ON CONFLICT (lesson_id,occur_date) DO NOTHING;
  END LOOP;
  PERFORM bereshit_schedule_private.mark_last_lessons(p_child_uuid,p_from_date);
END;
$$;

-- The due-deletion job used to bound only repeat_weeks, which cannot truncate
-- a one-week generator with an explicit end. Keep its invoker rights and count.
CREATE OR REPLACE FUNCTION bereshit_farm.cancel_child_lessons_from_date(p_child_id uuid,p_from_date date)
RETURNS integer LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp AS $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM bereshit_farm.lessons
    WHERE child_id=p_child_id AND coalesce(status,'')<>'בוטל';
  PERFORM bereshit_farm.inactivate_child_lessons_from_date(p_child_id,p_from_date);
  RETURN n;
END;
$$;

-- One PostgREST transaction. Only these inserted rows are returned for notification.
CREATE FUNCTION bereshit_farm.record_instructor_absence(p_absence jsonb,p_request jsonb,
  p_decided_by text,p_decision_note text,p_cancel_note text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE
  u bereshit_farm.instructor_unavailability%ROWTYPE; req bereshit_farm.secretarial_requests%ROWTYPE;
  cfg bereshit_farm.farm_settings%ROWTYPE; bill boolean; makeup boolean;
  new_id uuid; r record; why text; affected jsonb:='[]'; review jsonb:='[]';
BEGIN
  PERFORM pg_advisory_xact_lock(187061,291);
  SELECT * INTO u FROM jsonb_populate_record(NULL::bereshit_farm.instructor_unavailability,p_absence);
  IF u.all_day IS NULL OR u.from_ts IS NULL OR u.to_ts IS NULL OR u.to_ts<u.from_ts
    OR (NOT u.all_day AND u.to_ts::time<=u.from_ts::time)
    OR (u.all_day AND (u.from_ts::time<>time '00:00' OR u.to_ts::time<>time '23:59'))
    OR NOT EXISTS(SELECT FROM bereshit_farm.instructors i WHERE i.id_number=u.instructor_id_number)
    THEN RAISE EXCEPTION 'המדריך או זמני ההיעדרות אינם תקינים'; END IF;
  IF p_request IS NOT NULL THEN
    SELECT * INTO req FROM bereshit_farm.secretarial_requests WHERE id=(p_request->>'id')::uuid FOR UPDATE;
    IF NOT FOUND OR req.request_type<>'INSTRUCTOR_DAY_OFF' OR req.status<>'PENDING'
      OR NOT (to_jsonb(req) @> p_request)
      OR coalesce(nullif(req.instructor_id,''),u.instructor_id_number)<>u.instructor_id_number
      OR coalesce(req.from_date,u.from_ts::date)<>u.from_ts::date
      OR coalesce(req.to_date,u.to_ts::date)<>u.to_ts::date THEN
      RETURN jsonb_build_object('conflict',true);
    END IF;
    UPDATE bereshit_farm.secretarial_requests SET status='APPROVED',decided_by_uid=p_decided_by,
      decided_at=now(),decision_note=p_decision_note WHERE id=req.id AND status='PENDING';
    IF NOT FOUND THEN RAISE EXCEPTION 'הבקשה השתנתה'; END IF;
  END IF;

  -- Lock the same view dependencies as billing, including moves and exceptions.
  LOCK TABLE bereshit_farm.lessons_occurrences,bereshit_farm.lesson_attendance,
    bereshit_farm.lesson_notes_simple,bereshit_farm.farm_settings IN SHARE MODE;
  SELECT * INTO STRICT cfg FROM bereshit_farm.farm_settings ORDER BY updated_at DESC LIMIT 1;
  bill:=coalesce(cfg.farm_cancel_is_billable,CASE to_jsonb(cfg)->>'farm_cancel_charge_target'
    WHEN 'cancelled_lesson' THEN true WHEN 'makeup_lesson' THEN false END);
  makeup:=coalesce(cfg.farm_cancel_makeup_allowed,
    CASE WHEN coalesce(cfg.farm_max_makeups_in_period,(to_jsonb(cfg)->>'max_makeups_in_period')::integer,1)>0 THEN true END);
  IF bill IS NULL OR makeup IS NULL THEN RAISE EXCEPTION 'מדיניות ביטול החווה אינה חד משמעית'; END IF;

  INSERT INTO bereshit_farm.instructor_unavailability
    (instructor_id_number,from_ts,to_ts,category,reason,all_day,sick_note_file_path)
  VALUES(u.instructor_id_number,u.from_ts,u.to_ts,u.category,u.reason,u.all_day,u.sick_note_file_path)
  RETURNING id INTO STRICT new_id;

  FOR r IN
    SELECT candidates.* FROM (
      SELECT o.lesson_id,o.child_id,o.occur_date,o.original_occur_date,o.start_time,o.end_time,
        o.instructor_id,o.status,o.is_cancellation,coalesce(o.original_occur_date,o.occur_date) AS source_day,
        count(*) OVER (PARTITION BY o.lesson_id,o.occur_date) AS copies
      FROM bereshit_farm.lessons_occurrences o
      WHERE o.occur_date BETWEEN u.from_ts::date AND u.to_ts::date
    ) candidates
    WHERE candidates.instructor_id=u.instructor_id_number AND bereshit_schedule_private.overlaps_absence(
      candidates.occur_date,candidates.start_time,candidates.end_time,u.from_ts,u.to_ts,u.all_day)
    ORDER BY candidates.occur_date,candidates.lesson_id
  LOOP
    IF r.status='בוטל' OR r.is_cancellation THEN CONTINUE; END IF;
    IF r.copies<>1 OR r.child_id IS NULL THEN RAISE EXCEPTION 'מופע לא חד משמעי % %',r.lesson_id,r.occur_date; END IF;
    why:=CASE
      WHEN r.status IS NULL OR r.status NOT IN ('אושר','ממתין לאישור') THEN 'STATUS'
      WHEN EXISTS (SELECT FROM bereshit_farm.lesson_occurrence_exceptions e WHERE e.lesson_id=r.lesson_id
        AND e.occur_date IN (r.source_day,r.occur_date)) THEN 'EXISTING_DECISION'
      WHEN EXISTS (SELECT FROM bereshit_farm.lesson_attendance a WHERE a.lesson_id=r.lesson_id
        AND a.occur_date IN (r.source_day,r.occur_date) AND (a.attendance_status<>'unknown' OR nullif(trim(a.note),'') IS NOT NULL))
        THEN 'ATTENDANCE'
      WHEN EXISTS (SELECT FROM bereshit_farm.lesson_notes_simple n WHERE n.lesson_id=r.lesson_id
        AND n.occur_date IN (r.source_day,r.occur_date) AND n.category IS DISTINCT FROM 'child_inactivation'
        AND nullif(trim(n.note),'') IS NOT NULL) THEN 'OFFICE_OR_REPORT'
      WHEN r.occur_date+r.start_time<=clock_timestamp() AT TIME ZONE 'Asia/Jerusalem' THEN 'HISTORICAL'
    END;
    IF why IS NOT NULL THEN
      review:=review||jsonb_build_object('lesson_id',r.lesson_id,'day',r.occur_date,'reason',why);
      CONTINUE;
    END IF;
    INSERT INTO bereshit_farm.lesson_occurrence_exceptions
      (lesson_id,occur_date,status,note,canceller_role,cancelled_at,is_billable,is_makeup_allowed)
    VALUES(r.lesson_id,r.source_day,'בוטל',p_cancel_note,
      (CASE WHEN req.id IS NULL THEN 'secretary' ELSE 'instructor' END)::public.tenant_role,now(),bill,makeup);
    IF NOT FOUND OR NOT EXISTS(SELECT FROM bereshit_farm.lesson_occurrence_exceptions e
        WHERE e.lesson_id=r.lesson_id AND e.occur_date=r.source_day AND e.status='בוטל'
          AND e.is_billable=bill AND e.is_makeup_allowed=makeup)
      THEN RAISE EXCEPTION 'לא אומתה שמירת הביטול'; END IF;
    PERFORM bereshit_schedule_private.retire_marker(r.lesson_id,r.occur_date);
    affected:=affected||to_jsonb(r);
  END LOOP;
  INSERT INTO bereshit_schedule_private.absence_log(absence_id,actor_uid,request_id,affected,review)
    VALUES(new_id,p_decided_by,req.id,affected,review);
  RETURN jsonb_build_object('absence_id',new_id,'affected',affected,'review',review);
END;
$$;
REVOKE ALL ON FUNCTION bereshit_farm.record_instructor_absence(jsonb,jsonb,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION bereshit_farm.record_instructor_absence(jsonb,jsonb,text,text,text) TO service_role;

-- No client-supplied actor, role or free-text substring can authorize an override.
CREATE FUNCTION bereshit_schedule_private.move_checked(
  lid uuid,source_date date,who text,starts timestamp,ends timestamp,memo text,
  approved boolean,reason text)
RETURNS TABLE(lesson_id uuid,original_occur_date date,new_occur_date date,new_instructor_id text,
  new_start_datetime timestamptz,new_end_datetime timestamptz)
LANGUAGE plpgsql SET search_path=pg_catalog,bereshit_farm,public,pg_temp AS $$
DECLARE
  claims jsonb:=nullif(current_setting('request.jwt.claims',true),'')::jsonb;
  actor text:=nullif(claims->>'sub','');
  l bereshit_farm.lessons%ROWTYPE; src record; base_day date;
  prev bereshit_farm.lesson_occurrence_changes%ROWTYPE;
  saved bereshit_farm.lesson_occurrence_changes%ROWTYPE;
  day_number integer:=extract(dow FROM starts)::integer;
  target_day date:=starts::date;
  causes text[]:='{}'; inactive date;
BEGIN
  IF actor IS NULL OR claims->>'role_in_tenant' IS DISTINCT FROM 'secretary'
    OR NOT EXISTS (SELECT FROM public.farms f JOIN public.tenant_users u ON u.tenant_id=f.id
      WHERE f.schema_name='bereshit_farm' AND f.id::text=claims->>'tenant_id'
        AND u.uid::text=actor AND u.is_active AND u.role_in_tenant::text='secretary')
    THEN RAISE EXCEPTION 'נדרשת מזכירה פעילה של בראשית' USING ERRCODE='42501'; END IF;
  IF approved IS NULL OR (approved AND (nullif(btrim(reason),'') IS NULL OR length(reason)>500)) THEN
    RAISE EXCEPTION 'נדרש אישור מפורש ונימוק לדריסה'; END IF;
  IF lid IS NULL OR source_date IS NULL OR who IS NULL OR starts IS NULL OR ends IS NULL
     OR starts>=ends OR starts::date<>ends::date THEN RAISE EXCEPTION 'פרטי הזזה לא תקינים'; END IF;
  PERFORM pg_advisory_xact_lock(187061,291);
  LOCK TABLE bereshit_farm.lessons_occurrences,bereshit_farm.instructor_unavailability,
    bereshit_farm.instructor_weekly_availability,bereshit_farm.instructor_break_occurrences,
    bereshit_farm.lesson_attendance IN SHARE MODE;
  SELECT * INTO STRICT l FROM bereshit_farm.lessons WHERE id=lid;
  SELECT o.* INTO STRICT src FROM bereshit_farm.lessons_occurrences o
    WHERE o.lesson_id=lid AND o.child_id=l.child_id AND o.occur_date=source_date;
  base_day:=coalesce(src.original_occur_date,source_date);
  SELECT m.* INTO prev FROM bereshit_farm.lesson_occurrence_changes m
    WHERE m.lesson_id=lid AND m.occur_date=base_day FOR UPDATE;
  IF prev.id IS DISTINCT FROM src.occurrence_change_id OR (prev.id IS NOT NULL AND prev.change_type<>'MOVE')
    OR l.status='בוטל' OR src.is_cancellation IS NOT FALSE
    OR src.status IS NULL OR src.status NOT IN ('אושר','ממתין לאישור')
    OR EXISTS (SELECT FROM bereshit_farm.lesson_occurrence_exceptions e
      WHERE e.lesson_id=lid AND e.occur_date IN (base_day,source_date,target_day))
    OR EXISTS (SELECT FROM bereshit_farm.lesson_attendance a WHERE a.lesson_id=lid
      AND a.occur_date IN (base_day,source_date,target_day) AND a.attendance_status<>'unknown')
    OR EXISTS (SELECT FROM bereshit_farm.lesson_occurrence_changes z WHERE z.lesson_id=lid
      AND z.id IS DISTINCT FROM prev.id AND (z.occur_date IN (source_date,target_day)
        OR (z.new_start_datetime AT TIME ZONE 'Asia/Jerusalem')::date=target_day))
    OR EXISTS (SELECT FROM bereshit_farm.lessons_occurrences o WHERE o.lesson_id=lid AND o.occur_date=target_day
      AND coalesce(o.original_occur_date,o.occur_date)<>base_day)
    THEN RAISE EXCEPTION 'ביטול, החלטה קיימת, נוכחות או זיהוי כפול מונעים הזזה'; END IF;

  SELECT k.scheduled_deletion_at::date INTO STRICT inactive FROM bereshit_farm.children k WHERE k.child_uuid=l.child_id;
  IF target_day>=inactive OR target_day>l.series_end_date OR NOT EXISTS (
    SELECT FROM bereshit_farm.instructors i WHERE i.id_number=who AND i.status::text='Active')
    THEN RAISE EXCEPTION 'השיבוץ מחוץ לסדרה או בתקופת אי פעילות'; END IF;
  IF EXISTS (SELECT FROM bereshit_farm.farm_days_off d WHERE d.is_active AND target_day BETWEEN d.start_date AND d.end_date
       AND (d.day_type::text='FULL_DAY' OR (starts::time<d.end_time AND ends::time>d.start_time)))
    THEN RAISE EXCEPTION 'החווה סגורה במועד זה'; END IF;
  IF starts<=clock_timestamp() AT TIME ZONE 'Asia/Jerusalem'
     OR src.occur_date+src.start_time<=clock_timestamp() AT TIME ZONE 'Asia/Jerusalem'
    THEN causes:=array_append(causes,'PAST'); END IF;
  IF bereshit_schedule_private.unavailable(who,target_day,starts::time,ends::time)
    THEN causes:=array_append(causes,'ABSENCE'); END IF;
  IF NOT EXISTS (SELECT FROM bereshit_farm.instructor_weekly_availability w
      WHERE w.instructor_id_number=who AND w.day_of_week=day_number
        AND w.start_time<=starts::time AND w.end_time>=ends::time
        AND (w.valid_from IS NULL OR w.valid_from<=target_day)
        AND (w.valid_until IS NULL OR w.valid_until>=target_day))
    THEN causes:=array_append(causes,'HOURS'); END IF;
  IF EXISTS (SELECT FROM bereshit_farm.instructor_break_occurrences b
     WHERE b.instructor_id_number=who AND b.break_date=target_day
       AND starts::time<b.end_time AND ends::time>b.start_time)
    THEN causes:=array_append(causes,'BREAK'); END IF;
  IF EXISTS (SELECT FROM bereshit_farm.lessons_occurrences o WHERE o.occur_date=target_day
      AND o.is_cancellation IS FALSE AND starts::time<o.end_time AND ends::time>o.start_time
      AND NOT (o.lesson_id=lid AND coalesce(o.original_occur_date,o.occur_date)=base_day)
      AND (o.child_id=l.child_id OR (o.instructor_id=who AND (o.start_time<>starts::time OR o.end_time<>ends::time))))
    THEN causes:=array_append(causes,'OVERLAP'); END IF;
  IF NOT EXISTS (SELECT FROM bereshit_farm.find_makeup_slots_week_to_week(l.child_id,who,target_day) s
     WHERE s.instructor_id=who AND s.occur_date=target_day AND s.start_time=starts::time
       AND s.end_time=ends::time AND s.remaining_capacity>0)
    THEN causes:=array_append(causes,'NO_AVAILABLE_SLOT'); END IF;
  IF cardinality(causes)>0 AND NOT approved THEN
    RAISE EXCEPTION 'המועד מחייב אישור דריסה ידנית ונימוק (%)',array_to_string(causes,', '); END IF;

  INSERT INTO bereshit_farm.lesson_occurrence_changes AS m
    (lesson_id,occur_date,change_type,original_instructor_id,new_instructor_id,
     original_start_time,original_end_time,new_start_time,new_end_time,
     original_day_of_week,new_day_of_week,original_start_datetime,new_start_datetime,new_end_datetime,
     note,created_by_role,created_by_uid)
  VALUES(lid,base_day,'MOVE',l.instructor_id,who,l.start_time,l.end_time,starts::time,ends::time,
    l.day_of_week,(ARRAY['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'])[day_number+1],
    (base_day+l.start_time) AT TIME ZONE 'Asia/Jerusalem',starts AT TIME ZONE 'Asia/Jerusalem',
    ends AT TIME ZONE 'Asia/Jerusalem',memo,'secretary',actor)
  ON CONFLICT ON CONSTRAINT lesson_occurrence_changes_uk DO UPDATE SET
    new_instructor_id=excluded.new_instructor_id,new_start_time=excluded.new_start_time,
    new_end_time=excluded.new_end_time,new_day_of_week=excluded.new_day_of_week,
    new_start_datetime=excluded.new_start_datetime,new_end_datetime=excluded.new_end_datetime,
    note=excluded.note,created_by_role=excluded.created_by_role,created_by_uid=excluded.created_by_uid,
    created_at=clock_timestamp()
  WHERE m.change_type='MOVE' AND m.id=prev.id RETURNING * INTO STRICT saved;
  IF (SELECT count(*) FROM bereshit_farm.lessons_occurrences o WHERE o.lesson_id=lid AND o.occur_date=target_day
    AND o.occurrence_change_id=saved.id AND o.instructor_id=who AND o.is_cancellation IS FALSE
    AND o.start_time=starts::time AND o.end_time=ends::time)<>1 THEN
    RAISE EXCEPTION 'אין התאמה בין ההזזה למופע בלוח'; END IF;
  INSERT INTO bereshit_schedule_private.move_history(actor_uid,source_day,lesson_id,old_move,new_move,override_reason,conflicts)
    VALUES(actor,base_day,lid,CASE WHEN prev.id IS NOT NULL THEN to_jsonb(prev) END,to_jsonb(saved),
      CASE WHEN approved THEN btrim(reason) END,causes);
  IF inactive IS NOT NULL THEN PERFORM bereshit_schedule_private.mark_last_lessons(l.child_id,inactive); END IF;
  RETURN QUERY SELECT lid,base_day,target_day,who,saved.new_start_datetime,saved.new_end_datetime;
END;
$$;

CREATE OR REPLACE FUNCTION bereshit_farm.move_lesson_occurrence(
  p_lesson_id uuid,p_occur_date date,p_new_instructor_id text,p_new_start_datetime timestamp,
  p_new_end_datetime timestamp,p_note text,p_created_by_role public.tenant_role,p_created_by_uid text)
RETURNS TABLE(lesson_id uuid,original_occur_date date,new_occur_date date,new_instructor_id text,
  new_start_datetime timestamptz,new_end_datetime timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
BEGIN
  RETURN QUERY SELECT * FROM bereshit_schedule_private.move_checked(p_lesson_id,p_occur_date,
    p_new_instructor_id,p_new_start_datetime,p_new_end_datetime,p_note,false,NULL);
END;
$$;

CREATE FUNCTION bereshit_farm.move_lesson_occurrence_reviewed(
  p_lesson_id uuid,p_occur_date date,p_new_instructor_id text,p_new_start_datetime timestamp,
  p_new_end_datetime timestamp,p_note text,p_created_by_role public.tenant_role,p_created_by_uid text,
  p_override_approved boolean,p_override_reason text)
RETURNS TABLE(lesson_id uuid,original_occur_date date,new_occur_date date,new_instructor_id text,
  new_start_datetime timestamptz,new_end_datetime timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
BEGIN
  IF p_override_approved IS NOT TRUE THEN RAISE EXCEPTION 'נדרש אישור מפורש לדריסה'; END IF;
  RETURN QUERY SELECT * FROM bereshit_schedule_private.move_checked(p_lesson_id,p_occur_date,
    p_new_instructor_id,p_new_start_datetime,p_new_end_datetime,p_note,true,p_override_reason);
END;
$$;

REVOKE ALL ON FUNCTION bereshit_farm.move_lesson_occurrence_reviewed(uuid,date,text,timestamp,timestamp,text,public.tenant_role,text,boolean,text) FROM PUBLIC,anon,service_role;
GRANT EXECUTE ON FUNCTION bereshit_farm.move_lesson_occurrence_reviewed(uuid,date,text,timestamp,timestamp,text,public.tenant_role,text,boolean,text) TO authenticated;
REVOKE ALL ON ALL TABLES IN SCHEMA bereshit_schedule_private FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA bereshit_schedule_private FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
