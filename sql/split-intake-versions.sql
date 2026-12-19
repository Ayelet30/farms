-- Run once after instructor-intakes.sql. Set the farm schema here.
begin;
set local search_path = "moacha_atarim_app", pg_temp;
do $$
begin
  if not exists(select from public.farms where schema_name=current_schema())
    or to_regprocedure('instructor_intake_queue()') is null
    or to_regprocedure('revise_parent_intake(uuid,text,jsonb)') is null then
    raise exception 'Install instructor-intakes.sql first';
  end if;
  if exists(select from information_schema.columns where table_schema=current_schema()
    and table_name='intake_form_versions' and column_name='section') then
    raise exception 'Section versions already installed';
  end if;
end $$;

-- Preserve historical numbers for each audience, including versions with goals only.
alter table child_intakes drop constraint intake_version_fk;
alter table intake_form_versions add column section text not null default 'PARENT'
  check(section in ('PARENT','INSTRUCTOR'));
alter table intake_form_versions alter column section drop default;
alter table intake_form_versions drop constraint intake_form_versions_pkey,
  add primary key(section,version);
drop index intake_single_version;
create unique index intake_single_version on intake_form_versions(section,state) where state <> 'archive';
insert into intake_form_versions(section,version,state,draft,published_at,published_by)
  select 'INSTRUCTOR',version,state,draft,published_at,published_by from intake_form_versions;
update intake_form_versions v set revision=gen_random_uuid(), draft=coalesce(
  (select jsonb_agg(x order by n) from jsonb_array_elements(v.draft) with ordinality as items(x,n)
    where x->>'section'=v.section),'[]'::jsonb)
  where v.state='draft';
alter table intake_questions add constraint question_section_version_fk
  foreign key(section,form_version) references intake_form_versions(section,version);

alter table child_intakes
  add column instructor_form_version integer,
  add column parent_section text generated always as ('PARENT'::text) stored,
  add column instructor_section text generated always as ('INSTRUCTOR'::text) stored;
alter table child_intakes
  add constraint intake_parent_version_fk foreign key(parent_section,form_version)
    references intake_form_versions(section,version),
  add constraint intake_instructor_version_fk foreign key(instructor_section,instructor_form_version)
    references intake_form_versions(section,version),
  add constraint intake_instructor_pair unique(id,instructor_form_version);
update child_intakes i set instructor_form_version=r.form_version
  from intake_responses r where r.intake_id=i.id and r.section='INSTRUCTOR';
update child_intakes set instructor_form_version=form_version
  where instructor_form_version is null and status in ('COMPLETED','IN_PROGRESS');

-- A response must match the pinned version for its own section.
alter table intake_responses drop constraint response_version_fk,
  add column parent_version integer generated always as
    (case when section='PARENT' then form_version end) stored,
  add column instructor_version integer generated always as
    (case when section='INSTRUCTOR' then form_version end) stored;
alter table intake_responses
  add constraint response_parent_fk foreign key(intake_id,parent_version)
    references child_intakes(id,form_version),
  add constraint response_instructor_fk foreign key(intake_id,instructor_version)
    references child_intakes(id,instructor_form_version);

create or replace function intake_pin_version() returns trigger language plpgsql security definer
set search_path from current as $$
begin
  if tg_op='INSERT' then
    select version into strict new.form_version from intake_form_versions
      where section='PARENT' and state='active';
    new.instructor_form_version := null;
  elsif new.form_version is distinct from old.form_version or
    (old.instructor_form_version is not null and new.instructor_form_version is distinct from old.instructor_form_version) then
    raise exception 'Cannot change intake version';
  end if;
  return new;
end $$;
drop trigger intake_pin_version on child_intakes;
create trigger intake_pin_version before insert or update of form_version,instructor_form_version
  on child_intakes for each row execute function intake_pin_version();

create or replace function intake_lock_questions() returns trigger language plpgsql
set search_path from current as $$
begin
  if tg_op <> 'INSERT' or not exists(select from intake_form_versions
    where section=new.section and version=new.form_version and state='draft' for update) then
    raise exception 'Published questions are immutable';
  end if;
  return new;
end $$;

-- Disable the old joint publisher, including clients holding an old draft.
revoke all on function secretary_intake_forms(),save_intake_form(uuid,jsonb,boolean)
  from public,anon,authenticated;
create or replace function secretary_section_forms(p_section text)
returns jsonb language plpgsql stable security definer set search_path from current as $$
begin
  perform intake_require_secretary();
  return (select jsonb_agg(jsonb_build_object(
    'version',v.version,'state',v.state,'revision',v.revision,'publishedAt',v.published_at,
    'questions',coalesce(v.draft,(select jsonb_agg(jsonb_build_object(
      'section',q.section,'key',q.key,'label',q.label,'required',q.required,
      'max_length',q.max_length,'answer_type',q.answer_type) order by q.position)
      from intake_questions q where q.section=p_section and q.form_version=v.version),'[]'::jsonb)
  ) order by v.version desc) from intake_form_versions v where v.section=p_section);
