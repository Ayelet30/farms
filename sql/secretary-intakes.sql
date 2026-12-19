-- להריץ לאחר submit-parent-intake.sql בסכמה של החווה
begin;
set local search_path = "REPLACE_WITH_FARM_SCHEMA";
alter table child_intakes add column if not exists previous_instructor_uid text;
comment on column child_intakes.previous_instructor_uid is 'המדריך שקדם לשיוך הנוכחי, לצורך הודעת העברה';
do $migration$
declare farm_id text;
begin
  select id::text into strict farm_id from public.farms where schema_name = current_schema();
  execute format($ddl$
    create or replace function %1$I.intake_require_secretary()
    returns void language plpgsql stable security definer set search_path = pg_catalog
    as $fn$
    begin
      if auth.jwt()->>'tenant_id' is distinct from %2$L
        or auth.jwt()->>'role_in_tenant' is distinct from 'secretary'
        or nullif(auth.jwt()->>'sub','') is null then
        raise exception 'Forbidden' using errcode = '42501';
      end if;
    end;
    $fn$;

    create or replace function %1$I.secretary_intake_overview()
    returns jsonb language plpgsql stable security definer set search_path = pg_catalog
    as $fn$
    begin
      perform %1$I.intake_require_secretary();
      return jsonb_build_object(
        'rows', (select jsonb_agg(jsonb_build_object(
          'childId', c.child_uuid, 'name', concat_ws(' ', c.first_name, c.last_name), 'active', c.status = 'Active',
          'childStatus', c.status,
          'canRequest', c.status = 'Active' and nullif(c.parent_uid,'') is not null
            and (i.id is null or i.id = (select last_i.id from %1$I.child_intakes last_i
              where last_i.child_id = c.child_uuid order by last_i.created_at desc, last_i.id desc limit 1))
            and not exists (select 1 from %1$I.child_intakes opened where opened.child_id = c.child_uuid
              and opened.status not in ('COMPLETED','CANCELLED')),
          'id', i.id, 'date', i.created_at, 'status', i.status,
          'parent', p.status, 'instructor', t.status, 'assigned', i.assigned_instructor_uid,
          'teacher', concat_ws(' ', a.first_name, a.last_name)
        ) order by c.first_name,c.last_name,i.created_at desc)
        from %1$I.children c
        left join %1$I.child_intakes i on i.child_id = c.child_uuid
        left join %1$I.intake_responses p on p.intake_id = i.id and p.section = 'PARENT'
        left join %1$I.intake_responses t on t.intake_id = i.id and t.section = 'INSTRUCTOR'
        left join %1$I.instructors a on a.uid = i.assigned_instructor_uid),
        'teachers', (select jsonb_agg(jsonb_build_object('uid', uid, 'name', concat_ws(' ',first_name,last_name))
          order by first_name,last_name) from %1$I.instructors where status = 'Active' and nullif(uid,'') is not null)
      );
    end;
    $fn$;

    create or replace function %1$I.request_parent_intake(p_child uuid)
    returns uuid language plpgsql security definer set search_path = pg_catalog
    as $fn$
    declare new_id uuid;
    begin
      perform %1$I.intake_require_secretary();
      perform 1 from %1$I.children where child_uuid = p_child and status = 'Active'
        and nullif(parent_uid,'') is not null for update;
      if not found then raise exception 'Child or parent unavailable'; end if;
      if exists (select 1 from %1$I.child_intakes where child_id = p_child
        and status not in ('COMPLETED','CANCELLED')) then
        raise exception 'Intake already open';
      end if;
      insert into %1$I.child_intakes(child_id,status,created_by_uid)
        values (p_child,'WAITING_PARENT',auth.jwt()->>'sub') returning id into new_id;
      if not exists (select 1 from %1$I.child_intakes i join %1$I.intake_questions q
        on q.form_version = i.form_version where i.id = new_id and q.section = 'PARENT') then
        raise exception 'No parent questions';
      end if;
      update %1$I.children set intake_id = new_id where child_uuid = p_child;
      return new_id;
    end;
    $fn$;

    create or replace function %1$I.intake_instructor_email(p_id uuid, p_uid text)
    returns text language plpgsql stable security definer set search_path = pg_catalog
    as $fn$
    begin
      perform %1$I.intake_require_secretary();
      return (select u.email from %1$I.child_intakes i
        join %1$I.instructors a on a.uid = i.assigned_instructor_uid and a.status = 'Active'
        join public.users u on u.uid = a.uid
        where i.id = p_id and i.status = 'WAITING_INSTRUCTOR' and a.uid = p_uid);
    end;
    $fn$;

    create or replace function %1$I.secretary_intake_answers(p_id uuid)
    returns table(section text,label text,answer text)
    language plpgsql stable security definer set search_path = pg_catalog
    as $fn$
    begin
      perform %1$I.intake_require_secretary();
      return query select r.section,q.label,r.answers->>q.key
        from %1$I.intake_responses r join %1$I.intake_questions q
        on q.form_version = r.form_version and q.section = r.section
        where r.intake_id = p_id and r.status = 'SUBMITTED'
        order by r.section desc,q.position;
    end;
    $fn$;

    create or replace function %1$I.assign_intake_instructor(p_id uuid,p_uid text)
    returns void language plpgsql security definer set search_path = pg_catalog
    as $fn$
    begin
      perform %1$I.intake_require_secretary();
      update %1$I.child_intakes i set assigned_instructor_uid = p_uid
      where i.id = p_id and i.status = 'WAITING_INSTRUCTOR' and i.assigned_instructor_uid is null
        and exists (select 1 from %1$I.instructors where uid = p_uid and uid <> '' and status = 'Active')
        and exists (select 1 from %1$I.intake_responses where intake_id = i.id and section = 'PARENT' and status = 'SUBMITTED')
        and not exists (select 1 from %1$I.intake_responses where intake_id = i.id and section = 'INSTRUCTOR' and status = 'SUBMITTED');
      if not found then raise exception 'Assignment unavailable'; end if;
    end;
    $fn$;

    create or replace function %1$I.transfer_intake(p_id uuid,p_previous text,p_uid text)
    returns void language plpgsql security definer set search_path = pg_catalog
    as $fn$
    begin
      perform %1$I.intake_require_secretary();
      update %1$I.child_intakes i
        set previous_instructor_uid = i.assigned_instructor_uid, assigned_instructor_uid = p_uid
      where i.id = p_id and i.status = 'WAITING_INSTRUCTOR'
        and i.assigned_instructor_uid = p_previous and p_previous <> p_uid
        and exists (select 1 from %1$I.instructors where uid = p_uid and uid <> '' and status = 'Active')
        and exists (select 1 from %1$I.intake_responses where intake_id = i.id and section = 'PARENT' and status = 'SUBMITTED')
        and not exists (select 1 from %1$I.intake_responses where intake_id = i.id and section = 'INSTRUCTOR' and status = 'SUBMITTED');
      if not found then raise exception 'Transfer unavailable'; end if;
    end;
    $fn$;

    create or replace function %1$I.previous_intake_email(p_id uuid,p_uid text)
    returns text language plpgsql stable security definer set search_path = pg_catalog
    as $fn$
    begin
      perform %1$I.intake_require_secretary();
      return (select u.email from %1$I.child_intakes i
        join public.users u on u.uid = i.previous_instructor_uid
        where i.id = p_id and i.previous_instructor_uid = p_uid and i.assigned_instructor_uid <> p_uid);
    end;
    $fn$;

    create or replace function %1$I.my_pending_intake_names()
    returns text[] language sql stable security definer set search_path = pg_catalog
    as $fn$
      select array(select concat_ws(' ',c.first_name,c.last_name)
        from %1$I.child_intakes i join %1$I.children c on c.child_uuid = i.child_id
        join %1$I.instructors a on a.uid = i.assigned_instructor_uid and a.status = 'Active'
        where auth.jwt()->>'tenant_id' = %2$L and auth.jwt()->>'role_in_tenant' = 'instructor'
          and i.assigned_instructor_uid = nullif(auth.jwt()->>'sub','')
          and i.status = 'WAITING_INSTRUCTOR'
          and exists (select 1 from %1$I.intake_responses where intake_id = i.id and section = 'PARENT' and status = 'SUBMITTED')
          and not exists (select 1 from %1$I.intake_responses where intake_id = i.id and section = 'INSTRUCTOR' and status = 'SUBMITTED')
        order by i.created_at)
    $fn$;
  $ddl$, current_schema(),farm_id);
end;
$migration$;
revoke all on function intake_require_secretary(), secretary_intake_overview(), secretary_intake_answers(uuid),
  assign_intake_instructor(uuid,text), my_pending_intake_names() from public,anon,authenticated;
grant execute on function secretary_intake_overview(), secretary_intake_answers(uuid),
  assign_intake_instructor(uuid,text), my_pending_intake_names() to authenticated;
revoke all on function request_parent_intake(uuid), intake_instructor_email(uuid,text) from public,anon;
grant execute on function request_parent_intake(uuid), intake_instructor_email(uuid,text) to authenticated;
revoke all on function transfer_intake(uuid,text,text), previous_intake_email(uuid,text) from public,anon;
grant execute on function transfer_intake(uuid,text,text), previous_intake_email(uuid,text) to authenticated;
notify pgrst, 'reload schema';
commit;
