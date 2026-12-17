-- Install before deploying the claims screen and createClalitAutomationJob.
-- Tenant schemas are registered in public.farms. No historical rows or receipts are rewritten.
begin;

do $migration$
declare
  tenant text;
begin
  for tenant in select distinct schema_name from public.farms where schema_name is not null loop
    if to_regclass(format('%I.lesson_claims', tenant)) is null or
       to_regclass(format('%I.claims_lessons_clalit_v', tenant)) is null then
      continue;
    end if;
    execute format('alter table %I.lesson_claims
      add column if not exists reporting_revision uuid,
      add column if not exists reporting_corrected_at timestamptz,
      add column if not exists reporting_corrected_by text', tenant);

    -- Serialize a correction and a new job for the same lesson/date. Even if a
    -- client had a stale screen, an active job may never be silently rewound.
    execute format($definition$
      create or replace function %1$I.guard_clalit_stage() returns trigger
      language plpgsql set search_path = pg_catalog, %1$I as $guard$
      declare
        item jsonb;
        current_revision uuid;
        current_status text;
        already_submitted boolean;
      begin
        if tg_table_name = 'lesson_claims' then
          if new.reporting_revision is null then return new; end if;
          if tg_op = 'UPDATE' then
            if old.reporting_revision is not distinct from new.reporting_revision then return new; end if;
            if old.claim_status::text = 'APPROVED' then raise exception 'claim_approved'; end if;
          end if;
          perform pg_advisory_xact_lock(hashtextextended(tg_table_schema || new.lesson_id::text || new.occur_date::text, 0));
          if exists (
            select 1 from automation_jobs j where j.provider = 'CLALIT' and j.status in ('pending','running')
            and (j.payload->>'kind' = 'clalit_rejections_v1' or j.payload::jsonb->'lessons' @>
              jsonb_build_array(jsonb_build_object('lesson_id',new.lesson_id,'occur_date',new.occur_date)))
          ) then raise exception 'claim_job_active'; end if;
        else
          if new.provider <> 'CLALIT' or new.status <> 'pending' then return new; end if;
          if tg_op = 'UPDATE' and old.status = 'pending' then return new; end if;
          for item in select value from jsonb_array_elements(new.payload::jsonb->'lessons')
                      order by value->>'lesson_id',value->>'occur_date' loop
            perform pg_advisory_xact_lock(hashtextextended(tg_table_schema || (item->>'lesson_id') || (item->>'occur_date'), 0));
            select c.reporting_revision, v.claim_status::text, v.claim_submitted
              into strict current_revision, current_status, already_submitted
              from claims_lessons_clalit_v v left join lesson_claims c on c.id = v.claim_id
              where v.lesson_id = (item->>'lesson_id')::uuid and v.occur_date = (item->>'occur_date')::date
                and v.child_id = (item->>'child_id')::uuid;
            if current_revision is distinct from (item->>'reporting_revision')::uuid
               or current_status in ('PENDING','APPROVED','REJECTED') or already_submitted then
              raise exception 'claim_stage_changed';
            end if;
            if exists (select 1 from automation_jobs j where j.provider = 'CLALIT' and j.status in ('pending','running')
                and j.id is distinct from new.id and j.payload::jsonb->'lessons' @>
                  jsonb_build_array(jsonb_build_object('lesson_id',item->>'lesson_id','occur_date',item->>'occur_date',
                    'child_id',item->>'child_id'))) then raise exception 'claim_job_active'; end if;
          end loop;
        end if;
        return new;
      end;
      $guard$
    $definition$,tenant);
    execute format('drop trigger if exists guard_clalit_edit on %I.lesson_claims',tenant);
    execute format('create trigger guard_clalit_edit before insert or update of reporting_revision on %1$I.lesson_claims
                    for each row execute function %1$I.guard_clalit_stage()',tenant);
    execute format('drop trigger if exists guard_clalit_enqueue on %I.automation_jobs',tenant);
    execute format('create trigger guard_clalit_enqueue before insert or update of status on %1$I.automation_jobs
                    for each row execute function %1$I.guard_clalit_stage()',tenant);
  end loop;
end
$migration$;
notify pgrst, 'reload schema';
commit;