end $$;

create or replace function save_intake_section(p_section text,p_revision uuid,p_questions jsonb,p_publish boolean)
returns jsonb language plpgsql security definer set search_path from current as $$
declare current_form intake_form_versions%rowtype;
  target integer;
begin
  perform intake_require_secretary();
  lock table intake_form_versions in share row exclusive mode;
  select * into strict current_form from intake_form_versions
    where section=p_section and state in ('active','draft') order by state desc limit 1;
  if current_form.revision is distinct from p_revision then raise exception 'STALE_FORM'; end if;
  if jsonb_typeof(p_questions) is distinct from 'array' or exists (
    select from jsonb_array_elements(p_questions) x where
      x->>'section' is distinct from p_section
      or coalesce(x->>'answer_type','') not in ('text','yes_no')
      or jsonb_typeof(x->'required') is distinct from 'boolean'
      or coalesce(x->>'label','') !~ '[^[:space:]]'
      or coalesce(x->>'key','') !~ '^[a-z][a-z0-9_]*$' or x->>'key'='constructor'
      or coalesce((x->>'max_length')::integer,0) not between 1 and 10000
      or (x->>'answer_type'='yes_no' and (x->>'max_length')::integer<2)
  ) or exists (select from jsonb_array_elements(p_questions) x group by x->>'key' having count(*)>1)
  then raise exception 'Invalid questions'; end if;
  if current_form.state='active' then
    select max(version)+1 into target from intake_form_versions where section=p_section;
    insert into intake_form_versions(section,version,state,draft) values(p_section,target,'draft',p_questions);
  else
    target := current_form.version;
    update intake_form_versions set draft=p_questions,revision=gen_random_uuid()
      where section=p_section and version=target;
  end if;
  if p_publish then
    if p_section='PARENT' and jsonb_array_length(p_questions)=0 then raise exception 'Missing parent questions'; end if;
    -- The legacy template title is shared by number. Each section owns its own questions.
    if to_regclass('intake_templates') is not null then
      insert into intake_templates(version,title)
        select target,t.title from intake_templates t join intake_form_versions v on v.version=t.version
        where v.section=p_section and v.state='active' on conflict(version) do nothing;
    end if;
    insert into intake_questions(form_version,section,key,label,required,max_length,answer_type,position)
    select target,p_section,x->>'key',btrim(x->>'label'),(x->>'required')::boolean,
      (x->>'max_length')::integer,x->>'answer_type',n
    from jsonb_array_elements(p_questions) with ordinality as items(x,n);
    update intake_form_versions set state='archive' where section=p_section and state='active';
    update intake_form_versions set state='active',draft=null,published_at=now(),
      published_by=auth.jwt()->>'sub',revision=gen_random_uuid() where section=p_section and version=target;
  end if;
  return secretary_section_forms(p_section);
end $$;

-- Pending lists and parent previews never start an instructor form.
create or replace function instructor_intake_queue()
returns table(id uuid, child_id uuid, form_version integer, created_at timestamptz)
language sql stable security definer set search_path from current as $$
  select i.id,i.child_id,i.instructor_form_version,i.created_at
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

create or replace function my_instructor_intakes()
returns jsonb language sql stable security definer set search_path from current as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',i.id,'name',concat_ws(' ',c.first_name,c.last_name),
    'date',i.created_at) order by i.created_at,i.id),'[]'::jsonb)
  from instructor_intake_queue() i join children c on c.child_uuid=i.child_id
$$;

create or replace function start_instructor_intake(p_intake uuid)
returns jsonb language plpgsql security definer set search_path from current as $$
declare pinned integer;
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
  return jsonb_build_object('version',pinned,'questions',coalesce((
    select jsonb_agg(jsonb_build_object('key',q.key,'label',q.label,'required',q.required,
      'max_length',q.max_length,'answer_type',q.answer_type) order by q.position)
    from intake_questions q where q.section='INSTRUCTOR' and q.form_version=pinned),'[]'::jsonb));
end $$;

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

create or replace function intake_check_response() returns trigger language plpgsql security definer
set search_path from current as $$
begin
  if tg_op='INSERT' and new.form_version is null then
    select case when new.section='INSTRUCTOR' then instructor_form_version else form_version end into strict new.form_version from child_intakes where id=new.intake_id;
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

revoke all on function secretary_section_forms(text),save_intake_section(text,uuid,jsonb,boolean),
  start_instructor_intake(uuid) from public,anon,authenticated;
grant execute on function secretary_section_forms(text),save_intake_section(text,uuid,jsonb,boolean),
  start_instructor_intake(uuid) to authenticated;
notify pgrst,'reload schema';
commit;
