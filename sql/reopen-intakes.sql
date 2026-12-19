-- Run after split-intake-versions.sql and parent-intake-drafts.sql.
begin;
set local search_path = "moacha_atarim_app", pg_temp;
do $$
begin
  if not exists(select from public.farms where schema_name=current_schema())
    or to_regprocedure('save_parent_intake(uuid,jsonb,uuid,boolean)') is null
    or to_regprocedure('start_instructor_intake(uuid)') is null then
    raise exception 'Install split versions and parent drafts first';
  end if;
end $$;

-- Keep the link to the exact goals created by an instructor submission.
alter table intake_responses add column if not exists submitted_goal_ids uuid[];

create or replace function reopen_intake(p_intake uuid,p_section text)
returns void language plpgsql security definer set search_path from current as $$
declare
  item child_intakes%rowtype;
  who text;
  goal_ids uuid[];
begin
  perform intake_require_secretary();
  select * into item from child_intakes where id=p_intake for update;
  if not found then raise exception 'INTAKE_UNAVAILABLE'; end if;
  if p_section='PARENT' and item.status='WAITING_INSTRUCTOR'
    and item.assigned_instructor_uid is null and item.previous_instructor_uid is null
    and item.instructor_form_version is null
    and not exists(select from intake_responses where intake_id=p_intake and section='INSTRUCTOR') then
    select parent_uid into who from children where child_uuid=item.child_id;
  elsif p_section='INSTRUCTOR' and item.status='COMPLETED'
    and item.assigned_instructor_uid is not null
    and exists(select from intake_responses where intake_id=p_intake and section='PARENT' and status='SUBMITTED') then
    who := item.assigned_instructor_uid;
    if not exists(select from instructors where uid=who and status='Active') then
      raise exception 'INSTRUCTOR_INACTIVE';
    end if;
    -- Older submissions stored only titles and priorities. Match those once.
    select coalesce(r.submitted_goal_ids,array(
      select (select g.id from treatment_goals g where g.intake_id=r.intake_id
        and g.created_by_uid=r.filled_by_uid and g.priority=x.pos and g.title=x.title
        order by g.created_at,g.id limit 1)
      from unnest(r.submitted_goals) with ordinality x(title,pos) order by x.pos))
    into goal_ids from intake_responses r where r.intake_id=p_intake and r.section='INSTRUCTOR';
    if array_position(goal_ids,null::uuid) is not null then raise exception 'GOALS_CHANGED'; end if;
  else
    raise exception 'INTAKE_UNAVAILABLE';
  end if;

  update intake_responses set status='DRAFT',submitted_at=null,draft_token=gen_random_uuid(),
      submitted_goal_ids=goal_ids
    where intake_id=p_intake and section=p_section and status='SUBMITTED' and filled_by_uid=who;
  if not found then raise exception 'INTAKE_UNAVAILABLE'; end if;
  update child_intakes set status=case when p_section='PARENT' then 'WAITING_PARENT' else 'IN_PROGRESS' end,
    completed_at=null,completed_by_uid=null where id=p_intake;
end $$;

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
  if tg_op='UPDATE' and old.status='SUBMITTED' and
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

create or replace function my_instructor_intakes()
returns jsonb language sql stable security definer set search_path from current as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',i.id,'name',concat_ws(' ',c.first_name,c.last_name),
    'reopened',exists(select from intake_responses r where r.intake_id=i.id and r.section='INSTRUCTOR' and r.status='DRAFT' and r.draft_token is not null),
    'date',i.created_at) order by i.created_at,i.id),'[]'::jsonb)
  from instructor_intake_queue() i join children c on c.child_uuid=i.child_id
$$;

create or replace function start_instructor_intake(p_intake uuid)
returns jsonb language plpgsql security definer set search_path from current as $$
declare pinned integer;
  draft intake_responses%rowtype;
begin
  select i.instructor_form_version into pinned from child_intakes i
    where i.id=p_intake and i.assigned_instructor_uid=auth.jwt()->>'sub'
      and i.status in ('WAITING_INSTRUCTOR','IN_PROGRESS')
      and exists(select from instructor_intake_queue() q where q.id=i.id) for update;
  if not found then raise exception 'INTAKE_UNAVAILABLE'; end if;
  if pinned is null then
    select version into strict pinned from intake_form_versions where section='INSTRUCTOR' and state='active';
    update child_intakes set instructor_form_version=pinned where id=p_intake;
  end if;
  select * into draft from intake_responses where intake_id=p_intake and section='INSTRUCTOR'
    and status='DRAFT' and filled_by_uid=auth.jwt()->>'sub';
  return jsonb_build_object('version',pinned,'answers',draft.answers,'token',draft.draft_token,
    'goals',draft.submitted_goals,'goalIds',draft.submitted_goal_ids,'questions',coalesce((
    select jsonb_agg(jsonb_build_object('key',q.key,'label',q.label,'required',q.required,
      'max_length',q.max_length,'answer_type',q.answer_type) order by q.position)
    from intake_questions q where q.section='INSTRUCTOR' and q.form_version=pinned),'[]'::jsonb));
end $$;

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
        where id=goal and intake_id=p_intake and created_by_uid=actor;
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

-- Keep first submissions compatible with the existing client.
create or replace function submit_instructor_intake(p_intake uuid,p_answers jsonb,p_goals text[])
returns void language sql security definer set search_path from current as $$
  select save_instructor_submission(p_intake,p_answers,p_goals,null,null)
$$;
revoke all on function reopen_intake(uuid,text),save_instructor_submission(uuid,jsonb,text[],uuid,uuid[])
  from public,anon,authenticated;
grant execute on function reopen_intake(uuid,text),save_instructor_submission(uuid,jsonb,text[],uuid,uuid[])
  to authenticated;
notify pgrst,'reload schema';
commit;
