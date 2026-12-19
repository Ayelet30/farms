-- Run once per existing farm after secretary-intakes.sql. Replace the schema below.
-- For a dry run, change the final COMMIT to ROLLBACK.
begin;
set local search_path = "REPLACE_WITH_FARM_SCHEMA", pg_temp;
do $$
begin
  if not exists (select from public.farms where schema_name=current_schema())
     or to_regprocedure('submit_parent_intake(uuid,jsonb)') is null
     or to_regprocedure('get_parent_intake_questions(uuid)') is null
     or to_regprocedure('intake_require_secretary()') is null then
    raise exception 'Check schema and install the existing parent intake functions first';
  end if;
  -- Validate the existing question columns before changing any tables.
  perform q.form_version,q.section,q.key,q.position,q.label,q.required,q.max_length
    from intake_questions q limit 0;
  if exists (select from intake_questions where max_length is null or max_length<1
      or required is null or section not in ('PARENT','INSTRUCTOR')) then
    raise exception 'Existing question definitions need review';
  end if;
  if exists (select from child_intakes i join intake_responses r on r.intake_id=i.id
    where i.form_version is distinct from r.form_version) then
    raise exception 'Existing response and intake versions differ. No data changed';
  end if;
end $$;

alter table intake_questions add column answer_type text not null default 'text'
  check (answer_type in ('text','yes_no'));
create table intake_form_versions (
  version integer primary key,
  state text not null check (state in ('active','archive','draft')),
  revision uuid not null default gen_random_uuid(),
  draft jsonb,
  published_at timestamptz,
  published_by text
);
alter table intake_form_versions enable row level security;
revoke all on intake_form_versions from public, anon, authenticated;
revoke insert,update,delete,truncate on intake_questions from public, anon, authenticated;
create unique index intake_single_version on intake_form_versions(state) where state <> 'archive';

-- Existing forms are immutable. Start with the latest version containing parent questions.
insert into intake_form_versions(version,state)
select distinct form_version, case when form_version = (select max(form_version)
  from intake_questions where section='PARENT') then 'active' else 'archive' end
from intake_questions;
do $$
begin
  if not exists (select from intake_form_versions where state='active') then
    raise exception 'Missing parent questions';
  end if;
end $$;
alter table child_intakes add constraint intake_version_fk foreign key(form_version)
  references intake_form_versions(version);
alter table child_intakes alter column form_version set not null;
alter table child_intakes add constraint intake_version_pair unique(id,form_version);
alter table intake_responses add constraint response_version_fk foreign key(intake_id,form_version)
  references child_intakes(id,form_version);
alter table intake_responses alter column form_version drop default;

create function intake_lock_questions() returns trigger language plpgsql
set search_path from current as $$
begin
  if tg_op <> 'INSERT' or not exists (select from intake_form_versions
    where version=new.form_version and state='draft' for update) then
    raise exception 'Published questions are immutable';
  end if;
  return new;
end $$;
create trigger intake_lock_questions before insert or update or delete on intake_questions
for each row execute function intake_lock_questions();

create function intake_pin_version() returns trigger language plpgsql security definer
set search_path from current as $$
begin
  if tg_op='INSERT' then
    select version into strict new.form_version from intake_form_versions where state='active';
  elsif new.form_version is distinct from old.form_version then
    raise exception 'Cannot change intake version';
  end if;
  return new;
end $$;
create trigger intake_pin_version before insert or update of form_version on child_intakes
for each row execute function intake_pin_version();

create function intake_check_response() returns trigger language plpgsql security definer
set search_path from current as $$
begin
  if tg_op='INSERT' and new.form_version is null then
    select form_version into strict new.form_version from child_intakes where id=new.intake_id;
  end if;
  if tg_op='UPDATE' and old.status='SUBMITTED' and
    (new.answers,new.intake_id,new.section,new.status,new.form_version) is distinct from
    (old.answers,old.intake_id,old.section,old.status,old.form_version) then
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
create trigger intake_check_response before insert or update on intake_responses
for each row execute function intake_check_response();

