-- Install once per registered farm. Only the migration reads the farm registry.
-- No caller-controlled identifiers. Keep table access and RLS under the caller's JWT.
begin;
set local search_path = pg_catalog;
set local lock_timeout = '3s';
do $install$
declare farm record;
begin
  for farm in select id::text tenant, schema_name::text ns from public.farms
      where schema_name <> 'moacha_atarim_app' and to_regclass(format('%I.children',schema_name)) is not null
  loop
    if farm.tenant is null or farm.ns !~ '^[a-z][a-z0-9_]*$' or farm.ns ~ '^(pg_|supabase_)'
       or farm.ns in ('public','auth','storage','information_schema','extensions','vault','realtime')
       or (select count(*) from public.farms where schema_name=farm.ns) <> 1 then
      raise exception 'Invalid farm mapping';
    end if;
    execute format($ddl$
      create or replace function %1$I.secretary_children_page(p_request jsonb)
      returns jsonb language plpgsql stable security invoker set search_path = pg_catalog
      as $body$
      declare
        jwt jsonb := nullif(current_setting('request.jwt.claims',true),'')::jsonb;
        f jsonb := coalesce(p_request->'filters','{}');
        action text := coalesce(p_request->>'action','page');
        n int := coalesce((p_request->>'size')::int,25);
        page_no int := coalesce((p_request->>'page')::int,1);
        fields jsonb := coalesce(p_request->'fields','[]');
        q text := lower(btrim(coalesce(f->>'search','')));
        parent_q text := lower(btrim(coalesce(f->>'parentSearch','')));
        today date := coalesce((p_request->>'today')::date, current_date);
        digital uuid[] := '{}';
        unavailable boolean := false;
        overview jsonb;
        result jsonb;
        use_lessons boolean := f ?| array['lessonFrom','lessonTo','instructorIds','lessonType','lessonDay',
                                          'series','referral','missingDocs','paymentPlanId'];
        use_docs boolean := f ?| array['referral','missingDocs'];
      begin
        if jwt->>'role_in_tenant' is distinct from 'secretary' or jwt->>'tenant_id' is distinct from %2$L
          or nullif(jwt->>'sub','') is null or not exists (
            select from public.tenant_users u where u.tenant_id::text=%2$L and u.uid::text=jwt->>'sub'
              and u.role_in_tenant::text='secretary' and u.is_active
          ) then raise exception 'Forbidden' using errcode='42501'; end if;
        if n not in (25,50,100) or page_no < 1 or action not in
          ('page','export','email','options','picker','navigate','digital') then
          raise exception 'Invalid directory request' using errcode='22023';
        end if;

        if action='options' then
          return jsonb_build_object(
            'instructors',coalesce((select jsonb_agg(to_jsonb(i) order by i.first_name,i.last_name,i.id_number)
              from (select id_number::text,first_name,last_name from %1$I.instructors) i),'[]'),
            'types',coalesce((select jsonb_agg(distinct l.lesson_type order by l.lesson_type)
              from %1$I.lessons l join %1$I.children c on c.child_uuid=l.child_id
              where nullif(l.lesson_type::text,'') is not null),'[]'));
        end if;
        if action='picker' then
          return jsonb_build_object('rows',coalesce((select jsonb_agg(to_jsonb(r) order by first_name,last_name,child_uuid)
            from (select child_uuid,first_name,last_name,gov_id,status from %1$I.children
              where child_uuid is distinct from (p_request->>'id')::uuid and q<>''
                and (strpos(lower(concat_ws(' ',first_name,last_name)),q)>0 or strpos(gov_id::text,q)>0)
              order by first_name,last_name,child_uuid limit 8) r),'[]'));
        end if;

        -- child_intakes has no direct SELECT grant. Reuse the authorised overview only on demand.
        if f ? 'intake' or action='digital' then
          begin
            overview := %1$I.secretary_intake_overview();
            unavailable := overview is null;
            select coalesce(array_agg(distinct (r->>'childId')::uuid),'{}') into digital
            from jsonb_array_elements(nullif(overview->'rows','null'::jsonb)) r
            where r->>'id' is not null and r->>'status' is distinct from 'CANCELLED';
          exception when undefined_function or undefined_table or insufficient_privilege then
            unavailable := true;
          end;
          if action='digital' then
            return jsonb_build_object('unavailable',unavailable,'exists',exists(
              select from %1$I.children where child_uuid=(p_request->>'id')::uuid and child_uuid=any(digital)));
          end if;
        end if;

        -- All optional scans have a one-time guard. An ordinary page needs no lesson or document data.
        with latest as (
          select child_id,max(created_at) signed_at from %1$I.child_terms_signatures
          where f ?| array['terms','termsFrom','termsTo'] and signed_pdf_bucket is not null and signed_pdf_path is not null
          group by child_id
        ), intake as (
          select distinct child_id from %1$I.child_documents where f ? 'intake' and document_type='INTAKE'
        ), series as (
          select l.id,l.child_id,l.instructor_id::text teacher,l.lesson_type::text kind,l.day_of_week::text dow,
            l.anchor_week_start anchor,l.payment_plan_id,
            upper(btrim(l.lesson_type::text)) in ('סידרה','סדרה','SERIES')
              and lower(btrim(l.status::text)) in ('active','approved','אושר','מאושר')
              and (l.anchor_week_start is null or l.anchor_week_start::date +
                coalesce(array_position(array['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'],l.day_of_week::text)-1,0)<=today)
              and (l.series_end_date is null or l.series_end_date::date>=today) active,
            case when use_docs then nullif(btrim(l.payment_docs_url),'') end legacy,
            case when use_docs and jsonb_typeof(to_jsonb(l.payment_docs_history))='array'
              then to_jsonb(l.payment_docs_history) else '[]'::jsonb end history
          from %1$I.lessons l where use_lessons
        ), checked as (
          select s.*,
            case when use_docs and active then
              exists(select from jsonb_array_elements(history) d where nullif(btrim(d->>'url'),'') is not null
                and (nullif(d->>'validUntil','') is null or d->>'validUntil'>=to_char(today,'YYYY-MM-DD')))
              or (legacy is not null and not exists(select from jsonb_array_elements(history) d where btrim(d->>'url')=legacy))
            end valid_referral
          from series s
        ), current_plan as (
          select distinct on (lesson_id) lesson_id,payment_plan_id
          from %1$I.lesson_payment_plan_periods
          where f ? 'paymentPlanId' and effective_from<=today
          order by lesson_id,effective_from desc,created_at,id
        ), by_child as (
          select l.child_id,bool_or(l.active) active,
            bool_or(l.active and valid_referral) has_referral,
            bool_or(l.active and not valid_referral) missing_referral,
            bool_or(l.active and not valid_referral and plan.require_docs_at_booking and
              case when jsonb_typeof(to_jsonb(plan.required_docs))='array'
                then jsonb_array_length(to_jsonb(plan.required_docs))>0 else false end) missing_docs,
            bool_or(l.teacher<>'' and (f->'instructorIds') ? l.teacher
              and (f->>'series' is distinct from 'active' or l.active)) teacher,
            bool_or(l.kind=f->>'lessonType') kind, bool_or(l.dow=f->>'lessonDay') dow,
            bool_or(l.anchor is not null and (not f ? 'lessonFrom' or l.anchor::date>=(f->>'lessonFrom')::date)
              and (not f ? 'lessonTo' or l.anchor::date<=(f->>'lessonTo')::date)) dated,
            bool_or(coalesce(cp.payment_plan_id,l.payment_plan_id)::text=f->>'paymentPlanId') plan_match
          from checked l
          left join current_plan cp on cp.lesson_id=l.id
          left join %1$I.payment_plans plan on f ? 'missingDocs' and plan.id=l.payment_plan_id
          group by l.child_id
        ), matched as materialized (
          select c.child_uuid,c.first_name,c.last_name,c.parent_uid,p.email
          from %1$I.children c
          left join %1$I.parents p on p.uid=c.parent_uid
          left join latest t on t.child_id=c.child_uuid
          left join intake i on i.child_id=c.child_uuid
          left join by_child b on b.child_id=c.child_uuid
          where (q='' or case when f->>'mode'='id'
            then starts_with(regexp_replace(c.gov_id::text,'[[:space:]]','','g'),regexp_replace(q,'[[:space:]]','','g'))
            else strpos(lower(coalesce(c.first_name,'')||' '||coalesce(c.last_name,'')),q)>0
              or (q ~ '^[0-9]+$' and starts_with(c.gov_id::text,q)) end)
          and (parent_q='' or strpos(lower(concat_ws(' ',p.first_name,p.last_name)),parent_q)>0
            or strpos(lower(p.email),parent_q)>0 or strpos(p.phone::text,parent_q)>0)
          and case f->>'status' when 'active' then lower(c.status::text)='active'
            when 'inactive' then lower(c.status::text) in ('deleted','inactive')
            when 'pending' then strpos(lower(c.status::text),'pending')>0 else true end
          and (not f ? 'parent' or (nullif(c.parent_uid,'') is not null)=(f->>'parent'='withParent'))
          and (not f ? 'healthFundId' or c.funding_source_id::text=f->>'healthFundId')
          and (not f ? 'gender' or c.gender::text=f->>'gender')
          and (not f ? 'birthFrom' or c.birth_date>=(f->>'birthFrom')::date)
          and (not f ? 'birthTo' or c.birth_date<=(f->>'birthTo')::date)
          and (not f ? 'entryFrom' or c.created_at>=(f->>'entryFrom')::timestamptz)
          and (not f ? 'entryTo' or c.created_at<=(f->>'entryTo')::timestamptz)
          and (not f ? 'terms' or (t.child_id is not null)=(f->>'terms'='signed'))
          and (not f ? 'termsFrom' or t.signed_at>=(f->>'termsFrom')::timestamptz)
          and (not f ? 'termsTo' or t.signed_at<=(f->>'termsTo')::timestamptz)
          and (not f ? 'intake' or case when f->>'intake'='exists' then i.child_id is not null or c.child_uuid=any(digital)
            else not unavailable and i.child_id is null and not c.child_uuid=any(digital) end)
          and (not f ? 'instructorIds' or b.teacher)
          and (not f ? 'lessonType' or b.kind)
          and (not f ? 'lessonDay' or b.dow)
          and (not f ?| array['lessonFrom','lessonTo'] or b.dated)
          and (not f ? 'paymentPlanId' or b.plan_match)
          and (not f ? 'series' or coalesce(b.active,false)=(f->>'series'='active'))
          and (not f ? 'referral' or case when f->>'referral'='exists' then b.has_referral else b.missing_referral end)
          and (not f ? 'missingDocs' or coalesce(b.missing_docs,false)=(f->>'missingDocs'='missing'))
        ), slice as (
          select * from matched order by first_name,last_name,child_uuid
          limit n offset (page_no-1)::bigint*n
        )
        select case when action='navigate' then
          (select to_jsonb(nav) from (
            select child_uuid,row_number() over w - 1 as index,count(*) over () total,
              lag(child_uuid) over w as previous, lead(child_uuid) over w as next
            from matched window w as (order by first_name,last_name,child_uuid)
          ) nav where child_uuid=(p_request->>'id')::uuid)
        else jsonb_build_object(
          'unavailable',unavailable,
          'count',(select count(*) from matched),
          'stats',case when action='page' then (select jsonb_build_object('total',count(*),
            'activeChildren',count(*) filter(where lower(status::text)='active'),
            'pending',count(*) filter(where strpos(lower(status::text),'pending')>0),
            'withoutParent',count(*) filter(where nullif(parent_uid,'') is null),
            'recipients',(select count(distinct parent_uid) from matched where nullif(parent_uid,'') is not null
              and btrim(email) ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'))
            from %1$I.children) end,
          'rows',coalesce((select jsonb_agg(case when action='email' then
              jsonb_build_object('child_uuid',m.child_uuid,'parent_uid',m.parent_uid,'email',m.email)
            else jsonb_strip_nulls(jsonb_build_object(
              'child_uuid',m.child_uuid,'first_name',m.first_name,'last_name',m.last_name,
              'status',case when fields ? 'status' then c.status end,
              'has_parent',case when fields ? 'parent_status' then nullif(m.parent_uid,'') is not null end,
              'gov_id',case when fields ? 'gov_id' then c.gov_id end,
              'birth_date',case when fields ? 'birth_date' then c.birth_date end,
              'gender',case when fields ? 'gender' then c.gender end,
              'funding_source_id',case when fields ? 'funding_source_id' then c.funding_source_id end,
              'created_at',case when fields ? 'created_at' then c.created_at end,
              'updated_at',case when fields ? 'updated_at' then c.updated_at end))
            end order by m.first_name,m.last_name,m.child_uuid)
            from slice m join %1$I.children c on c.child_uuid=m.child_uuid),'[]'))
        end into result;
        return result;
      end;
      $body$;
      revoke all on function %1$I.secretary_children_page(jsonb) from public, anon;
      grant execute on function %1$I.secretary_children_page(jsonb) to authenticated;
    $ddl$,farm.ns,farm.tenant);
  end loop;
end;
$install$;
notify pgrst, 'reload schema';
commit;
