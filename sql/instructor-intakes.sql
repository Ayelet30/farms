-- Run after intake-form-versions.sql in each farm. Change only the schema below.
begin;
set local search_path = "moacha_atarim_app", pg_temp;

do $$
begin
  if not exists(select from public.farms where schema_name=current_schema())
    or to_regprocedure('intake_require_secretary()') is null
    or to_regprocedure('intake_check_response()') is null
    or to_regclass('treatment_goals') is null then
    raise exception 'Check farm schema and install intake migrations first';
  end if;
end $$;

-- Keep the original text even if an active treatment goal changes later.
alter table intake_responses add column if not exists submitted_goals text[];

create or replace function instructor_intake_queue()
returns table(id uuid, child_id uuid, form_version integer, created_at timestamptz)
language sql stable security definer set search_path from current as $$
  select i.id,i.child_id,i.form_version,i.created_at
  from child_intakes i
  where auth.jwt()->>'role_in_tenant'='instructor'
    and exists(select from public.farms f where f.schema_name=current_schema()
      and f.id::text=auth.jwt()->>'tenant_id')
    and i.assigned_instructor_uid=nullif(auth.jwt()->>'sub','')
    and exists(select from instructors a where a.uid=i.assigned_instructor_uid and a.status='Active')
    and i.status in ('WAITING_INSTRUCTOR','IN_PROGRESS')
    and exists(select from intake_responses r where r.intake_id=i.id
      and r.section='PARENT' and r.status='SUBMITTED')
    and not exists(select from intake_responses r where r.intake_id=i.id
      and r.section='INSTRUCTOR' and r.status='SUBMITTED')
$$;

create or replace function my_pending_intake_names()
returns text[] language sql stable security definer set search_path from current as $$
  select array(select concat_ws(' ',c.first_name,c.last_name)
    from instructor_intake_queue() i join children c on c.child_uuid=i.child_id
    order by i.created_at,i.id)
$$;

create or replace function my_instructor_intakes()
returns jsonb language sql stable security definer set search_path from current as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',i.id,'name',concat_ws(' ',c.first_name,c.last_name),'date',i.created_at,
    'questions',coalesce((select jsonb_agg(jsonb_build_object(
      'key',q.key,'label',q.label,'required',q.required,'max_length',q.max_length,
      'answer_type',q.answer_type) order by q.position)
      from intake_questions q where q.form_version=i.form_version and q.section='INSTRUCTOR'),'[]'::jsonb)
  ) order by i.created_at,i.id),'[]'::jsonb)
  from instructor_intake_queue() i join children c on c.child_uuid=i.child_id
$$;

create or replace function submit_instructor_intake(p_intake uuid,p_answers jsonb,p_goals text[])
returns void language plpgsql security definer set search_path from current as $$
declare
  actor text := auth.jwt()->>'sub';
  target_child uuid;
  version_no integer;
  goals text[];
begin
  -- Recheck assignment under a row lock, including after a concurrent transfer.
  perform 1 from child_intakes i where i.id=p_intake and i.assigned_instructor_uid=actor
    and exists(select from instructor_intake_queue() q where q.id=i.id) for update;
  if not found then raise exception 'INTAKE_UNAVAILABLE'; end if;
  select child_id,form_version into target_child,version_no from instructor_intake_queue() where id=p_intake;
  if not found then raise exception 'INTAKE_UNAVAILABLE'; end if;
  if coalesce(cardinality(p_goals),0)=0 or array_ndims(p_goals)<>1
    or exists(select from unnest(p_goals) g where g is null or g !~ '[^[:space:]]') then
    raise exception 'INVALID_GOALS';
  end if;
  goals := array(select btrim(g) from unnest(p_goals) g);
  if jsonb_typeof(p_answers) is distinct from 'object' then raise exception 'INVALID_ANSWERS'; end if;
  if exists(select from jsonb_each(p_answers) a where jsonb_typeof(a.value)<>'string'
    or not exists(select from intake_questions q where q.form_version=version_no
      and q.section='INSTRUCTOR' and q.key=a.key)) then raise exception 'INVALID_ANSWERS'; end if;

  -- intake_check_response validates required fields, lengths and yes/no answers.
  insert into intake_responses(intake_id,section,answers,form_version,filled_by_uid,status,submitted_at,submitted_goals)
    values(p_intake,'INSTRUCTOR',p_answers,version_no,actor,'SUBMITTED',now(),goals)
    on conflict(intake_id,section) do update set answers=excluded.answers,
      filled_by_uid=actor,status='SUBMITTED',submitted_at=now(),submitted_goals=goals
    where intake_responses.status='DRAFT';
  if not found then raise exception 'INTAKE_UNAVAILABLE'; end if;
  insert into treatment_goals(child_id,intake_id,title,priority,created_by_uid)
    select target_child,p_intake,g.title,g.pos::integer,actor
    from unnest(goals) with ordinality as g(title,pos);
  update child_intakes set status='COMPLETED',completed_by_uid=actor,completed_at=now()
    where id=p_intake;
