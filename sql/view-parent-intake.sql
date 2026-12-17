-- לאחר התקנת submit-parent-intake.sql יש להחליף את שם הסכמה בשם החווה.
begin;
set local search_path = "REPLACE_WITH_FARM_SCHEMA";
do $migration$
declare
  farm_id text;
begin
  select id::text into strict farm_id from public.farms where schema_name = current_schema();
  execute format($definition$
    create or replace function %1$I.get_submitted_parent_intake_ids()
    returns uuid[] language sql stable security definer set search_path = pg_catalog
    as $body$
      select array(
        select i.id
        from %1$I.child_intakes i
        join %1$I.children c on c.child_uuid = i.child_id
        join %1$I.intake_responses r on r.intake_id = i.id
        where r.section = 'PARENT' and r.status = 'SUBMITTED'
          and i.status <> 'DRAFT'
          and auth.jwt()->>'tenant_id' = %2$L
          and auth.jwt()->>'role_in_tenant' = 'parent'
          and c.parent_uid = nullif(auth.jwt()->>'sub','')
          and r.filled_by_uid = c.parent_uid
      )
    $body$
  $definition$, current_schema(), farm_id);

  execute format($definition$
    create or replace function %1$I.get_submitted_parent_intake(p_intake uuid)
    returns table (key text, label text, answer text)
    language sql stable security definer set search_path = pg_catalog
    as $body$
      select q.key, q.label, r.answers->>q.key
      from %1$I.intake_responses r
      join %1$I.intake_questions q on q.form_version = r.form_version and q.section = r.section
      where r.intake_id = p_intake and r.section = 'PARENT' and r.status = 'SUBMITTED'
        and p_intake = any(%1$I.get_submitted_parent_intake_ids())
      order by q.position
    $body$
  $definition$, current_schema());
end;
$migration$;
revoke all on function get_submitted_parent_intake_ids(), get_submitted_parent_intake(uuid) from public, anon;
grant execute on function get_submitted_parent_intake_ids(), get_submitted_parent_intake(uuid) to authenticated;
notify pgrst, 'reload schema';
commit;
