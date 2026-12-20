-- Only for moacha_atarim_app. Preserve customer_amount and the active-plan filter.
begin;
set local lock_timeout = '5s';
create or replace view moacha_atarim_app.claims_lessons_clalit_v as
SELECT o.lesson_id,
    o.occur_date,
    o.child_id,
    o.instructor_id,
    o.start_time,
    o.end_time,
    o.attendance_status,
    pp.id AS payment_plan_id,
    fs.id AS funding_source_id,
    fs.name AS funding_source_name,
    pp.customer_amount > 0::numeric AS chargeable,
    TRIM(BOTH FROM concat_ws(' '::text, i.first_name, i.last_name)) AS instructor_name,
    TRIM(BOTH FROM concat_ws(' '::text, c.first_name, c.last_name)) AS child_name,
    lc.id AS claim_id,
    COALESCE(lc.claim_opened, false) AS claim_opened,
    COALESCE(lc.claim_submitted, false) AS claim_submitted,
    COALESCE(lc.claim_status, 'NONE'::text) AS claim_status,
    lc.clalit_claim_number,
    lc.decision_at,
    lc.decision_note,
    lc.rejection_code,
    lc.portal_checked_at,
    lc.invoice_reattached_at,
    lc.manually_submitted_at
   FROM moacha_atarim_app.lessons_occurrences_with_attendance o
     JOIN moacha_atarim_app.payment_plans pp ON pp.id = o.payment_plan_id
     JOIN moacha_atarim_app.funding_sources fs ON fs.id = pp.funding_source_id
     LEFT JOIN moacha_atarim_app.lesson_claims lc ON lc.lesson_id = o.lesson_id AND lc.occur_date = o.occur_date AND lc.funding_source_id = fs.id
     LEFT JOIN moacha_atarim_app.instructors i ON i.id_number = o.instructor_id
     LEFT JOIN moacha_atarim_app.children c ON c.child_uuid = o.child_id
  WHERE fs.name = 'כללית'::text AND pp.is_active = true;
notify pgrst, 'reload schema';
commit;