end $$;

-- Store only the current answers. The token prevents concurrent edits from overwriting one another.
alter table intake_responses
  add column if not exists edited_by_uid text,
  add column if not exists edited_at timestamptz,
  add column if not exists edit_token uuid;

create or replace function intake_check_response() returns trigger language plpgsql security definer
set search_path from current as $$
begin
  if tg_op='INSERT' and new.form_version is null then
    select form_version into strict new.form_version from child_intakes where id=new.intake_id;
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

-- Upgrade earlier installations once. Leave the old table untouched for rollback.
do $$
begin
  if to_regclass('intake_parent_revisions') is not null then
    lock table intake_parent_revisions in share mode;
    update intake_responses p set answers=v.answers,edited_by_uid=v.edited_by_uid,
      edited_at=v.edited_at,edit_token=gen_random_uuid()
    from (select distinct on (intake_id) intake_id,answers,edited_by_uid,edited_at
          from intake_parent_revisions order by intake_id,revision desc) v
    where p.intake_id=v.intake_id and p.section='PARENT' and p.status='SUBMITTED'
      and p.edit_token is null;
  end if;
end $$;

create or replace function instructor_completed_ids()
returns table(id uuid,submitted_at timestamptz)
language sql stable security definer set search_path from current as $$
  select i.id,r.submitted_at from child_intakes i
  join intake_responses r on r.intake_id=i.id and r.section='INSTRUCTOR' and r.status='SUBMITTED'
  where i.status='COMPLETED' and r.filled_by_uid=nullif(auth.jwt()->>'sub','')
    and auth.jwt()->>'role_in_tenant'='instructor'
    and exists(select from instructors a where a.uid=r.filled_by_uid and a.status='Active')
    and exists(select from public.farms f where f.schema_name=current_schema()
      and f.id::text=auth.jwt()->>'tenant_id')
$$;

create or replace function my_completed_intakes()
returns jsonb language sql stable security definer set search_path from current as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',h.id,'date',h.submitted_at,
    'name',concat_ws(' ',c.first_name,c.last_name)) order by h.submitted_at desc,h.id),'[]'::jsonb)
  from instructor_completed_ids() h join child_intakes i on i.id=h.id
  join children c on c.child_uuid=i.child_id
$$;