-- Keep the existing parent authorization and question selection.
create function parent_intake_form(p_intake uuid) returns jsonb language sql stable security definer
set search_path from current as $$
  select jsonb_agg(to_jsonb(p) || jsonb_build_object('answer_type',q.answer_type) order by q.position)
  from get_parent_intake_questions(p_intake) p
  join child_intakes i on i.id=p_intake
  join intake_questions q on q.form_version=i.form_version and q.section='PARENT' and q.key=p.key
$$;

create function secretary_intake_forms() returns jsonb language plpgsql stable security definer
set search_path from current as $$
begin
  perform intake_require_secretary();
  return (select jsonb_agg(jsonb_build_object(
    'version',v.version,'state',v.state,'revision',v.revision,'publishedAt',v.published_at,
    'questions',coalesce(v.draft,(select jsonb_agg(jsonb_build_object(
      'section',q.section,'key',q.key,'label',q.label,'required',q.required,
      'max_length',q.max_length,'answer_type',q.answer_type) order by q.section desc,q.position)
      from intake_questions q where q.form_version=v.version),'[]'::jsonb)
  ) order by v.version desc) from intake_form_versions v);
end $$;

create function save_intake_form(p_revision uuid,p_questions jsonb,p_publish boolean)
returns jsonb language plpgsql security definer set search_path from current as $$
declare current_form intake_form_versions%rowtype;
  target integer;
begin
  perform intake_require_secretary();
  lock table intake_form_versions in share row exclusive mode;
  select * into strict current_form from intake_form_versions
    where state in ('active','draft') order by state desc limit 1;
  if current_form.revision is distinct from p_revision then raise exception 'STALE_FORM'; end if;
  if jsonb_typeof(p_questions) is distinct from 'array' or exists (
    select from jsonb_array_elements(p_questions) x where
      coalesce(x->>'section','') not in ('PARENT','INSTRUCTOR')
      or coalesce(x->>'answer_type','') not in ('text','yes_no')
      or jsonb_typeof(x->'required') is distinct from 'boolean'
      or coalesce(x->>'label','') !~ '[^[:space:]]'
      or coalesce(x->>'key','')=''
      or coalesce((x->>'max_length')::integer,0)<1
      or (x->>'answer_type'='yes_no' and (x->>'max_length')::integer<2)
  ) or exists (select from jsonb_array_elements(p_questions) x
    group by x->>'section',x->>'key' having count(*)>1)
  then raise exception 'Invalid questions'; end if;

  if current_form.state='active' then
    select max(version)+1 into target from intake_form_versions;
    if to_regclass('intake_templates') is not null then
      select greatest(target,max(version)+1) into target from intake_templates;
    end if;
    insert into intake_form_versions(version,state,draft) values(target,'draft',p_questions);
  else
    target := current_form.version;
    update intake_form_versions set draft=p_questions,revision=gen_random_uuid() where version=target;
  end if;
  if p_publish then
    if not exists (select from jsonb_array_elements(p_questions) x where x->>'section'='PARENT')
      then raise exception 'Missing parent questions'; end if;
    -- Questions reference the legacy template. Publish both records atomically.
    if to_regclass('intake_templates') is not null then
      insert into intake_templates(version,title)
      select target,t.title from intake_templates t
      join intake_form_versions v on v.version=t.version
      where v.state='active';
      if not found then raise exception 'Missing active intake template'; end if;
    end if;
    insert into intake_questions(form_version,section,key,label,required,max_length,answer_type,position)
    select target,x->>'section',x->>'key',btrim(x->>'label'),(x->>'required')::boolean,
      (x->>'max_length')::integer,x->>'answer_type',
      row_number() over (partition by x->>'section' order by n)
    from jsonb_array_elements(p_questions) with ordinality as items(x,n);
    update intake_form_versions set state='archive' where state='active';
    update intake_form_versions set state='active',draft=null,published_at=now(),
      published_by=auth.jwt()->>'sub',revision=gen_random_uuid() where version=target;
  end if;
  return secretary_intake_forms();
end $$;
revoke all on function intake_lock_questions(),intake_pin_version(),intake_check_response(),
  parent_intake_form(uuid),secretary_intake_forms(),save_intake_form(uuid,jsonb,boolean) from public,anon,authenticated;
grant execute on function parent_intake_form(uuid),secretary_intake_forms(),
  save_intake_form(uuid,jsonb,boolean) to authenticated;
notify pgrst, 'reload schema';
commit;
