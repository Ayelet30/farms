-- Existing installation only. Preserve all versions, drafts and function grants.
begin;
set local search_path = "moacha_atarim_app", pg_temp;
do $$
begin
  if to_regprocedure('save_intake_form(uuid,jsonb,boolean)') is null
    or to_regclass('intake_templates') is null then
    raise exception 'Expected existing intake installation';
  end if;
end $$;

create or replace function save_intake_form(p_revision uuid,p_questions jsonb,p_publish boolean)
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
commit;
