-- Run after reopen-intakes.sql in the selected farm.
begin;
set local search_path = "moacha_atarim_app", pg_temp;
do $$
begin
  if not exists(select from public.farms where schema_name=current_schema())
    or to_regprocedure('reopen_intake(uuid,text)') is null then
    raise exception 'Install reopen-intakes.sql first';
  end if;
end $$;

-- Map legacy goals by original priority and title only when explicit ids are absent.
create or replace function intake_saved_goal_ids(p_intake uuid)
returns uuid[] language sql stable security definer set search_path from current as $$
  select coalesce(r.submitted_goal_ids,array(
    select (select g.id from treatment_goals g where g.intake_id=r.intake_id
      and g.created_by_uid=r.filled_by_uid and g.priority=x.pos and g.title=x.title
      order by g.created_at,g.id limit 1)
    from unnest(r.submitted_goals) with ordinality x(title,pos) order by x.pos))
  from intake_responses r where r.intake_id=p_intake and r.section='INSTRUCTOR'
$$;
revoke all on function intake_saved_goal_ids(uuid) from public,anon,authenticated;

-- filled_by_uid retains the form owner for existing history and reopening rules.
alter table intake_responses add column if not exists submitted_by_uid text;
create or replace function intake_check_response() returns trigger language plpgsql security definer
set search_path from current as $$
begin
  if tg_op='INSERT' and new.form_version is null then
    select case when new.section='INSTRUCTOR' then instructor_form_version else form_version end into strict new.form_version from child_intakes where id=new.intake_id;
  end if;
  if tg_op='UPDATE' and old.status='SUBMITTED' and new.status='DRAFT'
    and new.submitted_at is null and new.draft_token is not null
    and (new.intake_id,new.section,new.form_version,new.filled_by_uid,new.answers,new.submitted_goals)
      is not distinct from (old.intake_id,old.section,old.form_version,old.filled_by_uid,old.answers,old.submitted_goals)
  then
    perform intake_require_secretary();
    return new;
  end if;
  if new.status='SUBMITTED' and (tg_op='INSERT' or old.status='DRAFT') then
    new.submitted_by_uid := coalesce(nullif(auth.jwt()->>'sub',''),new.filled_by_uid);
  end if;
  if tg_op='UPDATE' and old.status='SUBMITTED' and new.status='SUBMITTED'
    and new.edited_by_uid=auth.jwt()->>'sub' and new.edit_token is distinct from old.edit_token
    and auth.jwt()->>'role_in_tenant'='secretary'
    and (new.intake_id,new.section,new.form_version,new.filled_by_uid,new.submitted_at,new.submitted_by_uid)
      is not distinct from (old.intake_id,old.section,old.form_version,old.filled_by_uid,old.submitted_at,old.submitted_by_uid)
  then
    perform intake_require_secretary();
  elsif tg_op='UPDATE' and old.status='SUBMITTED' and
    ((new.intake_id,new.section,new.status,new.form_version,new.filled_by_uid,new.submitted_at,new.submitted_goals)
      is distinct from
     (old.intake_id,old.section,old.status,old.form_version,old.filled_by_uid,old.submitted_at,old.submitted_goals)
     or (new.answers is distinct from old.answers and
       (old.section <> 'PARENT' or new.edited_by_uid is null or new.edited_at is null
        or new.edit_token is null or new.edit_token is not distinct from old.edit_token))) then
    raise exception 'Submitted answers are immutable';
  end if;
  if new.status='SUBMITTED' and exists (
    select from jsonb_object_keys(new.answers) as a(k)
    where not exists (select from intake_questions q where q.form_version=new.form_version
      and q.section=new.section and q.key=a.k)
  ) then raise exception 'Unknown question'; end if;
  if new.status='SUBMITTED' and exists (
    select from intake_questions q where q.form_version=new.form_version and q.section=new.section
    and ((q.required and coalesce(new.answers->>q.key,'') !~ '[^[:space:]]')
      or length(new.answers->>q.key)>q.max_length
      or (q.answer_type='yes_no' and new.answers->>q.key not in ('','כן','לא')))
  ) then raise exception 'Invalid answer'; end if;
  return new;
end $$;

-- A goal originally submitted by a secretary may later be revised by the assigned
-- instructor. Membership in prior.submitted_goal_ids and the intake id are checked.
create or replace function save_instructor_submission(p_intake uuid,p_answers jsonb,p_goals text[],p_token uuid,p_goal_ids uuid[])
returns void language plpgsql security definer set search_path from current as $$
declare
  actor text := auth.jwt()->>'sub';
  target_child uuid;
  version_no integer;
  goals text[];
  prior intake_responses%rowtype;
  saved_ids uuid[] := '{}';
  goal uuid;
  pos integer;
