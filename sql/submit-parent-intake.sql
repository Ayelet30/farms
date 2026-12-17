-- Restored from pg_get_functiondef for moacha_atarim_app only.
-- Requires existing intake tables, intake_questions and child_intakes.form_version.
begin;
CREATE OR REPLACE FUNCTION moacha_atarim_app.get_parent_intake_questions(p_intake uuid)
 RETURNS TABLE(key text, label text, required boolean, max_length integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
      select q.key, q.label, q.required, q.max_length
      from moacha_atarim_app.child_intakes i
      join moacha_atarim_app.children c on c.child_uuid = i.child_id
      join moacha_atarim_app.intake_questions q on q.form_version = i.form_version
      where i.id = p_intake and i.status = 'WAITING_PARENT' and q.section = 'PARENT'
        and auth.jwt()->>'tenant_id' = '762ffb92-8322-4c3f-8392-d6ed15ae4b31'
        and auth.jwt()->>'role_in_tenant' = 'parent'
        and c.parent_uid = nullif(auth.jwt()->>'sub','')
      order by q.position
    $function$;

CREATE OR REPLACE FUNCTION moacha_atarim_app.submit_parent_intake(p_intake uuid, p_answers jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
    declare
      actor text := auth.jwt()->>'sub';
      intake_version integer;
    begin
      if auth.jwt()->>'tenant_id' is distinct from '762ffb92-8322-4c3f-8392-d6ed15ae4b31'
        or auth.jwt()->>'role_in_tenant' is distinct from 'parent'
        or nullif(actor, '') is null then
        raise exception 'Forbidden';
      end if;

      if p_answers is null or jsonb_typeof(p_answers) <> 'object' then
        raise exception 'Invalid questionnaire';
      end if;

      update moacha_atarim_app.child_intakes i set status = 'WAITING_INSTRUCTOR'
      from moacha_atarim_app.children c
      where i.id = p_intake and i.status = 'WAITING_PARENT'
        and c.child_uuid = i.child_id and c.parent_uid = actor
      returning i.form_version into intake_version;
      if not found then
        raise exception 'Intake unavailable';
      end if;

      -- כשל בבדיקות מבטל גם את שינוי הסטטוס באותה עסקה.
      if not exists (
        select 1 from moacha_atarim_app.intake_questions where form_version = intake_version and section = 'PARENT'
      ) or exists (
        select 1 from (
          select key, required, max_length from moacha_atarim_app.intake_questions
          where form_version = intake_version and section = 'PARENT'
        ) q full join jsonb_each(p_answers) a on a.key = q.key
        where q.key is null
          or (q.required and coalesce(p_answers->>q.key,'') !~ '[^[:space:]]')
          or jsonb_typeof(a.value) <> 'string'
          or length(p_answers->>q.key) > q.max_length
      ) then
        raise exception 'Invalid questionnaire';
      end if;

      insert into moacha_atarim_app.intake_responses
        (intake_id, section, answers, form_version, filled_by_uid, status, submitted_at)
      values (p_intake, 'PARENT', p_answers, intake_version, actor, 'SUBMITTED', now());
    end;
    $function$;

revoke all on function moacha_atarim_app.get_parent_intake_questions(uuid),
  moacha_atarim_app.submit_parent_intake(uuid,jsonb) from public, anon;
grant execute on function moacha_atarim_app.get_parent_intake_questions(uuid),
  moacha_atarim_app.submit_parent_intake(uuid,jsonb) to authenticated;
notify pgrst, 'reload schema';
commit;
