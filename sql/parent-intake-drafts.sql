-- Run after the existing intake migrations. Set the farm schema here.
begin;
set local search_path = "moacha_atarim_app", pg_temp;
do $$
begin
  if not exists(select from public.farms where schema_name=current_schema())
    or to_regprocedure('parent_intake_form(uuid)') is null
    or to_regprocedure('intake_check_response()') is null then
    raise exception 'Check farm and install intake forms first';
  end if;
end $$;

alter table intake_responses add column if not exists draft_token uuid;
update intake_responses set draft_token=gen_random_uuid()
  where section='PARENT' and status='DRAFT' and draft_token is null;

create or replace function my_parent_draft_ids()
returns uuid[] language sql stable security definer set search_path from current as $$
  select array(select i.id from child_intakes i
    join children c on c.child_uuid=i.child_id
    join intake_responses r on r.intake_id=i.id
    where i.status='WAITING_PARENT' and r.section='PARENT' and r.status='DRAFT'
      and auth.jwt()->>'role_in_tenant'='parent'
      and exists(select from public.farms f where f.schema_name=current_schema()
        and f.id::text=auth.jwt()->>'tenant_id')
      and c.parent_uid=nullif(auth.jwt()->>'sub','') and r.filled_by_uid=c.parent_uid)
$$;

-- Return the questions and saved values from one consistent snapshot.
create or replace function open_parent_intake(p_intake uuid)
returns jsonb language sql stable security definer set search_path from current as $$
  select jsonb_build_object('questions',parent_intake_form(i.id),
      'answers',coalesce(r.answers,'{}'::jsonb),'token',r.draft_token)
    from child_intakes i join children c on c.child_uuid=i.child_id
    left join intake_responses r on r.intake_id=i.id and r.section='PARENT'
    where i.id=p_intake and i.status='WAITING_PARENT'
      and c.parent_uid=nullif(auth.jwt()->>'sub','')
      and auth.jwt()->>'role_in_tenant'='parent'
      and exists(select from public.farms f where f.schema_name=current_schema()
        and f.id::text=auth.jwt()->>'tenant_id')
      and (r.id is null or (r.status='DRAFT' and r.filled_by_uid=c.parent_uid))
$$;

create or replace function save_parent_intake(p_intake uuid,p_answers jsonb,p_token uuid,p_submit boolean)
returns jsonb language plpgsql security definer set search_path from current as $$
declare
  actor text := nullif(auth.jwt()->>'sub','');
  pinned integer;
  next_token uuid := case when not p_submit then gen_random_uuid() end;
begin
  select i.form_version into pinned from child_intakes i join children c on c.child_uuid=i.child_id
    where i.id=p_intake and i.status='WAITING_PARENT' and c.parent_uid=actor
      and auth.jwt()->>'role_in_tenant'='parent'
      and exists(select from public.farms f where f.schema_name=current_schema()
        and f.id::text=auth.jwt()->>'tenant_id')
    for update of i;
  if not found then raise exception 'INTAKE_UNAVAILABLE'; end if;
  if p_submit is null or jsonb_typeof(p_answers) is distinct from 'object' then
    raise exception 'INVALID_ANSWERS';
  end if;
  if not exists(select from intake_questions where form_version=pinned and section='PARENT')
    or exists(select from (select * from intake_questions where form_version=pinned and section='PARENT') q
      full join jsonb_each(p_answers) a on a.key=q.key
      where q.key is null or jsonb_typeof(a.value)<>'string'
        or length(p_answers->>q.key)>q.max_length
        or (q.answer_type='yes_no' and p_answers->>q.key not in ('','כן','לא'))
        or (p_submit and q.required and coalesce(p_answers->>q.key,'') !~ '[^[:space:]]'))
    then raise exception 'INVALID_ANSWERS'; end if;

  -- Only a matching draft can be updated. A stale tab cannot overwrite a newer save.
  update intake_responses set answers=p_answers,draft_token=next_token,
    status=case when p_submit then 'SUBMITTED' else 'DRAFT' end,
    submitted_at=case when p_submit then now() end
    where intake_id=p_intake and section='PARENT' and status='DRAFT'
      and filled_by_uid=actor and form_version=pinned and draft_token=p_token;
  if not found then
    if p_token is not null or exists(select from intake_responses where intake_id=p_intake and section='PARENT')
      then raise exception 'STALE_DRAFT'; end if;
    insert into intake_responses(intake_id,section,answers,form_version,filled_by_uid,status,submitted_at,draft_token)
      values(p_intake,'PARENT',p_answers,pinned,actor,case when p_submit then 'SUBMITTED' else 'DRAFT' end,
        case when p_submit then now() end,next_token);
  end if;
  if p_submit then
    update child_intakes set status='WAITING_INSTRUCTOR' where id=p_intake;
  end if;
  return jsonb_build_object('token',next_token,'submitted',p_submit);
end $$;

revoke all on function my_parent_draft_ids(),open_parent_intake(uuid),save_parent_intake(uuid,jsonb,uuid,boolean)
  from public,anon,authenticated;
grant execute on function my_parent_draft_ids(),open_parent_intake(uuid),save_parent_intake(uuid,jsonb,uuid,boolean)
  to authenticated;
notify pgrst,'reload schema';
commit;