begin
  -- Recheck assignment under a row lock, including after a concurrent transfer.
  perform 1 from child_intakes i where i.id=p_intake and i.assigned_instructor_uid=actor
    and exists(select from instructor_intake_queue() q where q.id=i.id) for update;
  if not found then raise exception 'INTAKE_UNAVAILABLE'; end if;
  select child_id,form_version into target_child,version_no from instructor_intake_queue() where id=p_intake;
  if not found then raise exception 'INTAKE_UNAVAILABLE'; end if;
  if version_no is null then raise exception 'INTAKE_NOT_STARTED'; end if;
  if coalesce(cardinality(p_goals),0)=0 or array_ndims(p_goals)<>1
    or exists(select from unnest(p_goals) g where g is null or g !~ '[^[:space:]]') then
    raise exception 'INVALID_GOALS';
  end if;
  goals := array(select btrim(g) from unnest(p_goals) g);
  if jsonb_typeof(p_answers) is distinct from 'object' then raise exception 'INVALID_ANSWERS'; end if;
  if exists(select from jsonb_each(p_answers) a where jsonb_typeof(a.value)<>'string'
    or not exists(select from intake_questions q where q.form_version=version_no
      and q.section='INSTRUCTOR' and q.key=a.key)) then raise exception 'INVALID_ANSWERS'; end if;

  select * into prior from intake_responses where intake_id=p_intake and section='INSTRUCTOR' for update;
  if prior.draft_token is distinct from p_token
    or (p_token is not null and prior.filled_by_uid is distinct from actor) then
    raise exception 'INTAKE_UNAVAILABLE';
  end if;
  if p_goal_ids is not null and (cardinality(p_goal_ids)<>cardinality(goals)
    or array_ndims(p_goal_ids)<>1 or array_lower(p_goal_ids,1)<>1) then raise exception 'INVALID_GOALS'; end if;

  -- intake_check_response validates required fields, lengths and yes/no answers.
  insert into intake_responses(intake_id,section,answers,form_version,filled_by_uid,status,submitted_at,submitted_goals)
    values(p_intake,'INSTRUCTOR',p_answers,version_no,actor,'SUBMITTED',now(),goals)
    on conflict(intake_id,section) do update set answers=excluded.answers,
      filled_by_uid=actor,draft_token=null,status='SUBMITTED',submitted_at=now(),submitted_goals=goals
    where intake_responses.status='DRAFT';
  if not found then raise exception 'INTAKE_UNAVAILABLE'; end if;
  for pos in 1..cardinality(goals) loop
    goal := p_goal_ids[pos];
    if goal is null then
      insert into treatment_goals(child_id,intake_id,title,priority,created_by_uid)
        values(target_child,p_intake,goals[pos],pos,actor) returning id into goal;
    else
      if array_position(prior.submitted_goal_ids,goal) is null or goal=any(saved_ids) then
        raise exception 'INVALID_GOALS';
      end if;
      update treatment_goals set title=goals[pos],priority=pos
        where id=goal and intake_id=p_intake and child_id=target_child;
      if not found then raise exception 'INVALID_GOALS'; end if;
    end if;
    saved_ids := array_append(saved_ids,goal);
  end loop;
  -- Retire removed goals without deleting clinical history or unrelated manual goals.
  update treatment_goals set status='CLOSED'
    where intake_id=p_intake and id=any(prior.submitted_goal_ids) and not (id=any(saved_ids))
      and status in ('ACTIVE','PAUSED');
  update intake_responses set submitted_goal_ids=saved_ids where intake_id=p_intake and section='INSTRUCTOR';
  update child_intakes set status='COMPLETED',completed_by_uid=actor,completed_at=now()
    where id=p_intake;
end $$;

create or replace function secretary_response_form(p_intake uuid,p_section text)
returns jsonb language plpgsql stable security definer set search_path from current as $$
declare
  i child_intakes%rowtype;
  r intake_responses%rowtype;
  owner_uid text;
  pinned integer;
  ids uuid[];
begin
  perform intake_require_secretary();
  select * into i from child_intakes where id=p_intake;
  if not found or p_section is null or p_section not in ('PARENT','INSTRUCTOR') then
    raise exception 'INTAKE_UNAVAILABLE';
  end if;
  select * into r from intake_responses where intake_id=i.id and section=p_section;
  if r.status='DRAFT' then raise exception 'PRIVATE_DRAFT'; end if;

  if p_section='PARENT' then
    select parent_uid into owner_uid from children where child_uuid=i.child_id;
    pinned := i.form_version;
    if r.id is null and (i.status<>'WAITING_PARENT' or nullif(owner_uid,'') is null)
      then raise exception 'INTAKE_UNAVAILABLE'; end if;
  else
    owner_uid := i.assigned_instructor_uid;
    pinned := i.instructor_form_version;
    if r.id is null and (i.status not in ('WAITING_INSTRUCTOR','IN_PROGRESS')
      or not exists(select from instructors where uid=owner_uid and status='Active')
      or not exists(select from intake_responses where intake_id=i.id and section='PARENT' and status='SUBMITTED'))
      then raise exception 'INTAKE_UNAVAILABLE'; end if;
    if pinned is null then
      select version into strict pinned from intake_form_versions where section='INSTRUCTOR' and state='active';
    end if;
    ids := intake_saved_goal_ids(i.id);
    if array_position(ids,null::uuid) is not null then raise exception 'GOALS_CHANGED'; end if;
  end if;

  return jsonb_build_object('submitted',r.id is not null,'version',pinned,
    'token',md5(jsonb_build_array(i.id,p_section,pinned,owner_uid,i.status,r.id,r.edit_token,
      r.submitted_at at time zone 'UTC',r.answers,r.submitted_goals,ids)::text),
    'questions',coalesce((select jsonb_agg(jsonb_build_object('key',q.key,'label',q.label,
      'required',q.required,'max_length',q.max_length,'answer_type',q.answer_type)
      order by q.position) from intake_questions q where q.section=p_section and q.form_version=pinned),'[]'::jsonb),
    'answers',coalesce(r.answers,'{}'::jsonb),'goals',r.submitted_goals,'goalIds',ids);