create or replace function instructor_intake_details(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path from current as $$
begin
  if not exists(select from instructor_intake_queue() where id=p_id)
    and not exists(select from instructor_completed_ids() where id=p_id)
    then raise exception 'INTAKE_UNAVAILABLE'; end if;
  return (select jsonb_build_object(
    'revision',p.edit_token::text,'editedAt',p.edited_at,
    'editor',nullif(concat_ws(' ',a.first_name,a.last_name),''),
    'parent',coalesce((select jsonb_agg(jsonb_build_object('key',q.key,'label',q.label,
      'required',q.required,'max_length',q.max_length,'answer_type',q.answer_type,
      'answer',coalesce(p.answers->>q.key,''))
      order by q.position) from intake_questions q where q.form_version=p.form_version
      and q.section='PARENT'),'[]'::jsonb),
    'instructor',coalesce((select jsonb_agg(jsonb_build_object('label',q.label,'answer',r.answers->>q.key)
      order by q.position) from intake_questions q where q.form_version=r.form_version
      and q.section='INSTRUCTOR'),'[]'::jsonb),
    'goals',coalesce(r.submitted_goals,'{}'::text[]))
    from intake_responses p
    left join intake_responses r on r.intake_id=p.intake_id and r.section='INSTRUCTOR'
      and r.status='SUBMITTED' and r.filled_by_uid=auth.jwt()->>'sub'
    left join instructors a on a.uid=p.edited_by_uid
    where p.intake_id=p_id and p.section='PARENT' and p.status='SUBMITTED');
end $$;

create or replace function revise_parent_intake(p_id uuid,p_revision text,p_answers jsonb)
returns jsonb language plpgsql security definer set search_path from current as $$
declare
  version_no integer;
  details jsonb;
begin
  perform 1 from child_intakes i where i.id=p_id
    and i.status in ('WAITING_INSTRUCTOR','IN_PROGRESS')
    and i.assigned_instructor_uid=auth.jwt()->>'sub'
    and exists(select from instructor_intake_queue() where id=p_id) for update;
  if not found then raise exception 'INTAKE_UNAVAILABLE'; end if;
  details := instructor_intake_details(p_id);
  if details is null then raise exception 'INTAKE_UNAVAILABLE'; end if;
  if (details->>'revision') is distinct from p_revision then raise exception 'STALE_REVISION'; end if;
  select form_version into strict version_no from intake_responses
    where intake_id=p_id and section='PARENT' and status='SUBMITTED';
  if jsonb_typeof(p_answers) is distinct from 'object' then raise exception 'INVALID_ANSWERS'; end if;
  if exists(select from (select * from intake_questions where section='PARENT' and form_version=version_no) q
    full join jsonb_each(p_answers) x on x.key=q.key
    where q.key is null or x.key is null or jsonb_typeof(x.value)<>'string'
      or length(p_answers->>q.key)>q.max_length
      or (q.required and p_answers->>q.key !~ '[^[:space:]]')
      or (q.answer_type='yes_no' and p_answers->>q.key not in ('','כן','לא')))
    then raise exception 'INVALID_ANSWERS'; end if;
  update intake_responses set answers=p_answers,edited_by_uid=auth.jwt()->>'sub',
    edited_at=clock_timestamp(),edit_token=gen_random_uuid()
    where intake_id=p_id and section='PARENT' and status='SUBMITTED'
      and edit_token::text is not distinct from p_revision;
  if not found then raise exception 'STALE_REVISION'; end if;
  return instructor_intake_details(p_id);
end $$;

revoke all on function instructor_completed_ids(),my_completed_intakes(),instructor_intake_details(uuid),
  revise_parent_intake(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function my_completed_intakes(),instructor_intake_details(uuid),
  revise_parent_intake(uuid,text,jsonb) to authenticated;

create or replace function secretary_intake_answers(p_id uuid)
returns table(section text,label text,answer text)
language plpgsql stable security definer set search_path from current as $$
begin
  perform intake_require_secretary();
  return query select r.section,q.label,r.answers->>q.key
    from intake_responses r join intake_questions q
      on q.form_version=r.form_version and q.section=r.section
    where r.intake_id=p_id and r.status='SUBMITTED'
    order by r.section desc,q.position;
  return query select r.section,'מטרת טיפול ' || g.pos,g.title
    from intake_responses r cross join lateral unnest(r.submitted_goals) with ordinality g(title,pos)
    where r.intake_id=p_id and r.section='INSTRUCTOR' and r.status='SUBMITTED'
    order by g.pos;
end $$;
revoke all on function instructor_intake_queue(),my_instructor_intakes(),my_pending_intake_names(),
  submit_instructor_intake(uuid,jsonb,text[]),secretary_intake_answers(uuid) from public,anon,authenticated;
grant execute on function my_instructor_intakes(),my_pending_intake_names(),
  submit_instructor_intake(uuid,jsonb,text[]),secretary_intake_answers(uuid) to authenticated;
notify pgrst,'reload schema';
commit;