end $$;

create or replace function secretary_save_response(p_intake uuid,p_section text,p_token text,p_answers jsonb,p_goals jsonb)
returns void language plpgsql security definer set search_path from current as $$
declare
  actor text := auth.jwt()->>'sub';
  i child_intakes%rowtype;
  form jsonb;
  pinned integer;
  owner_uid text;
  titles text[];
  ids uuid[];
  previous uuid[];
  goal uuid;
  entry jsonb;
  label_text text;
begin
  perform intake_require_secretary();
  select * into strict i from child_intakes where id=p_intake for update;
  select parent_uid into owner_uid from children where child_uuid=i.child_id for share;
  form := secretary_response_form(p_intake,p_section);
  if form->>'token' is distinct from p_token then raise exception 'STALE_RESPONSE'; end if;
  pinned := (form->>'version')::integer;
  if jsonb_typeof(p_answers) is distinct from 'object' then raise exception 'INVALID_ANSWERS'; end if;
  if exists(select from jsonb_each(p_answers) a where jsonb_typeof(a.value)<>'string')
    or (p_section='PARENT' and jsonb_array_length(form->'questions')=0)
    then raise exception 'INVALID_ANSWERS'; end if;

  if p_section='INSTRUCTOR' then
    owner_uid := i.assigned_instructor_uid;
    if i.instructor_form_version is null then
      update child_intakes set instructor_form_version=pinned where id=i.id;
    end if;
    if jsonb_typeof(p_goals) is distinct from 'array' or jsonb_array_length(p_goals)=0
      then raise exception 'INVALID_GOALS'; end if;
    previous := intake_saved_goal_ids(i.id);
    titles := '{}';
    ids := '{}';
    for entry in select value from jsonb_array_elements(p_goals) loop
      label_text := btrim(entry->>'title');
      if jsonb_typeof(entry->'title') is distinct from 'string' or label_text !~ '[^[:space:]]'
        then raise exception 'INVALID_GOALS'; end if;
      titles := array_append(titles,label_text);
      goal := (entry->>'id')::uuid;
      if goal is null then
        insert into treatment_goals(child_id,intake_id,title,priority,created_by_uid)
          values(i.child_id,i.id,label_text,cardinality(titles),actor) returning id into goal;
      else
        if array_position(previous,goal) is null or goal=any(ids) then raise exception 'INVALID_GOALS'; end if;
        update treatment_goals set title=label_text,priority=cardinality(titles)
          where id=goal and intake_id=i.id and child_id=i.child_id;
        if not found then raise exception 'GOALS_CHANGED'; end if;
      end if;
      ids := array_append(ids,goal);
    end loop;
    update treatment_goals set status='CLOSED' where intake_id=i.id and id=any(previous)
      and not (id=any(ids)) and status in ('ACTIVE','PAUSED');
  end if;

  -- The response trigger validates required fields, allowed keys, lengths and answer types.
  if (form->>'submitted')::boolean then
    update intake_responses set answers=p_answers,submitted_goals=titles,submitted_goal_ids=ids,
      edited_by_uid=actor,edited_at=now(),edit_token=gen_random_uuid()
      where intake_id=i.id and section=p_section and status='SUBMITTED';
    if not found then raise exception 'STALE_RESPONSE'; end if;
  else
    insert into intake_responses(intake_id,section,form_version,answers,filled_by_uid,submitted_by_uid,
        status,submitted_at,submitted_goals,submitted_goal_ids)
      values(i.id,p_section,pinned,p_answers,owner_uid,actor,'SUBMITTED',now(),titles,ids);
    if p_section='PARENT' then
      update child_intakes set status='WAITING_INSTRUCTOR' where id=i.id;
    else
      update child_intakes set status='COMPLETED',completed_by_uid=actor,completed_at=now() where id=i.id;
    end if;
  end if;
end $$;
revoke all on function secretary_response_form(uuid,text),secretary_save_response(uuid,text,text,jsonb,jsonb)
  from public,anon,authenticated;
grant execute on function secretary_response_form(uuid,text),secretary_save_response(uuid,text,text,jsonb,jsonb)
  to authenticated;
notify pgrst,'reload schema';
commit;
